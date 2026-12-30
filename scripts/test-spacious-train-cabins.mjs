import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeTrain,METRO_TRAIN_FLOOR,metroCoachY,METRO_TRAIN_HALF_WIDTH,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER} from '../src/three-world/metroGeometry.js'
import {METRO_COACH_HALF,METRO_RUN_PACE} from '../src/three-world/metroCabinDimensions.js'
import {PASSENGER_CAR_OFFSETS,PASSENGER_AISLE_HALF,passengerContains,movePassenger} from '../src/three-world/metroPassengerSpace.js'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_BODY_HALF,INTERCITY_CAR_OFFSETS,INTERCITY_FLOOR,trainMinZ,trainMaxZ,trainAisleCenter,trainWalkable} from '../src/three-world/intercity/intercityTrainLayout.js'
import {createIntercityJourney} from '../src/three-world/intercity/intercityJourney.js'
import {createCabinSceneryCulling} from '../src/three-world/cabinSceneryCulling.js'
const scene=new THREE.Group(),metro=makeTrain(scene,d=>({x:0,y:0,z:d,heading:0,pitch:0}))
metro.update({distance:0,doors:0});scene.updateMatrixWorld(true)
assert(METRO_TRAIN_HALF_WIDTH>1.6&&METRO_PLATFORM_EDGE>METRO_COACH_HALF&&METRO_PLATFORM_OUTER>7.2)
assert(metroCoachY(2.7)-METRO_TRAIN_FLOOR>2.7)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0)
function headroom(root,x,y,z,minimum){
 ray.set(new THREE.Vector3(x,y+.10,z),up);ray.far=6
 const hits=ray.intersectObject(root,true)
 assert(hits.length,'ceiling rendered at '+[x,y,z]);assert(hits[0].point.y-y>=minimum,'clear headroom '+[x,z,hits[0].point.y-y,hits[0].object.name])
}
for(const car of metro.cars)for(const z of [-3,0,2])for(const x of [-.55,0,.55])headroom(car.body,x,METRO_TRAIN_FLOOR,z+car.offset,2.40)
assert(PASSENGER_AISLE_HALF>1.0)
for(const x of [-.65,0,.65]){let p={x,z:-26};for(let i=0;i<350;i++)p=movePassenger(p,0,METRO_RUN_PACE*.035);assert(p.z>12&&passengerContains(p.x,p.z),'run freely through all three coaches')}
for(const type of ['blue','vande']){
 const t=makeIntercityTrain(type);scene.add(t.root);t.root.updateMatrixWorld(true)
 assert(INTERCITY_BODY_HALF>1.65)
 for(const c of t.cars.slice(0,type==='blue'?4:5))for(const z of [-6,0,6])for(const dx of [-.24,0,.24])headroom(c,trainAisleCenter(type,c.position.z+z)+dx,INTERCITY_FLOOR,c.position.z+z,2.68)
 const j=createIntercityJourney(type);j.state.local={x:trainAisleCenter(type,trainMinZ+.5),z:trainMinZ+.5};j.state.doors=0
 const end=trainMaxZ(type)-1;for(let i=0;i<750&&j.state.local.z<end;i++)j.move(0,4.8*.035)
 assert(j.state.local.z>=end&&trainWalkable(type,j.state.local.x,j.state.local.z),'run through open railway aisle across every coach')
 t.release()
}
const scenery=new THREE.Group(),near=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()),far=near.clone(),hidden=near.clone();far.position.x=900;hidden.visible=false;scenery.add(near,far,hidden)
const cull=createCabinSceneryCulling(scenery);cull.update(true,new THREE.Vector3(),0,310);assert(near.visible&&!far.visible&&!hidden.visible);cull.update(false,new THREE.Vector3(),1);assert(near.visible&&far.visible&&!hidden.visible)
console.log('PASS: real mesh standing clearance, enlarged lateral aisles, running across all three train types, distant scenery visibility restored')
