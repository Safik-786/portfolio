import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,stationPoint} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},time=0,note=''
const t=createTransportController({scene,player,avatar,notify:v=>note=v,stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert(t.walkable(...end),'walkable route '+end);player.x=end[0];player.z=end[1];return true}})
const idle={throttle:0,brake:0,steer:0,vertical:0,handbrake:false}
const step=(dt=.25)=>{time+=dt*1000;t.step(dt,idle,time);t.afterWalk()}
assert(t.teleportTo('station:mosque'))
t.goTicketMachine();t.metroTicket('heritage');assert(ui.hasTicket);t.metroGate();t.metroGate();for(let i=0;i<10;i++)step()
assert.equal(ui.arrivalTrack,2);assert(ui.arrivalEta<=60)
let wait=0;while(!ui.canBoard&&wait<60){step();wait+=.25}
assert(ui.canBoard,'actual train matching platform ticket arrives '+JSON.stringify(ui));t.metroBoard('heritage',false);step()
assert.equal(t.zone,'train');assert(ui.passengerWalking);assert(t.passengerWalking)
t.movePassengerWalk(0,-1,.5,0);for(let i=0;i<10;i++){t.movePassengerWalk(-1,0,.2,0);step(.1)}
assert(t.passengerWalking);const p=player.clone();for(let i=0;i<100;i++)step();assert(player.distanceTo(p)>4,'visitor carried continuously by actual train')
let reached=false;for(let i=0;i<1500;i++){step();if(ui.stopName==='Jagannath Heritage'&&ui.doorsOpen){reached=true;break}}
assert(reached,'actual selected destination reached')
console.log('Pearl Mosque Track 2 actual arrival after '+wait+'s, paid walk-up boarding, freely mobile passenger and selected destination PASS')
