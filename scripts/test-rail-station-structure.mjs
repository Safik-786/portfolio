import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS,INTERCITY_TRACKS,INTERCITY_BRIDGE_SUPPORTS,INTERCITY_BRIDGE_PORTALS,INTERCITY_TICKET_KIOSKS,intercityYardHeight,intercityYardSurface,intercityYardWalkable,intercityTicketNearby,nearestIntercityTicket,intercityWaitingSeats} from '../src/three-world/intercity/intercityStationLayout.js'
import {INTERCITY_CANOPY_COLUMNS} from '../src/three-world/intercity/railStationStructure.js'
import {INTERCITY_CAR_OFFSETS,passengerCoachCount} from '../src/three-world/intercity/intercityTrainLayout.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
import {stationSeatRoot} from '../src/three-world/stationSeatPose.js'
import {createTransportController} from '../src/three-world/transportController.js'
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
function floorAt(root,x,z,y){
 ray.set(new THREE.Vector3(x,y+.035,z),down);ray.far=.08
 return ray.intersectObject(root,true).some(h=>Math.abs(h.point.y-y)<.015)
}
function matrixParts(mesh){const m=new THREE.Matrix4(),o=new THREE.Object3D();return Array.from({length:mesh.count},(_,i)=>{mesh.getMatrixAt(i,m);m.decompose(o.position,o.quaternion,o.scale);return {position:o.position.clone(),scale:o.scale.clone()}})}
for(const terminal of [false,true]){
 const yard=makeIntercityRailYard({terminal,parked:false});yard.root.updateMatrixWorld(true)
 const mesh=name=>{const o=yard.root.getObjectByName(name);assert(o,name);return o}
 assert.equal(mesh('Platform canopy · grounded steel columns').count,INTERCITY_CANOPY_COLUMNS.length*4)
 assert.equal(mesh('Platform canopy · column head plates').count,INTERCITY_CANOPY_COLUMNS.length*4)
 assert.equal(mesh('Platform canopy · continuous eave beams').count,8)
 assert.equal(mesh('Footbridge · platform support columns').count,INTERCITY_BRIDGE_SUPPORTS.length)
 assert.equal(mesh('Footbridge · paired roof portal columns').count,INTERCITY_BRIDGE_PORTALS.length*2)
 assert.equal(mesh('Footbridge · continuous side deck girders').count,2)
 assert.equal(mesh('Footbridge · continuous stair stringers').count,8)
 assert.equal(mesh('Footbridge · solid contiguous stair treads').count,136)
 for(const q of matrixParts(mesh('Footbridge · platform support columns'))){
  const p=INTERCITY_BRIDGE_SUPPORTS.find(p=>Math.hypot(q.position.x-p.x,q.position.z-p.z)<1e-4);assert(p)
  assert(Math.abs(q.position.y-q.scale.y/2-p.floorY-.15)<1e-5,'column rests on base plate')
  assert.equal(intercityYardSurface(p.x,p.z,p.floorY),null,'physical support obstacle')
  assert(INTERCITY_TRACKS.every(t=>Math.abs(p.z-t.z)-p.r>=2.35),'no track envelope obstruction')
  const platform=INTERCITY_PLATFORMS.find(q=>Math.abs(p.z-q.z)<q.width/2)
  assert(platform&&platform.width/2-Math.abs(p.z-platform.z)-p.r>=.30,'entire pier base stays safely inside platform edge')
 }
 for(const p of INTERCITY_PLATFORMS){
  for(const sign of [-1,1]){
   const z=p.z+sign*2.55
   assert.equal(intercityYardSurface(B.x,z,p.height),p.height,'lower platform underpass remains safe and solid')
   assert.equal(intercityYardSurface(B.x,z,B.height),B.height,'upper deck remains distinct')
   assert(floorAt(yard.root,B.x,z,p.height));assert(floorAt(yard.root,B.x,z,B.height))
   for(let x=B.x-3;x<=B.x+3;x+=.10)assert.equal(intercityYardSurface(x,p.z+sign*2.5,p.height,.25),p.height,'continuous physical lower walkway through each pier bay')
  }
  for(let n=0;n<34;n++){
   const x=B.stairStart+(n+.5)*(B.stairEnd-B.stairStart)/34,y=intercityYardHeight(x,p.z)
   assert(floorAt(yard.root,x,p.z,y),'every stair has actual solid tread')
  }
 }
 for(const seat of intercityWaitingSeats().filter(s=>terminal||s.id.startsWith('intercity-'))){
  const root=stationSeatRoot(seat)
  for(const f of [-.16,.16])assert(floorAt(yard.root,root.x+Math.cos(seat.heading)*f,root.z-Math.sin(seat.heading)*f,seat.floorY),seat.id+' supported under both seated feet')
  assert(floorAt(yard.root,...seat.approach,seat.floorY),seat.id+' grounded stand-up point')
 }
 if(terminal){
  assert.equal(mesh('Ticket vending machine · bolted floor plinth').count,4)
  for(const k of INTERCITY_TICKET_KIOSKS){
   assert(intercityTicketNearby(k.approach.x,k.approach.z,.24,true))
   assert(!intercityYardWalkable(k.x,k.z),'machine has matching physical collision')
   assert(intercityYardWalkable(k.approach.x,k.approach.z));assert(floorAt(yard.root,k.approach.x,k.approach.z,.24))
   if(k.x>0)assert(!intercityTicketNearby(k.x,k.z-1.2,.24,true),'rear is not a machine interaction; left side may be at the separate staffed desk')
  }
 }
 for(const type of ['blue','vande'])for(const direction of [-1,1]){
  yard.setCoachService(2,type,direction)
  const groups=yard.coachBoards.get(2).groups;assert.equal(groups.length,passengerCoachCount(type))
  for(const [i,g] of groups.entries()){assert.equal(g.userData.coach,(type==='blue'?'S':'C')+(i+1));assert.equal(g.position.x,direction*INTERCITY_CAR_OFFSETS[i]);assert(g.position.y>INTERCITY_PLATFORMS[1].height+2.4)}
  // Repeated render updates retain geometry, not allocate it every frame.
  const old=groups[0];yard.setCoachService(2,type,direction);assert.equal(yard.coachBoards.get(2).groups[0],old)
 }
 yard.clearCoachService(2);assert(!yard.coachBoards.has(2));yard.release()
}
assert(!intercityTicketNearby(0,-23,.24));assert(!intercityTicketNearby(-16.3,-19,.24));assert(!intercityTicketNearby(-16.3,-23,6.25))
assert(intercityTicketNearby(-18,-27.4,.24,false),'Puri staffed counter proximity')
assert(intercityTicketNearby(-17,-24.7,.24,true),'BBS staffed counter proximity')
// Terminal visit: actual calibrated sit/stand, then the same fare state
// purchases a platform ticket only when close to a physical kiosk.
const bench=intercityWaitingSeats().find(s=>s.id.startsWith('intercity-1-'))
const visit=createPrivateTerminalVisit({x:bench.approach[0],z:bench.approach[1],rotation:0,worldPoint:(x,z)=>({x,z}),accessSurface:()=>null})
assert(visit.status().intercityWaitingSeat);assert(visit.toggleSeat());assert(visit.seated)
const p=stationSeatRoot(bench);assert(Math.abs(visit.foot.x-p.x)<1e-8&&Math.abs(visit.foot.y-p.y)<1e-8&&Math.abs(visit.foot.z-p.z)<1e-8)
visit.update(.1,{forward:1});assert.equal(visit.foot.x,p.x);assert(visit.toggleSeat());assert(!visit.seated);assert.equal(visit.foot.y,bench.floorY)
assert(!visit.buyPlatformTicket())
visit.access.paid=false
const k=INTERCITY_TICKET_KIOSKS[0];assert(visit.relocate(k.approach.x,k.approach.z,.24,0));assert(visit.status().intercityNearTicket);assert(visit.buyPlatformTicket());assert.equal(visit.access.ticket.type,'platform')
assert(visit.relocate(0,-30.9,.24,0));assert(visit.scan());for(let i=0;i<60;i++)visit.update(.1);assert(visit.access.paid,'real scanning opens platform access')
// Puri controller drives the same functional vendor proximity and gate.
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};let ui={}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
assert(t.teleportTo('landmark:central'));assert(!ui.intercityNearTicket)
t.goIntercityTickets();t.step(.05,{throttle:0,brake:0,steer:0},1);t.afterWalk();assert(ui.intercityNearTicket,'controller routes to actual nearby vending interaction')
t.buyIntercityTicket('platform');assert.equal(ui.intercityTicket,'platform');t.goIntercityGate();assert(t.scanIntercityTicket())
for(let i=0;i<12;i++){t.step(.05,{throttle:0,brake:0,steer:0},i);t.afterWalk()}
assert(ui.intercityGatePaid);t.release()
console.log('PASS station structural rhythm, 16 grounded bridge piers, all stairs and seated feet supported, four vendor obstacles and two station purchase/scan flows, correct directional coach positions.')
