import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createMatureVegetation,MATURE_TREE_ROOT_DIAMETER,MAX_NEARBY_PETALS,matureTreeLod} from '../src/three-world/matureVegetation.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {makeCoastalLandscape} from '../src/three-world/coastalLandscape.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {roadReserved} from '../src/three-world/roadLayout.js'
const url=new URL('../src/three-world/assets/mature-broadleaf.glb',import.meta.url),buf=readFileSync(url),json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)))
assert.ok(buf.length<1.15e6)
assert.equal(json.meshes.length,6)
// Validate the actual glTF loader path with a headless bitmap shim; this
// tests mesh names, buffer and embedded texture parsing, not pixel output.
globalThis.self=globalThis;globalThis.ProgressEvent=class{};globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
const loaded=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');const imported=[];loaded.scene.traverse(o=>{if(o.isMesh)imported.push(o.name)})
assert.deepEqual(imported,['trunk_near','branches_near','canopy_near','trunk_far','branches_far','canopy_far'])
let near=0,far=0
for(const m of json.meshes){const p=m.primitives[0],tris=json.accessors[p.indices].count/3;if(m.name.endsWith('_near'))near+=tris;else far+=tris
 if(m.name.startsWith('canopy')){assert.equal(json.materials[p.material].alphaMode,'MASK');assert.ok(json.accessors[p.attributes.POSITION].min[1]>.25)}
 if(m.name.startsWith('trunk'))assert.ok(json.accessors[p.attributes.POSITION].min[1]<.004)
}
assert(near<=9000&&far<=2200)
for(const k of ['pink','ornamental']){const b=readFileSync(new URL(`../src/three-world/assets/mature-tree-${k}.png`,import.meta.url));assert.equal(b.readUInt32BE(16),512);assert.equal(b.readUInt32BE(20),512);assert.ok(b.length<250000)}
assert.equal(matureTreeLod(30,null,'low'),'far');assert.equal(matureTreeLod(20,null,'low'),'near');assert.equal(matureTreeLod(300),null)
const fake=new THREE.Group(),geo=new THREE.BoxGeometry(),bark=new THREE.MeshStandardMaterial(),leaf=new THREE.MeshStandardMaterial({map:new THREE.Texture()})
for(const lod of ['near','far'])for(const part of ['trunk','branches','canopy']){const mesh=new THREE.Mesh(geo,part==='canopy'?leaf:bark);mesh.name=part+'_'+lod;fake.add(mesh)}
const scene=new THREE.Group(),manager=createMatureVegetation({loader:{load(_u,cb){cb({scene:fake})}},textureLoader:{load(_u,cb){const t=new THREE.Texture();cb(t);return t}}})
for(let i=0;i<8;i++)manager.add(scene,i<2?'blossom':i===2?'ornamental':'mature',i*3,0,0,8)
manager.update(new THREE.Vector3(0,0,0),1000,{quality:'high'})
const batches=()=>scene.children[0].children.filter(o=>o.isInstancedMesh)
assert(batches().some(o=>o.name.includes('blossom near canopy')&&o.count===2))
assert.equal(batches().filter(o=>o.name==='Nearby falling blossom petals').reduce((n,o)=>n+o.count,0),MAX_NEARBY_PETALS)
manager.update(new THREE.Vector3(0,0,0),1300,{reducedMotion:true,quality:'low'})
assert.equal(batches().filter(o=>o.name==='Nearby falling blossom petals').reduce((n,o)=>n+o.count,0),0)
manager.update(new THREE.Vector3(0,0,120),1600,{quality:'low'})
assert(batches().some(o=>o.name.includes('mature far canopy')&&o.count===5))
assert(batches().filter(o=>o.name.includes('near')).every(o=>o.count===0))
manager.update(new THREE.Vector3(0,0,500),1900)
assert(batches().every(o=>o.count===0));manager.release();assert.equal(scene.children.length,0)
const templeCalls=[],temple=makeDistrictGeometry(new THREE.Group(),METRO_STATIONS.filter(s=>s.id==='heritage'),{vegetation:{add(...a){templeCalls.push(a)}}})
assert.equal(templeCalls.length,18);assert(templeCalls.every(c=>c[1]==='mature'),'only mature green specimens in sacred court')
for(const [,kind,x,y,z,h] of templeCalls){assert(y>temple.districts[0].y+.35);const r=h*MATURE_TREE_ROOT_DIAMETER/2;assert(temple.coastalObstacles.some(b=>x-r>=b[0]-.001&&x+r<=b[1]+.001&&z-r>=b[2]-.001&&z+r<=b[3]+.001),'root is physically protected')}
temple.release()
const old=THREE.TextureLoader.prototype.load;THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const coastCalls=[],coast=makeCoastalLandscape(new THREE.Group(),{add(...a){coastCalls.push(a)}});THREE.TextureLoader.prototype.load=old
const flowering=coastCalls.filter(c=>['blossom','ornamental'].includes(c[1]));assert(flowering.some(c=>c[1]==='blossom'));assert(flowering.some(c=>c[1]==='ornamental'));assert(coastCalls.filter(c=>c[1]==='palm').length>=7)
for(const [parent,kind,x,y,z,h] of flowering){const w=parent.position.z+z;assert(!roadReserved(x,w,h*MATURE_TREE_ROOT_DIAMETER/2))}
coast.release()
console.log(`PASS mature tree: ${near} near / ${far} far triangles, 18 grounded green temple specimens, exterior blossom/ornamental variants, bounded petals and LOD/collider budgets`)
