import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,metroLiftPoint,metroBoardPoint} from '../src/three-world/metroLayout.js'
import {AIRPORT_STATION,AIRPORT_Y} from '../src/three-world/airportLayout.js'
import {ROOF_HEIGHT} from '../src/three-world/towerJourney.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(0,ROOF_HEIGHT,16),avatar={root:new THREE.Group()}
let ui={},note='',time=0
const t=createTransportController({scene,player,avatar,notify:v=>note=v,stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert.ok(t.walkable(end[0],end[1]),'destination physically walkable: '+end);player.x=end[0];player.z=end[1];return true}})
const idle={throttle:0,brake:0,steer:0,vertical:0,handbrake:false}
const step=(dt=.05,input=idle)=>{time+=dt*1000;t.step(dt,input,time)}
step()
assert.equal(t.zone,null)
t.goMetro()
assert.equal(t.zone,'platform')
assert.equal(ui.stationId,'tower')
assert.ok(ui.nearGate)
assert.equal(t.waitingSeats().length,12);for(const seat of t.waitingSeats().filter(s=>s.approach[1]>16))assert(Number.isFinite(seat.x))
assert(!t.walkable(-30.96,18),'no crossing running rail at grade');assert(t.walkable(-30.96,22),'grade-separated rooftop bridge')
const shaft=metroLiftPoint(0);assert.equal(t.walkable(shaft.x,shaft.z),false,'no falling into shaft')
assert.equal(t.walkable(METRO_STATIONS[0].x,METRO_STATIONS[0].z),false,'rail not pedestrian-accessible')
t.goTicketMachine();t.metroTicket('airport');assert.ok(ui.hasTicket)
t.metroGate();t.metroGate();for(let i=0;i<20;i++)step();for(let i=0;i<280&&!ui.canBoard;i++)step(.25);assert.ok(ui.canBoard)
t.metroBoard('airport',false);t.afterWalk();assert.equal(t.zone,'train');assert.equal(ui.role,'passenger')
t.toggleCamera();let wentFar=false,previousCamera=null,maxCameraTurn=0
for(let i=0;i<2400;i++){
 step(.25)
 const pose=t.cameraPose(0,0),cam=new THREE.Vector3(...pose.position),focus=new THREE.Vector3(...pose.target),direction=focus.clone().sub(cam).normalize()
 if(previousCamera){maxCameraTurn=Math.max(maxCameraTurn,direction.angleTo(previousCamera.direction));assert(cam.distanceTo(previousCamera.cam)<10,'continuous exterior camera motion')}
 previousCamera={cam,direction}
 if(Math.hypot(player.x+40,player.z-16)>200)wentFar=true
 if(ui.canExit&&Math.hypot(player.x-METRO_STATIONS[7].x,player.z-METRO_STATIONS[7].z)<32)break
}
assert(maxCameraTurn<.25,'smooth externally mounted camera heading, '+maxCameraTurn)
 t.toggleCamera();const inCab=t.cameraPose(0,0);assert(inCab.hideAvatar&&inCab.position.every(Number.isFinite),'stable interior camera');t.toggleCamera()
assert.ok(wentFar&&ui.canExit&&Math.hypot(player.x-METRO_STATIONS[7].x,player.z-METRO_STATIONS[7].z)<32,'continuous passenger trip reached airport')
t.metroExit();for(let i=0;i<50&&t.zone==='train';i++){t.movePassengerWalk(0,0,.2,0);step(.2)}assert.equal(ui.stationId,'airport')
assert.equal(ui.canDrive,false,'cannot start driving away from tower')
t.goStationLift();for(let i=0;i<8;i++)step(.25);t.metroCallLift();for(let i=0;i<120;i++)step(.25)
t.metroEnterLift();assert.equal(t.zone,'lift');
const look0=t.cameraPose(0,0),look90=t.cameraPose(Math.PI/2,0),lookUp=t.cameraPose(0,-.8)
const direction=p=>new THREE.Vector3(...p.target).sub(new THREE.Vector3(...p.position)).normalize()
assert(look0.hideAvatar&&direction(look0).angleTo(direction(look90))>1.5,'free horizontal lift look')
assert(direction(lookUp).y>.6,'free vertical lift look');assert.deepEqual(look0.position,look90.position)
for(let i=0;i<4;i++)step(.25)
t.metroTravelLift('street');for(let i=0;i<140;i++){step(.25);if(ui.canExitLift)break}
assert.ok(ui.canExitLift)
t.metroLeaveLift();for(let i=0;i<4;i++)step(.25);assert.equal(t.zone,'airport')
assert.ok(Math.hypot(player.x-AIRPORT_STATION.spawn[0],player.z-AIRPORT_STATION.spawn[1])<.1)
assert.ok(Math.abs(player.y-t.onFootHeight(player.x,player.z))<.015);assert.ok(player.y>=AIRPORT_Y+.14)
t.goAirportJet();step();t.goAirportJet();step();assert.ok(ui.pilot.card);t.goAirportJet();step();t.goAirportJet();step();assert.ok(ui.pilot.verified);t.goAirportJet();step();t.goAirportJet();player.y=t.onFootHeight(player.x,player.z);for(let i=0;i<6;i++)step();assert.ok(ui.nearJet)
t.mountJet();assert.equal(t.zone,'jet')
for(let i=0;i<300;i++)step(.05,{...idle,throttle:1,vertical:1})
assert.ok(ui.altitude>12,'physical takeoff')
assert.equal(ui.canExit,false,'airborne cannot exit')
t.parkJet();for(let i=0;i<4000;i++){step(.05);if(ui.canExit&&!ui.parking)break}
assert.ok(ui.canExit&&!ui.parking,'physical autopark landing/stop before exit')
t.exitJet();assert.equal(t.zone,'airport')
t.release()
console.log('Integrated metro gate, tower-only driver, continuous passenger trip to airport, lift, airport boarding, takeoff, autopark and exit PASS. Simulated seconds',Math.round(time/1000))
