import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_PLATFORMS,INTERCITY_TRACKS,INTERCITY_BRIDGE,intercityYardWalkable,intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {trainWalkable,trainFurniture,trainAisleCenter,trainMinZ,trainMaxZ,TRAIN_TYPES} from '../src/three-world/intercity/intercityTrainLayout.js'
const yard=makeIntercityRailYard(),root=yard.root;root.updateMatrixWorld(true)
assert.equal(yard.platforms.length,4);assert.equal(yard.tracks.length,3)
for(let i=0;i<4;i++){
 const p=INTERCITY_PLATFORMS[i]
 assert(root.getObjectByName('PLATFORM '+p.number));assert(intercityYardWalkable(1.2,p.z-1.3))
 const ray=new THREE.Raycaster(new THREE.Vector3(1.2,p.height+.05,p.z-1.3),new THREE.Vector3(0,-1,0),0,.2)
 assert(ray.intersectObject(root,true).some(h=>Math.abs(h.point.y-p.height)<.02),'solid platform floor')
 for(let x=31.6;x<=45.9;x+=.1)assert(intercityYardWalkable(x,p.z),'connected stair to platform '+p.number)
}
for(const t of INTERCITY_TRACKS){
 assert(!intercityYardWalkable(0,t.z),'no pedestrian track crossing')
 assert(intercityYardWalkable(INTERCITY_BRIDGE.x,t.z),'grade separated footbridge')
 assert(intercityYardHeight(INTERCITY_BRIDGE.x,t.z)>6)
 for(const side of [-1,1]){
  const ray=new THREE.Raycaster(new THREE.Vector3(0,.8,t.z+side*t.gauge/2),new THREE.Vector3(0,-1,0),0,.5)
  assert(ray.intersectObject(root,true).some(h=>h.point.y>.4),'actual twin rail heads')
 }
}
for(const type of ['blue','vande']){
 const train=makeIntercityTrain(type);train.root.updateMatrixWorld(true)
 assert.equal(train.cars.length,5);assert.equal(train.doors.length,type==='blue'?32:40)
 for(let z=trainMinZ+.4;z<trainMaxZ(type)-.4;z+=.2)assert(trainWalkable(type,trainAisleCenter(type,z),z),'continuous carriage aisle')
 const furniture=trainFurniture(type)
 assert(furniture.filter(v=>v.kind==='seat').length>=40)
 for(const f of furniture)assert(trainWalkable(type,f.approach.x,f.approach.z),'real seat/berth approach')
 assert(furniture.some(v=>v.kind===(type==='blue'?'sleep':'recline')))
 train.setDoors(1,1);for(const d of train.doors)assert.equal(d.panel.position.z,d.base+(d.side===1?d.dir*.98:0))
 train.release()
}
yard.release();console.log('4 physical platforms, 3 broad-gauge tracks, connected high-level footbridge, blue sleeper and Vande Bharat walkable coaches PASS')
