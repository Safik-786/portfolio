import assert from 'node:assert/strict'
import raw from '../src/three-world/regional/data/airport-public.json' with {type:'json'}
import * as r from '../src/three-world/regional/bbiAirportRoute.js'
import {OLD_TOWN_STOPS,OLD_TOWN_POINTS} from '../src/three-world/regional/oldTownRoute.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
assert.equal(dist(r.BBI_AIRPORT_GATE,OLD_TOWN_POINTS.at(-1)),0)
assert.equal(dist(r.BBI_AIRPORT_MUSEUM_GATE,OLD_TOWN_STOPS.find(s=>s.id==='state-museum').park),0)
const edgeMap=new Map(raw.roadNetwork.map(e=>[[...e.nodeIds].sort().join('/')+'/'+e.wayId,e]))
const forecourt=new Set(['26764962','315123462','315123463','315123464','315123465','741810439','741810441','741810443','741810444','742043010','742043017','742043018','874555167','874555168','896085782','1208791982','1208795189','1208795190','1209072898','896085792'])
for(const [id,p] of Object.entries(r.BBI_AIRPORT_PATHS)){
 assert.ok(Math.abs(p.length-p.source.lengthMeters)<.01)
 assert.equal(p.source.nodeIds.length,p.source.wayIdsPerEdge.length+1)
 for(let i=1;i<p.source.nodeIds.length;i++){
  const [a,b]=p.source.nodeIds.slice(i-1,i+1),w=p.source.wayIdsPerEdge[i-1],e=edgeMap.get([a,b].sort().join('/')+'/'+w)
  assert.ok(e,id+': unmapped edge')
  assert.ok(e.directions.includes(e.nodeIds[0]===a?1:-1))
  for(const k of ['access','vehicle','motor_vehicle','motorcar'])assert.ok(!['no','private','permit','customers','destination'].includes(e.tags[k]))
  if(e.tags.oneway==='yes'||e.tags.junction==='roundabout')assert.equal(e.directions.length,1)
  assert.ok(dist(p.points[i],p.points[i-1])>0&&dist(p.points[i],p.points[i-1])<500)
  // Terminal-vicinity route is confined to public passenger frontage roads.
  if(e.points.some(([lat,lon])=>lat>=20.2515&&lat<=20.257&&lon<85.8205))assert.ok(forecourt.has(w))
 }
 for(const s of p.source.stops){const i=p.source.nodeIds.indexOf(raw.stops.find(x=>x.id===s.id).nodeId);assert.ok(i>=0);assert.ok(dist(p.at(s.distanceMeters),p.points[i])<.01)}
}
for(const g of [r.BBI_AIRPORT_T1,r.BBI_AIRPORT_T2,r.BBI_AIRPORT_LINK_BUILDING,...r.BBI_AIRPORT_PARKING])assert.equal(dist(g.footprint[0],g.footprint.at(-1)),0)
assert.equal(r.BBI_AIRPORT_STOPS.length,3)
assert.ok(r.BBI_AIRPORT_STOPS.every(s=>!s.parkingVerified))
assert.ok(r.BBI_AIRPORT_PARKING.some(p=>p.publicAccessTagged))
assert.ok(dist(r.BBI_AIRPORT_T1.publicApproach,r.BBI_AIRPORT_T2.publicApproach)>150)
assert.ok(dist(r.BBI_AIRPORT_RETURN_POINTS.at(-1),r.BBI_AIRPORT_GATE)<.01)
assert.equal(Object.keys(raw.landmarks).sort().join(','),'linkBuilding,square,surfaceParking,t1,t2','only public passenger-side landmarks')
console.log('BPI airport public routes: exact Old Town connections, directed roads, public forecourt-only routes, terminal footprints and distinct public approach points verified.')
