import assert from 'node:assert/strict'
import data from '../src/three-world/regional/data/puri-bhubaneswar-rail.json' with {type:'json'}
import {REGIONAL_ORIGIN,nearestHighway} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_RAIL_REFERENCE,REGIONAL_RAIL_REFERENCE_STATIONS,REGIONAL_RAIL_STATIONS,REGIONAL_RAIL_PASSENGER_STATIONS,REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_TRACKS,REGIONAL_RAIL_TRACK_SPACING,REGIONAL_RAIL_CENTERLINE,REGIONAL_RAIL_CHAINAGE,REGIONAL_RAIL_TILE_COUNT,regionalRailwayAt,regionalRailwayTrip,regionalRailwayTileRange,regionalRailwayNearest,regionalRailStationPoint,regionalRailwayFloatingOrigin,desiredRegionalRailwayTiles} from '../src/three-world/regional/regionalRailwayRoute.js'
import {OLD_TOWN_BBS} from '../src/three-world/regional/oldTownRoute.js'
import {railToOdisha} from '../src/three-world/odishaMapCoordinates.js'
assert.deepEqual(data.origin,REGIONAL_ORIGIN)
assert.equal(data.officialLengthKm,62.611)
assert(REGIONAL_RAIL_REFERENCE.length>400&&data.wayIds.length===35)
assert.equal(REGIONAL_RAIL_REFERENCE_STATIONS.length,15)
assert.deepEqual(REGIONAL_RAIL_PASSENGER_STATIONS.map(s=>s.code),['PURI','SIL','PIPILI','DHAULI','BBS'])
assert(REGIONAL_RAIL_LENGTH<19000&&REGIONAL_RAIL_LENGTH>10000)
assert.equal(REGIONAL_RAIL_STATIONS[0].distance,0)
assert.equal(REGIONAL_RAIL_STATIONS.at(-1).distance,REGIONAL_RAIL_LENGTH)
assert.deepEqual([REGIONAL_RAIL_STATIONS.at(-1).x,REGIONAL_RAIL_STATIONS.at(-1).z],[OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.center.z])
assert.equal(REGIONAL_RAIL_TRACKS.length,3)
for(let i=1;i<REGIONAL_RAIL_CHAINAGE.length;i++){assert(REGIONAL_RAIL_CHAINAGE[i]>REGIONAL_RAIL_CHAINAGE[i-1]);assert(REGIONAL_RAIL_CENTERLINE[i].z<=REGIONAL_RAIL_CENTERLINE[i-1].z,'no geographical backtracking')}
for(const s of REGIONAL_RAIL_STATIONS){const p=regionalRailStationPoint(s.code);assert.equal(p.distance,s.distance);assert.deepEqual(railToOdisha(p),p,'no double projection of compact rail coords')}
for(let d=0;d<=REGIONAL_RAIL_LENGTH;d+=10){
 const p=[0,1,2].map(track=>regionalRailwayAt(d,track)),prev=[0,1,2].map(track=>regionalRailwayAt(Math.max(0,d-10),track))
 const h=nearestHighway(p[1].x,p[1].z)
 assert(h.lateral<0,'rail stays west/left of NH316');assert(h.error>45,'rail and road remain physically distinct')
 const q=regionalRailwayAt(Math.min(REGIONAL_RAIL_LENGTH,d+30),1)
 assert(Math.abs(Math.atan2(Math.sin(q.heading-p[1].heading),Math.cos(q.heading-p[1].heading)))<.36,'gentle curves')
 const r=regionalRailwayAt(Math.min(REGIONAL_RAIL_LENGTH,d+10),1);assert(Math.abs(Math.atan2(Math.sin(r.heading-p[1].heading),Math.cos(r.heading-p[1].heading)))<.06,'smooth heading change across 10m')
 for(let j=0;j<3;j++){assert(Math.abs(Math.hypot(p[j].tx,p[j].tz)-1)<1e-8);assert(Math.hypot(p[j].x-prev[j].x,p[j].z-prev[j].z)<12)}
 for(let j=1;j<3;j++)assert(Math.abs(Math.hypot(p[j].x-p[j-1].x,p[j].z-p[j-1].z)-REGIONAL_RAIL_TRACK_SPACING)<1e-7)
}
const outbound=regionalRailwayTrip('PURI','BBS',{service:'express'}),inbound=regionalRailwayTrip('BBS','PURI',{service:'local'})
assert.equal(outbound.trackIndex,0);assert.equal(inbound.trackIndex,2)
assert.deepEqual(outbound.stops.map(s=>s.code),['PURI','SIL','PIPILI','DHAULI','BBS'])
assert.deepEqual(inbound.stops.map(s=>s.code),['BBS','DHAULI','PIPILI','SIL','PURI'])
assert.equal(outbound.length,REGIONAL_RAIL_LENGTH);assert.equal(inbound.length,REGIONAL_RAIL_LENGTH)
const forward=regionalRailwayAt(REGIONAL_RAIL_LENGTH*.4,2,1),backward=regionalRailwayAt(REGIONAL_RAIL_LENGTH*.4,2,-1)
assert.deepEqual([forward.x,forward.z],[backward.x,backward.z])
assert(Math.abs(forward.tx+backward.tx)+Math.abs(forward.tz+backward.tz)<1e-8)
assert.throws(()=>regionalRailwayTrip('PURI','SRKT'));assert.throws(()=>regionalRailwayAt(1,3));assert.throws(()=>regionalRailwayAt(NaN))
for(let i=0;i<REGIONAL_RAIL_TILE_COUNT;i++){
 const {start,end}=regionalRailwayTileRange(i);if(i+1<REGIONAL_RAIL_TILE_COUNT)assert.equal(end,regionalRailwayTileRange(i+1).start);else assert.equal(end,REGIONAL_RAIL_LENGTH)
 const p=regionalRailwayAt(start),nearest=regionalRailwayNearest(p.x,p.z),origin=regionalRailwayFloatingOrigin(start)
 assert(nearest.error<1e-5);assert(Math.abs(nearest.distance-start)<.1);assert(Math.abs(p.x-origin.x)<=256&&Math.abs(p.z-origin.z)<=256);assert(desiredRegionalRailwayTiles(start).length<=7)
}
console.log('PASS: '+(REGIONAL_RAIL_LENGTH/1000).toFixed(2)+'km compact shared world railway, west of NH316, gentle bends, 3 intermediate stops, 3 parallel tracks, original source preserved')
