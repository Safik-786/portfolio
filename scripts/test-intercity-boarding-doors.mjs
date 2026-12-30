import assert from 'node:assert/strict'
import * as THREE from 'three'
import {test} from 'node:test'
import {createTransportController} from '../src/three-world/transportController.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {createRailBoarding,stepRailBoarding,railDoorPassage,railDoorCrossed,railDoorLocalAvatar,puriTrainDoors,nearRailConsist,railDoorNear,privateCabTrainZ} from '../src/three-world/intercity/intercityBoarding.js'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {railwayYardLocal} from '../src/three-world/districtLayout.js'
import {INTERCITY_BRIDGE,INTERCITY_PLATFORM_HEIGHT,platformAt} from '../src/three-world/intercity/intercityStationLayout.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
test('pure door selection opens only intended real doorway, never opens while moving or without fare, retains leaf across threshold',()=>{
 const state=createRailBoarding(),doors=puriTrainDoors('blue'),d=doors[2],point={...d.approach,y:.92}
 const step=(authorized=true,stopped=true,p=point)=>stepRailBoarding(state,.05,{doors,point:p,authorized,stopped})
 for(let i=0;i<30;i++)step(false)
 assert.equal(state.amount,0);assert(!railDoorPassage(state,d.inside.x,d.inside.z))
 for(let i=0;i<15;i++)step(true,false)
 assert.equal(state.amount,0)
 for(let i=0;i<15;i++)step()
 assert.equal(state.door.trainZ,d.trainZ);assert.equal(state.amount,1)
 assert(railDoorPassage(state,d.inside.x,d.inside.z));assert(!railDoorPassage(state,d.inside.x+1.2,d.inside.z))
 assert(!railDoorPassage(state,d.inside.x,d.inside.z,.25,true,false))
 const crossed={...d.inside,y:.92};step(true,true,crossed);assert(railDoorCrossed(state,crossed));assert.equal(railDoorLocalAvatar(state,crossed).z,d.trainZ)
 const far={x:d.x+12,z:d.approach.z,y:.92};for(let i=0;i<18;i++)step(true,true,far);assert(!state.door||state.door.trainZ!==d.trainZ)
 const cab=puriTrainDoors('private')[0];assert.equal(cab.x,51.9);assert.equal(privateCabTrainZ,51.9);assert(nearRailConsist([cab],{x:0,z:-63,y:.92}));assert(!railDoorNear(cab,{x:0,z:-63,y:.92}));assert(railDoorNear(cab,{...cab.approach,y:.92}))
})
test('actual train geometry opens one passenger doorway (two moving leaves); opposite leaf and all other doors remain closed',()=>{
 const model=makeIntercityTrain('blue'),doors=puriTrainDoors('blue'),d=doors[2]
 assert(model.setPassengerDoor,'dedicated per-door geometry API')
 model.setDoors(0);model.setPassengerDoor(1,d.side,d.trainZ)
 assert.equal(model.passengerDoorAmount(d.side,d.trainZ),1)
 for(const other of doors)if(other.trainZ!==d.trainZ)assert.equal(model.passengerDoorAmount(other.side,other.trainZ),0)
 assert.equal(model.passengerDoorAmount(-d.side,d.trainZ),0);model.release()
})
function stationHarness(type){
 const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};scene.add(avatar.root)
 let ui={},boarded=null,validated=0,highest=-Infinity,time=0
 const move=(end)=>{
  const start=[player.x,player.z],path=findGroundRoute(start,end,(x,z)=>t.walkable(x,z,.25),.65)
  assert(path.length,'valid actual station route to '+JSON.stringify(railwayYardLocal(...end)))
  for(const q of path){
   const dx=q[0]-player.x,dz=q[1]-player.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08))
   for(let i=0;i<n;i++){
    const x=player.x+dx/n,z=player.z+dz/n
    assert(t.walkableRailMovement(x,z,.25),'supported real station movement '+JSON.stringify(railwayYardLocal(x,z))+' previousY '+player.y)
    player.set(x,t.onFootHeight(x,z),z);validated++;highest=Math.max(highest,player.y)
   }
  }
  return true
 }
 const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onIntercityBoard:(type,local)=>{boarded={type,local};return true},walkTo:move})
 assert(t.teleportTo('landmark:central'))
 const step=(count=20)=>{for(let i=0;i<count&&!boarded;i++){time+=60;t.step(.06,{},time);t.afterWalk()}}
 const point=()=>railwayYardLocal(player.x,player.z)
 const world=(x,z)=>{const local=point();return [player.x+local.x-x,player.z+local.z-z]}
 t.goIntercityTickets();t.buyIntercityTicket(type);t.goIntercityGate();assert(t.scanIntercityTicket());step();assert(ui.intercityGatePaid)
 return {t,player,scene,step,move,point,world,get ui(){return ui},get boarded(){return boarded},get validated(){return validated},get highest(){return highest}}
}
test('Puri private platform full physical stair/bridge/underpass approach, no drive button at ordinary coaches; exact engine boarding',()=>{
 const h=stationHarness('private'),{t}=h
 t.goIntercityPlatform();h.step(30)
 assert(h.ui.intercityNearEngine&&h.ui.intercityNearTrain&&h.ui.intercityNearConsist)
 assert(Math.abs(h.point().x-51.9)<.3);assert(Math.abs(h.point().z+65.7)<.3)
 assert(h.highest>6&&h.validated>1500,'real bridge climb and long station walk verified')
 // The whole stopped train offers a guide, not the private drive action.
 h.move(h.world(49.2,-64.96));h.move(h.world(42.6,-64.96));h.move(h.world(32,-64.96));h.step(20);assert(h.ui.intercityNearConsist&&!h.ui.intercityNearEngine&&!h.ui.intercityNearTrain)
 const blocked=h.world(32,-68)
 assert(!t.walkableRailMovement(...blocked,.25),'no boarding through arbitrary locomotive side')
 t.goIntercityPlatform();h.step(30);assert(h.ui.intercityNearEngine)
 t.intercityBoard();h.step(20);assert.equal(h.boarded.type,'private');assert(Math.abs(h.boarded.local.z-privateCabTrainZ)<.03)
 console.log('Puri private guided physical steps',h.validated)
 t.release()
})
test('Puri public free walking through different actual coach vestibule after approach, no global board prompt and no wall clipping',()=>{
 const h=stationHarness('blue'),{t}=h
 const d=puriTrainDoors('blue')[0]
 h.move(h.world(d.approach.x+2.5,d.approach.z));h.step(4)
 assert(h.ui.intercityNearConsist&&!h.ui.intercityNearTrain)
 assert(!t.walkableRailMovement(...h.world(d.inside.x,d.inside.z)))
 h.move(h.world(d.approach.x,d.approach.z));h.step(18)
 assert(h.ui.intercityNearTrain)
 assert(!t.walkableRailMovement(...h.world(d.inside.x+1.5,d.inside.z)),'solid sidewall at other positions')
 h.move(h.world(d.inside.x,d.inside.z));t.afterWalk()
 assert.equal(h.boarded.type,'blue');assert(Math.abs(h.boarded.local.z-d.trainZ)<.03);assert(Math.abs(h.boarded.local.x+1.18)<.06)
 t.release()
})
test('BBS private exact actual cab door disembark/reboard through free physical doorway movement',()=>{
 const ride=createPrivateRailRide(new THREE.Group())
 ride.update(.1,{throttle:1});assert(!ride.disembark())
 Object.assign(ride.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0})
 ride.update(0);assert(ride.disembark());assert(platformAt(ride.foot.x,ride.foot.z)?.number===3)
 assert(Math.abs(ride.foot.x-51.9)<.03&&Math.abs(ride.foot.z+65.7)<.03)
 assert(ride.status().intercityCanReturn&&ride.status().privateRailNearEngine)
 // Walk past the locomotive bay, not allowed to enter driver mode there.
 for(let i=0;i<45;i++)ride.update(.05,{side:-1,pace:3})
 assert(ride.status().privateRailNearConsist&&!ride.status().privateRailNearEngine);assert(!ride.boardReturn())
 assert(ride.guideEngine());for(let i=0;i<200&&!ride.status().intercityCanReturn;i++)ride.update(.05)
 assert(ride.status().intercityCanReturn);assert(ride.boardReturn());assert(ride.foot,'drive action cannot teleport the rider immediately')
 for(let i=0;i<120&&ride.foot;i++)ride.update(.05)
 assert(!ride.foot);assert.equal(ride.status().zone,'intercityDriver');assert.equal(ride.drive.state.distance,REGIONAL_RAIL_LENGTH)
 ride.release()
})
test('public BBS arrival, real return platform and free walk through exact opposite-direction door',()=>{
 const ride=createRegionalRailRide(new THREE.Group(),{type:'vande',local:{x:-.85,z:-9.15}})
 ride.start();for(let i=0;i<2000&&!ride.journey.state.finished;i++)ride.journey.update(.15)
 assert(ride.journey.state.finished);ride.update(.01);assert(ride.requestExit())
 for(let i=0;i<180&&!ride.foot;i++)ride.update(.1)
 assert.equal(ride.foot?.code,'BBS')
 function walkTo(x,z){
  for(let i=0;i<1800;i++){
   const f=ride.foot;if(!f)return
   const dx=x-f.x,dz=z-f.z,n=Math.hypot(dx,dz);if(n<.10)return
   ride.update(.09,{side:dx/n,forward:dz/n,orbit:0})
  }
  assert.fail('BBS physical route blocked at '+JSON.stringify(ride.foot)+' to '+x+','+z)
 }
 walkTo(ride.foot.x,-65);walkTo(31,-65);walkTo(31,-63);walkTo(32,-63);walkTo(46,-63);walkTo(46,-51);walkTo(31,-51);walkTo(31,-49);walkTo(-9.15,-49);walkTo(-9.15,-48.3)
 for(let i=0;i<18;i++)ride.update(.05)
 assert(ride.status().intercityCanReturn)
 walkTo(-9.15,-46.18)
 assert(!ride.foot,'free player crossed open actual return coach door')
 assert.equal(ride.journey.state.trip.direction,-1)
 assert(Math.abs(ride.journey.state.local.z-9.15)<.13)
 ride.release()
})
