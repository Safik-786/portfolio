import assert from 'node:assert/strict'
import * as THREE from 'three'
import {bbsMappedRoadSegments,bbsJunctionFinishes,mappedRoadClearance,mappedRoadAt,mappedRouteElevation} from '../src/three-world/regional/bbsRoadCorridors.js'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
import {toRegionalMeters} from '../src/three-world/regional/regionalRoute.js'
import {openRoadClearance,locateOpenRoad} from '../src/three-world/regional/openRoadLayout.js'
const edges=bbsMappedRoadSegments(),BBS_JUNCTION_FINISHES=bbsJunctionFinishes()
const names=['325359753','325359754','26754775','874624725','466615090','218526248','44948644','44948707','286065164']
for(const id of names){
 const list=edges.filter(s=>s.id===id);assert(list.length>10,id+' mapped road')
 assert(Math.max(...list.map(s=>s.a.y))>5,id+' actual elevated span')
 for(const s of list)assert(Math.abs(s.b.y-s.a.y)/Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z)<.12,id+' maximum continuous ramp slope')
}
const center=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:(a.y+b.y)/2})
const span=edges.find(s=>s.id==='325359753'&&s.a.y>6&&s.b.y>6&&mappedRoadClearance((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,0)<-.9)
assert(span,'isolated upper deck')
const p=center(span.a,span.b),heading=Math.atan2(span.b.x-span.a.x,span.b.z-span.a.z)
assert(openRoadClearance(p.x,p.z,p.y)>2,'car can drive upper deck')
assert(mappedRoadClearance(p.x,p.z,0)<0,'no virtual ground bridge')
assert(Math.abs(locateOpenRoad(p.x,p.z,null,p.y).y-p.y)<.15,'car rides matching layer')
assert(Math.abs(mappedRouteElevation({...p,heading}).y-p.y)<.15,'bus route rises on bridge')
const scene=new THREE.Group(),roads=createBbsCityRoadScene(scene,{includeHighway:false})
roads.update(p,p);scene.updateMatrixWorld(true)
const meshes=[];scene.traverse(o=>{if(o.name==='Connected mapped transit carriageway')meshes.push(o)})
const ray=new THREE.Raycaster(new THREE.Vector3(0,15,0),new THREE.Vector3(0,-1,0),0,20)
const hits=ray.intersectObjects(meshes)
assert(hits.some(h=>Math.abs(h.point.y-p.y)<.15),'rendered road elevation matches collision')
const crossing=edges.find(s=>s.id==='874624727');assert(crossing,'Rasulgarh roundabout surface')
for(const c of [[20.2953,85.8572],[20.2914,85.8565],[20.2666,85.8431],[20.2715,85.7952]]){
 const q=toRegionalMeters(...c);assert(edges.some(s=>Math.hypot(s.a.x-q.x,s.a.z-q.z)<150),'mapped approach '+c)
 roads.update(q,q);assert.equal(roads.activeTiles,25)
}
assert(BBS_JUNCTION_FINISHES.length>15,'street crossings')
roads.release();assert.equal(scene.children.length,0)
console.log('PASS: OSM Rasulgarh/Bomikhal/Satya Nagar/NH16 west bridge decks, grade and collision, real mapped terminal and mall approaches, bounded tiles and junction finishing')
