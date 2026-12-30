import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCharterPlane,createCharterState} from '../src/three-world/puriPassengerFlight.js'
const root=new THREE.Group(),plane=makeCharterPlane(root);plane.update({...createCharterState(),x:0,y:0,z:0,heading:0})
root.updateMatrixWorld(true)
const parts=[];root.traverse(o=>{if(o.isMesh&&o.name.startsWith('Charter ·'))parts.push(o)})
assert.equal(parts.length,9);assert(parts.every(o=>o.isInstancedMesh&&o.count===2))
const shell=parts.find(o=>o.name.includes('casing')),rim=parts.find(o=>o.name.includes('intake rim')),liner=parts.find(o=>o.name.includes('intake liner')),back=parts.find(o=>o.name.includes('intake backing')),fan=parts.find(o=>o.name.includes('fan face'))
const box=new THREE.Box3().setFromObject(shell),near=(a,b,tol=.008)=>Math.abs(a-b)<tol
assert(near(box.min.x,-3.58)&&near(box.max.x,3.58)&&near(box.min.y,.09)&&near(box.max.y,1.05)&&near(box.min.z,-5))
const ray=new THREE.Raycaster(),backward=new THREE.Vector3(0,0,-1)
for(const x of [-3.1,3.1]){
 // A central eye ray must enter the lip without meeting a flat cap.
 ray.set(new THREE.Vector3(x,.57,-2.2),backward);ray.far=2
 assert.equal(ray.intersectObjects([shell,rim,liner]).length,0)
 assert(ray.intersectObject(back).some(h=>h.point.z<-3.32),'recessed opaque backing')
 // Multiple angular lip rays strike the ring ahead of decorative backing.
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  ray.set(new THREE.Vector3(x+.375*Math.cos(a),.57+.375*Math.sin(a),-2.2),backward)
  const hit=ray.intersectObject(rim)[0];assert(hit&&near(hit.point.z,-2.8,.04))
 }
}
assert(fan.geometry.index.count===72,'static decorative motif per engine')
assert(root.getObjectByName('Passenger fuselage with physical open boarding doorway')&&root.getObjectByName('Solid continuous cabin deck'))
const tris=parts.reduce((n,o)=>n+o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
assert(tris<4000,'two nacelles use bounded instanced decoration')
plane.update({...createCharterState(),x:8,y:20,z:30,heading:1,phase:'flying'})
const world=new THREE.Box3().setFromObject(shell)
assert(Math.abs(world.min.x-box.min.x)>1&&world.min.y>20,'follows real moving body')
console.log('Charter two rounded visual nacelles: 32 inlet ring rays + two clear recessed centre rays, '+parts.length+' batched draws, '+tris+' tris; original envelope and cabin retained PASS')
