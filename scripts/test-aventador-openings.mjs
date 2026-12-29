import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group()),car=drive.cars[1],roof=car.convertibleRoof,door=car.scissorDoor
assert.match(car.label,/Aventador/)
assert.equal(roof.progress,0);assert.equal(door.progress,0)
assert.equal(door.side,-1);assert.ok(car.riderAnchor.position.x<0)
assert.equal(roof.panels.length,2);assert.equal(car.scissorDoors.length,2)
assert.equal(Object.values(car.openingTriangleCounts.body).reduce((a,b)=>a+b,0),6590)
assert.equal(Object.values(car.openingTriangleCounts.glass).reduce((a,b)=>a+b,0),128)
assert.ok(roof.panels.every(p=>p.triangles>=26&&p.root.visible),'actual original split panels')
assert.ok(car.scissorDoors.every(d=>d.skin.geometry.index.count/3>250&&d.window.geometry.index.count/3===8),'source doors, mirrors and windows are genuine moving triangles')
assert.ok(car.coachwork.contactMeshes.includes(door.skin))
assert.equal(door.pivot.children.filter(o=>o.name==='Aventador moving interior door lining').length,3,'actual game interior door lining moves with the source door')
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),world=(x,y,z)=>car.body.localToWorld(new THREE.Vector3(x,y,z))
const roofRay=(x,z,parts)=>{ray.set(world(x,2.8,z),new THREE.Vector3(0,-1,0));return ray.intersectObjects(parts,false).filter(h=>h.point.y>1.16)}
for(const x of [-.30,.30])for(const z of [-.30,0,.30]){
 assert.ok(roofRay(x,z,roof.meshes).length,'actual original closed roof covers occupant cabin')
 assert.equal(roofRay(x,z,[car.licensedExterior]).length,0,'no phantom roof skin remains on fixed body')
}
const leftRay=(y,z,parts)=>{ray.set(world(-2.0,y,z),new THREE.Vector3(1,0,0));return ray.intersectObjects(parts,false).filter(h=>car.body.worldToLocal(h.point.clone()).x<-.70)}
assert.ok(leftRay(.65,.25,[door.skin]).length,'driver doorway properly covered when closed')
assert.equal(leftRay(.65,.25,[car.licensedExterior]).length,0,'actual door opening not covered by invisible fixed door')
const closedRoof=roof.panels.map(r=>r.root.position.clone()),closedDoor=door.pivot.position.clone()
roof.setProgress(.45);car.rig.updateMatrixWorld(true)
assert.ok(roof.panels.every((r,i)=>r.root.visible&&r.root.position.y>closedRoof[i].y+.18),'midpoint roof panels visibly lift and move')
roof.setProgress(1);door.setProgress(1);car.rig.updateMatrixWorld(true)
assert.ok(roof.panels.every((r,i)=>r.root.visible&&r.root.position.z<closedRoof[i].z-1.20&&r.roofMat.opacity===1),'actual roof remains visible docked at the rear')
assert.equal(roof.cradle.children.length,6,'physical rear docking rails and retaining latches')
for(const x of [-.30,.30])for(const z of [-.30,0,.30])assert.equal(roofRay(x,z,roof.meshes).length,0,'stowed roof clears the open cabin')
for(const r of roof.panels){
 const vertices=r.skin.geometry.attributes.position
 for(let i=0;i<vertices.count;i++){
  const point=car.body.worldToLocal(r.root.localToWorld(new THREE.Vector3().fromBufferAttribute(vertices,i)))
  assert.ok(point.z<-.65,'rear storage does not protrude into the cabin')
  ray.set(world(point.x,3,point.z),new THREE.Vector3(0,-1,0))
  const hits=ray.intersectObjects([car.licensedExterior],false)
  if(hits.length)assert.ok(point.y>=car.body.worldToLocal(hits[0].point.clone()).y+.025,'stowed panel clears fixed coachwork')
 }
}
let previous=closedRoof.map(v=>v.z)
for(let i=0;i<=100;i++){
 roof.setProgress(i/100)
 for(const [n,r] of roof.panels.entries()){
  assert.ok(r.root.position.z<=previous[n]+1e-8,'roof never moves toward the front')
  assert.ok(r.root.visible&&r.roofMat.opacity===1&&r.backMat.opacity===1,'no disappearing panel')
  previous[n]=r.root.position.z
 }
}

assert.ok(door.pivot.rotation.x>1.1&&door.pivot.position.distanceTo(closedDoor)<.05,'proper front-pivot scissor hinge')
const db=new THREE.Box3().setFromObject(door.pivot)
assert.ok(db.max.y>1.85,'scissor door raises visibly above roofline')
assert.ok(Math.abs(db.min.x)<car.halfWidth+.035,'open door stays within conservative vehicle side footprint')
assert.equal(leftRay(.65,.25,[door.skin]).length,0,'open door clears actual passenger entry')
roof.setProgress(0);door.setProgress(0);car.rig.updateMatrixWorld(true)
assert.ok(roof.panels.every((r,i)=>r.root.visible&&r.root.position.distanceTo(closedRoof[i])<1e-7))
assert.ok(door.pivot.position.distanceTo(closedDoor)<1e-7&&Math.abs(door.pivot.rotation.x)<1e-7)
assert.ok(leftRay(.65,.25,[door.skin]).length)
console.log('Aventador: all source triangles preserved, actual open cabin/door apertures, front-hinged upward door motion and reversible visible rear docking PASS')
