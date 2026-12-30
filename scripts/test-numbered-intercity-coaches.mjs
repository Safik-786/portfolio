import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {createIntercityJourney} from '../src/three-world/intercity/intercityJourney.js'
import {INTERCITY_BODY_HALF,INTERCITY_CAR_LENGTH,INTERCITY_CAR_OFFSETS,INTERCITY_BAY_CENTERS,INTERCITY_FLOOR,INTERCITY_DOORS,INTERCITY_PLATFORM_EDGE,trainAisleCenter,trainWalkable,trainMinZ,trainMaxZ,trainFurniture,sleeperBerths} from '../src/three-world/intercity/intercityTrainLayout.js'
import {INTERCITY_PLATFORMS,INTERCITY_CONCOURSE_PLATFORM_EDGE,intercityYardHeight,intercityYardWalkable} from '../src/three-world/intercity/intercityStationLayout.js'
assert.equal(INTERCITY_CAR_LENGTH,22)
assert(INTERCITY_BODY_HALF>1.7)
assert(INTERCITY_BODY_HALF+.09<INTERCITY_PLATFORM_EDGE,'coach skin remains clear of platform edge')
assert(INTERCITY_CAR_OFFSETS.at(-1)+INTERCITY_DOORS[1]<INTERCITY_PLATFORMS[0].halfLength,'all open doors fit the platform')
assert.equal(intercityYardHeight(0,INTERCITY_CONCOURSE_PLATFORM_EDGE),INTERCITY_FLOOR)
assert(intercityYardWalkable(0,INTERCITY_CONCOURSE_PLATFORM_EDGE),'ramp remains connected')
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0)
for(const type of ['blue','vande']){
 const t=makeIntercityTrain(type),n=type==='blue'?4:5,capacity=type==='blue'?48:40,furniture=trainFurniture(type)
 t.root.updateMatrixWorld(true)
 let triangles=0,draws=0;t.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
 assert(triangles<(type==='blue'?491552:420576),'expanded coach must remain below previous model triangle budget')
 assert(draws<(type==='blue'?256:314),'door batching must reduce model draw calls')
 assert.equal(t.gangways.length,n-1)
 assert.equal(t.cars.length,5)
 for(let car=0;car<n;car++){
  const c=t.cars[car],items=furniture.filter(s=>s.car===car&&s.kind===(type==='blue'?'sleep':'seat'))
  assert.equal(items.length,capacity)
  assert.deepEqual(items.map(s=>s.number),Array.from({length:capacity},(_,i)=>i+1),'continuous numbering per coach')
  assert.deepEqual(c.userData.numberedPlacards,items.map(s=>s.number),'number placard real geometry per berth / seat')
  if(type==='blue'){
   assert.deepEqual(c.userData.compartmentWindowPanes,{'-1':12,'1':12})
   for(let bay=0;bay<6;bay++){
    const b=sleeperBerths().filter(f=>f.car===car&&f.bay===bay)
    assert.equal(b.length,8);assert.equal(b.filter(s=>s.side==='main').length,6);assert.equal(b.filter(s=>s.side==='side').length,2)
    assert.equal(new Set(b.filter(s=>s.side==='main').map(s=>s.tier)).size,3)
    assert.equal(new Set(b.filter(s=>s.side==='side').map(s=>s.tier)).size,2)
   }
  }
  for(const z of [-9.15,-7.6,-6.5,-4.2,-1.3,0,1.3,4.2,6.5,7.6,9.15]){
   const worldZ=c.position.z+z,center=trainAisleCenter(type,worldZ)
   for(const x of [center-.22,center,center+.22]){
    assert(trainWalkable(type,x,worldZ),'usable continuous aisle')
    ray.set(new THREE.Vector3(x,INTERCITY_FLOOR+.11,worldZ),up);ray.far=6
    const hits=ray.intersectObject(c,true)
    assert(hits.length&&hits[0].point.y-INTERCITY_FLOOR>=2.68,'actual mesh above head, no furniture / ladder: '+[type,car,x,z,hits[0]?.object.name])
    ray.set(new THREE.Vector3(x,INTERCITY_FLOOR+.1,worldZ),down);ray.far=.2
    assert(ray.intersectObject(c,true).some(h=>Math.abs(h.point.y-INTERCITY_FLOOR)<.02),'solid flush floor')
   }
  }
  const j=createIntercityJourney(type)
  for(const item of items){
   j.state.local={...item.approach};assert(j.nearbyFurniture().some(o=>o.id===item.id))
   assert(j.choose(item.kind,item.id),'choose any particular berth level / seat')
   assert.equal(j.state.furniture.id,item.id)
   assert(j.choose());assert(trainWalkable(type,j.state.local.x,j.state.local.z))
  }
 }
 // A moving coach bend does not detach the actual bridge. All connector
 // floor centres remain at the walking height; ceilings stay above head.
 t.cars[1].position.x+=.4;t.cars[1].rotation.y=.025;t.updateGangways();t.root.updateMatrixWorld(true)
 for(const {g,floor,roof} of t.gangways){
  assert(floor.scale.z>=.60);assert.equal(floor.position.y+floor.scale.y/2,INTERCITY_FLOOR-.005)
  assert(roof.position.y-roof.scale.y/2-INTERCITY_FLOOR>2.68)
  const mid=new THREE.Vector3(0,INTERCITY_FLOOR+.06,0);g.localToWorld(mid);ray.set(mid,down);ray.far=.2
  assert(ray.intersectObject(floor).length,'actual solid bridge floor')
 }
 for(const direction of [-1,1]){
  const j=createIntercityJourney(type)
  const a=direction>0?trainMinZ+.5:trainMaxZ(type)-.5,b=direction>0?trainMaxZ(type)-.8:trainMinZ+.8
  j.state.local={x:trainAisleCenter(type,a),z:a};j.state.doors=0
  for(let i=0;i<1500&&direction*(b-j.state.local.z)>0;i++)j.move(0,direction*4.8*.035)
  assert(direction*(j.state.local.z-b)>=0,'run through entire train in either direction')
 }
 t.release()
}
console.log('PASS: 4 enlarged sleeper coaches × 6 bays × 8 individually numbered berths, 5 × 40 chair-car seats; two window panes per bay side, true 3D aisle clearance, solid moving gangways, selection and full-length running both ways')
