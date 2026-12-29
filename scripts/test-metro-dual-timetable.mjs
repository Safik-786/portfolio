import assert from 'node:assert/strict'
import {DUAL_TRACKS,DUAL_STATIONS,DUAL_TRACK_SEPARATION,TRACK2_STOP_ALONG} from '../src/three-world/metroDualLayout.js'
import {FLEET_SERVICES,FLEET_MIN_GAP,FLEET_WAIT_TARGET,fleetSnapshot,fleetArrival} from '../src/three-world/metroFleetTimetable.js'
import {stationPoint} from '../src/three-world/metroLayout.js'
const [a,b]=DUAL_TRACKS
assert.deepEqual(a.stations.map(s=>s.id),['tower','coastal','heritage','mosque','innovation','entertainment','railway','airport'])
assert.deepEqual(b.stations.map(s=>s.id),['tower','airport','railway','entertainment','innovation','mosque','heritage','coastal'])
for(const st of DUAL_STATIONS){
 const pa=a.point(a.stations.find(s=>s.id===st.id).distance),pb=b.point(b.stations.find(s=>s.id===st.id).distance)
 const expected=stationPoint(st,DUAL_TRACK_SEPARATION,TRACK2_STOP_ALONG)
 assert(Math.hypot(pb.x-expected.x,pb.z-expected.z)<.02,'opposite platform exact station position')
 assert(Math.abs(Math.hypot(pa.x-pb.x,pa.z-pb.z)-Math.hypot(DUAL_TRACK_SEPARATION,TRACK2_STOP_ALONG))<.02)
 assert(Math.abs(Math.cos(pa.heading-pb.heading)+1)<1e-5,'opposite directions on adjacent tracks')
}
let nearest=Infinity
for(let i=0;i<b.points.length;i+=4){
 const q=b.points[i]
 for(let j=0;j<a.points.length-1;j+=3){
  const p=a.points[j],r=a.points[Math.min(a.points.length-1,j+3)],dx=r.x-p.x,dz=r.z-p.z,t=Math.max(0,Math.min(1,((q.x-p.x)*dx+(q.z-p.z)*dz)/(dx*dx+dz*dz||1)))
  nearest=Math.min(nearest,Math.hypot(q.x-p.x-dx*t,q.z-p.z-dz*t))
 }
}
assert(nearest>8.9,'no crossing or converging tracks')
for(const service of FLEET_SERVICES){
 let max=0,min=Infinity
 for(let t=0;t<service.lap;t+=.5){
  const trains=fleetSnapshot(service,t)
  assert.equal(trains.length,service.trainCount)
  for(const train of trains){assert(train.speed>=0&&train.speed<25);if(train.doors>0)assert(train.speed===0&&train.station>=0)}
  const d=trains.map(v=>v.distance).sort((a,b)=>a-b)
  const gaps=d.map((v,i)=>i===d.length-1?d[0]+service.track.length-v:d[i+1]-v)
  min=Math.min(min,...gaps)
  assert(Math.min(...gaps)>=FLEET_MIN_GAP,'same-track train separation')
  for(const st of service.track.stations){
   const eta=fleetArrival(service,st.index,t)
   assert(eta&&eta.eta>=0&&eta.eta<=FLEET_WAIT_TARGET)
   max=Math.max(max,eta.eta)
  }
 }
 console.log('track',service.track.number,'trains',service.trainCount,'maximum actual scheduled wait',max.toFixed(2)+'s','minimum separation',min.toFixed(1)+'m')
}
console.log('Dual track timetable: all 8 stations aligned; two non-crossing routes, opposite directions, real moving virtual trains and <60s scheduled arrival PASS')
const {fastestMetroExpress,planMetroExpress,expressSpeedLimit}=await import('../src/three-world/metroFleetTimetable.js')
for(const from of DUAL_STATIONS)for(const to of DUAL_STATIONS){
 if(from.index===to.index)continue
 const trip=fastestMetroExpress(from.index,to.index);assert(trip)
 assert.equal(trip.nodes[0].speed,0);assert.equal(trip.nodes.at(-1).speed,0)
 assert(trip.nodes.slice(1,-1).every(p=>p.speed>0),'no unrequested intermediate station stops')
 assert(trip.duration>0&&Number.isFinite(trip.duration))
 for(const route of DUAL_TRACKS)assert(trip.duration<=planMetroExpress(route,from.index,to.index).duration+.001)
}
assert.equal(expressSpeedLimit(25,FLEET_MIN_GAP),0,'holds behind train in separation zone')
assert(expressSpeedLimit(25,FLEET_MIN_GAP+10)<6,'brake behind slow train')
assert.equal(expressSpeedLimit(25,1000),25)
const example=fastestMetroExpress(0,4)
console.log('Express route prototype: tower to Innovation City, track',example.track,'skips',example.skipped.length,'intermediate stations; travel time',Math.round(example.duration)+'s before headway restrictions')
