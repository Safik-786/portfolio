import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_BODY_HALF,INTERCITY_FLOOR,INTERCITY_DOORS,INTERCITY_CAR_OFFSETS,trainFurniture,trainWalkable} from '../src/three-world/intercity/intercityTrainLayout.js'
const t=makeIntercityTrain('vande'),blue=makeIntercityTrain('blue')
function stats(m){let draws=0,triangles=0;m.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return {draws,triangles}}
assert.deepEqual(stats(blue),{draws:175,triangles:322416})
assert(!blue.root.getObjectByName('Executive overhead luggage racks'))
assert.deepEqual(t.furniture,trainFurniture('vande'))
assert.deepEqual(stats(t),{draws:193,triangles:374456})
t.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0)
const boxes=(g)=>g.children.flatMap(o=>{o.geometry.computeBoundingBox();return Array.from({length:o.count},(_,i)=>{const m=new THREE.Matrix4();o.getMatrixAt(i,m);return o.geometry.boundingBox.clone().applyMatrix4(m)})})
let anchors=0,clearance=0,shelfProbes=0
const eps=.002
for(const [i,c] of t.cars.entries()){
 const rack=c.getObjectByName('Executive overhead luggage racks')
 assert(rack&&rack.children.every(o=>o.isInstancedMesh)&&rack.children.length===4)
 const b=boxes(rack)
 assert.equal(b.length,52)
 for(const x of b) {
  assert(x.min.y>=INTERCITY_FLOOR+2.38)
  assert(x.min.x>1.10||x.max.x< -1.10)
  assert(Math.max(Math.abs(x.min.x),Math.abs(x.max.x))<INTERCITY_BODY_HALF)
  assert(x.min.z>INTERCITY_DOORS[0]+1.02&&x.max.z<INTERCITY_DOORS[1]-1.02)
 }
 const near=(x,y,z)=>b.find(q=>q.containsPoint(new THREE.Vector3(x,y,z)))
 const other=c.children.filter(o=>o!==rack),offset=INTERCITY_CAR_OFFSETS[i]
 for(const side of [-1,1]){
  for(const z of [-6,-3,0,3,6]){
   ray.set(new THREE.Vector3(side*1.45,3.0,offset+z),up);ray.far=2
   const hit=ray.intersectObject(rack,true)[0];assert(hit&&Math.abs(hit.point.y-3.315)<eps)
   shelfProbes++
  }
  for(const z of [-7.35,-4.90,-2.45,0,2.45,4.90,7.35]){
   const tray=near(side*1.84,3.36,z),bracket=b.find(q=>q.min.y<3.36&&q.max.y>3.68&&q.containsPoint(new THREE.Vector3(side*1.86,3.52,z)))
   assert(tray&&bracket&&tray.intersectsBox(bracket),'wall bracket physically joins tray')
   ray.set(new THREE.Vector3(side*1.70,3.52,offset+z),new THREE.Vector3(side,0,0));ray.far=.28
   const wall=ray.intersectObjects(other,true)[0];assert(wall&&Math.abs(wall.point.x)>=1.80&&Math.abs(wall.point.x)<=1.90,'wall support reaches actual shell')
   assert(near(side*1.21,3.42,z)&&near(side*1.21,3.81,z))
   ray.set(new THREE.Vector3(side*1.21,3.82,offset+z),up);ray.far=.2
   const roof=ray.intersectObjects(other,true)[0];assert(roof&&near(side*1.21,roof.point.y,z),'ceiling anchor intersects actual ceiling')
   anchors+=2
  }
 }
 for(const z of [-7,-3,0,3,7])for(const x of [-.35,0,.35]){
  assert(trainWalkable('vande',x,offset+z))
  ray.set(new THREE.Vector3(x,INTERCITY_FLOOR+.10,offset+z),up);ray.far=5
  assert.equal(ray.intersectObject(rack,true).length,0)
  const hit=ray.intersectObject(c,true)[0];assert(hit&&hit.point.y-INTERCITY_FLOOR>=2.68)
  clearance++
 }
}
t.release();blue.release()
console.log({anchors,shelfProbes,clearance,rackDraws:20,addedTriangles:6000},'PASS: all five coaches, original furniture and uninterrupted aisle, both wall and ceiling attachments, blue train keeps its independent berth-support budget')
