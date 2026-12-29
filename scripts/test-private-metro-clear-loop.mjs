import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetroTransit,boardMetro,stepMetroTransit,metroCanLeave,leaveMetro,skipMetroStation,canSkipMetroStation,closeMetroDoors} from '../src/three-world/metroTransit.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {createForwardMetroFleet} from '../src/three-world/metroForwardFleet.js'
import {FLEET_SERVICES,fleetSnapshot} from '../src/three-world/metroFleetTimetable.js'
import {makeMetro} from '../src/three-world/metroGeometry.js'
const s=makeMetroTransit();s.homeStation=0
const fleet=createForwardMetroFleet();assert(fleet.snapshot().length>0)
assert(boardMetro(s,0,{driver:true,quickDriver:true}))
const visited=new Set()
for(let i=0;i<60*420&&visited.size<METRO_STATIONS.length;i++){
 const dt=1/60,input=fleet.driverInput(s,{throttle:1},dt,s.elapsed)
 assert(fleet.reserved&&!fleet.waiting&&input.speedCap===undefined,'exclusive manual track not throttled by public fleet')
 stepMetroTransit(s,dt,input);assert.equal(fleet.update(dt,s.elapsed,s).length,0)
 assert(fleetSnapshot(FLEET_SERVICES[1],s.elapsed).length>0,'opposite passenger service stays active')
 if(s.station>=0&&s.speed===0&&s.doors>=.999&&s.stationStops){visited.add(s.station);if(s.dwell===0)closeMetroDoors(s,{start:true})}
}
assert.equal(visited.size,8,'driver completes full loop without any blockers');assert(visited.has(METRO_STATIONS.find(s=>s.id==='mosque').index))
assert.equal(s.station,0);assert(metroCanLeave(s));assert(leaveMetro(s,0));fleet.update(.01,s.elapsed,s);assert(!fleet.reserved&&fleet.snapshot().length>0,'public service restored at safe home bay')
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const scene=new THREE.Group(),metro=makeMetro(scene);metro.updateFleet(10,null,null)
assert(metro.forwardExteriors.some(t=>t.root.visible))
metro.updateFleet(10,null,null,[]);assert(metro.forwardExteriors.every(t=>!t.root.visible),'all stale forward train clones hidden');assert(metro.reverseExteriors.some(t=>t.root.visible),'reverse train geometry remains visible')
console.log('PASS: private metro complete loop, Pearl Mosque passed, exclusive forward track, live opposite trains, no ghost blockers, normal service restored')
