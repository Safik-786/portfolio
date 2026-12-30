import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,stationPoint,METRO_TRACK_SEPARATION,METRO_BOARD_LATERAL} from '../src/three-world/metroLayout.js'
import {trackDoorAlong} from '../src/three-world/metroDualLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},time=0,queue=[],notice=''
const t=createTransportController({scene,player,avatar,notify:v=>notice=v,stop(){queue=[]},restoreWalking(){},onState:v=>ui=v,
 walkTo(end){queue=t.metroPlatformGroundRoute(end,.65);return !!queue.length}})
const idle={throttle:0,brake:0,steer:0,vertical:0,handbrake:false}
function tick(dt=.2){
 time+=dt*1000;t.step(dt,idle,time)
 if(t.zone==='platform'&&queue.length){
  // The same physical controller predicates guard every movement step.
  let remaining=5.0*dt
  while(queue.length&&remaining>0){const target=queue[0],dx=target[0]-player.x,dz=target[1]-player.z,d=Math.hypot(dx,dz);if(d<.001){queue.shift();continue}
   const step=Math.min(remaining,d,.12),x=player.x+step*dx/d,z=player.z+step*dz/d
   if(!t.walkable(x,z)){queue=[];break}player.set(x,t.onFootHeight(x,z),z);remaining-=step
   t.afterWalk();if(t.zone!=='platform'){queue=[];break}
  }
 }
 if(t.zone==='train'&&ui.passengerWalking&&ui.passengerExitRequested)t.movePassengerWalk(0,0,dt,0)
 t.afterWalk()
}
function wait(check,max=2500,label='condition'){console.log('wait',label,ui.stationName);for(let i=0;i<max;i++){tick();if(check())return}throw Error('Timeout '+label+' '+JSON.stringify({zone:t.zone,station:ui.stationName,track:ui.arrivalTrack,ticket:ui.ticketDestination,note:notice,player:player.toArray(),queue}))}
function ride(origin,dest,track){
 assert.equal(ui.stationId,METRO_STATIONS[origin].id)
 t.goTicketMachine();wait(()=>ui.nearTicket,350,'physically approach ticket counter')
 t.metroTicket(METRO_STATIONS[dest].id);assert(ui.hasTicket&&ui.ticketPlan.track===track)
 assert.equal(t.metroWayfindingStatus()?.id,'metro-gate-'+origin+'-'+(track+1));assert(t.metroWayfindingStatus().visible,'visible ticket arrow')
 // Go to actual scanner. Gate traversal follows its moving interlock.
 t.metroGate();wait(()=>ui.nearGate,300,'scanner approach')
 t.metroGate();wait(()=>ui.gateOpen,100,'scan')
 wait(()=>t.metroWayfindingStatus()?.id?.startsWith('metro-platform-'),300,'assigned-track world arrow');assert(t.metroWayfindingStatus().visible,'visible assigned-track arrow')
 wait(()=>ui.canBoard,1000,'matching open train')
 assert.equal(ui.arrivalTrack,track+1)
 t.metroBoard(METRO_STATIONS[dest===7?0:dest+1].id,false);assert.equal(t.zone,'platform','cannot board with a different destination')
 t.metroBoard(METRO_STATIONS[dest].id,false);wait(()=>t.zone==='train',500,'physical train entry')
 assert(ui.passengerWalking&&t.metroWayfindingStatus()===null)
 const stops=[]
 for(let i=0;i<3000;i++){
  tick()
  if(ui.doorsOpen&&ui.stopName&&stops.at(-1)!==ui.stopName)stops.push(ui.stopName)
  if(ui.atTicketDestination&&ui.doorsOpen)break
 }
 assert(ui.atTicketDestination&&ui.doorsOpen,'actual train reaches intended destination')
 if(Math.abs(origin-dest)===1)assert(stops.every(name=>name===METRO_STATIONS[origin].name||name===METRO_STATIONS[dest].name),'no opposite direction stops '+stops)
 t.metroExit();wait(()=>t.zone==='platform',300,'disembark')
 assert.equal(ui.stationId,METRO_STATIONS[dest].id);assert(!ui.hasTicket)
 return stops
}
assert(t.teleportTo('station:tower'))
console.log('1→4',ride(0,3,0));console.log('4→5',ride(3,4,0));console.log('5→4',ride(4,3,1))
t.release();console.log('Consecutive actual Puri journeys 1→4→5→4, correct paid gate, directional arrow and physically boarded train PASS')
