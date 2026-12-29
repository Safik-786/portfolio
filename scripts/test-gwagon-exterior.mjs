import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {makePlayer} from '../src/three-world/player.js'
import {canDrive} from '../src/three-world/roadLayout.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[2]
assert.ok(car.exterior?.length===10,'licensed G-Class coachwork installed in actual rideable car')
assert.equal(car.coachwork.mesh.visible,false,'no stacked toy coachwork')
assert.equal(car.canopy.mesh.visible,false,'no stacked bubble roof')
assert.equal(car.coachwork.contactMesh,car.exterior[0],'scratch raycasts actual surface')
assert.ok(canDrive(car.home.x,car.home.z,car.home.heading,drive.cars,car))
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const box=new THREE.Box3();for(const m of car.exterior){box.union(new THREE.Box3().setFromObject(m))}
assert.ok(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<=car.halfLength+.005)
assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<=car.halfWidth+.005)
assert.ok(car.exterior[2].material.transparent&&car.exterior[2].material.opacity>.5,'inset tinted windows')
assert.ok(car.exterior[0].material.clearcoat>.8,'glossy solid metallic paint')
assert.equal(car.lamps[0],car.exterior[6],'actual rear LEDs wired to braking')
car.braking=true;drive.update();assert.ok(car.lamps[0].material.emissiveIntensity>1)
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
for(const w of car.wheels){
 const visible=w.spin.children.filter(o=>o.visible)
 assert.equal(visible.length,3,'original source wheel on established spin pivot')
 const b=new THREE.Box3().setFromObject(visible[1]);assert.ok(Math.abs(b.min.y)<.018,'grounded wheels')
 assert.ok(Math.abs((b.max.y-b.min.y)-.86)<.025,'real radius')
}
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
const load=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
const world=o=>o.getWorldPosition(new THREE.Vector3())
let min=Infinity,count=0
try{
 const p=makePlayer();p.root.position.copy(world(car.riderAnchor));car.body.getWorldQuaternion(p.root.quaternion)
 for(let i=0;i<25;i++)p.update(1/60,0,false,true,{car:true,grips:car.grips.map(world),feet:car.feet.map(world)})
 p.root.updateMatrixWorld(true)
 const origin=new THREE.Vector3(),ray=new THREE.Raycaster(),pt=new THREE.Vector3()
 p.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  for(let i=0;i<o.geometry.attributes.position.count;i+=4){
   o.getVertexPosition(i,pt);o.localToWorld(pt)
   if(pt.y<1.52)continue
   origin.set(pt.x,3,pt.z);ray.set(origin,new THREE.Vector3(0,-1,0))
   const hit=ray.intersectObject(car.exterior[0])[0]
   assert.ok(hit&&hit.point.y>pt.y+.025,'head inside original actual solid G-Class roof')
   min=Math.min(min,hit.point.y-pt.y);count++
  }
 })
 assert.ok(count>10,'seated avatar crown vertices checked')
 const pelvis=car.body.worldToLocal(world(p.root.getObjectByName('Hips')))
 const seat=car.body.getObjectByName('Driver seat cushion');assert.ok(Math.abs(pelvis.z-seat.position.z)<.14&&Math.abs(pelvis.x-seat.position.x)<.09,'seat and pelvis fit')
}finally{GLTFLoader.prototype.load=load}
console.log('Licensed G-Class body, real brake lamps, original animated wheels, collision dimensions and real seated roof clearance',min.toFixed(3),'PASS')
