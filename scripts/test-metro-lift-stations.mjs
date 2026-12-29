import assert from 'node:assert/strict'
import * as THREE from 'three'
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
 const farTop=stationPoint(st,3.2,10);player.set(farTop.x,st.y,farTop.z);step();assert(!ui.nearLift,'far platform does not show call')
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
 controller.goTicketMachine();assert(ui.nearTicket,'walkable vending machine');controller.metroTicket();assert(ui.hasTicket,'purchase virtual ticket at street vending machine')
 controller.goStationLift();assert(ui.liftCanEnter);controller.metroEnterLift();until(()=>!ui.liftTransfer,'street entry')
 controller.metroTravelLift('platform');until(()=>ui.canExitLift,'platform landing opens')
 controller.metroLeaveLift();until(()=>controller.zone==='platform','exit to platform')
 const a=metroLiftApproachPoint(st);assert(Math.hypot(player.x-a.x,player.z-a.z)<.015);assert(controller.walkable(player.x,player.z))
 assert(ui.hasTicket,'ticket retained during lift trip')
 controller.metroGate();controller.metroGate(); // walk to scanner, then scan
 assert(ui.gateOpen,'valid ticket opens passenger gate')
 console.log(st.name,'street & platform lift, timer, smooth transfers, vending and gate PASS')
}
// Walk toward a street lift from ordinary outdoor exploration, rather than
// arriving by teleport or metro. It must open the correct station HUD.
controller.clearZone()
const st=METRO_STATIONS[2],approach=stationPoint(st,12.4,23.5)
player.set(approach.x,controller.groundHeight(approach.x,approach.z),approach.z)
assert(!controller.recognizeStreetLift(false),'indoor/vehicle path cannot select street station')
assert(controller.recognizeStreetLift(true));assert.equal(ui.stationId,st.id);assert(ui.nearLift)
controller.release()
