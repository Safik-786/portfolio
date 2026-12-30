import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createBbsStreetFrontage,frontageTileLayout,frontageFootprint,frontageFootprintClear,frontageProtectedPoint,frontageOverlaps,FRONTAGE_TILE,FRONTAGE_GROUND} from '../src/three-world/regional/bbsStreetFrontage.js'
import {BBS_METRO_STATIONS,BBS_CITY_ROAD_EDGES} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
import {nearBbsMappedRoads} from '../src/three-world/regional/bbsRoadCorridors.js'
const root=new THREE.Group(),frontage=createBbsStreetFrontage(root)
let maxMesh=0,maxInstances=0,checked=0,allTypes=new Set(),bothSides=0,total=0
const all=new Map()
for(const station of BBS_METRO_STATIONS){
 const observer=station.anchor,origin={x:observer.x-90,z:observer.z+120},i=Math.floor(observer.x/FRONTAGE_TILE),j=Math.floor(observer.z/FRONTAGE_TILE),buildings=[]
 for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){const a=frontageTileLayout(x,z),b=frontageTileLayout(x,z);assert.deepEqual(a.map(v=>v.id),b.map(v=>v.id),'deterministic tile');buildings.push(...a)}
 if(nearBbsMappedRoads(observer.x,observer.z,0))assert(buildings.length>8,station.name+' has actual city street frontage')
 const roadSides=new Map()
 for(const b of buildings){
  all.set(b.id,b);allTypes.add(b.type)
  const sides=roadSides.get(b.roadId)??new Set();sides.add(b.side);roadSides.set(b.roadId,sides)
  assert.equal(b.floors,Math.floor(b.floors));assert.ok(b.h>2.9)
  const d=Math.hypot(b.road.x-b.x,b.road.z-b.z),dot=(b.road.x-b.x)*b.s+(b.road.z-b.z)*b.c;assert.ok(dot/d>.999,'facade faces actual roadside')
  for(const o of buildings)if(o.id>b.id)assert(!frontageOverlaps(b,o),'no overlapping building including cantilevered canopy/balcony')
  if(checked%11===0){assert(frontageFootprintClear(b),'full footprint stays outside road and protected public land');for(const p of [...frontageFootprint(b),b]){assert(openFootClearance(p.x,p.z,null)<-3.29);assert(!fleetReserved(p.x,p.z,2));assert(!frontageProtectedPoint(p.x,p.z))}}
  checked++;total++
 }
 bothSides+=[...roadSides.values()].filter(s=>s.size===2).length
 frontage.update(origin,observer);root.updateMatrixWorld(true)
 const stats=frontage.stats;assert.equal(stats.tiles,9);assert.equal(stats.buildings,buildings.length)
 maxMesh=Math.max(maxMesh,stats.visibleBatches);maxInstances=Math.max(maxInstances,stats.visibleInstances)
 assert(stats.visibleBatches<=155&&stats.visibleInstances<=12500,'bounded visible frontage geometry '+JSON.stringify(stats))
 console.log('PASS',station.name,stats.buildings,'active buildings;',stats.visibleBatches,'visible batches')
}
assert(total>1000&&bothSides>30,'substantial frontage on both sides of real mapped roads');assert.deepEqual([...allTypes].sort(),['commercial','hotel','house','office','shop'])
// Arbitrary floating-origin movement must preserve geometry and world
// positions without respawning the actual tile layout or drifting facades.
const hub=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station'),origin={x:hub.anchor.x,z:hub.anchor.z}
frontage.update(origin,hub.anchor);root.updateMatrixWorld(true)
const tile=frontage.root.children.find(o=>o.userData.buildings?.length),building=tile.userData.buildings[0],plinth=tile.children.find(o=>o.name==='Frontage plinth base silhouette')
const m=new THREE.Matrix4(),v=new THREE.Vector3(tile.userData.x,tile.userData.z,0);let found=false
for(let k=0;k<plinth.count;k++){plinth.getMatrixAt(k,m);const p=new THREE.Vector3().setFromMatrixPosition(m);if(Math.abs(p.x+tile.userData.x-building.x)<.02&&Math.abs(p.z+tile.userData.z-building.z)<.02&&Math.abs(p.y-.07)<.02){assert(p.y-.46/2<=FRONTAGE_GROUND,'foundation touches actual city ground');found=true;break}}
assert(found,'real rendered foundation instance')
const oldChildren=[...frontage.root.children];frontage.update({x:origin.x+100,z:origin.z-55},hub.anchor);root.updateMatrixWorld(true);assert.deepEqual(frontage.root.children,oldChildren);assert(Math.abs(tile.position.x-(tile.userData.x-origin.x-100))<.001);assert(Math.abs(tile.position.z-(tile.userData.z-origin.z+55))<.001)
let visible=0,hidden=0;for(const t of frontage.root.children)for(const o of t.children)if(o.userData.frontageDetail){if(o.visible)visible++;else hidden++}
assert(visible>0&&hidden>0,'fine facade detail enabled only near camera')
frontage.release();assert.equal(root.children.length,0,'frontage geometry disposed on leave')
// Actual city road creation mounts frontage in its own subtree with a
// separate count, preserving the 25 road tiles and adjacent walkable road.
const roads=createBbsCityRoadScene(root,{includeHighway:false});roads.update(origin,hub.anchor);assert.equal(roads.activeTiles,25);assert.equal(roads.frontageStats.tiles,9);assert(roads.frontageStats.buildings>80);roads.release();assert.equal(root.children.length,0)
console.log('PASS',all.size,'unique inspected buildings,',bothSides,'two-sided road sample groups, max',maxMesh,'visible frontage batches and',maxInstances,'instances')
