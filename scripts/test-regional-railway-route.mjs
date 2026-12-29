import assert from 'node:assert/strict'
import data from '../src/three-world/regional/data/puri-bhubaneswar-rail.json' with {type:'json'}
import {REGIONAL_ORIGIN,toSourceMeters as toRegionalMeters} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_RAIL_STATIONS,REGIONAL_RAIL_PASSENGER_STATIONS,REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_TRACKS,REGIONAL_RAIL_TRACK_SPACING,REGIONAL_RAIL_CENTERLINE,REGIONAL_RAIL_CHAINAGE,REGIONAL_RAIL_TILE_COUNT,regionalRailwayAt,regionalRailwayTrip,regionalRailwayTileRange,regionalRailwayNearest,regionalRailStationPoint,regionalRailwayFloatingOrigin,desiredRegionalRailwayTiles} from '../src/three-world/regional/regionalRailwayRoute.js'
assert.deepEqual(data.origin,REGIONAL_ORIGIN)
assert.deepEqual(REGIONAL_RAIL_STATIONS.map(s=>s.code),['PURI','MLT','JKDP','SIL','BRST','JPRD','DEG','KASR','MWQ','HPGM','KUR','RTN','SRKT','LGTR','BBS'])
assert.equal(REGIONAL_RAIL_PASSENGER_STATIONS.length,14)
assert(!REGIONAL_RAIL_PASSENGER_STATIONS.some(s=>s.code==='SRKT'),'block halt is not a passenger stop')
assert.equal(data.officialLengthKm,62.611)
assert(Math.abs(REGIONAL_RAIL_LENGTH-data.lengthMeters)<.1)
assert(Math.abs(REGIONAL_RAIL_LENGTH-62611)<1000,'OSM line agrees with documented rail distance')
assert(REGIONAL_RAIL_CENTERLINE.length>400&&data.wayIds.length===35,'mapped continuous alignment, not synthetic station-to-station lines')
for(let i=1;i<REGIONAL_RAIL_CHAINAGE.length;i++)assert(REGIONAL_RAIL_CHAINAGE[i]>REGIONAL_RAIL_CHAINAGE[i-1])
for(let i=0;i<REGIONAL_RAIL_STATIONS.length;i++){
 const s=REGIONAL_RAIL_STATIONS[i]
 if(i>0)assert(s.distance>REGIONAL_RAIL_STATIONS[i-1].distance)
 const coords=toRegionalMeters(s.lat,s.lon),p=regionalRailStationPoint(s.code)
 assert(Math.hypot(coords.x-p.x,coords.z-p.z)<65,'verified station proximity '+s.code)
 assert(Math.abs(s.distance-s.officialDistanceKm*1000)<1100,'official railway km match '+s.code)
 assert.equal(p.distance,s.distance)
}
assert.equal(REGIONAL_RAIL_STATIONS[0].distance,0)
assert.equal(REGIONAL_RAIL_STATIONS.at(-1).distance,REGIONAL_RAIL_LENGTH)
assert.equal(REGIONAL_RAIL_TRACKS.length,3)
for(let d=0;d<=REGIONAL_RAIL_LENGTH;d+=10){
 const p=[0,1,2].map(track=>regionalRailwayAt(d,track)),prev=[0,1,2].map(track=>regionalRailwayAt(Math.max(0,d-10),track))
 for(let j=0;j<3;j++){
  assert(Math.abs(Math.hypot(p[j].tx,p[j].tz)-1)<1e-8,'unit tangent')
  assert(Math.hypot(p[j].x-prev[j].x,p[j].z-prev[j].z)<12,'no abrupt gaps between game tracks')
 }
 for(let j=1;j<3;j++)assert(Math.abs(Math.hypot(p[j].x-p[j-1].x,p[j].z-p[j-1].z)-REGIONAL_RAIL_TRACK_SPACING)<1e-7,'3 distinct parallel tracks')
}
const outbound=regionalRailwayTrip('PURI','BBS',{service:'express'}),inbound=regionalRailwayTrip('BBS','PURI',{service:'local'})
assert.equal(outbound.trackIndex,0);assert.equal(inbound.trackIndex,2)
assert.deepEqual(outbound.stops.map(s=>s.code),['PURI','BBS'])
assert.deepEqual(inbound.stops.map(s=>s.code),[...REGIONAL_RAIL_PASSENGER_STATIONS].reverse().map(s=>s.code))
assert.equal(outbound.length,REGIONAL_RAIL_LENGTH)
assert.equal(inbound.length,REGIONAL_RAIL_LENGTH)
const forward=regionalRailwayAt(REGIONAL_RAIL_LENGTH*.4,2,1),backward=regionalRailwayAt(REGIONAL_RAIL_LENGTH*.4,2,-1)
assert.deepEqual([forward.x,forward.z],[backward.x,backward.z])
assert(Math.abs(forward.tx+backward.tx)+Math.abs(forward.tz+backward.tz)<1e-8)
assert.throws(()=>regionalRailwayTrip('PURI','SRKT'))
assert.throws(()=>regionalRailwayAt(1,3))
assert.throws(()=>regionalRailwayAt(NaN))
for(let i=0;i<REGIONAL_RAIL_TILE_COUNT;i++){
 const {start,end}=regionalRailwayTileRange(i)
 if(i+1<REGIONAL_RAIL_TILE_COUNT)assert.equal(end,regionalRailwayTileRange(i+1).start)
 else assert.equal(end,REGIONAL_RAIL_LENGTH)
 const p=regionalRailwayAt(start),nearest=regionalRailwayNearest(p.x,p.z),origin=regionalRailwayFloatingOrigin(start)
 assert(nearest.error<1e-5)
 assert(Math.abs(nearest.distance-start)<.1)
 assert(Math.abs(p.x-origin.x)<=256&&Math.abs(p.z-origin.z)<=256)
 assert(desiredRegionalRailwayTiles(start).length<=7)
}
console.log('PASS: real OSM '+(REGIONAL_RAIL_LENGTH/1000).toFixed(3)+'km / official 62.611km; 15 mapped landmarks, 14 passenger stations, 3 fictional game tracks, both directions, express/local order, continuous geometry, tile streaming')
