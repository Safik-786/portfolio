import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as THREE from 'three'
import {buildLingarajArchitecture,LINGARAJ_TOWER_HEIGHT} from '../src/three-world/regional/lingarajArchitecture.js'
import {OLD_TOWN_LINGARAJ as L} from '../src/three-world/regional/oldTownRoute.js'

const origin=L.mainSanctum,eastEnd={x:(L.worshipBuilding[0].x+L.worshipBuilding[7].x)/2,z:(L.worshipBuilding[0].z+L.worshipBuilding[7].z)/2}
const angle=Math.atan2(origin.z-eastEnd.z,eastEnd.x-origin.x)
const toLocal=p=>{const x=p.x-origin.x,z=p.z-origin.z,c=Math.cos(angle),s=Math.sin(angle);return {x:c*x-s*z,z:s*x+c*z}}
const polygon=L.precinct.slice(0,-1).map(toLocal),bounds={minX:Math.min(...polygon.map(p=>p.x)),maxX:Math.max(...polygon.map(p=>p.x)),minZ:Math.min(...polygon.map(p=>p.z)),maxZ:Math.max(...polygon.map(p=>p.z))}
const options={center:{x:0,z:0},mainCenter:{x:0,z:0},angle,bounds,precinctPolygon:polygon,gatePoint:toLocal(L.eastGateReference)}
const scene=new THREE.Group(),actual=buildLingarajArchitecture(scene,options);actual.root.updateMatrixWorld(true)
function shapeDigest(root){
 const h=createHash('sha256');let draws=0,instances=0,tris=0
 for(const o of root.children)if(o.isMesh){
  draws++;instances+=o.isInstancedMesh?o.count:1;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
  h.update(o.name);for(const a of [o.geometry.attributes.position.array,o.geometry.index?.array,o.instanceMatrix?.array].filter(Boolean))h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
  h.update(JSON.stringify(o.matrix.toArray()))
 }
 return {digest:h.digest('hex'),draws,instances,tris}
}
const shape=shapeDigest(actual.root)
// Captured independently from the actual pre-change 7123eae builder using
// the same mapped precinct and parameters, before editing material UVs.
assert.deepEqual(shape,{digest:'b22b55701f6721336937bae50aa431a51c523858e07ca5756b444b0847f05f37',draws:14,instances:13646,tris:463064})
const textures=new Set(),materials=new Set(),mapped=actual.root.children.filter(m=>m.isMesh&&m.material.normalMap)
for(const o of mapped){
 const m=o.material;materials.add(m)
 assert(m.map&&m.normalMap&&m.roughnessMap&&m.aoMap)
 assert(m.roughnessMap===m.aoMap)
 for(const t of [m.map,m.normalMap,m.roughnessMap]){
  textures.add(t);assert(t.image.width===128&&t.image.height===128&&t.wrapS===THREE.RepeatWrapping&&t.wrapT===THREE.RepeatWrapping)
 }
 if(o.isInstancedMesh)assert(m.customProgramCacheKey().startsWith('templeMetricUV:'))
}
assert.equal(textures.size,9);assert.equal(materials.size,8)
const bytes=[...textures].reduce((n,t)=>n+t.image.data.byteLength,0);assert.equal(bytes,589824)
const floor=actual.root.getObjectByName('Mapped precinct courtyard surface'),uv=floor.geometry.attributes.uv,pos=floor.geometry.attributes.position
for(let i=0;i<uv.count;i++){assert(Math.abs(uv.getX(i)-pos.getX(i)/3.2)<1e-5);assert(Math.abs(uv.getY(i)-pos.getY(i)/3.2)<1e-5)}
assert(Math.abs(new THREE.Box3().setFromObject(actual.root).max.y-LINGARAJ_TOWER_HEIGHT)<.01)
const released=new Set();for(const t of textures)t.addEventListener('dispose',()=>released.add(t))
actual.release();assert.equal(released.size,9);assert.equal(scene.children.length,0)
console.log('Exact Lingaraj original tower and mapped surface geometry, shared neutral microdetail',shape,{mappedDraws:mapped.length,materials:materials.size,bytes},'PASS')
