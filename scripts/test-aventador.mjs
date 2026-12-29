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

test('licensed Aventador fits same wheel and driver rig; actual visible skin receives damage',async()=>{
 const scene=new THREE.Group(),drive=makeCoastalDrive(scene),car=drive.cars[1],mesh=car.licensedExterior
 assert.match(car.label,/Aventador/)
 assert.ok(mesh?.visible)
 assert.equal(car.coachwork.contactMesh,mesh)
 assert.equal(car.coachwork.mesh.visible,false)
 assert.equal(car.canopy.mesh.visible,false)
 assert.equal(mesh.geometry.index.count/3+car.convertibleRoof.panels.reduce((sum,p)=>sum+p.skin.geometry.index.count/3,0)+car.scissorDoors.reduce((sum,d)=>sum+d.skin.geometry.index.count/3,0),6590,'complete source body triangles preserved across fixed and movable pieces')
 const bounds=mesh.geometry.boundingBox
 assert.ok(bounds.max.y<1.45&&bounds.max.y>1.2,'true angular roof')
 assert.ok(bounds.max.x*car.body.scale.x<car.halfWidth&&Math.max(-bounds.min.z,bounds.max.z)*car.body.scale.z<car.halfLength,'body inside physical collision envelope')
 for(const {spin,pivot} of car.wheels){
  const real=spin.children.find(o=>o.name==='Aventador detailed rotating wheel')
  assert.ok(real?.visible)
  assert.ok(spin.children.every(o=>o===real||!o.visible))
  assert.ok(Math.abs(real.geometry.boundingBox.min.y+pivot.position.y)<.006,'tyre meets road')
 }
 for(const flame of car.flames){
  const tip=car.body.children.find(o=>o.name==='Central titanium exhaust rim'&&Math.abs(o.position.x-flame.position.x)<.001)
  assert.ok(tip&&Math.abs(tip.position.y-flame.position.y)<.001&&flame.position.z<tip.position.z,'flame originates from central exhaust')
 }
 assert.equal(car.lamps[0],mesh,'UV tail lamp material responds to brake state')
 const old=GLTFLoader.prototype.load
 const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
 GLTFLoader.prototype.load=function(_url,done){done(gltf)}
 try{
  car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
  const world=o=>o.getWorldPosition(new THREE.Vector3())
  const p=makePlayer();p.root.position.copy(world(car.riderAnchor));car.body.getWorldQuaternion(p.root.quaternion)
  for(let i=0;i<20;i++)p.update(1/60,0,false,true,{car:true,grips:car.grips.map(world),feet:car.feet.map(world)})
  p.root.updateMatrixWorld(true)
  let roofClearance=Infinity,checked=0,maxHeadY=0
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),local=new THREE.Vector3()
  p.root.traverse(obj=>{
   if(!obj.isSkinnedMesh)return
   const n=obj.geometry.attributes.position.count
   for(let i=0;i<n;i+=8){
    obj.getVertexPosition(i,local);obj.localToWorld(local);car.body.worldToLocal(local)
    if(local.y<.98)continue
    maxHeadY=Math.max(maxHeadY,local.y)
    const start=car.body.localToWorld(new THREE.Vector3(local.x,2,local.z));ray.set(start,down)
    const hit=ray.intersectObjects([mesh,...car.convertibleRoof.meshes],false).find(h=>car.body.worldToLocal(h.point.clone()).y>.96)
    if(!hit)continue
    checked++;roofClearance=Math.min(roofClearance,car.body.worldToLocal(hit.point.clone()).y-local.y)
   }
  })
  console.log('Aventador true visible roof fit:',checked,'head vertices; min clearance',roofClearance.toFixed(3),'m; head top',maxHeadY.toFixed(3))
  assert.ok(checked>20&&roofClearance>-.008,'avatar head remains under actual licensed coachwork roof')
  p.release()
 }finally{GLTFLoader.prototype.load=old}
})
