// The new city transit system is fictional gameplay infrastructure; all
// station catchments and the bus itineraries use the existing Odisha
// metric coordinate system and the already mapped city-road graph.
import curbBays from './data/bbs-bus-curb-bays.json' with {type:'json'}
import {METRO_TRACK_SEPARATION} from '../metroLayout.js'
import {mappedRouteElevation} from './bbsRoadCorridors.js'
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
 const bays=defs.map(({centerline,heading})=>{
  const center=left(centerline,heading,BBS_BUS_BAY_OFFSET),shelter=left(centerline,heading,BBS_BUS_SHELTER_OFFSET),door=forward(center,heading,5.57),waiting=left(door,heading,3.85)
  return {heading,center,shelter,waiting,door,centerline}
 })
 return {...s,roadPoint,bays,point:bays[0].waiting}
})
export function bbsBusBayForHeading(id,heading){const s=BBS_BUS_STOPS.find(s=>s.id===id);return s?.bays.reduce((a,b)=>Math.cos(b.heading-heading)>Math.cos(a.heading-heading)?b:a)}
// Dispatch approaches follow the mapped edge behind the selected curb
// heading, then ease from the travel lane into the exact bay. This retains
// a visible arriving coach rather than spawning one beside the avatar.
const approachCache=new Map()
export function bbsBusDispatchPose(route,progress){
 const p0=route.at(0),bay=bbsBusBayForHeading(route.from,p0.heading)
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
export function bbsBusVehiclePose(route,d){
 const p=route.at(d),stops=[{id:route.from,distance:0},...route.stops],near=stops.reduce((a,b)=>!a||Math.abs(d-b.distance)<Math.abs(d-a.distance)?b:a,null),delta=Math.abs(d-near.distance)
 const lane=left(p,p.heading,2.15)
 if(delta>=48)return {...p,...lane}
 const at=route.at(near.distance),bay=bbsBusBayForHeading(near.id,at.heading)
 if(!bay)return {...p,...lane}
 const u=clamp(1-delta/48,0,1),f=u*u*(3-2*u),dh=Math.atan2(Math.sin(bay.heading-p.heading),Math.cos(bay.heading-p.heading))
 const v=d-near.distance,along=forward(bay.center,bay.heading,v)
 return {...p,x:lane.x+(along.x-lane.x)*f,z:lane.z+(along.z-lane.z)*f,heading:p.heading+dh*f}
}
const graphPaths=new Map()
export function bbsBusRoute(from,to){
 const key=from+':'+to;if(graphPaths.has(key))return graphPaths.get(key)
 const i=BBS_BUS_STOPS.findIndex(s=>s.id===from),j=BBS_BUS_STOPS.findIndex(s=>s.id===to);if(i<0||j<0||i===j)return null
 const start=stationBusNodes[i],goal=stationBusNodes[j],d=new Float64Array(graph.length).fill(Infinity),prev=new Int32Array(graph.length).fill(-1),open=new Set([start.id]);d[start.id]=0
 while(open.size){let q=-1;for(const k of open)if(q<0||d[k]<d[q])q=k;open.delete(q);if(q===goal.id)break
  for(const [next,cost] of graph[q].links)if(d[q]+cost<d[next]){d[next]=d[q]+cost;prev[next]=q;open.add(next)}}
 if(!Number.isFinite(d[goal.id]))return null
 const ids=[];for(let n=goal.id;n>=0;n=prev[n]){ids.push(n);if(n===start.id)break}ids.reverse();const pts=ids.map(n=>({x:graph[n].x,z:graph[n].z}))
 const lengths=[0];for(let k=1;k<pts.length;k++)lengths.push(lengths.at(-1)+dist(pts[k],pts[k-1]))
 const stops=BBS_BUS_STOPS.flatMap((s,i)=>{const k=ids.indexOf(stationBusNodes[i].id);return k>=0&&k!==0? [{id:s.id,name:s.name,distance:lengths[k]}]:[]}).sort((a,b)=>a.distance-b.distance)
 // Keep motion on the mapped road centerline, easing the vehicle heading
 // over a short wheelbase-length window instead of snapping at each vertex.
 const sample=v=>{v=clamp(v,0,lengths.at(-1));let lo=0,hi=lengths.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=v)lo=m;else hi=m}const a=pts[lo],b=pts[hi],t=clamp((v-lengths[lo])/(lengths[hi]-lengths[lo]||1),0,1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
 const route={from,to,points:pts,stops,length:lengths.at(-1),at(v){v=clamp(v,0,lengths.at(-1));const p=sample(v),a=sample(v-5),b=sample(v+5);const heading=Math.atan2(b.x-a.x,b.z-a.z),rise=mappedRouteElevation({...p,heading});return {...p,y:.13+rise.y,rise:rise.y,grade:rise.grade,heading}}}
 graphPaths.set(key,route);return route
}
export function nearestBbsBus(p,range=Infinity){let best=null;for(const s of BBS_BUS_STOPS){const d=Math.min(dist(p,s.roadPoint),...s.bays.map(b=>dist(p,b.waiting)));if(d<=range&&(!best||d<best.distance))best={station:s,distance:d}}return best}
export function bbsTransitWalkable(x,z,r=.25){const p={x,z};return BBS_METRO_STATIONS.some(s=>{const dx=s.center.x-s.anchor.x,dz=s.center.z-s.anchor.z,l=dx*dx+dz*dz,t=clamp(((x-s.anchor.x)*dx+(z-s.anchor.z)*dz)/(l||1),0,1);return Math.hypot(x-s.anchor.x-dx*t,z-s.anchor.z-dz*t)<3-r||dist(p,s.center)<6-r})||BBS_BUS_STOPS.some(s=>s.bays.some(b=>{const dx=x-b.center.x,dz=z-b.center.z,c=Math.cos(b.heading),si=Math.sin(b.heading),lateral=dx*c-dz*si,along=dx*si+dz*c;return lateral>=-7+r&&lateral<=3-r&&Math.abs(along)<13-r}))}
