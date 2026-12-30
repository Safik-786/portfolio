import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {INTERCITY_DOORS,INTERCITY_PLATFORM_EDGE} from '../src/three-world/intercity/intercityTrainLayout.js'
import {intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z,RAIL_GATE_Z} from '../src/three-world/intercity/intercityFareAccess.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};scene.add(avatar.root)
let ui={},ride=null,now=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onIntercityBoard:(type,local)=>{ride=createRegionalRailRide(scene,{type,local,keepVisible:[avatar.root]});return true},walkTo(end){assert(t.walkable(...end),'railway door or station target walkable '+end);player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
assert(t.teleportTo('landmark:central'));assert(ui.intercityStation)
t.goIntercityTickets();t.buyIntercityTicket('vande');assert.equal(ui.intercityTicket,'vande');t.goIntercityPlatform();assert(ui.intercityNearGate&&!ui.intercityGatePaid);assert(t.scanIntercityTicket());for(let k=0;k<12;k++){t.step(.05,{throttle:0,brake:0,steer:0},50+k);t.afterWalk()}assert(ui.intercityGatePaid);t.goIntercityPlatform();for(let k=0;k<30;k++){t.step(.05,{throttle:0,brake:0,steer:0},75+k);t.afterWalk()}assert(ui.intercityNearTrain);t.intercityBoard();for(let k=0;k<30&&!ride;k++){t.step(.05,{},150+k);t.afterWalk()}assert(ride,'physically walked through Vande Bharat door')
ride.start();const before=ride.getPosition()
for(let i=0;i<50;i++)ride.update(.1,{forward:1,side:1,orbit:.2})
assert(ride.journey.state.distance>50);assert(Number.isFinite(ride.getPosition().x))
for(let i=0;i<2000&&!ride.journey.state.finished;i++)ride.journey.update(.15)
assert(ride.journey.state.finished);ride.update(.01)
assert(ride.status().intercityCanExit);ride.requestExit()
for(let i=0;i<120&&!ride.foot;i++)ride.update(.1)
assert.equal(ride.foot?.code,'BBS','actual terminal arrival and passenger walks out')
assert(ride.status().intercityFoot)
function walkTo(x,z){
 for(let i=0;i<800;i++){
  const f=ride.foot,dx=x-f.x,dz=z-f.z;if(Math.hypot(dx,dz)<.12)return
  const n=Math.hypot(dx,dz);ride.update(.09,{side:dx/n,forward:dz/n,orbit:0})
 }
 assert.fail('Bhubaneswar walking path blocked: '+JSON.stringify(ride.foot)+' to '+x+','+z)
}
walkTo(ride.foot.x,-65);walkTo(31,-65);walkTo(31,-63);walkTo(32,-63);walkTo(46,-63);walkTo(46,-51);walkTo(31,-51);walkTo(31,-49);walkTo(INTERCITY_DOORS[0],-49);walkTo(INTERCITY_DOORS[0],-45-INTERCITY_PLATFORM_EDGE-.35)
for(let k=0;k<18;k++)ride.update(.05);assert(ride.status().intercityCanReturn,'return train reachable via grade-separated bridge')
// Start the specific gate regression at the real scanner approach (separate
// from the full walking/bridge route above), then use normal movement.
function verifyTerminalExit(){
 const original={...ride.foot}
 Object.assign(ride.foot,{x:0,z:RAIL_GATE_INNER_Z,y:intercityYardHeight(0,RAIL_GATE_INNER_Z)})
 assert(ride.status().intercityTerminalGatePaid)
 for(let i=0;i<35;i++)ride.update(.05,{forward:1})
 assert(ride.foot.z<RAIL_GATE_Z,'closed exit gate blocks physical movement')
 Object.assign(ride.foot,{x:0,z:RAIL_GATE_INNER_Z,y:intercityYardHeight(0,RAIL_GATE_INNER_Z)})
 assert(ride.scanTerminalGate(),'actual ticket scans at the paid side')
 for(let i=0;i<100;i++)ride.update(.05,{forward:1})
 assert(ride.foot.z>=RAIL_GATE_OUTER_Z,'open gate admits the passenger to the public hall')
 assert(ride.canLeaveTerminal()&&!ride.status().intercityTerminalGatePaid)
 if(ride.foot.code==='BBS'){
  // Walk through the public hall and forecourt onto the actual new road.
  walkTo(0,10);walkTo(0,24)
  assert(ride.foot.z>17,'walkable road beyond station forecourt')
  assert(Math.abs(ride.status().intercityMap.x-ride.getPosition().x)>100,'global map remains in regional coordinates')
  walkTo(0,10)
 }

 Object.assign(ride.foot,{x:0,z:RAIL_GATE_OUTER_Z,y:intercityYardHeight(0,RAIL_GATE_OUTER_Z)})
 assert(ride.scanTerminalGate(),'same valid ticket can be rescanned for returning train')
 for(let i=0;i<90;i++)ride.update(.05,{forward:-1})
 assert(ride.status().intercityTerminalGatePaid)
 Object.assign(ride.foot,original)
}
verifyTerminalExit()

for(let k=0;k<18;k++)ride.update(.05);assert(ride.boardReturn());for(let k=0;k<160&&ride.foot;k++)ride.update(.05);assert(!ride.foot);assert.equal(ride.journey.state.trip.direction,-1);ride.start()
for(let i=0;i<2000&&!ride.journey.state.finished;i++)ride.journey.update(.15)
assert(ride.journey.state.finished&&ride.journey.state.station.code==='PURI')
ride.update(.01);ride.requestExit();for(let i=0;i<120&&!ride.foot;i++)ride.update(.1)
assert.equal(ride.foot?.code,'PURI')
verifyTerminalExit()
ride.release();t.release();console.log('Grand Central paid intercity boarding, real mapped Vande Bharat journey, physical Bhubaneswar platform exit PASS')
