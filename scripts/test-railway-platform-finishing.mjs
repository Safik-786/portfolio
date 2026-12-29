import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_PLATFORMS,intercityYardWalkable,intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {railPlatformNotices} from '../src/three-world/intercity/railAnnouncements.js'
const yard=makeIntercityRailYard({parked:false,terminal:true}),root=yard.root;root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const p of INTERCITY_PLATFORMS){
 for(let x=-54.5;x<55;x+=3.8)for(const z of [p.z-2.5,p.z+2.5]){
  assert(intercityYardWalkable(x,z),'clear passenger walkway')
  const h=intercityYardHeight(x,z);ray.set(new THREE.Vector3(x,h+.09,z),down);ray.far=.18
  assert(ray.intersectObject(root,true).some(v=>Math.abs(v.point.y-h)<.012),'solid, flush platform tiles '+p.number)
 }
 assert(!intercityYardWalkable(-48,p.z),'planted column footprint excluded')
}
for(let z=-32.05;z>=-34.75;z-=.13){const h=intercityYardHeight(0,z);ray.set(new THREE.Vector3(0,h+.09,z),down);ray.far=.18;assert(ray.intersectObject(root,true).some(v=>Math.abs(v.point.y-h)<.04),'flush continuous concourse ramp '+z)}
assert(root.getObjectByName('12321 • PURI–BBS EXPRESS'));assert(root.getObjectByName('12323 • VANDE BHARAT'))
assert(root.children.some(o=>o.name==='flower'&&o.isInstancedMesh),'batched flower planters')
assert.deepEqual(railPlatformNotices().map(a=>a.platform),[1,2])
yard.release()
console.log('PASS: all four continuous finished platforms, supported concourse ramp, flower planters, train/platform notices without a purchased ticket')
