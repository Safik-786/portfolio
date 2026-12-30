import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_BUS_STOPS,bbsBusRoute,bbsBusBayForHeading,bbsBusVehiclePose,bbsBusDispatchPose,bbsTransitWalkable} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {createBbsCityTransit,makeBbsBusTimetable,bbsServiceBusAt,BBS_BUS_FLOOR,BBS_BUS_UPPER} from '../src/three-world/regional/bbsCityTransit.js'
import {ESPLANADE_WALK} from '../src/three-world/regional/rasulgarhVisit.js'
import {SQUARE_METRO_WALK} from '../src/three-world/regional/rasulgarhMetro.js'
import {BBI_PUBLIC_LOBBIES} from '../src/three-world/regional/bbiAirportVisit.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
for(const s of BBS_BUS_STOPS)for(const b of s.bays){
 assert(openRoadClearance(b.shelter.x,b.shelter.z,0)<0,'shelter outside road '+s.id)
 assert(openRoadClearance(b.waiting.x,b.waiting.z,0)<0,'waiting point outside road '+s.id)
 assert(bbsTransitWalkable(b.waiting.x,b.waiting.z),'physical pedestrian pavement')
 assert(Math.abs(dist(b.center,b.centerline)-6.95)<.01)
 // The parked bus shell, shelter furniture and continuous curb must not
 // obstruct the separate visitor rental-parking driveway or apron.
 for(const [x0,x1,z0,z1] of [[-1.9,1.9,-7.4,7.4],[-6.1,-3.7,-5.2,5.2],[-2.25,-2.05,-12,12]])
  for(let z=z0;z<=z1;z+=.7)for(let x=x0;x<=x1;x+=.4){
   const q={x:b.center.x+Math.cos(b.heading)*x+Math.sin(b.heading)*z,z:b.center.z-Math.sin(b.heading)*x+Math.cos(b.heading)*z}
   assert(!fleetReserved(q.x,q.z,.2),'bus geometry clear of rental driveway '+s.id)
  }

}
const route=bbsBusRoute('bhubaneswar-station','nandankanan'),bay=bbsBusBayForHeading(route.from,route.at(0).heading),pickup=bay.waiting
assert(dist(bbsBusVehiclePose(route,0),bay.center)<.001)
for(const stop of route.stops){const p=bbsBusVehiclePose(route,stop.distance),b=bbsBusBayForHeading(stop.id,route.at(stop.distance).heading);assert(dist(p,b.center)<.001)}
for(const l of makeBbsBusTimetable()){assert.equal(l.period%60,0);for(const p of l.trips)assert(bbsServiceBusAt(l,p.t1+1).doors)}
const entering=bbsBusDispatchPose(route,0),aligned=bbsBusDispatchPose(route,1);assert(entering.approachLength>1);assert(dist(entering,aligned)>5);assert(dist(aligned,bay.center)<.001)
const scene=new THREE.Group(),t=createBbsCityTransit(scene)
// Existing terminal access paths must remain clear at their full walkable
// width, not merely at one sampled centerline or after disabling collisions.
for(const l of [...BBI_PUBLIC_LOBBIES,{id:'Esplanade mall',path:ESPLANADE_WALK},{id:'Rasulgarh square metro',path:SQUARE_METRO_WALK}])for(let i=1;i<l.path.length;i++){
 const a=l.path[i-1],b=l.path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.25)
 for(let k=0;k<=n;k++)for(const side of [-2.8,0,2.8]){
  const x=a.x+dx*k/n-dz/len*side,z=a.z+dz*k/n+dx/len*side
  assert(!t.blocksFoot(x,z,.25),l.id+' visitor access preserved')
 }
}

const o={x:pickup.x,z:pickup.z};t.update(.15,o,pickup)
assert(t.buy('bus','nandankanan',pickup));assert(t.scan(pickup))
const coachBefore=scene.getObjectByName('Odisha heritage electric double-decker')
for(let i=0;i<400&&t.status(pickup).departureSeconds>5;i++)t.update(.15,o,pickup)
assert(coachBefore.visible,'scheduled arriving coach visible before dispatch')
const arriving=coachBefore.position.clone();assert(!t.status(pickup).canBoard,'cannot board while arriving')
for(let i=0;i<400&&!t.status(pickup).canBoard;i++)t.update(.15,o,pickup)
assert(t.status(pickup).canBoard,'same coach becomes boardable')
assert(coachBefore.visible&&coachBefore.position.distanceTo(arriving)>1,'same arriving coach moves into bay')
assert(dist({x:coachBefore.position.x+o.x,z:coachBefore.position.z+o.z},bay.center)<.01)
const visible=[];scene.traverse(o=>{if(o.name.startsWith('Autonomous Mo Bus service ')&&o.visible)visible.push(o)})
assert(visible.every(v=>v.position.distanceTo(coachBefore.position)>17),'no duplicated bus beside dispatch')

assert(t.blocksFoot(bay.center.x,bay.center.z,.25),'reserved bus physical shell blocks outside player')
assert(!t.blocksFoot(pickup.x,pickup.z,.25),'curb waiting area clear')
const coach=scene.getObjectByName('Odisha heritage electric double-decker');assert(coach?.visible)
const meshes=[];coach.traverse(m=>{if(m.isInstancedMesh)meshes.push(m)})
assert(meshes.length>=15&&meshes.length<45,'bounded batched coach materials and geometry')
assert(meshes.some(m=>m.name.includes('Solid lower deck'))&&meshes.some(m=>m.name.includes('Solid upper deck'))&&meshes.some(m=>m.name.includes('Solid stair tread')))
assert.equal(coach.children.filter(m=>m.name==='Sliding glazed passenger entry door').length,2)
assert.equal(coach.children.filter(m=>m.name==='Rolling wheel').length,4)
assert(t.board(pickup));assert(dist(t.pose,pickup)<.01)
const step=(dz=0,dx=0)=>{const h=t.pose?.heading??0;return t.update(.15,o,pickup,{x:Math.sin(h)*dz+Math.cos(h)*dx,z:Math.cos(h)*dz-Math.sin(h)*dx})}
for(let i=0;i<24;i++)step()
assert.equal(t.status(pickup).phase,'moving')
// Walk to the rear lower deck, then step onto actual staircase.
for(let i=0;i<21;i++)step(-1)
for(let i=0;i<3;i++)step(0,1)
for(let i=0;i<9;i++)step(-1)
for(let i=0;i<3;i++)step(0,-1)
for(let i=0;i<3;i++)step(1)
assert.equal(t.status(pickup).deck,'stairs')
let reached=false
for(let i=0;i<15000;i++){step();if(t.status(pickup).phase==='stop'){reached=true;break}}
assert(reached,'intermediate mapped stop reached')
for(let i=0;i<60;i++)step()
assert.equal(t.status(pickup).phase,'stop');assert.equal(t.status(pickup).speed,0);assert(t.status(pickup).hold,'dwell held on staircase')
for(let i=0;i<24&&t.status(pickup).deck==='stairs';i++)step(1)
assert.equal(t.status(pickup).deck,1)
for(let i=0;i<12;i++)step()
assert.equal(t.status(pickup).phase,'moving','door closure and departure after safe staircase clearance')
t.release()
console.log('PASS: 15 curbside public stops, periodic bus lines, reserved coach collision, actual articulated geometry, no boarding teleport, safe staircase dwell and departure')
