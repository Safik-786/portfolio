import assert from 'node:assert/strict'
import raw from '../src/three-world/regional/data/rasulgarh.json' with {type:'json'}
import * as r from '../src/three-world/regional/rasulgarhRoute.js'
import {OLD_TOWN_STOPS,OLD_TOWN_POINTS} from '../src/three-world/regional/oldTownRoute.js'
import {HIGHWAY_LENGTH,highwayAt} from '../src/three-world/regional/regionalRoute.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
assert.equal(dist(r.RASULGARH_GATE,OLD_TOWN_POINTS.at(-1)),0)
assert.equal(dist(r.RASULGARH_GATE,OLD_TOWN_STOPS.at(-1).park),0)
assert.ok(Math.abs(r.RASULGARH_HIGHWAY_EXIT-HIGHWAY_LENGTH)<.01)
assert.ok(dist(r.RASULGARH_HIGHWAY_GATE,highwayAt(HIGHWAY_LENGTH,r.RASULGARH_HIGHWAY_LATERAL))<.01)
const edgeMap=new Map(raw.roadNetwork.map(e=>[[...e.nodeIds].sort().join('/')+'/'+e.wayId,e]))
for(const [id,p] of Object.entries(r.RASULGARH_PATHS)){
 assert.ok(Math.abs(p.length-p.source.lengthMeters)<.01)
 assert.equal(p.source.nodeIds.length,p.source.wayIdsPerEdge.length+1)
 for(let i=1;i<p.source.nodeIds.length;i++){
  const [a,b]=p.source.nodeIds.slice(i-1,i+1),w=p.source.wayIdsPerEdge[i-1],e=edgeMap.get([a,b].sort().join('/')+'/'+w)
  assert.ok(e,id+': unmapped edge')
  assert.ok(e.directions.includes(e.nodeIds[0]===a?1:-1))
  const tag=e.tags
  for(const k of ['access','vehicle','motor_vehicle','motorcar'])assert.ok(!['no','private','permit','customers','destination'].includes(tag[k]))
  if(tag.oneway==='yes'||tag.junction==='roundabout')assert.equal(e.directions.length,1)
  assert.ok(dist(p.points[i],p.points[i-1])>0&&dist(p.points[i],p.points[i-1])<450)
 }
 for(const s of p.source.stops){const i=p.source.nodeIds.indexOf(raw.stops.find(x=>x.id===s.id).nodeId);assert.ok(i>=0);assert.ok(dist(p.at(s.distanceMeters),p.points[i])<.01)}
}
assert.ok(r.RASULGARH_LENGTH>7500&&r.RASULGARH_LENGTH<7600)
assert.equal(r.RASULGARH_STOPS.length,2)
assert.ok(r.RASULGARH_STOPS.every(s=>!s.parkingVerified))
assert.ok(dist(r.RASULGARH_MALL.entranceApproach,r.RASULGARH_MALL.exitApproach)>8)
assert.equal(dist(r.RASULGARH_MALL.footprint[0],r.RASULGARH_MALL.footprint.at(-1)),0)
assert.equal(dist(r.RASULGARH_MALL.privateEntrance[0],r.RASULGARH_MALL.entranceApproach),0)
assert.equal(dist(r.RASULGARH_MALL.privateExit.at(-1),r.RASULGARH_MALL.exitApproach),0)
assert.ok(r.RASULGARH_ROAD_NETWORK.every(e=>!['703274424','1567621536','703274423'].includes(e.wayId)))
assert.ok(raw.landmarks.square.flyover.every(e=>e.tags.bridge==='yes'))
console.log('Rasulgarh route: all public roads connected; mapped directions, mall footprint, private entrances, roundabout/flyover and endpoint validated.')
