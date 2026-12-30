import data from './data/bbs-road-corridors.json' with {type:'json'}
import {toRegionalMeters} from './regionalRoute.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const smooth=t=>t*t*(3-2*t),key=(x,z)=>x+':'+z
const allPoints=data.ways.flatMap(w=>w.points);const b=allPoints.reduce((a,p)=>[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])],[Infinity,Infinity,-Infinity,-Infinity]);const nw=toRegionalMeters(b[2],b[1]),se=toRegionalMeters(b[0],b[3]);
export const BBS_ROAD_BOUNDS=Object.freeze({minX:nw.x,maxX:se.x,minZ:nw.z,maxZ:se.z})
const add=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
const CELL=64;let cached=null
function build(){
 if(cached)return cached
 const ways=data.ways.map(w=>({...w,points:w.points.map(p=>toRegionalMeters(...p))}))
const nodes=new Map(),bridgeLinks=new Map(),groundNodes=new Set()
for(const w of ways)for(let i=0;i<w.nodes.length;i++){
 const id=w.nodes[i];nodes.set(id,w.points[i])
 if(!w.bridge)groundNodes.add(id)
 else if(i){const a=w.nodes[i-1],b=id,len=dist(w.points[i-1],w.points[i]);add(bridgeLinks,a,{id:b,len});add(bridgeLinks,b,{id:a,len})}
}
// Grade profiles follow tagged bridge topology. Shared bridge nodes use the
// same height; ramps ease to zero only at actual ground-connected endpoints.
// Small bridges (culverts/short spans) stay nearly flush; no guessed elevated
// crossing where road data doesn't support it.
const heights=new Map(),rampData=new Map(),seen=new Set()
for(const start of bridgeLinks.keys()){
 if(seen.has(start))continue
 const list=[start];seen.add(start)
 for(let j=0;j<list.length;j++)for(const e of bridgeLinks.get(list[j]))if(!seen.has(e.id)){seen.add(e.id);list.push(e.id)}
 const seeds=list.filter(id=>groundNodes.has(id)||bridgeLinks.get(id).length===1),d=new Map(list.map(id=>[id,Infinity])),q=new Set(seeds)
 for(const id of seeds)d.set(id,0)
 if(!q.size){for(const id of list)d.set(id,0)}
 while(q.size){let id=null;for(const k of q)if(id===null||d.get(k)<d.get(id))id=k;q.delete(id)
  for(const e of bridgeLinks.get(id)){const v=d.get(id)+e.len;if(v<d.get(e.id)){d.set(e.id,v);q.add(e.id)}}
 }
 const total=list.reduce((a,k)=>a+bridgeLinks.get(k).reduce((s,e)=>s+e.len,0),0)/2,peak=total>=150?6.5:total>=75?2.4:0
 for(const id of list){heights.set(id,peak===0?0:peak*smooth(clamp(d.get(id)/(peak===6.5?110:35),0,1)));rampData.set(id,{d:d.get(id),peak})}
}
function half(w){
 const n=Number(w.lanes),width=Number(w.width)
 if(width>=3&&width<=22)return clamp(width/2,2,9)
 if(n>=1&&n<=6)return clamp(n*1.6+.2,2,9)
 if(w.kind==='trunk'||w.kind==='motorway')return w.oneway?5.25:7.5
 if(w.kind.endsWith('_link'))return 3.15
 if(w.kind==='primary')return w.oneway?4:5.5
 if(w.kind==='secondary'||w.kind==='tertiary')return w.oneway?3.5:4.35
 return w.kind==='service'?2.8:3.1
}
const segments=[],grid=new Map()
function insert(seg){segments.push(seg);for(let x=Math.floor((Math.min(seg.a.x,seg.b.x)-seg.half-5)/CELL);x<=Math.floor((Math.max(seg.a.x,seg.b.x)+seg.half+5)/CELL);x++)for(let z=Math.floor((Math.min(seg.a.z,seg.b.z)-seg.half-5)/CELL);z<=Math.floor((Math.max(seg.a.z,seg.b.z)+seg.half+5)/CELL);z++)add(grid,key(x,z),seg)}
for(const w of ways){
 let along=0
 for(let i=1;i<w.points.length;i++){
  const a=w.points[i-1],b=w.points[i],l=dist(a,b);if(l<.05)continue
  const y0=w.bridge?heights.get(w.nodes[i-1])??0:0,y1=w.bridge?heights.get(w.nodes[i])??0:0
  // Interpolate the graph-distance ramp within long OSM segments.
  const ra=rampData.get(w.nodes[i-1]),rb=rampData.get(w.nodes[i]);const h=t=>w.bridge&&ra&&rb&&ra.peak>0?ra.peak*smooth(clamp(Math.min(ra.d+l*t,rb.d+l*(1-t))/(ra.peak===6.5?110:35),0,1)):y0+(y1-y0)*smooth(t)
  const count=Math.ceil(l/(w.bridge?6:38)),p=t=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:h(t)})
  for(let j=0;j<count;j++){const t=j/count,u=(j+1)/count;insert({a:p(t),b:p(u),half:half(w),id:w.id,kind:w.kind,name:w.name,ref:w.ref,oneway:w.oneway,bridge:w.bridge,junction:w.junction,along:along+l*t})}
  along+=l
 }
}
// Reused map vector paths, generated only once from the unsplit OSM ways.
const groundArms=new Map()
for(const w of ways){if(w.bridge||w.kind==='trunk'||w.kind==='motorway'||w.kind==='service'||w.kind==='residential'||w.kind==='living_street')continue
 for(let i=0;i<w.nodes.length;i++){const p=w.points[i];for(const k of [i-1,i+1])if(w.points[k]){
  const q=w.points[k],l=dist(p,q);if(l<3)continue
  add(groundArms,w.nodes[i],{p,q,l,half:half(w),round:w.junction==='roundabout',kind:w.kind})
 }}
}
const junctions=Object.freeze([...groundArms].flatMap(([id,all])=>{
 const arms=all.filter((a,i)=>!all.slice(0,i).some(b=>Math.abs((a.q.x-a.p.x)*(b.q.z-b.p.z)-(a.q.z-a.p.z)*(b.q.x-b.p.x))/(a.l*b.l)<.12&&((a.q.x-a.p.x)*(b.q.x-b.p.x)+(a.q.z-a.p.z)*(b.q.z-b.p.z))>0))
 if(arms.length<3)return []
 return arms.filter(a=>!a.round&&a.l>13&&!a.kind.endsWith('_link')).map(a=>{
  const dx=(a.q.x-a.p.x)/a.l,dz=(a.q.z-a.p.z)/a.l
  return {id,p:{x:a.p.x+dx*9,z:a.p.z+dz*9},heading:Math.atan2(dx,dz),half:a.half}
 })
}))
const mapLines=Object.freeze(ways.map(w=>({id:w.id,bridge:w.bridge,major:!['service','residential','unclassified','living_street'].includes(w.kind),points:w.points.map(p=>p.x.toFixed(1)+','+p.z.toFixed(1)).join(' '),bounds:w.points.reduce((b,p)=>({minX:Math.min(b.minX,p.x),maxX:Math.max(b.maxX,p.x),minZ:Math.min(b.minZ,p.z),maxZ:Math.max(b.maxZ,p.z)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity})})))

 return cached={segments:Object.freeze(segments),grid,junctions,mapLines}
}
export const bbsMappedRoadSegments=()=>build().segments
export const bbsJunctionFinishes=()=>build().junctions
export const bbsRoadMapLines=()=>build().mapLines
export function nearBbsMappedRoads(x,z,margin=200){const b=BBS_ROAD_BOUNDS;return x>=b.minX-margin&&x<=b.maxX+margin&&z>=b.minZ-margin&&z<=b.maxZ+margin}
const local=(x,z)=>nearBbsMappedRoads(x,z,15)?build().grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]:[]
export function bbsMappedRoadCandidates(x,z){return local(x,z).map(s=>{const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz||1),0,1),px=s.a.x+dx*t,pz=s.a.z+dz*t
 return {s,distance:Math.hypot(x-px,z-pz),x:px,z:pz,y:s.a.y+(s.b.y-s.a.y)*t,grade:Math.atan2(s.b.y-s.a.y,Math.hypot(dx,dz)),heading:Math.atan2(dx,dz),along:s.along+Math.hypot(dx,dz)*t}})}
