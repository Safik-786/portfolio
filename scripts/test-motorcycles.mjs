import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {makePlayer} from '../src/three-world/player.js'
import {sampleRideTargets} from '../src/three-world/rideTargetCache.js'
import {canDrive,stepCar,carContains,carApproach,nearestCar,findCarExit,resetCar} from '../src/three-world/roadLayout.js'
import {driveProfile} from '../src/three-world/drivetrain.js'
import {motorcycleMix} from '../src/three-world/carAudio.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group())
assert.equal(drive.cars.length,5,'legacy five cars unchanged')
assert.equal(drive.motorcycles.length,3);assert.equal(drive.vehicles.length,8)
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const load=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
const p=makePlayer(),vec=()=>new THREE.Vector3(),wp=o=>o.getWorldPosition(vec())
const profileSpeeds=[]
try{
 for(const bike of drive.motorcycles){
  assert.ok(canDrive(bike.x,bike.z,bike.heading,drive.vehicles,bike),'parking footprint clear')
  const approach=carApproach(bike,1)
  assert.equal(nearestCar(drive.vehicles,...approach),bike)
  assert.ok(findCarExit(bike,(x,z,r)=>!drive.vehicles.some(c=>carContains(c,x,z,r))))
  const original={...bike.home};Object.assign(bike,{x:0,z:60,heading:Math.PI/2,speed:0,steer:0,occupied:true})
  for(let i=0;i<120;i++)stepCar(bike,1,0,1/60,drive.vehicles,false)
  assert.ok(bike.speed>4);profileSpeeds.push(bike.speed)
  assert.ok(canDrive(bike.x,bike.z,bike.heading,drive.vehicles,bike))
  bike.steer=.6;drive.update();bike.rig.updateMatrixWorld(true)
  assert.ok(Math.abs(bike.body.rotation.z)>.05,'bike leans into steering')
  assert.ok(Math.abs(bike.steering.rotation.y)>.03,'actual fork/bar steer')
  assert.ok(bike.wheels.every(w=>Math.abs(w.spin.rotation.x)>.1),'both wheels roll')
  const target=sampleRideTargets(bike.grips,bike.feet,undefined,{bike})
  p.root.position.copy(wp(bike.riderAnchor));bike.body.getWorldQuaternion(p.root.quaternion)
  for(let i=0;i<20;i++)p.update(1/60,0,false,true,target)
  p.root.updateMatrixWorld(true)
  const hips=p.root.getObjectByName('Hips')
  assert.ok(wp(hips).distanceTo(wp(bike.pelvisAnchor))<.015,'hips physically aligned to saddle')
  for(const [i,side] of ['Left','Right'].entries()){
   const hand=p.root.getObjectByName(side+'Hand'),foot=p.root.getObjectByName(side+'Foot')
   assert.ok(wp(hand).distanceTo(wp(bike.grips[i]))<.16,'hands hold actual rubber grip')
   assert.ok(wp(foot).distanceTo(wp(bike.feet[i]))<.19,'foot sits over actual footpeg')
  }
  for(let i=0;i<180;i++)stepCar(bike,-1,0,1/60,drive.vehicles)
  assert.ok(Math.abs(bike.speed)<.01,'bike brake does not create a reverse gear')
  assert.ok(driveProfile(bike.index).redline>5000)
  bike.occupied=false;resetCar(bike);assert.deepEqual(bike.home,original)
  console.log('PASS',bike.label,'parking, mount, wheels / steering / lean, saddle / grips / pegs, brake, reset')
 }
 assert.ok(profileSpeeds[0]>profileSpeeds[2]&&profileSpeeds[2]>profileSpeeds[1],'three distinct acceleration profiles')
 assert.notDeepEqual(motorcycleMix(5,5500,.8),motorcycleMix(6,5500,.8));assert.notDeepEqual(motorcycleMix(5,5500,.8),motorcycleMix(7,5500,.8))
}finally{GLTFLoader.prototype.load=load}

// Rideable motorcycles use the same regional-road entry and grade-aware rig as cars.
const {createRegionalDrive}=await import('../src/three-world/regional/regionalDriving.js')
const {PURI_HIGHWAY_GATE:G}=await import('../src/three-world/regional/regionalGateway.js')
const {highwayAt}=await import('../src/three-world/regional/regionalRoute.js')
const scene=new THREE.Group(),fleet=makeCoastalDrive(scene),bike=fleet.motorcycles[0]
Object.assign(bike,{x:G.x-4.7,z:G.z,heading:Math.PI,speed:0,occupied:true});fleet.update()
const region=createRegionalDrive(scene,bike,{freeDrive:true})
const begin=region.mapPosition();for(let i=0;i<90;i++)region.update({throttle:1},.05)
const end=region.mapPosition();assert(Math.hypot(begin.x-end.x,begin.z-end.z)>10,'bike rides onto NH316')
assert(bike.wheels.every(w=>Math.abs(w.spin.rotation.x)>.1),'regional wheels spin')
for(let i=0;i<80;i++)region.update({brake:1},.05)
assert(Math.abs(bike.speed)<.15,'regional braking stops without reverse');assert(region.enterFoot(),'can safely dismount on regional road')
region.release()
console.log('PASS motorcycle regional highway entry, moving wheels, braking and dismount')
