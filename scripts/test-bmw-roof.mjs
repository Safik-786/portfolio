import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {makePlayer} from '../src/three-world/player.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[0],roof=car.convertibleRoof
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const vec=()=>new THREE.Vector3(),world=o=>o.getWorldPosition(vec())
const snapshot=()=>[...roof.panels.flatMap(x=>[...x.group.position.toArray(),...x.group.rotation.toArray().slice(0,3)]),...roof.lid.position.toArray(),roof.lid.rotation.x,roof.root.scale.x,...roof.windows.map(w=>w.position.y)]
test('BMW actual articulated fabric bow roof begins open, folds through a visible Z sequence, opens and reverses deterministically',()=>{
 assert.ok(roof);assert.equal(roof.progress,1);assert.equal(roof.panels.length,3)
 assert.ok(!roof.windows.some(x=>x.visible),'initial open-top BMW')
 assert.equal(car.convertibleRoofMotion.progress,1);assert.equal(car.convertibleRoofMotion.target,1);roof.setProgress(0);car.rig.updateMatrixWorld(true)
 assert.ok(roof.windows.every(x=>x.visible))
 const original=snapshot(),windshield=car.licensedExterior.find(x=>x.material.name.includes('windscreen'))
 assert.ok(windshield?.visible);const matrix=windshield.matrix.clone()
 const closedRoof=new THREE.Box3().setFromObject(roof.root,true)
 assert.ok(closedRoof.max.y>1.45&&closedRoof.max.z>.09)
 let prior=original,mid=null
 for(let i=1;i<=100;i++){
  roof.setProgress(i/100);car.rig.updateMatrixWorld(true)
  const bounds=new THREE.Box3().setFromObject(roof.root,true).union(new THREE.Box3().setFromObject(roof.lid,true))
  assert.ok(bounds.min.z>=-car.halfLength&&bounds.max.z<=car.halfLength)
  assert.ok(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<=car.halfWidth)
  assert.ok(bounds.max.y<2.6)
  const snap=snapshot()
  assert.ok(snap.every(Number.isFinite))
  assert.ok(snap.every((n,j)=>Math.abs(n-prior[j])<.25),'continuous frame transforms')
  prior=snap
  if(i===50)mid=snap
 }
 assert.ok(!roof.windows.some(x=>x.visible));assert.ok(windshield.visible);assert.ok(matrix.equals(windshield.matrix),'windshield remains fixed')
 const openRoof=new THREE.Box3().setFromObject(roof.root,true)
 assert.ok(openRoof.max.y<1.0&&openRoof.max.z<-1.2,'stowed roof occupies rear well below the closed tonneau')
 const open=snapshot()
 roof.setProgress(.5);assert.deepEqual(snapshot(),mid)
 roof.setProgress(0);assert.deepEqual(snapshot(),original)
 roof.setProgress(1);assert.deepEqual(snapshot(),open)
 roof.setProgress(0)
})
test('actual seated avatar head is inside fitted BMW fabric roof and never intersects folding bow',async()=>{
 const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
 const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
 const p=makePlayer();p.root.position.copy(world(car.riderAnchor));car.body.getWorldQuaternion(p.root.quaternion)
 try{
  for(let i=0;i<20;i++)p.update(1/60,0,false,true,{car:true,grips:car.grips.map(world),feet:car.feet.map(world)})
  p.root.updateMatrixWorld(true)
  const headPoints=[]
  let headMax=-Infinity
  p.root.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   const local=vec()
   for(let i=0;i<mesh.geometry.attributes.position.count;i+=11){
    mesh.getVertexPosition(i,local);mesh.localToWorld(local)
    const bodyLocal=car.body.worldToLocal(local.clone())
    if(bodyLocal.y<1.23)continue
    headPoints.push(local.clone());headMax=Math.max(headMax,local.y)
   }
  })
  assert.ok(headPoints.length>50)
  let clearance=Infinity,closedChecked=0
  const ray=new THREE.Raycaster(),down=vec().set(0,-1,0)
  for(const progress of Array.from({length:21},(_,i)=>i/20)){
   roof.setProgress(progress);car.rig.updateMatrixWorld(true)
   for(const h of headPoints){
    ray.set(vec().set(h.x,3,h.z),down)
    const hit=ray.intersectObjects(roof.panels.map(x=>x.skin),false)[0]
    if(!hit)continue
    if(progress===0)closedChecked++
    // While stowing behind the driver, the roof may pass below a head ray
    // only if it is at a different longitudinal position; ray overlap here
    // indicates a real intersection with the seated avatar.
    clearance=Math.min(clearance,hit.point.y-h.y)
   }
  }
  console.log('actual seated head max',headMax.toFixed(3),'roof min clearance',clearance.toFixed(3),'checked closed head samples',closedChecked)
  assert.ok(closedChecked>50&&clearance>.012,'actual roof clears driver head throughout folding')
 }finally{GLTFLoader.prototype.load=original;p.release();roof.setProgress(0)}
})
