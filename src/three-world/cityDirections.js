import {TEMPLE_DROP_OFF} from './templeSiteLayout.js'
import {roadClearance,canDrive} from './roadLayout.js'
import {PathHeap} from './pathHeap.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import {LANDMARK_ROAD_DESTINATIONS} from './landmarkRoads.js'
export const ROAD_DESTINATIONS=[
 {id:'nh316',name:'NH316 Bhubaneswar Gateway',x:PURI_HIGHWAY_GATE.x,z:PURI_HIGHWAY_GATE.z,regionalId:'bhubaneswar',subtitle:'Drive north through the highway entrance'},
 {id:'temple',name:'Jagannath Heritage Temple',...TEMPLE_DROP_OFF,subtitle:'Central heritage precinct · south gate drop-off'},
 {id:'tower',name:'Saffix Tower',x:14,z:60,subtitle:'Tower beach road'},
 {id:'beach',name:'Puri Golden Beach',x:250,z:60,subtitle:'Beach promenade drop-off'},
 {id:'fuel',name:'Coastal Energy Gas Station',x:47.5,z:-238,subtitle:'Fuel station apron'},
 {id:'garage',name:'Supercar Garage',x:34,z:48,subtitle:'Car park'},...LANDMARK_ROAD_DESTINATIONS
]
const STEP=4,cache=new Map(),key=(x,z)=>x+','+z
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function safe(x,z){const k=key(x,z);if(!cache.has(k))cache.set(k,roadClearance(x*STEP,z*STEP)>=2.75);return cache.get(k)}
function gridNear(p,max=80){
 const x=Math.round(p.x/STEP),z=Math.round(p.z/STEP),r=Math.ceil(max/STEP)
 let best=null,d=Infinity
 for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
  const n={x:x+i,z:z+j},v=Math.hypot(n.x*STEP-p.x,n.z*STEP-p.z)
  if(v<d&&v<=max&&safe(n.x,n.z)){best=n;d=v}
 }
 return best
}
const segment=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.7)),h=Math.atan2(dx,dz);for(let i=0;i<=n;i++){const x=a.x+dx*i/n,z=a.z+dz*i/n;if(roadClearance(x,z)<2.4||!canDrive(x,z,h))return false};return true}
export function planDrivingRoute(origin,destination){
 if(!origin||!destination||!Number.isFinite(origin.x)||!Number.isFinite(origin.z))return null
 const start=gridNear(origin),end=gridNear(destination,20);if(!start||!end)return null
 const from=key(start.x,start.z),to=key(end.x,end.z),best=new Map([[from,0]]),parents=new Map(),open=new PathHeap();open.push({...start,k:from,cost:0,f:dist(start,end)})
 let found=false
 for(let count=0;open.length&&count<30000;count++){
  const p=open.pop();if(p.cost>best.get(p.k))continue
  if(p.k===to){found=true;break}
  for(const dx of [-1,0,1])for(const dz of [-1,0,1]){
   if(!dx&&!dz)continue
   const x=p.x+dx,z=p.z+dz,k=key(x,z),cost=p.cost+Math.hypot(dx,dz)
   if(Math.abs(x*STEP)>1050||z*STEP<Math.min(-1100,PURI_HIGHWAY_GATE.z-12)||z*STEP>140||cost>=(best.get(k)??Infinity)||!safe(x,z)||!segment({x:p.x*STEP,z:p.z*STEP},{x:x*STEP,z:z*STEP}))continue
   best.set(k,cost);parents.set(k,p.k);open.push({x,z,k,cost,f:cost+Math.hypot(x-end.x,z-end.z)})
  }
 }
 if(!found)return null
 const raw=[];for(let k=to;k;k=parents.get(k)){const [x,z]=k.split(',').map(Number);raw.push({x:x*STEP,z:z*STEP});if(k===from)break}raw.reverse()
 const simplified=[raw[0]]
 for(let i=1;i<raw.length-1;i++){const a=raw[i-1],b=raw[i],c=raw[i+1];if((b.x-a.x)*(c.z-b.z)!==(b.z-a.z)*(c.x-b.x))simplified.push(b)}
 if(raw.length>1)simplified.push(raw.at(-1))
 // Recheck long simplified spans continuously (road edges are not linear).
 if(simplified.slice(1).some((p,i)=>!segment(simplified[i],p)))simplified.splice(0,simplified.length,...raw)
 if(segment(origin,simplified[0]))simplified.unshift({x:origin.x,z:origin.z})
 if(segment(simplified.at(-1),destination))simplified.push({x:destination.x,z:destination.z})
 const length=simplified.slice(1).reduce((n,p,i)=>n+dist(p,simplified[i]),0)
 return {destination,points:simplified,length}
}
export const routeSvgPath=route=>route?.points?.map((p,i)=>(i?'L':'M')+p.x+' '+p.z).join(' ')??''
export function distanceToRoute(p,route){
 let best=Infinity;for(let i=1;i<(route?.points?.length??0);i++){const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(.001,dx*dx+dz*dz)));best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz))}return best
}

// Reuse an existing route as the player progresses along it, instead of
// recomputing A* and collision sweeps at every few metres of movement.
export function followDrivingRoute(origin,route){
 if(!route?.points?.length)return null
 let best=Infinity,index=0,point=route.points[0]
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((origin.x-a.x)*dx+(origin.z-a.z)*dz)/Math.max(.001,dx*dx+dz*dz))),q={x:a.x+t*dx,z:a.z+t*dz},d=dist(origin,q)
  if(d<best){best=d;index=i;point=q}
 }
 // An actual off-route turn triggers a fresh road route.
 if(best>14)return null
 const points=[point,...route.points.slice(index)],length=points.slice(1).reduce((n,p,i)=>n+dist(p,points[i]),0)
 return {...route,points,length}
}
