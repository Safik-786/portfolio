import assert from 'node:assert/strict'
import * as THREE from 'three'
import {pilotStairBottom,pilotThreshold,pilotWorld,PILOT_ENTRY} from '../src/three-world/privateJetBoarding.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {AIRPORT_Y,taxiSurface,AIRPORT_HOME} from '../src/three-world/airportLayout.js'
import {CHARTER,CHECK_IN,GATE,CLAIM,STAIR_BOTTOM,BOARD_POINT,createCharterState,charterAction,charterSurface,stepCharter,SHUTTLE_PICKUP,PILOT_ID,PILOT_GATE} from '../src/three-world/puriPassengerFlight.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const a=makeAirport(new THREE.Group()),s=createCharterState()
assert(!charterAction(s,'board',...BOARD_POINT),'ticket and scan required')
assert(!charterAction(s,'ticket',0,0),'physical check-in')
assert(charterAction(s,'ticket',...CHECK_IN));assert(charterAction(s,'scan',...GATE))
assert.equal(charterSurface(s,...STAIR_BOTTOM),AIRPORT_Y)
assert.equal(charterSurface(s,...BOARD_POINT),AIRPORT_Y+CHARTER.floor)
let prev=AIRPORT_Y
for(let x=STAIR_BOTTOM[0];x>=BOARD_POINT[0];x-=.05){const h=charterSurface(s,x,BOARD_POINT[1]);assert(h>=prev-.001&&h-prev<.04);prev=h}
assert(charterAction(s,'board',...BOARD_POINT));assert(!charterAction(s,'exit',...BOARD_POINT))
let maxAltitude=0
for(let i=0;i<1261;i++){const old={...s};stepCharter(s,.1);assert(Math.hypot(s.x-old.x,s.z-old.z)<12,'continuous physical departure and landing');maxAltitude=Math.max(maxAltitude,s.y);if(s.y<AIRPORT_Y+.01)assert(taxiSurface(s.x,s.z,1.5),'grounded only on paved airfield')}
assert(maxAltitude>AIRPORT_Y+100);assert.equal(s.phase,'arrived');assert(charterAction(s,'exit',...BOARD_POINT));assert(charterAction(s,'claim',...CLAIM));assert(!s.ticket)
a.root.updateMatrixWorld(true)
for(const name of ['Spacious public arrivals and departure lounge','Passenger fuselage with physical open boarding doorway','Solid continuous cabin deck','Solid boarding stair tread'])assert(a.root.getObjectByName(name),name)
const ray=new THREE.Raycaster(new THREE.Vector3(-868.8,AIRPORT_Y+CHARTER.floor+1,-594.8),new THREE.Vector3(-1,0,0))
assert(!ray.intersectObject(a.root.getObjectByName('Passenger fuselage with physical open boarding doorway'),false).some(hit=>hit.distance<4.5),'open physical door on boarding side')
const player=new THREE.Vector3(),avatar={root:new THREE.Group()},scene=new THREE.Group();let ui
const c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(){return false}})
assert(c.teleportTo('airport'));assert.equal(c.aircraftAudioState(),null)
assert.equal(c.airportWayfindingStatus(),null,'no arrow before ticket purchase')
const guide=(id,target)=>{const g=c.airportWayfindingStatus();assert.equal(g?.id,id);assert.deepEqual(g.target,target);assert(g.visible,'visible physical arrow or destination marker for '+id);let from=[player.x,player.z];for(const p of g.route){const n=Math.max(1,Math.ceil(Math.hypot(p[0]-from[0],p[1]-from[1])/.2));for(let i=1;i<=n;i++){const a=i/n;assert(c.walkable(from[0]+a*(p[0]-from[0]),from[1]+a*(p[1]-from[1]),.25),'safe guide segment '+id)}from=p}return g}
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
to(CHECK_IN);c.airportPassengerAction();assert(ui.charter.ticket);guide('passenger-scan',GATE)
to(GATE);c.airportPassengerAction();assert(ui.charter.scanned);guide('shuttle',SHUTTLE_PICKUP)
to(SHUTTLE_PICKUP);c.airportShuttleAction();assert.equal(c.zone,'airportShuttle');assert.equal(c.airportWayfindingStatus(),null);c.airportShuttleAction();assert.equal(c.zone,'airportShuttle','cannot exit while moving')
for(let i=0;i<220;i++)c.step(.1,{throttle:0,brake:0,steer:0,vertical:0},i*.1)
assert.equal(ui.shuttle.phase,'arrived');c.airportShuttleAction();assert.equal(c.zone,'airport');assert(Math.hypot(player.x-STAIR_BOTTOM[0],player.z-STAIR_BOTTOM[1])<2);assert(['passenger-stairs','passenger-board'].includes(c.airportWayfindingStatus()?.id))
to(STAIR_BOTTOM)
for(let x=STAIR_BOTTOM[0];x>=BOARD_POINT[0]-.01;x-=.1){assert(c.walkableAirportMovement(x,BOARD_POINT[1],.25));player.set(x,c.onFootHeight(x,BOARD_POINT[1]),BOARD_POINT[1]);c.afterWalk()}
assert(player.y>AIRPORT_Y+1.1)
assert(!c.walkableAirportMovement(-872,-596.5,.25),'elevated edge cannot step through guard or fall')
c.airportPassengerAction();assert.equal(c.zone,'airportPassenger');assert.equal(c.airportWayfindingStatus(),null)
assert.equal(c.aircraftAudioState().mode,'passenger');assert(c.aircraftAudioState().interior);c.toggleCamera();assert(!c.aircraftAudioState().interior)
const audioStages=new Set();let airAudio=false
for(let i=0;i<1271;i++){c.step(.1,{throttle:0,brake:0,steer:0,vertical:0},i*.1);const f=c.aircraftAudioState();audioStages.add(f.stage);airAudio||=!f.landed}
assert(airAudio&&audioStages.has('takeoff')&&audioStages.has('cruise')&&audioStages.has('rollout'))
assert.equal(ui.charter.phase,'arrived')
c.airportPassengerAction();assert.equal(c.zone,'airport');assert.equal(c.aircraftAudioState(),null);assert.equal(c.airportWayfindingStatus()?.id,'passenger-exit-stairs')
for(let x=BOARD_POINT[0];x<=STAIR_BOTTOM[0]+.01;x+=.1){assert(c.walkableAirportMovement(x,BOARD_POINT[1],.25));player.set(x,c.onFootHeight(x,BOARD_POINT[1]),BOARD_POINT[1]);c.afterWalk()}
assert.equal(c.airportWayfindingStatus()?.id,'claim');to(CLAIM);c.airportPassengerAction();assert(!ui.charter.ticket);assert.equal(c.airportWayfindingStatus(),null)
// Pilot privileges are distinct from the passenger ticket; verify closed
// gate collision, purchase close to staffed desk and scan at actual lane.
assert(!ui.pilot.card&&!ui.pilot.verified)
assert(!c.walkable(-824.4,-514,.25),'closed pilot gate physically blocks center')
to(PILOT_ID);c.goAirportJet();assert(ui.pilot.card&&!ui.pilot.verified);guide('pilot-scan',PILOT_GATE)
to(PILOT_GATE);c.goAirportJet();assert(ui.pilot.verified&&c.walkable(-824.4,-514,.25))
const h={...AIRPORT_HOME,y:AIRPORT_Y},bottom=pilotStairBottom(h),entry=PILOT_ENTRY;guide('pilot-stairs',bottom)
to(bottom);c.mountJet();assert.equal(c.zone,'airport','cannot mount from ground')
for(let x=entry.startX-.1;x<=entry.thresholdX+.001;x+=.05){const p=pilotWorld(h,x,entry.z);assert(c.walkableAirportMovement(...p,.25),'walkable private stair '+x);player.set(p[0],c.onFootHeight(...p),p[1]);c.afterWalk()}
assert(player.y>AIRPORT_Y+1.3);c.mountJet();assert.equal(c.zone,'jet','pilot enters from physical threshold');assert.equal(c.airportWayfindingStatus(),null);assert.equal(c.aircraftAudioState().mode,'private');assert(c.aircraftAudioState().landed);assert(c.aircraftAudioState().interior,'cockpit view is ready immediately');c.toggleCamera();assert(!c.aircraftAudioState().interior);c.toggleCamera();assert(c.aircraftAudioState().interior)
c.exitJet();assert.equal(c.zone,'airport','disembark onto physical landing');assert.equal(c.aircraftAudioState(),null)
for(let x=entry.thresholdX;x>=entry.startX-.02;x-=.05){const p=pilotWorld(h,x,entry.z);assert(c.walkableAirportMovement(...p,.25));player.set(p[0],c.onFootHeight(...p),p[1]);c.afterWalk()}
assert(player.y<AIRPORT_Y+.1)
c.release();console.log('Puri physical check-in, gate, walkable aircraft stairs, open door, continuous charter flight, cabin exit and baggage claim PASS')
