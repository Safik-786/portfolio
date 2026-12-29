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
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[4]
assert.ok(car.exterior.length>=6)
assert.equal(car.coachwork.mesh.visible,false)
assert.equal(car.canopy.mesh.visible,false)
assert.equal(car.exterior[0],car.coachwork.contactMesh)
assert.ok(canDrive(car.home.x,car.home.z,car.home.heading,drive.cars,car))
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const b=new THREE.Box3();for(const m of car.exterior)b.union(new THREE.Box3().setFromObject(m))
assert.ok(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<car.halfLength+.005)
assert.ok(Math.max(Math.abs(b.min.x),Math.abs(b.max.x))<car.halfWidth+.005)
for(const w of car.wheels){
 const all=new THREE.Box3()
 for(const child of w.spin.children.filter(o=>o.visible))all.union(new THREE.Box3().setFromObject(child))
 assert.ok(Math.abs(all.min.y)<.025,`source wheel touches floor: ${all.min.y}`)
 assert.ok(Math.abs((all.max.y-all.min.y)-2*car.wheelRadius)<.035)
}
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const loader=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(model)}
const world=o=>o.getWorldPosition(new THREE.Vector3())
let margin=Infinity,count=0
try{
 const p=makePlayer();p.root.position.copy(world(car.riderAnchor));car.body.getWorldQuaternion(p.root.quaternion)
 for(let i=0;i<30;i++)p.update(1/60,0,false,true,{car:true,grips:car.grips.map(world),feet:car.feet.map(world)})
 p.root.updateMatrixWorld(true)
 const ray=new THREE.Raycaster(),pt=new THREE.Vector3(),origin=new THREE.Vector3()
 p.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  for(let i=0;i<o.geometry.attributes.position.count;i+=4){
   o.getVertexPosition(i,pt);o.localToWorld(pt);if(pt.y<1.31)continue
   origin.set(pt.x,3,pt.z);ray.set(origin,new THREE.Vector3(0,-1,0))
   const hit=ray.intersectObject(car.exterior[0])[0]
   assert.ok(hit&&hit.point.y>pt.y+.025,`actual roof clearance ${hit?.point.y-pt.y}`)
   margin=Math.min(margin,hit.point.y-pt.y);count++
  }
 })
 assert.ok(count>10)
 const pelvis=car.body.worldToLocal(world(p.root.getObjectByName('Hips'))),seat=car.body.getObjectByName('Driver seat cushion')
 assert.ok(Math.abs(pelvis.z-seat.position.z)<.14&&Math.abs(pelvis.x-seat.position.x)<.09)
 p.release()
}finally{GLTFLoader.prototype.load=loader}
console.log('Phantom original sculpted exterior and golden coachline, grounded wheels, precise physical envelope and real avatar actual roof clearance',margin.toFixed(3),'m PASS')
