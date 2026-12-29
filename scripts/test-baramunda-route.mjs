import assert from 'node:assert/strict'
import raw from '../src/three-world/regional/data/baramunda.json' with {type:'json'}
import * as r from '../src/three-world/regional/baramundaRoute.js'
import {OLD_TOWN_STOPS,OLD_TOWN_POINTS} from '../src/three-world/regional/oldTownRoute.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
assert.equal(dist(r.BARAMUNDA_GATE,OLD_TOWN_POINTS.at(-1)),0)
assert.equal(dist(r.BARAMUNDA_GATE,OLD_TOWN_STOPS.at(-1).park),0)
const edgeMap=new Map(raw.roadNetwork.map(e=>[[...e.nodeIds].sort().join('/')+'/'+e.wayId,e]))
for(const [id,p] of Object.entries(r.BARAMUNDA_PATHS)){
 assert.ok(Math.abs(p.length-p.source.lengthMeters)<.01)
 assert.equal(p.source.nodeIds.length,p.source.wayIdsPerEdge.length+1)
 for(let i=1;i<p.source.nodeIds.length;i++){
  const [a,b]=p.source.nodeIds.slice(i-1,i+1),w=p.source.wayIdsPerEdge[i-1],e=edgeMap.get([a,b].sort().join('/')+'/'+w)
  assert.ok(e,id+': unmapped edge')
  assert.ok(e.directions.includes(e.nodeIds[0]===a?1:-1))
  for(const k of ['access','vehicle','motor_vehicle','motorcar'])assert.ok(!['no','private','permit','customers','destination'].includes(e.tags[k]))
  if(e.tags.oneway==='yes'||e.tags.junction==='roundabout')assert.equal(e.directions.length,1)
  assert.ok(dist(p.points[i],p.points[i-1])>0&&dist(p.points[i],p.points[i-1])<500)
 }
 for(const s of p.source.stops){const i=p.source.nodeIds.indexOf(raw.stops.find(x=>x.id===s.id).nodeId);assert.ok(i>=0);assert.ok(dist(p.at(s.distanceMeters),p.points[i])<.01)}
 assert.ok(!p.source.nodeIds.includes('12280792252'),'do not route across south wedge barrier')
 assert.ok(!p.source.wayIdsPerEdge.includes('1521184855'),'motor_vehicle=no section')
 assert.ok(!p.source.wayIdsPerEdge.includes('1366200403'),'bus-only terminal road')
}
assert.equal(r.BARAMUNDA_STOPS.length,3)
assert.ok(r.BARAMUNDA_STOPS.every(s=>!s.parkingVerified))
const [bus,k,u]=r.BARAMUNDA_STOPS
assert.ok(bus.distance<k.distance&&k.distance===u.distance)
assert.equal(dist(k.park,u.park),0)
for(const g of [r.BARAMUNDA_TERMINAL,r.KHANDAGIRI_CAVES,r.UDAYAGIRI_CAVES])assert.equal(dist(g.precinct[0],g.precinct.at(-1)),0)
assert.equal(dist(r.BARAMUNDA_TERMINAL.building[0],r.BARAMUNDA_TERMINAL.building.at(-1)),0)
assert.ok(dist(r.KHANDAGIRI_CAVES.gate,r.UDAYAGIRI_CAVES.gate)>20)
assert.ok(dist(k.park,r.KHANDAGIRI_CAVES.gate)>100&&dist(u.park,r.UDAYAGIRI_CAVES.gate)>70)
assert.equal(r.UDAYAGIRI_CAVES.caves.length,3)
assert.ok(r.UDAYAGIRI_CAVES.trails.some(t=>t.kind==='steps'))
assert.ok(r.KHANDAGIRI_CAVES.trails.some(t=>t.stepCount===66))
assert.equal(r.KHANDAGIRI_CAVES.terrainSurveyed,false)
assert.equal(r.UDAYAGIRI_CAVES.terrainSurveyed,false)
assert.ok(dist(r.BARAMUNDA_RETURN_POINTS.at(-1),r.BARAMUNDA_GATE)<.01)
console.log('Baramunda route: verified directed public roads, shared cave approach, separate gates and mapped paths, bus-only and car-barrier exclusions.')
