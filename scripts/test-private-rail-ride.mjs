import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {extendedRailPose} from '../src/three-world/intercity/intercityJourney.js'
import {INTERCITY_CAR_OFFSETS} from '../src/three-world/intercity/intercityTrainLayout.js'
import {PRIVATE_RAIL_TRACK} from '../src/three-world/intercity/privateRailDrive.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const publicBlue=makeIntercityTrain('blue'),privateBlue=makeIntercityTrain('blue',{driverCab:true})
assert.equal(publicBlue.driverCab,null)
assert.equal(publicBlue.cockpit,null);assert(privateBlue.cockpit);assert(privateBlue.driverCab)
assert.deepEqual(publicBlue.furniture,privateBlue.furniture)
for(let i=0;i<4;i++){
 assert.deepEqual(publicBlue.cars[i].userData,privateBlue.cars[i].userData)
 assert.equal(publicBlue.cars[i].children.length,privateBlue.cars[i].children.length)
}
privateBlue.root.updateMatrixWorld(true)
const {car,x,y,z}=privateBlue.driverCab,cab=privateBlue.cars[car]
const eye=cab.localToWorld(new THREE.Vector3(x,y,z)),ray=new THREE.Raycaster(eye,new THREE.Vector3(0,0,1),0,12)
const hits=ray.intersectObject(cab,true)
assert(hits.length>0,'windshield real geometry')
assert(hits[0].object.material.transparent,'first view out of the cab is unobstructed glazing, not locomotive shell')
assert(hits[0].distance>1 && hits[0].distance<3)
assert(privateBlue.cars[car].getObjectByName('Locomotive control desk'))
assert(privateBlue.cockpit.root.getObjectByName('Live circular speedometer'));assert(privateBlue.cockpit.root.getObjectByName('Live traction and braking readout'));const dash=privateBlue.cockpit;const zero=dash.needle.rotation.z;dash.update({physicalSpeed:25,throttle:1,braking:false},200);assert(dash.needle.rotation.z<zero);assert(dash.power.rotation.x<-.45);assert.equal(dash.brake.rotation.x,0);dash.update({physicalSpeed:20,throttle:0,braking:true},300);assert.equal(dash.power.rotation.x,0);assert(dash.brake.rotation.x>.45);dash.update({physicalSpeed:0,throttle:0,braking:false},500)
publicBlue.release();privateBlue.release()
// Confirm actual terminal geometry: the boarding clone at Platform 3
// (yard track z=-69) and the first private rail pose share one alignment.
for(const d of [0,REGIONAL_RAIL_LENGTH]){
 const center=extendedRailPose(d,1),p=extendedRailPose(d,PRIVATE_RAIL_TRACK)
 assert(Math.abs((p.x-center.x-center.nx*57)*center.nx+(p.z-center.z-center.nz*57)*center.nz+69)<1e-7)
}
const scene=new THREE.Group(),existing=new THREE.Group();scene.add(existing)
const ride=createPrivateRailRide(scene)
assert.equal(existing.visible,false)
assert.equal(ride.status().zone,'intercityDriver')
assert.equal(ride.status().privateRailTrack,3)
assert(ride.canExit())
const view0=ride.cameraView(0,.22),controlRay=new THREE.Raycaster();ride.root.updateMatrixWorld(true);for(const kind of ['power','brake']){const target=ride.train.cockpit.root.getObjectByName(kind+' handle').getWorldPosition(new THREE.Vector3());controlRay.set(view0.position,target.clone().sub(view0.position).normalize());assert.equal(ride.controlAt(controlRay),kind,'visible 3D handle ray-picks actual control')}
for(let i=0;i<20;i++)ride.update(.1,{throttle:1})
assert(ride.drive.state.distance>0);assert(ride.train.cockpit.power.rotation.x<0);assert(ride.train.cockpit.needle.rotation.z<zero);ride.update(.1,{throttle:1,brake:1});assert(ride.train.cockpit.brake.rotation.x>.45&&ride.train.cockpit.power.rotation.x===0)
const distance=ride.drive.state.distance
for(let i=0;i<5;i++){
 const p=ride.train.cars[i].getWorldPosition(new THREE.Vector3()),expected=extendedRailPose(distance+INTERCITY_CAR_OFFSETS[i],PRIVATE_RAIL_TRACK,1)
 const center=extendedRailPose(distance,PRIVATE_RAIL_TRACK,1),root=ride.train.root.position
 assert(Math.abs(p.x-(expected.x-center.x+root.x))<1e-6)
 assert(Math.abs(p.z-(expected.z-center.z+root.z))<1e-6)
}
for(const pitch of [-.6,0,.6])for(const orbit of [0,Math.PI/2,Math.PI,Math.PI*1.5])for(const exterior of [false,true]){
 const v=ride.cameraView(orbit,pitch,exterior)
 assert(v.position.toArray().every(Number.isFinite)&&v.target.toArray().every(Number.isFinite));assert(v.position.distanceTo(v.target)>0)
}
ride.drive.state.distance=REGIONAL_RAIL_LENGTH;ride.drive.state.phase='arrived';ride.drive.state.station='BBS';ride.drive.state.speed=0;ride.drive.state.physicalSpeed=0
assert(ride.turnAround());assert.equal(ride.drive.state.direction,-1)
assert(ride.status().intercityDestination==='PURI')
assert(ride.cameraView(0,0).position.toArray().every(Number.isFinite))
ride.release();assert.equal(existing.visible,true);assert(!scene.children.includes(ride.root))
console.log('PASS exact cloned numbered coaches, real clear cab windshield and control desk, driver pose on track 3, flexible camera, reversal and scene release')
