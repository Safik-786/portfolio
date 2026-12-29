import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {canDrive,roadClearance} from '../src/three-world/roadLayout.js'
import {ROAD_DESTINATIONS,planDrivingRoute} from '../src/three-world/cityDirections.js'
import {PURI_HIGHWAY_GATE,PURI_HIGHWAY_JUNCTION,atPuriHighwayGate} from '../src/three-world/regional/regionalGateway.js'
import {makeRegionalDriver,stepRegionalDriver,createRegionalDrive,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
import {highwayElevation} from '../src/three-world/regional/highwayFlyovers.js'
import {HIGHWAY_LENGTH} from '../src/three-world/regional/regionalRoute.js'
assert(atPuriHighwayGate(PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z,Math.PI));assert(!atPuriHighwayGate(PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z,0));assert(!atPuriHighwayGate(PURI_HIGHWAY_GATE.x+9,PURI_HIGHWAY_GATE.z,Math.PI))
for(let z=PURI_HIGHWAY_JUNCTION.z;z>=PURI_HIGHWAY_GATE.z;z-=1)assert(canDrive(PURI_HIGHWAY_GATE.x-2,z,Math.PI),'drivable city-to-highway gateway '+z)
const gate=ROAD_DESTINATIONS.find(d=>d.id==='nh316'),route=planDrivingRoute({x:0,z:-32},gate)
assert(route&&route.points.length>2&&Math.hypot(route.points.at(-1).x-gate.x,route.points.at(-1).z-gate.z)<1)
assert(roadClearance(PURI_HIGHWAY_GATE.returnX,PURI_HIGHWAY_GATE.returnZ)>2)
const s=makeRegionalDriver(6)
for(let i=0;i<30000&&!s.arrived;i++){stepRegionalDriver(s,{throttle:1,steer:Math.sin(i*.005)},.1);assert(s.lateral>=-7.15&&s.lateral<=-2.55);assert(Number.isFinite(regionalDriverPose(s).heading))}
assert(s.arrived&&s.speed===0&&Math.abs(s.distance-HIGHWAY_LENGTH)<.01,'full compressed highway drive reaches regional endpoint')
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),drive=makeCoastalDrive(scene),car=drive.cars[0],originalParent=car.rig.parent,avatar=new THREE.Group()
scene.add(avatar)
const otherScene=new THREE.Group();scene.add(otherScene)
for(let z=PURI_HIGHWAY_JUNCTION.z;z>=PURI_HIGHWAY_GATE.z;z-=1)assert(!drive.guardrails.contains(PURI_HIGHWAY_GATE.x-2,z,.8),'open gateway guardrail path '+z)
car.x=PURI_HIGHWAY_GATE.x;car.z=PURI_HIGHWAY_GATE.z;car.heading=Math.PI;car.speed=8;drive.update()
const reg=createRegionalDrive(scene,car,{keepVisible:[avatar]})
assert.equal(car.rig.parent,reg.root);assert(!drive.group.visible&&!otherScene.visible);assert(avatar.visible)
for(let i=0;i<1500;i++)reg.update({throttle:1,steer:i%400<200?1:-1},.1)
assert(reg.driver.distance>1000);assert(Math.abs(car.x)<400&&Math.abs(car.z)<400);assert.equal(car.rig.position.y,.045+highwayElevation(reg.driver.distance))
reg.update({brake:1},.1);assert(car.braking);reg.release()
assert.equal(car.rig.parent,originalParent);assert(drive.group.visible&&otherScene.visible);assert(!scene.children.includes(reg.root))
assert.equal(car.x,PURI_HIGHWAY_GATE.returnX);assert.equal(car.z,PURI_HIGHWAY_GATE.returnZ);assert.equal(car.speed,0)
drive.update()
assert(canDrive(car.x,car.z,car.heading,drive.cars,car))
console.log('Puri gateway: connected city route, exact selected car, full compressed highway drive, bounded origin, reversible return and cleanup PASS')
