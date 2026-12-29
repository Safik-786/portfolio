// Sample the original skeletal model from the actual runtime GLB, not a
// standalone illustration. Every sampled upper scalp ray must hit hair first.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const file=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const meshes=[]
model.scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
const skin=meshes.find(m=>m.material.name==='Skin')
const hair=meshes.filter(m=>m.material.name==='Hair'||m.material.name==='Hair crown underlayer')
assert(skin&&hair.length===2,'Opaque sculpted crown and existing layered locks both present')
for(const mesh of hair){
 assert.equal(mesh.material.transparent,false)
 assert(mesh.material.map&&mesh.material.color.r<.85&&mesh.material.color.g<.85&&mesh.material.color.b<.85,'Dark hair material')
}
const head=model.scene.getObjectByName('Head')
const v=new THREE.Vector3()
function update(){model.scene.updateMatrixWorld(true);for(const m of [skin,...hair]){m.skeleton.update();m.computeBoundingSphere();m.computeBoundingBox()}}
function worldVertex(mesh,index){mesh.getVertexPosition(index,v);return mesh.localToWorld(v.clone())}
update()
const restCenter=new THREE.Vector3(0,1.684,.051),headLocal=head.worldToLocal(restCenter.clone())
const samples=[]
for(let i=0;i<skin.geometry.attributes.position.count;i++){
 const p=worldVertex(skin,i)
 if(p.y>1.74||(p.y>1.705&&p.z<.025))samples.push(i)
}
assert(samples.length>=140,'Sample upper crown and rear scalp')
const mixer=new THREE.AnimationMixer(model.scene)
let checks=0
for(const clipName of ['rest','Idle','Walk','Run']){
 mixer.stopAllAction()
 if(clipName!=='rest'){
  const clip=model.animations.find(c=>c.name===clipName)
  mixer.clipAction(clip).reset().play();mixer.setTime(.37)
 }
 update()
 const center=head.localToWorld(headLocal.clone())
 for(const i of samples){
  const p=worldVertex(skin,i),d=p.clone().sub(center).normalize()
  const ray=new THREE.Raycaster(center.clone().addScaledVector(d,.4),d.clone().negate())
  const hit=ray.intersectObjects([skin,...hair],false)[0]
  assert(hit&&hair.includes(hit.object),`Scalp coverage missing at ${clipName} vertex ${i}`)
  checks++
 }
}
console.log(`PASS: ${checks} sampled crown/rear rays covered across rest, idle, walk and run, opaque black hair.`)
