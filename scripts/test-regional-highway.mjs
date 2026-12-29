import assert from 'node:assert/strict'
import * as THREE from 'three'
import {HIGHWAY_LENGTH,HIGHWAY_TILE_LENGTH,HIGHWAY_TILE_COUNT,HIGHWAY_CROSS_SECTION,highwayTileRange,highwayAt,nearestHighway,toRegionalMeters,toLatLon,floatingOrigin,desiredHighwayTiles} from '../src/three-world/regional/regionalRoute.js'
import {createRegionalMaterials,makeHighwayTile,createHighwayStreamer} from '../src/three-world/regional/regionalHighwayGeometry.js'
assert(HIGHWAY_LENGTH>20000&&HIGHWAY_LENGTH<23000)
assert.equal(HIGHWAY_CROSS_SECTION.lanesPerSide,2)
assert.equal(HIGHWAY_CROSS_SECTION.laneWidth,3.5)
assert.equal(highwayTileRange(0).start,0)
assert.equal(highwayTileRange(HIGHWAY_TILE_COUNT-1).end,HIGHWAY_LENGTH)
for(let i=1;i<HIGHWAY_TILE_COUNT;i++)assert.equal(highwayTileRange(i-1).end,highwayTileRange(i).start)
const coordinate=toRegionalMeters(20.3,85.87),round=toLatLon(coordinate.x,coordinate.z)
assert(Math.abs(round.lat-20.3)<1e-8&&Math.abs(round.lon-85.87)<1e-8)
for(const d of [0,512,1130,3262,5108,10000,15000,HIGHWAY_LENGTH]){
 const p=highwayAt(d),l=highwayAt(d,-6.45),r=highwayAt(d,6.45)
 assert(Math.abs(Math.hypot(l.x-r.x,l.z-r.z)-12.9)<.001)
 assert(Math.abs(p.tx*p.nx+p.tz*p.nz)<.0001)
 const n=nearestHighway(p.x,p.z);assert(Math.abs(n.distance-d)<10)
 assert(Math.abs(n.lateral)<1)
 const o=floatingOrigin(d);assert(Math.abs(p.x-o.x)<=256&&Math.abs(p.z-o.z)<=256)
}
const materials=createRegionalMaterials()
const a=makeHighwayTile(0,materials),b=makeHighwayTile(1,materials)
for(const tile of [a,b]){
 assert(tile.children.length<=12,'batched material draws')
 for(const mesh of tile.children)assert(mesh.geometry.attributes.position.count>0)
 const road=tile.children.find(o=>o.name==='road');assert(road)
 const normals=road.geometry.attributes.normal
 assert(normals.getY(0)>.98,'road visible from above')
}
const aEnd=highwayAt(HIGHWAY_TILE_LENGTH),bStart=highwayAt(highwayTileRange(1).start)
assert.deepEqual(aEnd,bStart)
const scene=new THREE.Group(),streamer=createHighwayStreamer(scene)
assert.equal(streamer.update(0).activeTiles.length,5)
for(let d=0;d<HIGHWAY_LENGTH;d+=731){const s=streamer.update(d);assert(s.activeTiles.length<=7);assert.equal(scene.children.length,s.activeTiles.length)}
const tail=streamer.update(HIGHWAY_LENGTH);assert(tail.activeTiles.includes(HIGHWAY_TILE_COUNT-1))
const reverse=streamer.update(15000,-1);assert.deepEqual(reverse.activeTiles,desiredHighwayTiles(15000,{direction:-1}))
streamer.release();assert.equal(scene.children.length,0)
for(const tile of [a,b])tile.traverse(o=>o.geometry?.dispose());for(const m of Object.values(materials))m.dispose()
console.log('Regional NH316: '+(HIGHWAY_LENGTH/1000).toFixed(3)+'km compact regional and urban alignment, '+HIGHWAY_TILE_COUNT+' streamed tiles, true four lanes, upward road normals, bounded floating-origin transforms and complete route traversal PASS')
