import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirportShuttle,createShuttleState,stepShuttle,shuttleBlocks,SHUTTLE_PICKUP,SHUTTLE_DROPOFF} from '../src/three-world/puriPassengerFlight.js'
import {AIRPORT_Y} from '../src/three-world/airportLayout.js'
const scene=new THREE.Group(),bus=makeAirportShuttle(scene)
const s=createShuttleState();bus.update(s)
assert.deepEqual(bus.anchor.position.toArray(),[.4,.9,-.4])
const box=new THREE.Box3().setFromObject(bus.root)
assert(box.min.y>=AIRPORT_Y-.001&&box.max.y<AIRPORT_Y+3.02)
assert(box.max.x-box.min.x<2.60&&box.max.z-box.min.z<6.55,'preserves apron coach service lane envelope')
const ray=new THREE.Raycaster(),localOrigin=(x,y,z)=>bus.root.localToWorld(new THREE.Vector3(x,y,z)),localDir=x=>new THREE.Vector3(x,0,0).applyQuaternion(bus.root.quaternion)
function hits(x,y,z,mesh){ray.set(localOrigin(x,y,z),localDir(-Math.sign(x)));return ray.intersectObject(mesh,true).filter(v=>v.distance<1.30)}
for(const side of [-1,1]){
 assert(!hits(side*2,1.9,0,bus.root).length,'true open door on both sides')
 assert(hits(side*2,.405,2.035,bus.root).some(v=>v.object.name==='Round black rubber tire'),'actual exposed tire in wheel opening')
}
assert(!shuttleBlocks(s,...SHUTTLE_PICKUP),'pickup position outside coach')
s.phase='driving';s.elapsed=0;bus.update(s)
for(const side of [-1,1])assert(hits(side*2,1.9,0,bus.root).some(v=>v.object.name==='Full-height door safety glazing'||v.object.name==='Door aluminum vertical frame'),'closed glazed doors while moving')
const leftWheel=bus.wheels[0];const old=leftWheel.rotation.y
for(let i=0;i<220;i++){stepShuttle(s,.1);bus.update(s)}
assert.equal(s.phase,'arrived');assert(leftWheel.rotation.y!==old,'rolling tires during shuttle trip')
assert(!shuttleBlocks(s,...SHUTTLE_DROPOFF),'drop-off remains physically accessible')
for(const side of [-1,1])assert(!hits(side*2,1.9,0,bus.root).length,'doors open on first arrival update')
let calls=0,triangles=0;bus.root.traverse(o=>{if(o.isMesh){calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
assert(calls<100&&triangles<30000,'bounded detail geometry');
console.log('Premium airport transfer coach: genuine apertures, rolling wheels, cabin, door poses, seat anchor and continuous service route PASS',{calls,triangles})
