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
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[3]
assert.ok(car.exterior?.paint?.geometry.index,'licensed Audi R8 exterior integrated')
assert.equal(car.coachwork.mesh.visible,false,'no doubled toy body')
assert.equal(car.canopy.mesh.visible,false,'no bubble roof')
assert.equal(car.coachwork.contactMesh,car.exterior.paint,'damage ray targets the real coachwork')
assert.ok(canDrive(car.home.x,car.home.z,car.home.heading,drive.cars,car),'fits home parking')
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const box=new THREE.Box3();for(const m of Object.values(car.exterior))box.union(new THREE.Box3().setFromObject(m))
assert.ok(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<=car.halfLength+.01,'actual collision bounds')
assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<=car.halfWidth+.01,'actual collision width')
assert.ok(car.exterior.glass.material.transparent&&car.exterior.glass.material.opacity>.50)
assert.ok(car.exterior.paint.material.clearcoat>.9)
assert.equal(car.lamps[0],car.exterior.brakelight)
car.braking=true;drive.update();assert.ok(car.lamps[0].material.emissiveIntensity>1)
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
for(const w of car.wheels){
 const visible=w.spin.children.filter(o=>o.visible)
 assert.equal(visible.length,2,'original source tire and alloy mounted on live spin pivot')
 const tire=visible.find(o=>o.name.includes('rubber tyre'))
 assert.ok(tire)
 const box=new THREE.Box3().setFromObject(tire)
 assert.ok(Math.abs(box.min.y)<.018,'wheel grounded')
 assert.ok(Math.abs(box.max.y-box.min.y-.74)<.032,'actual correct tire diameter')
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
  for(let i=0;i<o.geometry.attributes.position.count;i+=12){
   o.getVertexPosition(i,pt);o.localToWorld(pt)
   if(pt.y<1.22)continue
   origin.set(pt.x,3,pt.z);ray.set(origin,new THREE.Vector3(0,-1,0))
   const hit=ray.intersectObjects([car.exterior.paint,car.exterior.glass,car.convertibleRoof.roof],false)[0]
   assert.ok(hit&&hit.point.y>pt.y+.015,'real source roof/head clearance')
   min=Math.min(min,hit.point.y-pt.y);count++
  }
 })
 assert.ok(count>10,'actual seated head vertices checked')
 const pelvis=car.body.worldToLocal(world(p.root.getObjectByName('Hips')))
 const seat=car.body.getObjectByName('Driver seat cushion');assert.ok(Math.abs(pelvis.z-seat.position.z)<.14&&Math.abs(pelvis.x-seat.position.x)<.09,'driver seat aligned')
}finally{GLTFLoader.prototype.load=load}
console.log('Licensed R8 body, actual lights and animated wheels, collision bounds, seated roof clearance',min.toFixed(3),'PASS')
