import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {canDrive} from '../src/three-world/roadLayout.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[0]
assert.ok(Array.isArray(car.licensedExterior)&&car.licensedExterior.length>=10)
assert.equal(car.coachwork.mesh.visible,false)
assert.equal(car.canopy.mesh.visible,false)
assert.ok(car.coachwork.contactMesh?.visible)
assert.ok(car.steering.position.x>0,'source right-hand driver seat, matched controls')
assert.ok(canDrive(car.home.x,car.home.z,car.home.heading,drive.cars,car))
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const box=new THREE.Box3()
for(const m of car.licensedExterior)box.union(new THREE.Box3().setFromObject(m))
assert.ok(Math.max(Math.abs(box.min.z),Math.abs(box.max.z))<car.halfLength+.02)
assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<car.halfWidth+.02)
for(const wheel of car.wheels){
 const visible=wheel.spin.children.filter(o=>o.visible);assert.ok(visible.length>=2)
 const b=new THREE.Box3();visible.forEach(x=>b.union(new THREE.Box3().setFromObject(x)))
 assert.ok(Math.abs(b.min.y)<.035,'grounded wheels')
}
const ray=new THREE.Raycaster(new THREE.Vector3(.35,3,-.3),new THREE.Vector3(0,-1,0))
const roof=ray.intersectObjects(car.licensedExterior,false)[0]
assert.ok(!roof||roof.point.y<1.10,'actual top open above driver')
drive.updateVisibility({x:1000,y:0,z:0},car,'low')
assert.ok(car.rig.visible&&drive.cars.slice(1).every(c=>!c.rig.visible),'occupied car always visible')
drive.updateVisibility({x:23,y:1,z:48},null,'low')
assert.ok(drive.cars.every(c=>c.rig.visible),'all nearby cars visible')
console.log('BMW actual open roof, visible licensed geometry, grounded steerable wheels, bounds, source matching seating and distance visibility PASS')
