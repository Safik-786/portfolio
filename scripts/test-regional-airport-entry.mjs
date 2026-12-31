import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {AIRPORT_Y} from '../src/three-world/airportLayout.js'
import {CHECK_IN,GATE,CLAIM,STAIR_BOTTOM,BOARD_POINT,SHUTTLE_PICKUP} from '../src/three-world/puriPassengerFlight.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const player=new THREE.Vector3(),avatar={root:new THREE.Group()},scene=new THREE.Group();let ui
const c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(){return false}})
assert(c.teleportTo('airport'));assert.equal(c.regionalFlightSource('passenger'),null);assert.equal(c.aircraftAudioState(),null)
function to(p){
 // Find an actual .5m walking route respecting structural obstacles. Every
 // sampled step is passed through the real controller's movement predicate.
 const grid=.5,k=(x,z)=>x+','+z,start=[Math.round(player.x/grid),Math.round(player.z/grid)],goal=p.map(v=>Math.round(v/grid)),q=[start],seen=new Map([[k(...start),null]])
 let found=false
 for(let j=0;j<q.length&&j<500000;j++){
  const cur=q[j];if(k(...cur)===k(...goal)){found=true;break}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[cur[0]+dx,cur[1]+dz],key=k(...n);if(seen.has(key)||!c.walkable(n[0]*grid,n[1]*grid,.25))continue;seen.set(key,cur);q.push(n)}
 }
 assert(found,'connected airport walk route '+p)
 const path=[];let cur=goal;while(cur){path.push(cur);cur=seen.get(k(...cur))}
 for(const n of path.reverse().slice(1)){const [x,z]=n.map(v=>v*grid);assert(c.walkableAirportMovement(x,z,.25));player.set(x,c.onFootHeight(x,z),z);c.afterWalk()}
}
to(CHECK_IN);c.airportPassengerAction();assert(ui.charter.ticket)
to(GATE);c.airportPassengerAction();assert(ui.charter.scanned)
to(SHUTTLE_PICKUP);c.airportShuttleAction();assert.equal(c.zone,'airportShuttle');c.airportShuttleAction();assert.equal(c.zone,'airportShuttle','cannot exit while moving')
for(let i=0;i<220;i++)c.step(.1,{throttle:0,brake:0,steer:0,vertical:0},i*.1)
assert.equal(ui.shuttle.phase,'arrived');c.airportShuttleAction();assert.equal(c.zone,'airport');assert(Math.hypot(player.x-STAIR_BOTTOM[0],player.z-STAIR_BOTTOM[1])<2)
to(STAIR_BOTTOM)
for(let x=STAIR_BOTTOM[0];x>=BOARD_POINT[0]-.01;x-=.1){assert(c.walkableAirportMovement(x,BOARD_POINT[1],.25));player.set(x,c.onFootHeight(x,BOARD_POINT[1]),BOARD_POINT[1]);c.afterWalk()}
assert(player.y>AIRPORT_Y+1.1)
assert(!c.walkableAirportMovement(-872,-596.5,.25),'elevated edge cannot step through guard or fall')
const source=c.regionalFlightSource('passenger');assert(source,'paid regional boarding checks ticket, scan and physical stairs')
assert(c.departRegionalFlight('passenger'));assert.equal(c.zone,'airportPassenger')
const ride=createRegionalFlightRide(scene,{mode:'passenger',localFlight:source,scenery:false})
assert.equal(c.aircraftAudioState(),null,'regional transfer uses the regional source only');assert.equal(ride.aircraftAudioState(true).mode,'passenger')
const stages=new Set();let airborne=false
for(let i=0;i<2500&&ride.flight.stage!=='arrived';i++){ride.update(.15);const a=ride.aircraftAudioState(i%2===0);assert.equal(a.interior,i%2===0);stages.add(a.stage);airborne||=!a.landed}
assert(airborne&&stages.has('takeoff')&&stages.has('cruise')&&stages.has('rollout'))
assert(ride.status().airCanExit);assert(ride.requestExit());assert.equal(ride.aircraftAudioState(true),null,'no jet sound on exit stairs')
for(let i=0;i<200&&!ride.foot;i++)ride.update(.1)
assert(ride.foot&&ride.guideToTerminal())
for(let i=0;i<2500&&ride.status().airGuiding;i++)ride.update(.15)
assert(!ride.status().airGuiding);assert.equal(ride.status().cityTransit.metroName,'Airport Terminal 1')
assert(!ride.boardReturn());assert(ride.buyTicket());assert.equal(ride.wayfindingStatus()?.id,'bbi-scan');assert(ride.scanTicket());assert.match(ride.wayfindingStatus()?.id,/^bbi-return-/);assert(ride.wayfindingStatus()?.visible);assert(ride.guideToPlane())
for(let i=0;i<2500&&ride.status().airGuiding;i++)ride.update(.15)
assert(ride.status().airCanReturn);assert(ride.boardReturn())
for(let i=0;i<200&&ride.foot;i++)ride.update(.1)
assert(!ride.foot);assert.equal(ride.wayfindingStatus(),null);assert.equal(ride.aircraftAudioState(true).mode,'passenger')
for(let i=0;i<3000&&ride.flight.stage!=='arrived';i++)ride.update(.15)
assert(ride.status().airCanExit);assert(ride.requestExit());const arrival=ride.arrival
ride.release();assert(c.arriveRegionalFlight(arrival));assert.equal(c.zone,'airport');assert.equal(ui.charter.phase,'claim');assert.equal(c.aircraftAudioState(),null)
for(let x=BOARD_POINT[0];x<=STAIR_BOTTOM[0]+.01;x+=.1){assert(c.walkableAirportMovement(x,BOARD_POINT[1],.25));player.set(x,c.onFootHeight(x,BOARD_POINT[1]),BOARD_POINT[1]);c.afterWalk()}
to(CLAIM);c.airportPassengerAction();assert(!ui.charter.ticket);c.release()
console.log('Actual Puri paid stairs → BBI airfield/metro → return charter → Puri baggage claim PASS')
