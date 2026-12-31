import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeSelectableAirportJet} from '../src/three-world/selectableAirportJet.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {PILOT_ENTRY,pilotStairBottom,pilotWorld} from '../src/three-world/privateJetBoarding.js'
import {PILOT_ID,PILOT_GATE} from '../src/three-world/puriPassengerFlight.js'
import {AIRPORT_Y,AIRPORT_HOME} from '../src/three-world/airportLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const scene=new THREE.Group(),root=new THREE.Group(),j=makeSelectableAirportJet(root)
const original=j.rig
assert(j.selectStyle('sport'));assert(!original.visible);assert.match(j.rig.name,/Asteria/);assert.equal(j.flight.aircraftStyle,'sport')
j.rig.updateMatrixWorld(true)
const ray=new THREE.Raycaster()
for(const y of [1.75,2.2,2.6,3.02]){
 const origin=j.body.localToWorld(new THREE.Vector3(-3.8,y,PILOT_ENTRY.z)),target=j.body.localToWorld(new THREE.Vector3(-.35,y,PILOT_ENTRY.z));ray.set(origin,target.clone().sub(origin).normalize())
 assert(!ray.intersectObjects([j.parts.body,j.parts.glass],false).some(hit=>hit.distance<origin.distanceTo(target)),'actual open doorway '+y)
}
const camera=j.camera.getWorldPosition(new THREE.Vector3()),direction=new THREE.Vector3(0,0,1).applyQuaternion(j.body.getWorldQuaternion(new THREE.Quaternion()));ray.set(camera,direction)
const wh=ray.intersectObjects([j.parts.body,j.parts.glass],false)[0]?.object?.name;assert.equal(wh,j.parts.glass.name,'sport windshield actually glazed')
let triangles=0,calls=0;j.rig.traverseVisible(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);calls++}})
assert(triangles<80000&&calls<140,JSON.stringify({triangles,calls}));console.log({triangles,calls})
j.boarding.update(true);assert(!j.boarding.stairs.visible)
assert(j.selectStyle('executive'));assert(j.rig===original);assert(original.visible)
const player=new THREE.Vector3(),avatar={root:new THREE.Group()};let ui
const c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(){return false}})
assert(c.teleportTo('airport'));assert(!c.selectAirportAircraft('sport'),'pilot ID required')
function position(p){player.set(p[0],c.onFootHeight(...p),p[1]);c.afterWalk()}
position(PILOT_ID);c.goAirportJet();position(PILOT_GATE);c.goAirportJet();assert(ui.pilot.verified);assert(c.selectAirportAircraft('sport'));assert.equal(ui.aircraftStyle,'sport')
const f={...AIRPORT_HOME,y:AIRPORT_Y,aircraftStyle:'sport'},entry=PILOT_ENTRY
position(pilotStairBottom(f))
for(let x=entry.startX-.1;x<=entry.thresholdX+.001;x+=.05){const p=pilotWorld(f,x,entry.z);assert(c.walkableAirportMovement(...p,.25));position(p)}
c.mountJet();assert.equal(c.zone,'jet');assert.equal(c.aircraftAudioState().style,'sport')
const source=c.regionalFlightSource('private');assert(source&&source.aircraftStyle==='sport')
const ride=createRegionalFlightRide(scene,{mode:'private',localFlight:source,scenery:false})
assert.match(ride.aircraftRoot.name,/Asteria/);assert.equal(ride.aircraftAudioState(true).style,'sport')
const audioStages=new Set();let airborne=false
for(let i=0;i<2500&&ride.flight.stage!=='arrived';i++){ride.update(.15);const a=ride.aircraftAudioState(false);audioStages.add(a.stage);airborne||=!a.landed}
assert(airborne&&audioStages.has('takeoff')&&audioStages.has('cruise')&&audioStages.has('rollout'))
assert(ride.status().airCanExit);assert(ride.requestExit());assert.equal(ride.aircraftAudioState(true),null);for(let i=0;i<200&&!ride.foot;i++)ride.update(.1)
assert(ride.foot&&ride.status().airCanSelectAircraft)
assert(ride.selectAircraft('executive'));assert.equal(ride.flight.aircraftStyle,'executive');assert(ride.selectAircraft('sport'));assert.match(ride.aircraftRoot.name,/Asteria/)
assert(ride.guideToPlane());for(let i=0;i<2500&&ride.status().airGuiding;i++)ride.update(.15)
assert(ride.status().airCanReturn);assert(ride.boardReturn());for(let i=0;i<180&&ride.foot;i++)ride.update(.1)
assert(!ride.foot);assert.equal(ride.aircraftAudioState(true).style,'sport')
for(let i=0;i<2500&&ride.flight.stage!=='arrived';i++)ride.update(.15)
assert(ride.status().airCanExit);assert(ride.requestExit());assert.equal(ride.arrival.localFlight.aircraftStyle,'sport')
const a=ride.arrival;ride.release();assert(c.arriveRegionalFlight(a));assert.equal(ui.aircraftStyle,'sport');assert.equal(c.zone,'airport');assert.equal(c.aircraftAudioState(),null);c.release()
console.log('Asteria pilot gate selection, real stairs and aperture, switches at BBI, fly both ways, actual Puri disembark, executive remains available PASS')
