import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_FLOOR,INTERCITY_CAR_OFFSETS,trainFurniture,sleeperBerths,trainWalkable} from '../src/three-world/intercity/intercityTrainLayout.js'
const expected={public:{draws:175,triangles:322416},private:{draws:229,triangles:337724}}
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0)
let attachments=0,aisle=0
for(const driverCab of [false,true]){
 const t=makeIntercityTrain('blue',{driverCab});t.root.updateMatrixWorld(true)
 assert.deepEqual(t.furniture,trainFurniture('blue'))
 let draws=0,triangles=0;t.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
 assert.deepEqual({draws,triangles},expected[driverCab?'private':'public'])
 assert(!t.cars[4].getObjectByName('Grounded lower berth supports'))
 for(let i=0;i<4;i++){
  const car=t.cars[i],group=car.getObjectByName('Grounded lower berth supports')
  assert(group&&group.children.length===2&&group.children.every(o=>o.isInstancedMesh&&o.count===36))
  const boxes=group.children.flatMap(o=>{o.geometry.computeBoundingBox();return Array.from({length:o.count},(_,i)=>{const m=new THREE.Matrix4();o.getMatrixAt(i,m);return o.geometry.boundingBox.clone().applyMatrix4(m)})})
  const near=(x,y,z)=>boxes.find(b=>b.containsPoint(new THREE.Vector3(x,y,z)))
  const other=car.children.filter(o=>o!==group),offset=INTERCITY_CAR_OFFSETS[i]
  const lower=sleeperBerths().filter(f=>f.car===i&&f.tier===0)
  assert.equal(lower.length,18)
  for(const f of lower){
   const z=f.z-offset,points=f.side==='main'?[[f.x-.64,z],[f.x+.64,z]]:[[f.x,z-.68],[f.x,z+.68]]
   for(const [x,zz] of points){
    const shoe=near(x,INTERCITY_FLOOR+.019,zz),post=near(x,INTERCITY_FLOOR+.195,zz)
    assert(shoe&&post&&shoe.intersectsBox(post))
    // Floor top is inside shoe, and existing frame underside is inside post.
    ray.set(new THREE.Vector3(x,INTERCITY_FLOOR+.10,offset+zz),down);ray.far=.20
    const floor=ray.intersectObjects(other,true)[0]
    assert(floor&&near(x,floor.point.y,zz),'floor shoe reaches real floor')
    ray.set(new THREE.Vector3(x,INTERCITY_FLOOR+.22,offset+zz),up);ray.far=.32
    const frame=ray.intersectObjects(other,true)[0]
    assert(frame&&near(x,frame.point.y,zz),'pedestal joins existing berth frame')
    assert(!trainWalkable('blue',x,offset+zz,.24),'support inside existing furniture exclusion')
    attachments+=2
   }
  }
  // Side-lower berth 31 is read from the aisle looking at +X. Its
  // leading digit 3 must be on the viewer's left, not mirrored as "IE".
  const label=sleeperBerths().find(f=>f.car===i&&f.number===31),cy=INTERCITY_FLOOR+label.level-.065
  const isLit=(z,y)=>{
   ray.set(new THREE.Vector3(.60,cy+y,z),new THREE.Vector3(1,0,0));ray.far=.57
   const h=ray.intersectObject(car,true)[0]
   return !!h&&h.object.material.color?.getHex()===0xfff0ce
  }
  assert(isLit(label.z-.0305,.035),'leading digit 3 top stroke')
  assert(isLit(label.z-.0305+.022,.017),'leading digit 3 right stroke')
  assert(!isLit(label.z-.0305-.022,.017),'leading digit 3 left gap')
  assert(isLit(label.z+.0305+.022,.017),'following digit 1 right stroke')
  assert(!isLit(label.z+.0305,.035),'following digit 1 top gap')
  for(const z of [-6.5,-3.9,-1.3,1.3,3.9,6.5])for(const x of [.25,.53,.88]){
   assert(trainWalkable('blue',x,offset+z));ray.set(new THREE.Vector3(x,1.6,offset+z),down);ray.far=1
   assert.equal(ray.intersectObject(group,true).length,0,'no pedestal or shoe in walking aisle');aisle++
  }
 }
 t.release()
}
const v=makeIntercityTrain('vande');assert(!v.root.getObjectByName('Grounded lower berth supports'));assert(v.cars.every(c=>c.getObjectByName('Executive overhead luggage racks')));v.release()
console.log({attachments,aisle,addedPerTrainDraws:8,addedTriangles:3456},'PASS public/private four coaches, existing 192 numbered berth anchors, floor/steel frame contact and aisle clearance')
