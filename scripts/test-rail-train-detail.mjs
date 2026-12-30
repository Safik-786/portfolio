import assert from 'node:assert/strict'
import * as THREE from 'three'
import {RAIL_CROWN_Y,RAIL_SECTION,RAIL_GAUGE,sweptRailGeometry,makeSleeperGeometry,makeRailFastenerGeometry} from '../src/three-world/intercity/railTrackProfile.js'
import {extendedRailPose} from '../src/three-world/intercity/intercityJourney.js'
import {mappedRailAt} from '../src/three-world/regional/mappedRailwayRoute.js'
import {makeRailwayTile,createRegionalRailStreamer} from '../src/three-world/intercity/regionalRailGeometry.js'
import {MAPPED_RAIL_GEOMETRY} from '../src/three-world/intercity/mappedRailGeometry.js'
import {makeNandRailTile} from '../src/three-world/intercity/nandankananRailGeometry.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,PRIVATE_CAB_DOOR_Z,INTERCITY_FLOOR,trainFurniture} from '../src/three-world/intercity/intercityTrainLayout.js'
const close=(a,b,t=1e-4)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`)
assert.equal(RAIL_GAUGE,1.676);assert.equal(RAIL_CROWN_Y,.4625)
assert.equal(makeSleeperGeometry().index.count/3,12);assert.equal(makeRailFastenerGeometry().index.count/3,20)
for(const pose of [extendedRailPose,mappedRailAt])for(const side of [-1,1]){
 const a=sweptRailGeometry(pose,0,side*.838,250,512,{x:100,z:-200}),b=sweptRailGeometry(pose,0,side*.838,512,750,{x:-400,z:-700})
 const av=a.attributes.position,bv=b.attributes.position,ar=av.count/(RAIL_SECTION.length*2),br=bv.count/(RAIL_SECTION.length*2)
 for(let face=0;face<RAIL_SECTION.length;face++)for(let k=0;k<2;k++){const i=face*ar*2+(ar-1)*2+k,j=face*br*2+k;close(av.getX(i)+100,bv.getX(j)-400);close(av.getY(i),bv.getY(j));close(av.getZ(i)-200,bv.getZ(j)-700)}
 assert.equal(a.groups.length,2);close(a.boundingBox.max.y,RAIL_CROWN_Y);a.dispose();b.dispose()
}
for(const tile of [makeRailwayTile(1),makeRailwayTile(1,undefined,MAPPED_RAIL_GEOMETRY),makeNandRailTile(2).root]){
 const profiled=tile.children.find(o=>o.name==='Continuous profiled broad-gauge rail set')
 assert(profiled);assert.equal(profiled.geometry.groups.length,2);close(profiled.geometry.boundingSphere.radius>0?Math.max(...RAIL_SECTION.map(p=>p[1])):0,RAIL_CROWN_Y)
 assert(tile.children.some(o=>o.userData.nearRailDetail))
}
const group=new THREE.Group(),streamer=createRegionalRailStreamer(group);streamer.update(512);streamer.update(512)
assert(streamer.activeTiles.length<=8);for(const tile of streamer.group.children)for(const o of tile.children)if(o.userData.nearRailDetail&&Math.abs(512-(tile.userData.index+.5)*512)>350)assert(!o.visible)
streamer.release();assert.equal(group.children.length,0)
const yard=makeIntercityRailYard({parked:false}),streamed=makeIntercityRailYard({parked:false,runningRails:false})
assert(yard.root.children.some(o=>o.name==='Continuous profiled broad-gauge rail set'));assert(!streamed.root.children.some(o=>o.name==='Continuous profiled broad-gauge rail set'));yard.release();streamed.release()
const privateTrain=makeIntercityTrain('blue',{driverCab:true}),publicTrain=makeIntercityTrain('blue'),vande=makeIntercityTrain('vande')
assert.deepEqual(privateTrain.furniture,trainFurniture('blue'));assert.deepEqual(publicTrain.furniture,privateTrain.furniture)
for(const [model,type,n] of [[privateTrain,'S',4],[publicTrain,'S',4],[vande,'C',5]]){
 assert.equal(model.couplings.length,4)
 for(let i=0;i<n;i++){assert.equal(model.cars[i].userData.carriageLabel,type+(i+1));assert(model.cars[i].children.some(o=>o.name.includes('Carriage '+type+(i+1))))}
 const z=INTERCITY_CAR_OFFSETS[0]+INTERCITY_DOORS[0];model.setDoors(0);assert(model.setPassengerDoor(1,-1,z));assert.equal(model.passengerDoorAmount(-1,z),1);assert.equal(model.doors.filter(d=>d.amount>0).length,2);assert.equal(model.passengerDoorAmount(1,z),0);assert(!model.setPassengerDoor(1,-1,z+3));model.setPassengerDoor(0,-1,z);assert.equal(model.passengerDoorAmount(-1,z),0)
}
const cab=privateTrain.cars[4],front=cab.getObjectByName('Modern Blue Electric locomotive · precision front fascia')
assert(front);assert(front.children.some(o=>o.name.includes('fascia')));assert(front.children.some(o=>o.name.includes('headlamp')))
privateTrain.setCabDoors(1,-1);const door=privateTrain.cabDoors.find(d=>d.side===-1);assert.equal(door.amount,1);close(door.panel.position.z,PRIVATE_CAB_DOOR_Z-1.04);assert(door.step.scale.x>.3);assert.equal(privateTrain.cabDoors.find(d=>d.side===1).amount,0)
privateTrain.setCabDoors(0,-1);close(door.panel.position.z,PRIVATE_CAB_DOOR_Z)
const wheel=cab.children.find(o=>o.isInstancedMesh&&o.name==='Rail-contact steel wheel tread');assert(wheel)
const matrix=new THREE.Matrix4(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),quat=new THREE.Quaternion();wheel.getMatrixAt(0,matrix);matrix.decompose(pos,quat,scale);close(pos.y-scale.x,RAIL_CROWN_Y);assert(pos.y+scale.x<INTERCITY_FLOOR)
privateTrain.root.updateMatrixWorld(true);const eye=cab.localToWorld(new THREE.Vector3(privateTrain.driverCab.x,privateTrain.driverCab.y,privateTrain.driverCab.z)),ray=new THREE.Raycaster(eye,new THREE.Vector3(0,0,1),0,12);const hit=ray.intersectObject(cab,true)[0];assert(hit?.object.material.transparent,'driver forward field of view still encounters only glazing')
privateTrain.release();publicTrain.release();vande.release()
console.log('PASS continuous seam-matched I-section, rail/wheel contact, bounded track details, station and north line, locomotive fascia, numbered coach signs, physical independent cab and passenger doors, preserved clear cockpit and furniture')
