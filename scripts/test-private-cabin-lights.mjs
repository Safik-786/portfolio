import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makePrivateJet} from '../src/three-world/jetGeometry.js'
import {PRIVATE_CABIN_LIGHT_LAYOUT as L} from '../src/three-world/privateCabinLights.js'
const jet=makePrivateJet(new THREE.Group())
Object.assign(jet.flight,{x:0,y:0,z:0,heading:0,pitch:0,bank:0})
jet.update(0);jet.rig.updateMatrixWorld(true)
const housing=jet.body.getObjectByName('Contour-fitted solid private cabin ceiling light channels')
const diffuser=jet.body.getObjectByName('Warm flush private cabin light diffusers')
assert(housing?.isMesh&&diffuser?.isMesh)
for(const mesh of [housing,diffuser]){
 const g=mesh.geometry,p=g.attributes.position
 assert([...p.array,...g.attributes.normal.array].every(Number.isFinite))
 assert(g.index.count%3===0)
 assert(Math.abs(g.boundingBox.max.x+g.boundingBox.min.x)<1e-6)
}
assert.equal(housing.geometry.index.count/3,2736)
assert(diffuser.geometry.index.count/3<1600)
assert(Math.abs(housing.geometry.boundingBox.min.z-L.zMin)<1e-6)
assert(Math.abs(housing.geometry.boundingBox.max.z-L.zMax)<1e-6)
const edge=new Map(),ix=housing.geometry.index
for(let i=0;i<ix.count;i+=3)for(let j=0;j<3;j++){
 const a=ix.getX(i+j),b=ix.getX(i+(j+1)%3),key=[Math.min(a,b),Math.max(a,b)].join(':')
 edge.set(key,(edge.get(key)||0)+1)
}
assert([...edge.values()].every(n=>n===2),'closed channel manifold')
const ray=new THREE.Raycaster()
function intersect(x,y,z,dir,objects){
 const origin=jet.body.localToWorld(new THREE.Vector3(x,y,z))
 ray.set(origin,new THREE.Vector3(0,dir,0).transformDirection(jet.body.matrixWorld))
 return ray.intersectObjects(objects,false)
}
function localY(hit){assert(hit,'surface exists');return jet.body.worldToLocal(hit.point.clone()).y}
let min=Infinity,max=-Infinity,ledMin=Infinity,ledMax=-Infinity,roofCount=0,ledCount=0
for(const side of [-1,1])for(let i=0;i<76;i++){
 const z=THREE.MathUtils.lerp(L.zMin+.006,L.zMax-.006,i/75)
 for(const dx of [-.08,-.055,-.025,0,.025,.055,.08]){
  const x=side*L.x+dx
  const roof=localY(intersect(x,2.72,z,1,[jet.parts.body])[0])
  const top=localY(intersect(x,3.7,z,-1,[housing])[0])
  const gap=roof-top;min=Math.min(min,gap);max=Math.max(max,gap);roofCount++
  assert(gap>-.001&&gap<.008,'channel remains fitted inside existing hull')
 }
 if(z>L.faceMin&&z<L.faceMax)for(const dx of [-.045,-.025,0,.025,.045]){
  const x=side*L.x+dx
  const hits=intersect(x,2.72,z,1,[diffuser,housing])
  assert.equal(hits[0]?.object,diffuser,'diffuser must remain visible below housing')
  const gap=localY(hits.find(h=>h.object===housing))-localY(hits[0])
  ledMin=Math.min(ledMin,gap);ledMax=Math.max(ledMax,gap);ledCount++
  assert(gap>=0&&gap<.008,'flush diffuser has no floating gap')
 }
}
assert.equal(jet.body.children.filter(o=>o.name==='Executive passenger seat'&&o.position.z<6).length,10)
console.log('PASS',roofCount,'roof contact probes',ledCount,'diffuser clearance probes; roof gap',min,max,'diffuser gap',ledMin,ledMax,'two static draws; closed housing manifold')
