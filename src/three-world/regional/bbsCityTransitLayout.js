// The new city transit system is fictional gameplay infrastructure; all
// station catchments and the bus itineraries use the existing Odisha
// metric coordinate system and the already mapped city-road graph.
import curbBays from './data/bbs-bus-curb-bays.json' with {type:'json'}
import {METRO_TRACK_SEPARATION} from '../metroLayout.js'
import {mappedRouteElevation,mappedRoadAt} from './bbsRoadCorridors.js'
import {PathHeap} from '../pathHeap.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {BBS_STATION_ACCESS_POINTS,bbsTerminalWorld} from '../intercity/bbsStationRoad.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const normalize=(x,z)=>{const n=Math.hypot(x,z)||1;return{x:x/n,z:z/n}}
const city=REGIONAL_DESTINATIONS.filter(d=>['old-town','rasulgarh-district','baramunda-district','bbi-airport-district','nandankanan-district','nandankanan-rasulgarh'].includes(d.id))
const stops=new Map();for(const d of city)for(const s of d.stops??[])if(!stops.has(s.id))stops.set(s.id,{...s,district:d.id})
const ordered=[['lingaraj','Lingaraj Temple'],['bindu-sagar','Bindu Sagar'],['ravi-talkies','Ravi Talkies'],['state-museum','Odisha State Museum'],['kalpana','Kalpana Square'],['airport-square','Airport Square'],['airport-t2','Airport Terminal 2'],['biju-patnaik-airport','Airport Terminal 1'],['cave-hills','Khandagiri & Udayagiri'],['baramunda','Baramunda ISBT'],['bhubaneswar-station','Bhubaneswar Railway Station'],['esplanade','Esplanade One'],['rasulgarh','Rasulgarh Chowk'],['jayadev-vihar','Jayadev Vihar'],['nandankanan','Nandankanan']]
export const BBS_METRO_RAIL_Y=14.33,BBS_METRO_PLATFORM_Y=15.28
export const BBS_METRO_STATIONS=ordered.map(([id,name],index)=>{
 const s=stops.get(id),anchor=id==='bhubaneswar-station'?bbsTerminalWorld(0,29):s.park
 // Put the stations off the existing road centerline, with a pedestrian
 // approach. The railway station explicitly connects to its east forecourt.
 const side=id==='bhubaneswar-station'?{x:0,z:1}:normalize(Math.cos(s.heading??0),-Math.sin(s.heading??0))
 const offset=id==='bhubaneswar-station'?13:14
 return {id,name,index,district:s.district,anchor,center:{x:anchor.x+side.x*offset,z:anchor.z+side.z*offset},busAnchor:s.park}
})
// Station tangents align their complete straight platforms with the
// running rails. The longer portions are smooth cubic blends.
const directions=BBS_METRO_STATIONS.map((s,i,arr)=>i===0?normalize(arr[1].center.x-s.center.x,arr[1].center.z-s.center.z):i===arr.length-1?normalize(s.center.x-arr[i-1].center.x,s.center.z-arr[i-1].center.z):normalize(arr[i+1].center.x-arr[i-1].center.x,arr[i+1].center.z-arr[i-1].center.z))
const points=[],chain=[];function add(p){const last=points.at(-1);if(last&&dist(last,p)<1e-6)return;chain.push(last?chain.at(-1)+dist(last,p):0);points.push(p)}
const offset=(p,d,m)=>({x:p.x+d.x*m,z:p.z+d.z*m})
function cubic(a,b,c,d,t){const q=1-t;return{x:q*q*q*a.x+3*q*q*t*b.x+3*q*t*t*c.x+t*t*t*d.x,z:q*q*q*a.z+3*q*q*t*b.z+3*q*t*t*c.z+t*t*t*d.z}}
for(let i=0;i<BBS_METRO_STATIONS.length;i++){
 const s=BBS_METRO_STATIONS[i],v=directions[i],p=s.center
 const start=offset(p,v,-44),end=offset(p,v,44)
 if(i===0)add(start)
 else{
  const prev=BBS_METRO_STATIONS[i-1],pv=directions[i-1],a=offset(prev.center,pv,44),d=start,reach=Math.min(320,dist(a,d)*.34),b=offset(a,pv,reach),c=offset(d,v,-reach)
  const n=Math.max(12,Math.ceil(dist(a,d)/11));for(let j=1;j<=n;j++)add(cubic(a,b,c,d,j/n))
 }
 add(p);s.distance=chain.at(-1);s.heading=Math.atan2(v.x,v.z);s.direction=v
 add(end)
}
export const BBS_METRO_POINTS=Object.freeze(points)
export const BBS_METRO_LENGTH=chain.at(-1)
export function bbsMetroPoint(d,track=0){
 function sample(v){if(v<=0)return offset(points[0],directions[0],v);if(v>=BBS_METRO_LENGTH)return offset(points.at(-1),directions.at(-1),v-BBS_METRO_LENGTH);let lo=0,hi=chain.length-1;while(hi-lo>1){const m=(hi+lo)>>1;if(chain[m]<=v)lo=m;else hi=m}const a=points[lo],b=points[hi],t=clamp((v-chain[lo])/(chain[hi]-chain[lo]),0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
 const p=sample(d),a=sample(d-.8),b=sample(d+.8),heading=Math.atan2(b.x-a.x,b.z-a.z),off=track===0?-METRO_TRACK_SEPARATION/2:track===1?METRO_TRACK_SEPARATION/2:0
 return{x:p.x+Math.cos(heading)*off,z:p.z-Math.sin(heading)*off,y:BBS_METRO_RAIL_Y,heading,pitch:0}
}
export function nearestBbsMetro(p,range=Infinity){let best=null;for(const s of BBS_METRO_STATIONS){const d=dist(p,s.anchor),c=dist(p,s.center),value=Math.min(d,c);if(value<=range&&(!best||value<best.distance))best={station:s,distance:value}}return best}
// Bus routing is strictly through existing connected public game roads.
// Snap coincident mapped vertices, preserving the segment alignment.
const graph=[],cells=new Map(),CELL=12
function node(p){const ix=Math.floor(p.x/CELL),iz=Math.floor(p.z/CELL)
 for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const n of cells.get(i+':'+j)??[])if(dist(n,p)<3)return n
 const n={id:graph.length,x:p.x,z:p.z,links:new Map()};graph.push(n);const k=ix+':'+iz;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(n);return n}
function path(pts){if(!pts?.length)return;for(let i=1;i<pts.length;i++){const a=node(pts[i-1]),b=node(pts[i]),cost=dist(a,b);if(a!==b){a.links.set(b.id,cost);b.links.set(a.id,cost)}}}
for(const d of city){path(d.points);path(d.returnPoints)}path(BBS_STATION_ACCESS_POINTS)
export const BBS_CITY_ROAD_EDGES=Object.freeze(graph.flatMap(a=>[...a.links.keys()].filter(id=>id>a.id).map(id=>({a:{x:a.x,z:a.z},b:{x:graph[id].x,z:graph[id].z}}))))
const nearestNode=p=>graph.reduce((best,n)=>!best||dist(p,n)<dist(p,best)?n:best,null)
const stationBusNodes=BBS_METRO_STATIONS.map(s=>nearestNode(s.id==='bhubaneswar-station'?s.anchor:s.busAnchor))
// Curb bays are tied to the actual local road tangent, not the metro
// alignment. Both traffic directions receive a separate pull-off and shelter.
const left=(p,h,d)=>({x:p.x-Math.cos(h)*d,z:p.z+Math.sin(h)*d})
const forward=(p,h,d)=>({x:p.x+Math.sin(h)*d,z:p.z+Math.cos(h)*d})
export const BBS_BUS_BAY_OFFSET=6.95,BBS_BUS_SHELTER_OFFSET=11.2
export const BBS_BUS_STOPS=BBS_METRO_STATIONS.map((s,i)=>{
 const n=stationBusNodes[i],roadPoint={x:n.x,z:n.z},neighbors=[...n.links.keys()].map(id=>graph[id]).sort((a,b)=>dist(n,b)-dist(n,a)),a=neighbors[0]??n
 const fallbackHeading=Math.atan2(a.x-n.x,a.z-n.z)
 // Authored bay placements were selected by sampling connected local graph
 // edges and rejecting shelter/boarding areas that intersect public roads.
 // Precomputed once rather than expensive searches at mobile startup.
 const defs=curbBays[s.id]??[{centerline:roadPoint,heading:fallbackHeading}]
 const bays=defs.map(({centerline,heading},bayIndex)=>{
  // Only two measured conflicts: keep the exact traffic/door/waiting
  // bay positions and move the physical shelter off the lift corridor.
  const shelterShift=bayIndex===0&&s.id==='kalpana'?{x:-3.5,z:0}:bayIndex===0&&s.id==='bhubaneswar-station'?{x:0,z:2.2}:{x:0,z:0}
  const pavementExtension=shelterShift.x<0?{minX:-9.8,maxX:-5.125,minZ:-6.7,maxZ:6.7}:null
  const center=left(centerline,heading,BBS_BUS_BAY_OFFSET),shelter=forward(left(centerline,heading,BBS_BUS_SHELTER_OFFSET-shelterShift.x),heading,shelterShift.z),door=forward(center,heading,5.57),waiting=left(door,heading,3.85)
  return {heading,center,shelter,waiting,door,centerline,shelterShift,pavementExtension}
 })
 return {...s,roadPoint,bays,point:bays[0].waiting}
})
export function bbsBusBayForHeading(id,heading){const s=BBS_BUS_STOPS.find(s=>s.id===id);return s?.bays.reduce((a,b)=>Math.cos(b.heading-heading)>Math.cos(a.heading-heading)?b:a)}
// Dispatch approaches follow the mapped edge behind the selected curb
// heading, then ease from the travel lane into the exact bay. This retains
// a visible arriving coach rather than spawning one beside the avatar.
const approachCache=new Map()
export function bbsBusDispatchPose(route,progress){
 const p0=route.at(0),bay=route.startBay??bbsBusBayForHeading(route.from,p0.heading)
 if(!bay)return bbsBusVehiclePose(route,0)
 const key=route.from+':'+bay.heading
 let track=approachCache.get(key)
 if(!track){
  const p=bay.centerline,h=bay.heading,dx=Math.sin(h),dz=Math.cos(h)
  let best=null
  for(const n of graph)for(const id of n.links.keys()){
   if(id<=n.id)continue
   const q=graph[id],len=dist(n,q),tx=(q.x-n.x)/len,tz=(q.z-n.z)/len,
    t=clamp(((p.x-n.x)*tx+(p.z-n.z)*tz)/len,0,1),x=n.x+tx*len*t,z=n.z+tz*len*t,err=Math.hypot(p.x-x,p.z-z),align=Math.abs(tx*dx+tz*dz)
   if(err>.35||align<.20)continue
   const behind=tx*dx+tz*dz>0?n:q,d=dist(p,behind)
   if(d<.03)continue
   if(!best||err<best.err-.01||Math.abs(err-best.err)<.01&&d>best.d)best={behind,err,d,other:behind===n?q:n}
  }
  const pts=[p];let len=0
  if(best){
   let n=best.behind,prev=best.other
   pts.push(n);len+=dist(p,n)
   while(len<33){
    const a=pts[pts.length-2],vx=n.x-a.x,vz=n.z-a.z,l=Math.hypot(vx,vz)||1
    const options=[...n.links.keys()].filter(id=>id!==prev.id).map(id=>graph[id]).sort((a,b)=>((b.x-n.x)*vx+(b.z-n.z)*vz)/(dist(b,n)*l)-((a.x-n.x)*vx+(a.z-n.z)*vz)/(dist(a,n)*l))
    const q=options[0];if(!q||((q.x-n.x)*vx+(q.z-n.z)*vz)/(dist(q,n)*l)<.42)break
    pts.push(q);len+=dist(n,q);prev=n;n=q
   }
  }
  const chain=[0];for(let i=1;i<pts.length;i++)chain.push(chain.at(-1)+dist(pts[i-1],pts[i]))
  track={pts,chain,length:Math.min(32,len)};approachCache.set(key,track)
 }
 if(track.length<.1)return {...bbsBusVehiclePose(route,0),approachLength:0}
 const u=clamp(progress,0,1),v=(1-u)*track.length,t=track.pts
 function sample(d){d=clamp(d,0,track.length);let i=1;while(i<track.chain.length-1&&track.chain[i]<d)i++;if(t.length<2)return t[0];const a=t[i-1],b=t[i],k=(d-track.chain[i-1])/(track.chain[i]-track.chain[i-1]||1);return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k}}
 const centerline=sample(v),a=sample(v+.4),b=sample(v-.4),roadHeading=dist(a,b)>.01?Math.atan2(b.x-a.x,b.z-a.z):bay.heading,f=u*u*(3-2*u),heading=roadHeading+Math.atan2(Math.sin(bay.heading-roadHeading),Math.cos(bay.heading-roadHeading))*f,z=left(centerline,heading,2.15+(BBS_BUS_BAY_OFFSET-2.15)*f),rise=mappedRouteElevation({...centerline,heading})
 return {...z,heading,rise:rise.y,grade:rise.grade,y:.13+rise.y,approachLength:track.length}
}
// Bay vertices are inserted into the exact connected road graph. The
// original station-node graph guessed from a visitor anchor; some authored
// bays are 10–42m away on another edge. A direct lerp across those blocks
// is not a driving route. Splitting at the actual carriageway point permits
// ordinary route search to approach each bay in its authored direction.
const bayNodes=new Map()
function splitAtBay(bay){
 let best=null
 for(const a of graph)for(const [id,cost] of a.links){if(id<=a.id)continue;const b=graph[id],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),f=clamp(((bay.centerline.x-a.x)*dx+(bay.centerline.z-a.z)*dz)/(l*l||1),0,1),x=a.x+dx*f,z=a.z+dz*f,err=Math.hypot(x-bay.centerline.x,z-bay.centerline.z)
  const direction=Math.abs(Math.cos(Math.atan2(dx,dz)-bay.heading)),score=err+(1-direction)*.5
  if(!best||score<best.score)best={a,b,f,x,z,err,score,cost}
 }
 if(!best||best.err>1.2)return nearestNode(bay.centerline)
 if(best.f<1e-6)return best.a;if(best.f>1-1e-6)return best.b
 const n={id:graph.length,x:best.x,z:best.z,links:new Map()};graph.push(n)
 best.a.links.delete(best.b.id);best.b.links.delete(best.a.id)
 for(const q of [best.a,best.b]){const cost=dist(n,q);n.links.set(q.id,cost);q.links.set(n.id,cost)}
 return n
}
for(const stop of BBS_BUS_STOPS)for(const b of stop.bays)bayNodes.set(b,splitAtBay(b))
const directionDot=(a,b,h)=>((b.x-a.x)*Math.sin(h)+(b.z-a.z)*Math.cos(h))/(dist(a,b)||1)
function graphPath(start,goal,headFrom=null,headTo=null){
 if(start===goal&&headFrom===null&&headTo===null)return [start]
 // A* on directed edge states. Sharp turns incur a small geometric
 // penalty; reversing an incoming edge is permitted only as a costly
 // last resort, so a normal bus uses connected junction loops.
 const k=(p,n)=>p+':'+n,open=new PathHeap(),best=new Map(),parents=new Map()
 const initial=k(-1,start.id);best.set(initial,0);open.push({p:-1,n:start.id,k:initial,cost:0,f:dist(start,goal)})
 let finish=null
 for(let count=0;open.length&&count<25000;count++){
  const q=open.pop();if(q.cost>best.get(q.k)+1e-6)continue;const p=graph[q.n],prev=q.p<0?null:graph[q.p]
  if(p===goal&&prev&&(headTo===null||directionDot(prev,p,headTo)>.50)){finish=q.k;break}
  let links=[...p.links.keys()]
  if(!prev&&headFrom!==null){const allowed=links.filter(id=>directionDot(p,graph[id],headFrom)>.50);if(allowed.length)links=allowed;else links=links.sort((a,b)=>directionDot(p,graph[b],headFrom)-directionDot(p,graph[a],headFrom)).slice(0,1)}
  for(const id of links){const n=graph[id],l=dist(p,n);if(l<1e-5)continue
   const dot=prev?((p.x-prev.x)*(n.x-p.x)+(p.z-prev.z)*(n.z-p.z))/((dist(prev,p)||1)*l):1,penalty=prev?Math.max(0,1-dot)*4+(id===q.p?75:0):0,cost=q.cost+l+penalty,key=k(q.n,id)
   if(cost>=(best.get(key)??Infinity)-1e-7)continue;best.set(key,cost);parents.set(key,q.k);open.push({p:q.n,n:id,k:key,cost,f:cost+dist(n,goal)})
  }
 }
 if(!finish)return null
 const path=[];for(let cur=finish;cur;cur=parents.get(cur))path.push(graph[Number(cur.split(':')[1])]);return path.reverse()
}
const legCache=new Map()
function bayLeg(a,b){
 const na=bayNodes.get(a),nb=bayNodes.get(b),key=na.id+':'+a.heading+'→'+nb.id+':'+b.heading
 if(legCache.has(key))return legCache.get(key)
 let p
 if(a===b)p=[na]
 else p=graphPath(na,nb,a.heading,b.heading)??graphPath(na,nb)
 const v=p?{points:p,cost:p.slice(1).reduce((sum,n,i)=>sum+dist(n,p[i]),0)+(p.length>1&&(directionDot(p[0],p[1],a.heading)<.5||directionDot(p.at(-2),p.at(-1),b.heading)<.5)?100000:0)}:null;legCache.set(key,v);return v
}
function chooseBays(stops){
 let states=stops[0].bays.map(b=>({bay:b,bays:[b],legs:[],cost:0}))
 for(const station of stops.slice(1)){
  const next=[]
  for(const b of station.bays){let best=null;for(const s of states){const leg=bayLeg(s.bay,b);if(!leg)continue;const cost=s.cost+leg.cost;if(!best||cost<best.cost)best={bay:b,bays:[...s.bays,b],legs:[...s.legs,leg],cost}}if(best)next.push(best)}
  states=next;if(!states.length)return null
 }
 return states.sort((a,b)=>a.cost-b.cost)[0]??null
}
function buildTrack(raw,anchors){
 const pts=[],lengths=[],stopDistances=new Map()
 function add(p,rawIndex=null){const last=pts.at(-1);if(!last||dist(last,p)>1e-5){lengths.push(last?lengths.at(-1)+dist(last,p):0);pts.push({x:p.x,z:p.z})}if(rawIndex!==null&&anchors.has(rawIndex))stopDistances.set(rawIndex,lengths.at(-1))}
 for(let i=0;i<raw.length;i++){
  const b=raw[i],a=raw[i-1],c=raw[i+1]
  if(!a||!c||anchors.has(i)){add(b,i);continue}
  const u=dist(a,b),v=dist(b,c),cos=((b.x-a.x)*(c.x-b.x)+(b.z-a.z)*(c.z-b.z))/(u*v||1)
  // A bounded tangent fillet replaces the sharp map-polyline corner, but
  // never moves a stop anchor or strays more than the paved lane envelope.
  if(u<.15||v<.15||cos>.995||cos<-.93){add(b,i);continue}
  const reach=Math.min(5.2,u*.32,v*.32),p={x:b.x+(a.x-b.x)*reach/u,z:b.z+(a.z-b.z)*reach/u},q={x:b.x+(c.x-b.x)*reach/v,z:b.z+(c.z-b.z)*reach/v}
  add(p);const n=Math.max(4,Math.ceil(reach*2/.8));for(let j=1;j<=n;j++){const t=j/n,w=1-t;add({x:w*w*p.x+2*w*t*b.x+t*t*q.x,z:w*w*p.z+2*w*t*b.z+t*t*q.z})}
 }
 return {pts,lengths,stopDistances}
}
function makeBusRoute(from,to,choice,stationIds){
 const raw=[],anchors=new Map();let i=0
 for(const leg of choice.legs){anchors.set(raw.length?raw.length-1:0,i++);raw.push(...leg.points.slice(raw.length?1:0))}
 if(!raw.length)raw.push(bayNodes.get(choice.bays[0]));anchors.set(raw.length-1,choice.bays.length-1)
 const {pts,lengths,stopDistances}=buildTrack(raw,anchors),length=lengths.at(-1),all=[...anchors.entries()].map(([k,index])=>({id:stationIds[index],name:BBS_BUS_STOPS.find(s=>s.id===stationIds[index])?.name,distance:stopDistances.get(k),bay:choice.bays[index]}))
 // In the trivial same-bay turnaround retain a single anchored pose.
 if(pts.length===1){const b=choice.bays[0];return {from,to,points:pts,stops:[],length:0,startBay:b,endBay:b,allStops:[{id:from,distance:0,bay:b}],timeAt:()=>0,distanceAtTime:()=>0,speedAt:()=>0,travelSeconds:()=>0,at(){return {...b.center,heading:b.heading,rise:0,grade:0,y:.13}}}}
 function compileMotion(){
 const sample=v=>{v=clamp(v,0,length);let lo=0,hi=lengths.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=v)lo=m;else hi=m}const a=pts[lo],b=pts[hi],t=clamp((v-lengths[lo])/(lengths[hi]-lengths[lo]||1),0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
 function center(v){v=clamp(v,0,length);const p=sample(v),a=sample(v-2.4),b=sample(v+2.4),stop=all.find(q=>Math.abs(v-q.distance)<1e-5),heading=stop?.bay.heading??Math.atan2(b.x-a.x,b.z-a.z);return {...p,heading}}
 function rawLane(v){
  const p=center(v),near=all.reduce((a,b)=>!a||Math.abs(v-b.distance)<Math.abs(v-a.distance)?b:a,null),delta=Math.abs(v-near.distance),bay=near.bay
  if(delta<1e-5)return {...bay.center}
  const rise=mappedRouteElevation(p),road=mappedRoadAt(p.x,p.z,rise.y,0),offset=road?clamp(road.s.half-1.78,0,2.15):2.15,t=clamp(1-delta/22,0,1),f=t*t*(3-2*t),l=offset+(BBS_BUS_BAY_OFFSET-offset)*f
  // Keep the authored bay tangent as the local curb frame while merging.
  // A short centerline kink beside a bay must not rotate a 7m offset and
  // throw the bus laterally across the pavement.
  const dh=Math.atan2(Math.sin(bay.heading-p.heading),Math.cos(bay.heading-p.heading)),heading=p.heading+dh*f
  return left(p,heading,l)
 }
 // A real arc-length lane track eliminates sudden displacement caused
 // by heading-dependent lateral offsets. Every straight/curved sample
 // receives a physical distance, and the same spline drives passenger
 // transport, ambient timetable, station waits and the map.
 const sampleD=[0,length,...all.map(q=>q.distance)]
 for(let d=2;d<length;d+=2)sampleD.push(d)
 sampleD.sort((x,y)=>x-y)
 const unique=sampleD.filter((v,i)=>!i||v-sampleD[i-1]>.001),rawLanePoints=[],laneAnchors=new Map()
 for(const d of unique){const stop=all.find(q=>Math.abs(q.distance-d)<.001),p=stop?{...stop.bay.center}:rawLane(d);if(stop)laneAnchors.set(rawLanePoints.length,stop);rawLanePoints.push(p)}
 const smooth=buildTrack(rawLanePoints,laneAnchors),motion=smooth.pts,chain=smooth.lengths,total=chain.at(-1),stops=[...laneAnchors.entries()].map(([k,q])=>({...q,distance:smooth.stopDistances.get(k)}))
 function motionSample(d){let lo=0,hi=chain.length-1;d=clamp(d,0,total);while(hi-lo>1){const m=(lo+hi)>>1;if(chain[m]<=d)lo=m;else hi=m}const a=motion[lo],b=motion[hi],f=clamp((d-chain[lo])/(chain[hi]-chain[lo]||1),0,1);return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}}
 const yaw=[];let previous=stops[0].bay.heading
 for(const d of chain){const a=motionSample(d-2.4),b=motionSample(d+2.4),h=dist(a,b)>.025?Math.atan2(b.x-a.x,b.z-a.z):previous;previous+=Math.atan2(Math.sin(h-previous),Math.cos(h-previous));yaw.push(previous)}
 const yawSample=d=>interpolate(chain,yaw,d)
 function headingAt(d){const h=(yawSample(d-4)+2*yawSample(d)+yawSample(d+4))/4,near=stops.reduce((a,b)=>!a||Math.abs(d-b.distance)<Math.abs(d-a.distance)?b:a,null),t=clamp(1-Math.abs(d-near.distance)/6,0,1),f=t*t*(3-2*t);return h+Math.atan2(Math.sin(near.bay.heading-h),Math.cos(near.bay.heading-h))*f}
 // Forward/backward acceleration envelopes and curvature-limited speed.
 // Stops and terminal reversals have zero endpoint velocity. The lane
 // profile is computed once, never recomputed while rendering a bus.
 const speeds=chain.map(d=>{const dh=Math.abs(Math.atan2(Math.sin(headingAt(d+3)-headingAt(d-3)),Math.cos(headingAt(d+3)-headingAt(d-3)))),curvature=dh/6;return Math.min(24,Math.max(1.1,Math.min(Math.sqrt(4.8/Math.max(.0001,curvature)),.68/Math.max(.0001,curvature))))})
 for(const q of stops){let best=0;for(let i=1;i<chain.length;i++)if(Math.abs(chain[i]-q.distance)<Math.abs(chain[best]-q.distance))best=i;speeds[best]=0}
 for(let i=1;i<chain.length;i++)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i-1]**2+2*2.4*(chain[i]-chain[i-1])))
 for(let i=chain.length-2;i>=0;i--)speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+2*2.8*(chain[i+1]-chain[i])))
 const times=[0];for(let i=1;i<chain.length;i++)times.push(times.at(-1)+2*(chain[i]-chain[i-1])/Math.max(.8,speeds[i-1]+speeds[i]))
 function interpolate(values,result,x){let a=0,b=values.length-1;x=clamp(x,0,values[b]);while(b-a>1){const m=(a+b)>>1;if(values[m]<=x)a=m;else b=m}const f=clamp((x-values[a])/(values[b]-values[a]||1),0,1);return result[a]+(result[b]-result[a])*f}
 const timeAt=d=>interpolate(chain,times,d),distanceAtTime=t=>interpolate(times,chain,t)
 return {from,to,points:motion,stops:stops.slice(1),length:total,startBay:choice.bays[0],endBay:choice.bays.at(-1),allStops:stops,timeAt,distanceAtTime,speedAt:d=>interpolate(chain,speeds,d),travelSeconds:(a,b)=>timeAt(b)-timeAt(a),at(v){v=clamp(v,0,total);const p=motionSample(v),heading=headingAt(v),rise=mappedRouteElevation({...p,heading});return {...p,y:.13+rise.y,rise:rise.y,grade:rise.grade,heading}}}
 }
 // The overview renders just the road path. Compile the dense movement
 // and speed profile lazily on the real controller's first route use;
 // opening the world map never builds all 28 motion profiles.
 let data=null;const get=()=>data??(data=compileMotion())
 return {from,to,points:pts,startBay:choice.bays[0],endBay:choice.bays.at(-1),get length(){return get().length},get stops(){return get().stops},get allStops(){return get().allStops},timeAt:d=>get().timeAt(d),distanceAtTime:t=>get().distanceAtTime(t),speedAt:d=>get().speedAt(d),travelSeconds:(a,b)=>get().travelSeconds(a,b),at:d=>get().at(d)}
}
export function bbsBusVehiclePose(route,d){return route.at(d)}
const graphPaths=new Map()
export function bbsBusRoute(from,to){
 const key=from+':'+to;if(graphPaths.has(key))return graphPaths.get(key)
 const i=BBS_BUS_STOPS.findIndex(s=>s.id===from),j=BBS_BUS_STOPS.findIndex(s=>s.id===to);if(i<0||j<0||i===j)return null
 const start=stationBusNodes[i],goal=stationBusNodes[j],base=graphPath(start,goal);if(!base)return null
 const ids=base.map(n=>n.id),oldStops=BBS_BUS_STOPS.flatMap((s,i)=>{const k=ids.indexOf(stationBusNodes[i].id);return k>=0&&s.id!==from&&s.id!==to?[{s,k}]:[]}).sort((a,b)=>a.k-b.k).map(q=>q.s)
 const stationIds=[from,...oldStops.map(s=>s.id),to],stations=stationIds.map(id=>BBS_BUS_STOPS.find(s=>s.id===id)),choice=chooseBays(stations)
 if(!choice)return null
 const route=makeBusRoute(from,to,choice,stationIds);graphPaths.set(key,route);return route
}
export function bbsBusTurnaroundRoute(previous,next){
 const a=previous.endBay,b=next.startBay,leg=bayLeg(a,b)
 if(!leg)return null
 return makeBusRoute(previous.to,next.from,{bays:[a,b],legs:[leg]},[previous.to,next.from])
}
export function nearestBbsBus(p,range=Infinity){let best=null;for(const s of BBS_BUS_STOPS){const d=Math.min(dist(p,s.roadPoint),...s.bays.map(b=>dist(p,b.waiting)));if(d<=range&&(!best||d<best.distance))best={station:s,distance:d}}return best}
export function bbsTransitWalkable(x,z,r=.25){const p={x,z};return BBS_METRO_STATIONS.some(s=>{const dx=s.center.x-s.anchor.x,dz=s.center.z-s.anchor.z,l=dx*dx+dz*dz,t=clamp(((x-s.anchor.x)*dx+(z-s.anchor.z)*dz)/(l||1),0,1);return Math.hypot(x-s.anchor.x-dx*t,z-s.anchor.z-dz*t)<3-r||dist(p,s.center)<6-r})||BBS_BUS_STOPS.some(s=>s.bays.some(b=>{const dx=x-b.center.x,dz=z-b.center.z,c=Math.cos(b.heading),si=Math.sin(b.heading),lateral=dx*c-dz*si,along=dx*si+dz*c;const ext=b.pavementExtension;return lateral>=-7+r&&lateral<=3-r&&Math.abs(along)<13-r||!!ext&&lateral>=ext.minX+r&&lateral<=ext.maxX+r&&along>=ext.minZ+r&&along<=ext.maxZ-r}))}
