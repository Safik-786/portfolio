import assert from 'node:assert/strict'
import * as THREE from 'three'
import {transportCameraLook} from '../src/three-world/cameraRig.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,metroLiftPoint,metroLiftApproachPoint,metroStreetPoint,stationPoint} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},now=0,chimes=0
const controller=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onLiftArrival:()=>chimes++,walkTo(end){assert(controller.walkable(...end),`walkable target ${end}`);player.x=end[0];player.z=end[1];return true}})
const step=()=>controller.step(.25,{throttle:0,brake:0,steer:0,vertical:0},now+=250)
const until=(pred,desc)=>{for(let i=0;i<200;i++){if(pred())return;step()}assert.fail(desc+': '+JSON.stringify(ui))}
for(const st of METRO_STATIONS){
 assert(controller.teleportTo('station:'+st.id))
 const sideTop=stationPoint(st,3.2,16.2);player.set(sideTop.x,st.y,sideTop.z);step();assert(ui.nearLift,'platform call available from side of entrance')
 const farTop=stationPoint(st,3.2,28.5);player.set(farTop.x,st.y,farTop.z);step();assert(!ui.nearLift,'far platform does not show call')
 controller.goStationLift();assert(ui.nearLift,st.name)
 assert(!ui.liftCanEnter);assert.equal(ui.liftEta,null,'no automatic call from walk shortcut')
 const before=chimes;controller.metroCallLift();assert(ui.liftCalling&&ui.liftEta>0)
 const eta=ui.liftEta;step();assert(ui.liftEta<=eta)
 controller.metroEnterLift();assert.equal(controller.zone,'platform','no premature boarding')
 until(()=>ui.liftCanEnter,'called cabin arrives from street');assert.equal(ui.liftEta,0);assert.equal(chimes,before+1)
 const entry=player.clone();controller.metroEnterLift();assert.equal(controller.zone,'lift');assert(ui.liftTransfer)
 assert(player.distanceTo(entry)<.01,'smooth entry starts at actual approach')
 controller.metroTravelLift('street');assert(ui.liftTransfer,'travel interlocked while boarding')
 until(()=>!ui.liftTransfer,'glide into cabin');assert(ui.canExitLift)
 const p=metroLiftPoint(st);assert(Math.hypot(player.x-p.x,player.z-p.z)<.02)
 controller.metroTravelLift('street');assert(ui.liftMoving&&ui.liftEta>0)
 controller.metroLeaveLift();assert.equal(controller.zone,'lift','cannot exit moving cabin')
 until(()=>ui.canExitLift,'street landing opens');assert.equal(ui.liftEta,0)
 controller.metroLeaveLift();assert(ui.liftTransfer);until(()=>controller.zone!=='lift','smooth exit')
 assert.equal(controller.zone,st.id==='airport'?'airport':'street')
 const street=metroStreetPoint(st);assert(Math.hypot(player.x-street.x,player.z-street.z)<.015)
 assert(controller.walkable(player.x,player.z,.25),'safe street landing');assert(ui.nearLift)
 assert(Math.abs(player.y-controller.onFootHeight(player.x,player.z))<.001,'lift exit uses rendered raised floor')
 for(const side of [-1,1]){const p=stationPoint(st,12.6,20+side*3.5);player.set(p.x,controller.groundHeight(p.x,p.z),p.z);step();assert(ui.nearLift,'street call appears from either side of landing')}
 const farStreet=stationPoint(st,16,20);player.set(farStreet.x,controller.groundHeight(farStreet.x,farStreet.z),farStreet.z);step();assert(!ui.nearLift,'far street does not show call')
 controller.goStationLift();assert(ui.nearLift)
 assert(!ui.nearTicket,'ticket machines are upstairs only');controller.metroTicket('tower');assert(!ui.hasTicket,'cannot buy on street')
 controller.goStationLift();assert(ui.liftCanEnter);controller.metroEnterLift();until(()=>!ui.liftTransfer,'street entry')
 controller.metroTravelLift('platform');until(()=>ui.canExitLift,'platform landing opens')
 controller.metroLeaveLift();until(()=>controller.zone==='platform','exit to platform')
 const a=metroLiftApproachPoint(st);assert(Math.hypot(player.x-a.x,player.z-a.z)<.015);assert(controller.walkable(player.x,player.z))
 controller.goTicketMachine();assert(ui.nearTicket,'walkable upper vending machine');const dest=METRO_STATIONS[(st.index+1)%METRO_STATIONS.length].id;controller.metroTicket(dest);assert(ui.hasTicket&&ui.ticketDestination===dest,'purchase destination ticket upstairs')
 controller.metroGate();controller.metroGate(); // walk to scanner, then scan
 assert(ui.gateOpen,'valid ticket opens passenger gate');assert(Number.isInteger(ui.arrivalEta),'actual train countdown after scan');assert.equal(ui.arrivalTrack,1,'next clockwise station uses Track 1');assert(ui.arrivalEta<=43)
 console.log(st.name,'street & platform lift, timer, smooth transfers, vending and gate PASS')
}
// Walk toward a street lift from ordinary outdoor exploration, rather than
// arriving by teleport or metro. It must open the correct station HUD.
controller.clearZone()
const st=METRO_STATIONS[2],approach=stationPoint(st,12.4,23.5)
player.set(approach.x,controller.groundHeight(approach.x,approach.z),approach.z)
assert(!controller.recognizeStreetLift(false),'indoor/vehicle path cannot select street station')
assert(controller.recognizeStreetLift(true));assert.equal(ui.stationId,st.id);assert(ui.nearLift)
// Automatic open-door traversal without requiring an enter/exit button.
controller.goStationLift();controller.metroCallLift();until(()=>ui.liftCanEnter,'street cabin arrives')
const walk=(lat,along=20)=>{const p=stationPoint(st,lat,along);assert(controller.walkable(p.x,p.z,.25),'physical cabin path '+lat+','+along);player.set(p.x,controller.onFootHeight(p.x,p.z),p.z);controller.afterWalk();step()}
for(let l=8.5;l>=6.1;l-=.1)walk(l)
assert.equal(controller.zone,'lift');assert(controller.walkInLift);assert(!ui.liftTransfer,'no auto-glide when walking through door')
// A full-size cabin supports camera orbit, first person and character view.
assert.equal(ui.liftView,'third');let pose=controller.cameraPose(0,0);assert(!pose.hideAvatar,'default character view inside enlarged cabin');controller.toggleCamera();assert.equal(ui.liftView,'first');pose=controller.cameraPose(0,0);assert(pose.hideAvatar)
const base=Math.atan2(pose.target[0]-pose.position[0],pose.target[2]-pose.position[2])
let look={yaw:0,pitch:0}
for(let i=0;i<40;i++)look=transportCameraLook(look.yaw,look.pitch,-100,8,true,true,true)
assert(Math.abs(look.yaw)<=Math.PI&&look.pitch>.75)
pose=controller.cameraPose(Math.PI,0);const rear=Math.atan2(pose.target[0]-pose.position[0],pose.target[2]-pose.position[2]);assert(Math.abs(Math.atan2(Math.sin(rear-base),Math.cos(rear-base)))>3,'360 degree camera turns to rear')
controller.toggleCamera();assert.equal(ui.liftView,'third');assert(!controller.cameraPose(0,0).hideAvatar)

walk(6.5,20.4);walk(5.7,19.6);const moved=player.clone();step();assert(player.distanceTo(moved)<.001,'free cabin movement persists')
controller.metroTravelLift('platform');step();assert(!controller.walkable(...[stationPoint(st,3.75,20).x,stationPoint(st,3.75,20).z],.25),'moving cabin door remains interlocked')
until(()=>ui.canExitLift,'upper doors open');walk(6.1);for(let l=6.1;l>=3.25;l-=.1)walk(l)
assert.equal(controller.zone,'platform','walking out automatically changes to platform')
controller.release()
