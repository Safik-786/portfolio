import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,metroLiftPoint,metroLiftApproachPoint,metroStreetPoint} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},now=0,chimes=0
const controller=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onLiftArrival:()=>chimes++,walkTo(end){assert(controller.walkable(...end),`walkable target ${end}`);player.x=end[0];player.z=end[1];return true}})
const step=()=>controller.step(.25,{throttle:0,brake:0,steer:0,vertical:0},now+=250)
const until=(pred,desc)=>{for(let i=0;i<200;i++){if(pred())return;step()}assert.fail(desc+': '+JSON.stringify(ui))}
for(const st of METRO_STATIONS){
 assert(controller.teleportTo('station:'+st.id));controller.goStationLift();assert(ui.nearLift,st.name)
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
controller.release()
