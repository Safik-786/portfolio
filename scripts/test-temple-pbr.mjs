import assert from 'node:assert/strict'
import * as THREE from 'three'
import {templeStoneMaps,metricStoneUV} from '../src/three-world/templeStonework.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
for(const kind of ['ashlar','relief','dressed','paver']){
 const t=templeStoneMaps(kind),other=templeStoneMaps(kind)
 for(const [k,v] of Object.entries(t)){
  assert.equal(v.image.width,128);assert.equal(v.image.height,128);assert(v.generateMipmaps&&v.wrapS===THREE.RepeatWrapping&&v.anisotropy===4)
  assert.deepEqual(v.image.data,other[k].image.data,k+' deterministic')
  assert.equal(v.colorSpace,k==='map'?THREE.SRGBColorSpace:THREE.NoColorSpace)
 }
 assert(t.normal.image.data.every((v,i)=>i%4!==2||v>=170))
 assert(t.orm.image.data.every((v,i)=>i%4===1?v>=190&&v<=250:i%4===2?v===0:true))
 for(const v of [...Object.values(t),...Object.values(other)])v.dispose()
}
const m=metricStoneUV(new THREE.MeshStandardMaterial()),shader={vertexShader:'#include <uv_vertex>'};m.onBeforeCompile(shader)
for(const uv of ['vMapUv','vBumpMapUv','vNormalMapUv','vRoughnessMapUv','vAoMapUv'])assert(shader.vertexShader.includes(uv+'='+uv+'*tileScale'),uv+' matches original metric stone mapping');m.dispose()
const root=new THREE.Group(),scene=makeDistrictGeometry(root,METRO_STATIONS.filter(s=>s.id==='heritage')),mats=new Set()
scene.districtRoot.traverse(o=>{if(o.isMesh&&o.material?.normalMap)mats.add(o.material)})
assert(mats.size>=12,'actual precinct maps, relief, spire and floor')
const sources=new Set();let byteCount=0
for(const m of mats){assert(m.normalMap&&m.aoMap===m.roughnessMap&&m.metalness===0&&m.roughness===1);assert(m.normalScale.x<=.5);for(const t of [m.map,m.bumpMap,m.normalMap,m.aoMap])if(!sources.has(t.source)){sources.add(t.source);byteCount+=t.image.data.byteLength}}
assert(byteCount*4/3<=1.5*1024*1024,'shared texture data and bounded mip memory')
scene.release();console.log('PASS original stone maps plus deterministic PBR normal, roughness and AO; shared',mats.size,'runtime material variants and',byteCount,'source bytes.')
