import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_CAR_HALF,INTERCITY_BODY_HALF} from '../src/three-world/intercity/intercityTrainLayout.js'
const model=makeIntercityTrain('vande');model.root.updateMatrixWorld(true)
for(const [i,side] of [[0,-1],[4,1]]){
 const body=model.cars[i],end=side*(INTERCITY_CAR_HALF-.08)
 const shell=body.getObjectByName('Aerodynamic Vande Bharat tapered nose')
 assert(shell,'actual nose exists')
 const glass=body.getObjectByName('Conformal Vande panoramic windscreen')
 const seal=body.getObjectByName('Conformal Vande windscreen gasket')
 const candidates=[shell,glass,seal].filter(Boolean)
 assert(glass&&seal,'actual independent panel and gasket')
 const ray=new THREE.Raycaster()
 // An observer above and ahead should see the fitted dark windscreen,
 // not the opaque nose shell. Inspect both mirrored driving ends.
 for(const t of [.20,.35,.58,.76])for(const x of [-.5,0,.5]){
  const origin=body.localToWorld(new THREE.Vector3(x,6,end+side*t))
  ray.set(origin,new THREE.Vector3(0,-1,0));ray.far=5
  const h=ray.intersectObjects(candidates,true)[0]
  assert.equal(h?.object,glass,'visible conformal glass at end '+side+' t='+t+' x='+x+' hit '+h?.object.name)
 }
 for(const p of candidates){
  p.geometry.computeBoundingBox()
  const b=p.geometry.boundingBox
  assert(b.min.x>=-INTERCITY_BODY_HALF&&b.max.x<=INTERCITY_BODY_HALF,'existing width envelope')
  assert(Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<=INTERCITY_CAR_HALF+1.4+1e-5,'existing nose length envelope')
  assert(b.max.y<=4.0,'preserved roof envelope')
 }
 const outside=body.localToWorld(new THREE.Vector3(0,.64,end+side*2))
 ray.set(outside,new THREE.Vector3(0,0,-side));ray.far=3
 const coupling=ray.intersectObject(body,true)[0]
 assert(coupling,'end coupler still visible')
 const local=body.worldToLocal(coupling.point.clone())
 assert(side*(local.z-end)>1.3&&side*(local.z-end)<1.48,'coupler under original nose tip')
 for(const t of [.05,.10,.16,.20,.35,.58,.76,.86,.93,1.1,1.4]){
  const origin=body.localToWorld(new THREE.Vector3(.173,6,end+side*t))
  ray.set(origin,new THREE.Vector3(0,-1,0));ray.far=5
  const hits=ray.intersectObjects(candidates,true).filter(h=>h.point.y>1.5)
  assert.equal(hits.length,1,'single outward top surface no gap/overlap '+side+' '+t)
 }
}
model.release()
console.log('Both Vande ends: 24 visible windscreen samples, 22 single-surface probes, intact original bounds PASS')
