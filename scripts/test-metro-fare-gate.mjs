import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,stationPoint} from '../src/three-world/metroLayout.js'
import {FARE_GATE_Z,FARE_GATE_CENTER,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH,PLATFORM_TICKET_OFFSETS,searchMetroDestinations} from '../src/three-world/metroFareGate.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui,now=0,goal
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert(t.walkable(...end),'reachable target');goal=end;return true}})
const step=(n=1)=>{for(let i=0;i<n;i++)t.step(.05,{throttle:0,brake:0,steer:0,vertical:0},now+=50)}
const place=(s,l,a)=>{const p=stationPoint(s,l,a);player.set(p.x,s.y,p.z)}
for(const s of METRO_STATIONS){
 assert(t.teleportTo('station:'+s.id),'unpaid spawn')
 place(s,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH)
 const lane=s.index===0?5.95:FARE_GATE_CENTER,inside=stationPoint(s,lane,FARE_GATE_Z-3),gate=stationPoint(s,lane,FARE_GATE_Z)
 assert(!t.walkable(inside.x,inside.z),'unpaid user cannot enter boarding zone')
 assert(!t.walkable(gate.x,gate.z),'physical closed gate')
 t.metroGate();step(20);assert(!ui.fareGateOpen&&!ui.gateOpen,'invalid scan never opens gate')
 // Actual ticket machine and explicit scan, then wait for the real glass leaves.
 place(s,7.48-1.16,PLATFORM_TICKET_OFFSETS[0]);const dest=METRO_STATIONS[(s.index+1)%METRO_STATIONS.length].id
 t.metroTicket(dest);assert(ui.hasTicket)
 place(s,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH);t.metroGate();assert(ui.gateOpen&&ui.fareGateMoving)
 assert(!t.walkable(gate.x,gate.z),'animation not yet passable')
 step(15);assert(ui.fareGateOpen&&!ui.fareGateMoving)
 const station=scene.getObjectByName(s.name),leaves=[]
 station.traverse(o=>{if(o.name==='Swinging glass fare gate leaf')leaves.push(o)})
 assert.equal(leaves.length,2);assert(leaves.every(l=>Math.abs(l.rotation.y)>1.5),'both actual gate leaves open')
 for(const x of [2.4,7.05]){const p=stationPoint(s,x,FARE_GATE_Z);assert(!t.walkable(p.x,p.z),'fixed side panels prevent bypass')}
 for(let a=1.3;a>=-1.2;a-=.05){const p=stationPoint(s,lane,FARE_GATE_Z+a);assert(t.walkable(p.x,p.z),'open lane');player.set(p.x,s.y,p.z);t.afterWalk();step()}
 step(20);assert(!ui.fareGateOpen&&!ui.fareGateMoving,'closes behind visitor')
 assert(leaves.every(l=>Math.abs(l.rotation.y)<.001),'visible glass leaves closed')
 assert(ui.gateOpen,'ticket remains valid for boarding')
 assert(t.walkable(inside.x,inside.z),'paid visitor can reach platform')
 assert(searchMetroDestinations(METRO_STATIONS,s.id,'').length===7)
 console.log(s.name,'unpaid restriction, real scan, moving leaves, pass and close PASS')
}
assert.equal(searchMetroDestinations(METRO_STATIONS,'tower','Jagannath Temple')[0].id,'heritage')
assert.equal(searchMetroDestinations(METRO_STATIONS,'tower','casino mall')[0].id,'entertainment')
assert.equal(searchMetroDestinations(METRO_STATIONS,'tower','railway')[0].id,'railway')
assert.deepEqual(searchMetroDestinations(METRO_STATIONS,'tower','zzzz'),[])
t.release()
