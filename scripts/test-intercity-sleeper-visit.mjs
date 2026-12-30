import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {trainFurniture,trainAisleCenter,trainWalkable,INTERCITY_FLOOR} from '../src/three-world/intercity/intercityTrainLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};scene.add(avatar.root)
let ui={},ride=null
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onIntercityBoard:(type,local)=>{ride=createRegionalRailRide(scene,{type,local,keepVisible:[avatar.root]});return true},walkTo(end){assert(t.walkable(...end),'station and doorway reachable');player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
assert(t.teleportTo('landmark:central'));t.goIntercityTickets();t.buyIntercityTicket('blue');t.goIntercityPlatform();assert(ui.intercityNearGate&&!ui.intercityGatePaid);assert(t.scanIntercityTicket());for(let k=0;k<12;k++){t.step(.05,{throttle:0,brake:0,steer:0},50+k);t.afterWalk()}assert(ui.intercityGatePaid);t.goIntercityPlatform();for(let k=0;k<30;k++){t.step(.05,{throttle:0,brake:0,steer:0},75+k);t.afterWalk()}assert(ui.intercityNearTrain)
t.intercityBoard();for(let k=0;k<30&&!ride;k++){t.step(.05,{},150+k);t.afterWalk()}assert(ride&&ride.status().intercityType==='blue')
const j=ride.journey,item=trainFurniture('blue').find(s=>s.car===2&&s.number===48&&s.kind==='sleep')
for(let i=0;i<100&&Math.abs(j.state.local.x-trainAisleCenter('blue',j.state.local.z))>.035;i++)j.move(Math.sign(trainAisleCenter('blue',j.state.local.z)-j.state.local.x)*.03,0)
for(let i=0;i<500&&Math.abs(j.state.local.z-item.approach.z)>.06;i++)j.move(0,Math.sign(item.approach.z-j.state.local.z)*.12)
assert(Math.abs(j.state.local.z-item.approach.z)<.1,'walk physically to last bay of the boarding coach')
assert(ride.status().intercityFurnitureOptions.some(o=>o.id===item.id))
assert(ride.sleep(item.id));assert.equal(ride.status().intercitySeatNumber,48);assert(ride.status().intercitySleeping)
assert(ride.getPosition().y>INTERCITY_FLOOR+1.5,'side upper berth elevated')
for(const pitch of [-.65,0,.65])for(const orbit of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const view=ride.passengerCamera(orbit,pitch);assert(view.position.toArray().every(Number.isFinite)&&view.target.toArray().every(Number.isFinite))}
assert(ride.seat());assert(trainWalkable('blue',j.state.local.x,j.state.local.z))
ride.start();for(let i=0;i<2000&&!j.state.finished;i++)j.update(.15);assert(j.state.finished)
ride.update(.02);assert(ride.requestExit());for(let i=0;i<250&&!ride.foot;i++)ride.update(.1)
assert.equal(ride.foot?.code,'BBS','blue sleeper passenger can walk off actual platform')
ride.release();t.release();console.log('PASS: actual Blue Sleeper ticket, doorway entry, walk to berth 48, select upper berth, rotate camera, stand, journey, and physical BBS exit')
