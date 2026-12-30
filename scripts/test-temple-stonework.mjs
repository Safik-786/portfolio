import assert from 'node:assert/strict'
import * as THREE from 'three'
import {templeStoneMaps,rekhaStoneGeometry,stoneColumnGeometry} from '../src/three-world/templeStonework.js'
import {makeDistrictGeometry,TEMPLE_HALL_SCALE_X,TEMPLE_HALL_SCALE_Z,TEMPLE_PLATFORM_HEIGHT} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
for(const kind of ['ashlar','relief','paver']){
 const {map,bump}=templeStoneMaps(kind),pixels=map.image.data
 assert.equal(map.image.width,128);assert.equal(map.image.height,128);assert.equal(bump.image.width,128);assert.equal(map.wrapS,THREE.RepeatWrapping);assert(map.generateMipmaps);assert.equal(map.colorSpace,THREE.SRGBColorSpace)
 assert(new Set(pixels.filter((_,i)=>i%4===0)).size>40,'visible stone variation');assert.deepEqual(templeStoneMaps(kind).map.image.data,pixels,'reproducible original textures')
 map.dispose();bump.dispose()
}
const tower=rekhaStoneGeometry(8.1,10.4,24),mesh=new THREE.Mesh(tower,new THREE.MeshBasicMaterial());mesh.updateMatrixWorld(true)
assert.equal(tower.boundingBox.min.y,0);assert.equal(tower.boundingBox.max.y,24);assert(tower.index.count/3<4500)
for(let y=1;y<24;y+=.17){const r=new THREE.Raycaster(new THREE.Vector3(0,y,14),new THREE.Vector3(0,0,-1));assert(r.intersectObject(mesh).length>0,'continuous outward-facing stone surface');}
const column=stoneColumnGeometry();column.computeBoundingBox();assert(column.boundingBox.max.x<=.451&&column.boundingBox.min.x>=-.451);assert.equal(column.boundingBox.max.y,1)
const p=new THREE.Mesh(column,new THREE.MeshBasicMaterial());p.updateMatrixWorld(true);for(let y=.05;y<1;y+=.025)assert(new THREE.Raycaster(new THREE.Vector3(0,y,1),new THREE.Vector3(0,0,-1)).intersectObject(p).length,'solid carved column shaft')
const root=new THREE.Group(),d=makeDistrictGeometry(root,METRO_STATIONS.filter(s=>s.id==='heritage')),site=d.districts[0];root.updateMatrixWorld(true)
const carved=d.districtRoot.children.filter(o=>o.material?.color?.getHex()===0xc0ad91);assert(carved.length>0&&carved.every(o=>o.material.bumpMap),'carved relief used on real precinct models')
assert(d.districtRoot.children.some(o=>o.geometry?.name==='Kalinga five-ratha continuous carved tower'))
assert(d.districtRoot.children.some(o=>o.geometry?.name==='Beveled sandstone column with integral base and capital'))
for(const margin of [-.6,0,.6]){
 const origin=new THREE.Vector3(site.x+margin,site.y+TEMPLE_PLATFORM_HEIGHT+1.45,site.z+16*TEMPLE_HALL_SCALE_Z)
 assert.equal(new THREE.Raycaster(origin,new THREE.Vector3(0,0,-1),0,22*TEMPLE_HALL_SCALE_Z).intersectObject(d.districtRoot,true).length,0,'player-level passage remains clear')
}
d.release();tower.dispose();column.dispose();console.log('Temple stonework: deterministic material maps, continuous five-ratha surface, bevelled columns, real precinct relief integration and clear player-level aisle PASS')
