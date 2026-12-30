import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCharterPlane,createCharterState,CHARTER} from '../src/three-world/puriPassengerFlight.js'
const root=new THREE.Group(),plane=makeCharterPlane(root)
plane.update({...createCharterState(),x:0,y:0,z:0,heading:0})
const parts=new Map()
root.traverse(o=>{if(o.isMesh&&o.name.startsWith('Charter seat · '))parts.set(o.name.split(' · ')[1],o)})
assert.equal(parts.size,7)
const near=(a,b)=>Math.abs(a-b)<1e-5
const matrix=new THREE.Matrix4(),boxAt=(o,i)=>{o.getMatrixAt(i,matrix);o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(matrix)}
const legs=parts.get('floor supports'),cushions=parts.get('cushions'),backs=parts.get('back shells'),head=parts.get('headrests')
assert.equal(cushions.count,26);assert.equal(legs.count,52)
const ray=new THREE.Raycaster();ray.far=1
let rays=0
for(let i=0;i<26;i++){
 const c=boxAt(cushions,i),b=boxAt(backs,i),h=boxAt(head,i)
 assert(near(c.max.y,1.99)&&near(h.max.y,2.455)&&b.min.y<=c.max.y)
 assert(near(c.max.z-c.min.z,.57)&&near(c.max.x-c.min.x,.55))
 const x=(i<13?-1:1)*.78,z=-13.6+(i%13)*1.34
 assert(near((c.min.x+c.max.x)/2,x)&&near((c.min.z+c.max.z)/2,z))
 for(const p of parts.values()){
  const n=p.count/26
  for(let k=0;k<n;k++){
   const bound=boxAt(p,i*n+k)
   assert(bound.min.x>=x-.27501&&bound.max.x<=x+.27501)
   assert(bound.min.y>=CHARTER.floor-.00001&&bound.max.y<=2.45501)
   assert(bound.min.z>=z-.331&&bound.max.z<=z+.286)
  }
 }
 for(let k=0;k<2;k++){
  const l=boxAt(legs,i*2+k)
  assert(near(l.min.y,CHARTER.floor)&&near(l.max.y,c.min.y))
  const deck=root.getObjectByName('Solid continuous cabin deck')
  ray.set(new THREE.Vector3(x+(k?1:-1)*.17,CHARTER.floor+.02,z+.015),new THREE.Vector3(0,-1,0))
  const hit=ray.intersectObject(deck)[0];assert(hit&&near(hit.point.y,CHARTER.floor));rays++
 }
 ray.set(new THREE.Vector3(x,2.3,z),new THREE.Vector3(0,-1,0))
 const hit=ray.intersectObject(cushions)[0];assert(hit&&near(hit.point.y,1.99));rays++
}
assert(near(plane.anchor.position.x,.78)&&near(plane.anchor.position.y,1.62)&&near(plane.anchor.position.z,-.24))
const tris=[...parts.values()].reduce((n,o)=>n+o.count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
assert(tris<=14500)
plane.update({...createCharterState(),x:50,y:30,z:20,heading:1,phase:'flying'})
assert(new THREE.Box3().setFromObject(cushions).min.y>30)
console.log('26 cabin seats, 7 instanced draws, '+tris+' triangles, '+rays+' actual floor/cushion rays; original row spacing, aisle, seat top and anchor retained PASS')
