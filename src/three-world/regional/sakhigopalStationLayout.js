import {SAKHI_CIVIC,civicFootprints} from '../intercity/railwayCivicLayout.js'
import {REGIONAL_RAIL_STATIONS,regionalRailwayAt,regionalRailwayNearest} from './regionalRailwayRoute.js'
import {SAKHIGOPAL_LENGTH,SAKHIGOPAL_ROUTE_POINTS,SAKHIGOPAL_GATE,SAKHIGOPAL_PARK,SAKHIGOPAL_CENTER,SAKHIGOPAL_COMPOUND,sakhigopalAt,sakhigopalFootWalkable,sakhigopalInside} from './sakhigopalRoute.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const hypot=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const SAKHI_STATION_STOP=REGIONAL_RAIL_STATIONS.find(s=>s.code==='SIL')
const frame=regionalRailwayAt(SAKHI_STATION_STOP.distance,1)
export const SAKHI_STATION_FRAME=Object.freeze({x:frame.x,z:frame.z,heading:frame.heading})
export const SAKHI_PLATFORM_HEIGHT=.92,SAKHI_BRIDGE_HEIGHT=8.05
export const SAKHI_PLATFORM={halfLength:66,inner:2.55,outer:9.99,rampX:4.45,rampHalf:1.26}
export const SAKHI_BRIDGE={z:45,half:1.58,outerX:24.5,startZ:-53,endZ:45}
export const SAKHI_STATION_ENTRIES=[{x:36,z:-48},{x:-36,z:-48}]
export const sakhiStationWorld=(x,z)=>({x:frame.x-frame.nx*x+frame.tx*z,z:frame.z-frame.nz*x+frame.tz*z})
export const sakhiStationLocal=(x,z)=>({x:-(x-frame.x)*frame.nx-(z-frame.z)*frame.nz,z:(x-frame.x)*frame.tx+(z-frame.z)*frame.tz})
const inside=(x,z,a,b,c,d,r=0)=>x>=a+r&&x<=b-r&&z>=c+r&&z<=d-r
function segmentNearest(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return {x:a.x+dx*t,z:a.z+dz*t,t,distance:Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}}
function pathDistance(x,z,path){let d=Infinity;for(let i=1;i<path.length;i++)d=Math.min(d,segmentNearest(x,z,path[i-1],path[i]).distance);return d}
const joins={east:275,west:460}
const makeSpur=(sign,d)=>[{x:sign*36,z:-48},{x:sign*43,z:-78},{x:sign*56,z:-113},sakhiStationLocal(sakhigopalAt(d).x,sakhigopalAt(d).z)]
export const SAKHI_STATION_SPURS=Object.freeze([
 Object.freeze({id:'west',side:1,join:joins.west,local:makeSpur(1,joins.west)}),
 Object.freeze({id:'east',side:-1,join:joins.east,local:makeSpur(-1,joins.east)})
].map(p=>Object.freeze({...p,points:p.local.map(q=>sakhiStationWorld(q.x,q.z))})))
export const SAKHI_STATION_ROAD_HALF=4.8
export const SAKHI_ROAD_WALK_HALF=7.1
export function sakhiStationRoadClearance(x,z){return Math.max(...SAKHI_STATION_SPURS.map(p=>SAKHI_STATION_ROAD_HALF-pathDistance(x,z,p.points)))}
export function sakhiStationRoadWalkable(x,z,r=.25){return SAKHI_STATION_SPURS.some(p=>pathDistance(x,z,p.points)<=SAKHI_ROAD_WALK_HALF-r)}
// Village buildings and counters have true collision bounds, all outside
// the pedestrian corridor, gate entrance and temple compound.
export const SAKHI_STATION_HOUSES=Object.freeze([
 ...[-1,1].flatMap(s=>[[-53,-24],[-53,0],[-53,24],[-41,52]].map(([x,z],i)=>({x:s*Math.abs(x),z,w:9+(i%2)*2,d:8,h:3.8+(i%2)*2.6,color:i%2?'cream':'rose'}))),
 ...[-1,1].flatMap(s=>[[-49,-95],[-73,-122]].map(([x,z],i)=>({x:s*Math.abs(x),z,w:9,d:7,h:4+(i%2),color:i?'blue':'cream'})))
].filter(p=>!SAKHI_STATION_SPURS.some(s=>pathDistance(p.x,p.z,s.local)<12)))
export const SAKHI_STATION_STALLS=Object.freeze([-1,1].flatMap(s=>[-40,-32,-24].map((z,i)=>({x:s*32,z,w:3.4,d:3.1,kind:i%2?'puja':'flower'}))))
export const SAKHI_TEMPLE_HOUSES=Object.freeze([
 ...[-1,1].flatMap(s=>[-49,-37,-25,-13,0,13,26].map((x,i)=>({x:SAKHIGOPAL_CENTER.x+x,z:SAKHIGOPAL_CENTER.z+s*(39+4*(i%2)),w:8,d:7,h:3.9+(i%3===0?2.5:0),color:['cream','rose','blue'][i%3]}))),
 ...[-1,1].flatMap(s=>[44,56].map((x,i)=>({x:SAKHIGOPAL_CENTER.x+x,z:SAKHIGOPAL_CENTER.z+s*(24+10*i),w:9,d:7,h:4.1,color:'cream'})))
].filter(p=>pathDistance(p.x,p.z,SAKHIGOPAL_ROUTE_POINTS)>12))
export const SAKHI_TEMPLE_STALLS=Object.freeze([-1,1].flatMap(s=>[43,49,55].map((x,i)=>({x:SAKHIGOPAL_CENTER.x+x,z:SAKHIGOPAL_CENTER.z+s*15,w:3.4,d:3.1,kind:i%2?'puja':'flower'}))).filter(p=>pathDistance(p.x,p.z,SAKHIGOPAL_ROUTE_POINTS)>7))
const fixedObstacles=[...civicFootprints(SAKHI_CIVIC)]
for(const s of [-1,1]){
 for(let z=-38;z<=38;z+=12)fixedObstacles.push({x:s*6.83,z,w:.24,d:.24})
 for(let z=-45;z<=40;z+=17)fixedObstacles.push({x:s*3.04,z,w:.72,d:2.2})
 fixedObstacles.push({x:s*41.65,z:13,w:.55,d:26})
 for(const z of [1,25]){fixedObstacles.push({x:s*39.5,z,w:4.1,d:.55});for(const x of [29.1,33.3])fixedObstacles.push({x:s*x,z,w:.36,d:.36})}
}
function obstacle(x,z,r){return [...SAKHI_STATION_HOUSES,...SAKHI_STATION_STALLS,...fixedObstacles].some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
function templeObstacle(x,z,r){return [...SAKHI_TEMPLE_HOUSES,...SAKHI_TEMPLE_STALLS].some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
function rampHeight(z,base){return base+(SAKHI_BRIDGE_HEIGHT-base)*clamp((z-SAKHI_BRIDGE.startZ)/(SAKHI_BRIDGE.endZ-SAKHI_BRIDGE.startZ),0,1)}
export function sakhiStationSurface(x,z,previousY=.92,r=.25){
 const a=Math.abs(x),p=SAKHI_PLATFORM,b=SAKHI_BRIDGE
 if(obstacle(x,z,r))return null
 // A ramp's side rail is a real boundary at its walking level, not merely
 // a visible mesh. Protect the full rising part; the first short open
 // landing and upper bridge apertures preserve the existing guide paths.
 if(z>b.startZ+1.35&&z<b.z-b.half+.08){for(const [axis,base] of [[p.rampX,SAKHI_PLATFORM_HEIGHT],[b.outerX,.08]]){const side=Math.abs(a-axis);if(side>p.rampHalf-r-.035&&side<p.rampHalf+r+.08&&Math.abs(previousY-rampHeight(z,base))<.45)return null}}

 // Bridge and ramp surfaces are not ground-level shortcuts: match the
 // previous foot height, so a player cannot step across a live rail below.
 const candidates=[]
 const accept=y=>{if(Math.abs(y-previousY)<.27)candidates.push(y)}
 if(z>=b.startZ-r&&z<=b.endZ+r){
  if(Math.abs(a-p.rampX)<=p.rampHalf-r)accept(rampHeight(z,SAKHI_PLATFORM_HEIGHT))
  if(Math.abs(a-b.outerX)<=p.rampHalf-r)accept(rampHeight(z,.08))
 }
 if(Math.abs(z-b.z)<=b.half-r&&a<=b.outerX+p.rampHalf-r)accept(SAKHI_BRIDGE_HEIGHT)
 if(candidates.length)return candidates.reduce((a,b)=>Math.abs(a-previousY)<Math.abs(b-previousY)?a:b)
 // Open boarding strip between ramp rails and the train. The ramp itself
 // has closed sides as soon as it rises above the platform.
 if(inside(a,z,p.inner,p.outer,-p.halfLength,p.halfLength,r)&&!(z>b.startZ+2&&z<b.endZ&&Math.abs(a-p.rampX)<p.rampHalf+r))return Math.abs(previousY-SAKHI_PLATFORM_HEIGHT)<.27?SAKHI_PLATFORM_HEIGHT:null
 if(inside(a,z,17.7,45,-68,65,r)&&!(z>b.startZ+3&&z<b.endZ&&Math.abs(a-b.outerX)<p.rampHalf+r))return Math.abs(previousY-.08)<.3?.08:null
 const q=sakhiStationWorld(x,z)
 if(Math.abs(previousY-.08)>.3||templeObstacle(q.x,q.z,r))return null
 if(sakhiStationRoadWalkable(q.x,q.z,r))return .08
 if(sakhigopalFootWalkable(q.x,q.z,r))return .08
 const c=SAKHIGOPAL_CENTER,tx=q.x-c.x,tz=q.z-c.z
 if(inside(tx,tz,32,64,-23,23,r)||inside(tx,tz,-56,62,30.6,35.2,r)||inside(tx,tz,-56,62,-35.2,-30.6,r)||inside(tx,tz,32,35.2,-35.2,35.2,r))return .08
 // Use the actual mapped road and shoulders, but never let a foot cross
 // an active rail at road level; the station footbridge is the crossing.
 if(pathDistance(q.x,q.z,SAKHIGOPAL_ROUTE_POINTS)<SAKHI_ROAD_WALK_HALF-r&&Math.abs(regionalRailwayNearest(q.x,q.z).lateral)>22+r)return .08
 return null
}
export const SAKHI_STATION_TEMPLE_POINT=sakhiStationLocal(SAKHIGOPAL_GATE.x-3,SAKHIGOPAL_GATE.z)
export const SAKHI_STATION_HIGHWAY_POINT=sakhiStationLocal(sakhigopalAt(8).x,sakhigopalAt(8).z)
const waypoint=(x,z,y)=>({x,z,y})
// Directed user-visible guidance, preserving a continuous actual path.
// Every edge is tested against the same surfaces used by joystick walking.
const nodes=[],edges=[]
function add(q){nodes.push(q);edges.push([]);return nodes.length-1}
function link(a,b){const d=hypot(nodes[a],nodes[b]);edges[a].push([b,d]);edges[b].push([a,d])}
function path(list){let last=-1;for(const q of list){const i=add(q);if(last>=0)link(last,i);last=i}return last}
const bridgeEnds={}
const platformNodes={}
for(const s of [-1,1]){
 const list=[waypoint(s*8.7,-53,.92),waypoint(s*SAKHI_PLATFORM.rampX,-53,.92)]
 for(let z=-49;z<45;z+=4)list.push(waypoint(s*SAKHI_PLATFORM.rampX,z,rampHeight(z,.92)))
 list.push(waypoint(s*SAKHI_PLATFORM.rampX,45,SAKHI_BRIDGE_HEIGHT))
 const first=nodes.length,last=path(list);platformNodes[s]={base:first,top:last}
 const walkFirst=nodes.length;path(Array.from({length:24},(_,i)=>waypoint(s*8.7,-53+i*5,.92)));link(first,walkFirst)
 const outerTop=add(waypoint(s*SAKHI_BRIDGE.outerX,45,SAKHI_BRIDGE_HEIGHT));bridgeEnds[s]=outerTop;link(last,outerTop)
 const baseNodes=[waypoint(s*SAKHI_BRIDGE.outerX,41,rampHeight(41,.08))]
 for(let z=37;z>-53;z-=4)baseNodes.push(waypoint(s*SAKHI_BRIDGE.outerX,z,rampHeight(z,.08)))
 baseNodes.push(waypoint(s*SAKHI_BRIDGE.outerX,-53,.08),waypoint(s*36,-53,.08),waypoint(s*36,-48,.08))
 const baseFirst=nodes.length,baseLast=path(baseNodes);link(outerTop,baseFirst)
 const spur=SAKHI_STATION_SPURS.find(p=>p.side===s),firstSpur=nodes.length,spurEnd=path(spur.local.map(q=>waypoint(q.x,q.z,.08)));link(baseLast,firstSpur)
 const roadList=[]
 const end=s>0?SAKHIGOPAL_LENGTH:8,direction=s>0?1:-1
 for(let d=spur.join+direction*5;direction*(end-d)>0;d+=direction*5){const p=sakhigopalAt(d),q=sakhiStationLocal(p.x,p.z);roadList.push(waypoint(q.x,q.z,.08))}
 const final=sakhigopalAt(end),q=sakhiStationLocal(final.x,final.z);roadList.push(waypoint(q.x,q.z,.08))
 if(s>0){
  // The parking forecourt ends near the east gate; approach along the
  // clear central public walkway, then enter just inside the gate.
  const gate=sakhiStationLocal(SAKHIGOPAL_GATE.x+4,SAKHIGOPAL_GATE.z)
  const walk=sakhiStationLocal(SAKHIGOPAL_GATE.x+4,SAKHIGOPAL_PARK.z)
  roadList.push(waypoint(walk.x,walk.z,.08),waypoint(gate.x,gate.z,.08),waypoint(SAKHI_STATION_TEMPLE_POINT.x,SAKHI_STATION_TEMPLE_POINT.z,.08))
 }
 const roadFirst=nodes.length,roadEnd=path(roadList);link(spurEnd,roadFirst)
 platformNodes[s].destination=roadEnd
}
link(platformNodes[-1].top,platformNodes[1].top)
function accessible(a,b){const len=hypot(a,b),steps=Math.max(1,Math.ceil(len/.3));let y=a.y;for(let i=1;i<=steps;i++){const t=i/steps,nx=a.x+(b.x-a.x)*t,nz=a.z+(b.z-a.z)*t,ny=sakhiStationSurface(nx,nz,y,.24);if(ny===null)return false;y=ny}return Math.abs(y-b.y)<.28}
function routeBetween(a,b){
 const from=nodes.map((n,i)=>({i,d:hypot(a,n)+Math.abs(a.y-n.y)*2})).sort((a,b)=>a.d-b.d).slice(0,18).find(v=>accessible(a,nodes[v.i]))
 const to=nodes.map((n,i)=>({i,d:hypot(b,n)+Math.abs(b.y-n.y)*2})).sort((a,b)=>a.d-b.d).slice(0,18).find(v=>accessible(nodes[v.i],b))
 if(!from||!to)return null
 const prev=new Map(),distance=new Map([[from.i,0]]),pending=new Set([from.i])
 while(pending.size){let c=[...pending].reduce((a,b)=>distance.get(a)<distance.get(b)?a:b);pending.delete(c);if(c===to.i)break;for(const [n,d] of edges[c]){const value=distance.get(c)+d;if(value<(distance.get(n)??Infinity)){distance.set(n,value);prev.set(n,c);pending.add(n)}}}
 if(!distance.has(to.i))return null
 let route=[to.i];while(route.at(-1)!==from.i)route.push(prev.get(route.at(-1)))
 return [...route.reverse().map(i=>nodes[i]),b]
}
export function sakhiStationGuide(from,target,boarding){
 const dest=target==='temple'?{...SAKHI_STATION_TEMPLE_POINT,y:.08}:target==='highway'?{...SAKHI_STATION_HIGHWAY_POINT,y:.08}:target==='station'?boarding:null
 if(!dest)return null
 return routeBetween(from,dest)
}
export function sakhiVisitorInsideTemple(x,z){const p=sakhiStationWorld(x,z);return sakhigopalInside(p.x,p.z)}

export function sakhiDistrictFootWalkable(x,z,r=.25){const p=sakhiStationLocal(x,z);return sakhiStationSurface(p.x,p.z,.08,r)!==null}