export function mappedRoadAt(x,z,height=null,extra=0){let best=null,score=Infinity
 for(const p of bbsMappedRoadCandidates(x,z)){if(p.distance>p.s.half+extra||height!=null&&Math.abs(p.y-height)>.85)continue;const v=p.distance+Math.abs((height??p.y)-p.y)*.8;if(v<score){best=p;score=v}}
 return best
}
// Exact surface envelope is shared by the walking solver and the rendered
// street. Elevated road edges are physical parapets, not invisible shoulders.
export const BBS_ROAD_SURFACE_TOP=.079,BBS_PAVEMENT_TOP=.0595,BBS_PAVEMENT_HALF=1.65
export function mappedSegmentRaised(s){return s.bridge&&Math.max(s.a.y,s.b.y)>.18}
export function mappedFootSurface(x,z,r=.25,previousY=null){
 let best=null,score=Infinity
 for(const p of bbsMappedRoadCandidates(x,z)){
  const raised=mappedSegmentRaised(p.s),edge=p.s.half+(raised?0:BBS_PAVEMENT_HALF)-r
  if(p.distance>edge)continue
  const y=p.y+(p.distance<=p.s.half?BBS_ROAD_SURFACE_TOP:BBS_PAVEMENT_TOP)
  // Resolve by the current physical floor. A lower crossing can share x/z
  // with the flyover but can never be selected while on the upper deck.
  if(previousY===null?y>.30:Math.abs(y-previousY)>.245)continue
  const v=p.distance+(previousY===null?Math.abs(y-.08):Math.abs(y-previousY))*2
  if(v<score){best={...p,y,deckY:p.y,raised,clearance:edge-p.distance};score=v}
 }
 return best
}
// Collision probes need only the signed distance, not a list of candidate
// objects, angles, grade and headings. Retain the identical height filter
// and Euclidean distance formula used by mappedRoadAt.
export function mappedRoadClearance(x,z,height=null,foot=false){let best=-100
 for(const s of local(x,z)){
  const half=s.half+(foot&&!mappedSegmentRaised(s)?BBS_PAVEMENT_HALF:0)
  if(half<=best)continue
  const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  if(height!=null&&Math.abs(s.a.y+(s.b.y-s.a.y)*t-height)>.85)continue
  const errorX=x-(s.a.x+dx*t),errorZ=z-(s.a.z+dz*t),limit=half-best
  if(errorX*errorX+errorZ*errorZ>=limit*limit)continue
  best=Math.max(best,half-Math.hypot(errorX,errorZ))
 }
 return best
}
// A route vertex from the previous scenic graph is not a separate ground
// road when it lies on the mapped elevated centerline.
export function mappedBridgeAt(x,z){let best=null,distance=1.2
 for(const s of local(x,z)){
  if(!s.bridge)continue
  const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz||1),0,1),px=s.a.x+dx*t,pz=s.a.z+dz*t
  const err=Math.hypot(x-px,z-pz)
  if(err>=distance)continue
  distance=err;const len=Math.hypot(dx,dz)
  best={s,distance:err,x:px,z:pz,y:s.a.y+(s.b.y-s.a.y)*t,grade:Math.atan2(s.b.y-s.a.y,len),heading:Math.atan2(dx,dz),along:s.along+len*t}
 }
 return best
}

export function mappedRouteElevation(p){
 let best=null,score=Infinity
 for(const c of bbsMappedRoadCandidates(p.x,p.z)){
  if(c.distance>2.4)continue
  const alignment=Number.isFinite(p.heading)?Math.abs(Math.cos(p.heading-c.heading)):1
  if(alignment<.65)continue
  const v=c.distance+(1-alignment)*3
  if(v<score){best=c;score=v}
 }
 return best?{y:best.y,grade:best.grade*Math.sign(Number.isFinite(p.heading)?Math.cos(p.heading-best.heading):1)}:{y:0,grade:0}
}

