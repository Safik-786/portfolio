import assert from 'node:assert/strict'
import {makeMetroTransit,boardMetro,stepMetroTransit,closeMetroDoors,canSkipMetroStation,skipMetroStation,metroCanLeave,PRIVATE_DRIVER_DWELL} from '../src/three-world/metroTransit.js'
import {METRO_STATIONS,metroSpeedLimit,metroDistanceAhead} from '../src/three-world/metroLayout.js'
import {createForwardMetroFleet} from '../src/three-world/metroForwardFleet.js'
import {FLEET_MIN_GAP} from '../src/three-world/metroFleetTimetable.js'
const tick=(s,options={},dt=1/60)=>stepMetroTransit(s,dt,options)
function nextStop(quick){
 const s=makeMetroTransit(); assert(boardMetro(s,0,{driver:true,quickDriver:quick}));if(!quick)closeMetroDoors(s)
 let peak=0
 while(!s.stationStops&&s.elapsed<150){tick(s,{throttle:1});peak=Math.max(peak,s.speed);assert(s.speed<=metroSpeedLimit(s.distance,quick)+.3);if(s.speed>.025)assert.equal(s.doors,0)}
 assert.equal(s.station,1);assert.equal(s.distance,METRO_STATIONS[1].distance);assert.equal(s.speed,0)
 return {s,peak,time:s.elapsed}
}
const normal=nextStop(false),fast=nextStop(true)
assert(fast.time<normal.time*.8);assert(fast.peak>normal.peak)
for(let k=0;k<30&&!metroCanLeave(fast.s);k++)tick(fast.s)
assert(metroCanLeave(fast.s),'doors open automatically within half a second')
assert.equal(fast.s.dwell,PRIVATE_DRIVER_DWELL)
for(let k=0;k<60;k++)tick(fast.s)
assert(closeMetroDoors(fast.s,{start:true}),'short departure dwell')
const s=makeMetroTransit();boardMetro(s,0,{driver:true,quickDriver:true})
const fleet=createForwardMetroFleet()
let skipped=false,arrived=false,minGap=Infinity,lastDistance=s.distance
for(let k=0;k<60*300;k++){
 const dt=1/60,input=fleet.driverInput(s,{throttle:1},dt,s.elapsed),prev=s.distance
 tick(s,input,dt);const others=fleet.update(dt,s.elapsed,s)
 if(fleet.reserved&&s.phase==='moving'){
  assert.equal(others.length,0,'private driver track exclusive');for(const o of others)minGap=Math.min(minGap,metroDistanceAhead(s.distance,o.distance))
  assert(metroDistanceAhead(prev,s.distance)<.70,'no distance teleport')
 }
 if(!skipped&&canSkipMetroStation(s)){
  const old=s.target;assert(!skipMetroStation(s,(old+1)%METRO_STATIONS.length),'stale action rejected')
  assert(skipMetroStation(s,old));assert.equal(s.target,2);assert(!skipMetroStation(s,old));assert.equal(s.stationStops,0);skipped=true
 }
 if(s.stationStops){assert.equal(s.station,2,'skipped Puri and stopped at Jagannath');assert.equal(s.speed,0);assert.equal(s.distance,METRO_STATIONS[2].distance);arrived=true;break}
 lastDistance=s.distance
}
assert(skipped&&arrived,'skip works with exclusive private track');assert(minGap>=FLEET_MIN_GAP-.25,'train spacing preserved '+minGap)
assert(!canSkipMetroStation(s),'cannot skip stopped train');const passenger=makeMetroTransit();assert(!skipMetroStation(passenger,1))
console.log('Private game-driver stop:',normal.time.toFixed(1),'→',fast.time.toFixed(1),'s, peak',Math.round(normal.peak*3.6),'→',Math.round(fast.peak*3.6),'km/h; actual fleet gap',minGap.toFixed(1),'m; skip/doors PASS')
