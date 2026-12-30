import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,PRIVATE_CAB_DOOR_Z} from '../src/three-world/intercity/intercityTrainLayout.js'

const matrix=new THREE.Matrix4(),origin=new THREE.Vector3(),target=new THREE.Vector3(),ray=new THREE.Raycaster()
const snapshot=door=>door.instances.map(({mesh,index})=>mesh.getMatrixAt(index,matrix).toArray())
for(const [type,driverCab] of [['blue',false],['vande',false],['blue',true]]){
 const model=makeIntercityTrain(type,{driverCab}),car=model.cars[1],z=INTERCITY_CAR_OFFSETS[1]+INTERCITY_DOORS[0]
 const leaves=model.doors.filter(d=>d.side===-1&&Math.abs(d.trainLocalZ-z)<.01)
 assert.equal(leaves.length,2)
 const all=model.doors.map(d=>({d,matrices:snapshot(d)}))
 assert(all.every(({d})=>d.instances.length===8),'all original leaf pieces have live instances')
 const batches=car.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('Sliding passenger doors'))
 assert.equal(batches.length,5,'shared coach batches preserve body, glass, paint accent, rubber and metal')
 function hits(side){
  model.root.updateMatrixWorld(true)
  origin.set(side*2.65,1.38,INTERCITY_DOORS[0]+.12);target.set(side*1.55,1.38,INTERCITY_DOORS[0]+.12)
  car.localToWorld(origin);car.localToWorld(target)
  ray.set(origin,target.clone().sub(origin).normalize());ray.far=origin.distanceTo(target)
  return ray.intersectObjects(batches,false)
 }
 assert(hits(-1).length&&hits(1).length,'closed actual instanced door skin blocks both sides')
 // Continuous arbitrary progress, no full-coach update/reassignment and no
 // accidental modification of the opposite aperture or adjacent carriage.
 for(const amount of [.22,.58,1,.41,0,1]){
  assert(model.setPassengerDoor(amount,-1,z))
  for(const {d,matrices} of all){
   const current=snapshot(d),offset=leaves.includes(d)?d.dir*.98*amount:0
   current.forEach((m,i)=>m.forEach((value,j)=>assert(Math.abs(value-matrices[i][j]-(j===14?offset:0))<2e-6,'only intended leaf longitudinal instance translation')))
  }
  assert.equal(model.passengerDoorAmount(-1,z),amount)
  assert.equal(model.passengerDoorAmount(1,z),0)
  if(amount===1){assert.equal(hits(-1).length,0,'actual selected open aperture is physically clear');assert(hits(1).length,'opposite door still solid')}
 }
 // The independently moving batches stay in the car's local coordinates on
 // a curve. Repositioning the coach does not desync the visible door.
 car.position.x+=.42;car.rotation.y=.035;model.updateGangways()
 assert.equal(hits(-1).length,0);assert(hits(1).length)
 model.setDoors(0);assert(hits(-1).length&&hits(1).length)
 if(driverCab){
  model.setCabDoors(1,-1);const cab=model.cabDoors.find(d=>d.side===-1)
  assert.equal(cab.amount,1);assert(Math.abs(cab.panel.position.z-(PRIVATE_CAB_DOOR_Z-1.04))<.0001);assert(cab.step.scale.x>.3)
  assert.equal(model.cabDoors.find(d=>d.side===1).amount,0)
 }
 let draws=0,triangles=0
 model.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
 if(!driverCab){assert(draws<(type==='blue'?256:314));assert(triangles<(type==='blue'?491552:420576))}
 console.log(type,driverCab?'private cab':'public',draws,'draws,',triangles,'triangles; actual animated aperture and isolated instance updates PASS')
 model.release()
}
