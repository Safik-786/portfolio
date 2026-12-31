import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1 as T1} from '../src/three-world/regional/bbiAirportRoute.js'
const parent=new THREE.Group(),site=makeBbiAirportScene(parent)
site.root.updateMatrixWorld(true)
const batches=site.root.children.filter(o=>o.name==='Batched airport facade and public foyer')
const solid=batches.filter(o=>!o.material.transparent)
const steel=batches.find(o=>o.material.color.getHex()===0xbac5c9)
const panel=batches.find(o=>o.material.color.getHex()===0xabb7bb)
assert(steel&&panel)
const ray=new THREE.Raycaster()
let clear=0,framed=0,desks=0,boards=0
for(const l of BBI_PUBLIC_LOBBIES){
 const p=(x,z,y)=>{const w=l.world(x,z);return new THREE.Vector3(w.x-T1.center.x,y,w.z-T1.center.z)}
 const through=(x,y,start,end,meshes=solid)=>{const a=p(x,start,y),b=p(x,end,y);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);return ray.intersectObjects(meshes)}
 // Preserve every part of the original doorway under the header.
 for(const x of [-2.55,-1.5,0,1.5,2.55])for(const y of [.35,1.5,2.82,4.9]){
  assert.equal(through(x,y,-.65,.65).length,0,'doorway obstructed')
  const w=l.world(x,0);assert(l.walkable(w.x,w.z,.10));clear++
 }
 for(const x of [-2.81,2.81]){
  for(const y of [.7,2.4,5.0]){assert(through(x,y,-.65,.65,[panel]).length,'missing jamb');framed++}
 }
 for(const x of [-2.5,0,2.5]){assert(through(x,5.79,-.65,.65,[panel]).length,'missing lintel');framed++}
 // Mid-height transom and toe rail are solid and remain outside the entrance.
 for(const x of [-6,-4,4,6])for(const [y,m] of [[.24,panel],[2.82,steel],[9.12,steel]]){
  assert(through(x,y,-.65,.65,[m]).length,'missing glazed frame finish');framed++
 }
 for(const [y,z,w] of [[6.3,l.depth-1.25,Math.min(l.width*.7,32)],[4.6,l.depth-1.1,Math.min(l.width*.62,25)]]){
  for(const x of [-w*.38,w*.38]){
   for(const zz of [z+.25,(z+l.depth)/2,l.depth-.20]){const a=p(x-.24,zz,y),b=p(x+.24,zz,y);ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b);assert(ray.intersectObject(panel).length,'missing rear board bracket')}
  }boards++
 }
 for(const q of l.amenities.filter(q=>q.type==='counter')){
  for(const dx of [-q.w*.42,q.w*.42]){
   for(const y of [1.3,2.4,2.75])assert(through(q.x+dx,y,q.z+.40,q.z+.91,[panel]).length,'floating service sign support')
  }
  assert(through(q.x,3.0,q.z+.40,q.z+.91,[panel]).length,'missing sign back plate')
  const w=l.world(q.x,q.z-q.d/2-1.2);assert(l.walkable(w.x,w.z,.25),'desk approach blocked')
  desks++
 }
}
assert(batches.length<=24)
site.release();assert.equal(parent.children.length,0)
console.log({clearDoorProbes:clear,frameProbes:framed,attachedDeskSigns:desks,attachedOverheadBoards:boards,materialBatches:batches.length})
console.log('PASS: solid flush entrance frames, no obstructions, attached desk signs, shared materials')
