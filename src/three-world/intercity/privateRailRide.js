import {makeBbsStationRoad} from './bbsStationRoad.js'
import * as THREE from 'three'
import {createCorridorSidePreview} from '../regional/corridorSideGeometry.js'
import {REGIONAL_RAIL_LENGTH} from '../regional/regionalRailwayRoute.js'
import {INTERCITY_CAR_OFFSETS} from './intercityTrainLayout.js'
import {extendedRailPose} from './intercityJourney.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {makeIntercityRailYard} from './intercityStationGeometry.js'
import {createRegionalRailStreamer} from './regionalRailGeometry.js'
import {createPrivateRailDrive, PRIVATE_RAIL_TRACK, PRIVATE_STATION_TRACK_NUMBER} from './privateRailDrive.js'

const axis=new THREE.Vector3(0,1,0)
export function createPrivateRailRide(scene,{keepVisible=[]}={}){
 const root=new THREE.Group();root.name='Dedicated private Blue Sleeper driving corridor';scene.add(root)
 const keep=new Set([root,...keepVisible]),hidden=[]
 for(const o of scene.children)if(!keep.has(o)&&!o.isLight){hidden.push([o,o.visible]);o.visible=false}
 const streamer=createRegionalRailStreamer(root),road=createCorridorSidePreview(root,'road'),train=makeIntercityTrain('blue',{driverCab:true})
 const puri=makeIntercityRailYard({name:'Grand Central Railway · Puri',parked:false,terminal:true}),bbs=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true})
 root.add(train.root,puri.root,bbs.root)
 const bbsAccessRoad=makeBbsStationRoad(root)
 const drive=createPrivateRailDrive()
 // The Platform 3 alignment is reserved exclusively by this isolated driving
 // session. No public AI is spawned on it; AI visual service uses corridor index 2.
 const traffic=makeIntercityTrain('vande');root.add(traffic.root);traffic.setDoors(0)
 let origin={x:0,z:0},lastRoad=-Infinity,lastOrigin=null,elapsed=0,released=false
 const q=new THREE.Quaternion(),inv=new THREE.Quaternion(),carQ=new THREE.Quaternion(),vec=new THREE.Vector3()
 function placeModel(model,track,direction,distance){
  const p=extendedRailPose(distance,track,direction)
  q.setFromAxisAngle(axis,p.heading);inv.copy(q).invert()
  model.root.position.set(p.x-origin.x,0,p.z-origin.z);model.root.quaternion.copy(q)
  for(let i=0;i<model.cars.length;i++){
   const c=model.cars[i],s=extendedRailPose(distance+direction*INTERCITY_CAR_OFFSETS[i],track,direction)
   c.position.copy(vec.set(s.x-p.x,0,s.z-p.z).applyQuaternion(inv));c.quaternion.copy(inv).multiply(carQ.setFromAxisAngle(axis,s.heading))
  }
  model.updateGangways();model.root.updateWorldMatrix(true,false)
 }
 function placeTerminal(yard,distance,inside){
  const p=extendedRailPose(distance,1);yard.root.position.set(p.x+p.nx*57-origin.x,0,p.z+p.nz*57-origin.z)
  yard.root.rotation.y=p.heading-Math.PI/2;yard.root.visible=Math.abs(drive.state.distance-distance)<(inside?340:720)
 }
 function render(inside=true){
  const s=drive.state;train.cockpit?.update(s);origin=streamer.update(s.distance,s.direction)
  if(Math.abs(s.distance-lastRoad)>40||lastOrigin?.x!==origin.x||lastOrigin?.z!==origin.z){road.update(extendedRailPose(s.distance,1),origin);lastRoad=s.distance;lastOrigin={...origin}}
  placeTerminal(puri,0,inside);placeTerminal(bbs,REGIONAL_RAIL_LENGTH,inside);bbsAccessRoad.setOrigin(origin,Math.abs(s.distance-REGIONAL_RAIL_LENGTH)<950)
  placeModel(train,PRIVATE_RAIL_TRACK,s.direction,s.distance)
  const travel=(elapsed*420)%(2*REGIONAL_RAIL_LENGTH),trafficDirection=travel<REGIONAL_RAIL_LENGTH?1:-1,trafficDistance=travel<REGIONAL_RAIL_LENGTH?travel:2*REGIONAL_RAIL_LENGTH-travel
  traffic.root.visible=Math.abs(s.distance-trafficDistance)<(inside?240:700)
  if(traffic.root.visible)placeModel(traffic,2,trafficDirection,trafficDistance)
 }
 function update(dt,{throttle=0,brake=0,inside=true}={}){
  if(released)return null
  elapsed+=Math.max(0,Math.min(.15,dt||0));drive.update(dt,{throttle,brake});render(inside);return getPosition()
 }
 function getPosition(){
  const {car,x,y,z}=train.driverCab,cab=train.cars[car],v=cab.localToWorld(new THREE.Vector3(x,y,z)),s=drive.state
  const p=extendedRailPose(s.distance+s.direction*INTERCITY_CAR_OFFSETS[car],PRIVATE_RAIL_TRACK,s.direction)
  return {x:v.x,y:v.y,z:v.z,heading:p.heading,controlHeading:p.heading}
 }
 function cameraView(orbit=0,pitch=0,exterior=false){
  const p=getPosition(),h=p.heading+orbit,a=THREE.MathUtils.clamp(-pitch,-1.05,.85)
  if(exterior){
   const s=drive.state,center=extendedRailPose(s.distance,PRIVATE_RAIL_TRACK,s.direction),angle=center.heading+Math.PI+Math.PI/3+orbit
   const target=new THREE.Vector3(center.x-origin.x,2.35,center.z-origin.z)
   const d=64,position=new THREE.Vector3(target.x+Math.sin(angle)*d,Math.max(5,10+Math.sin(pitch)*d*.65),target.z+Math.cos(angle)*d)
   return {position,target}
  }
  const position=new THREE.Vector3(p.x,p.y,p.z),target=position.clone().add(new THREE.Vector3(Math.sin(h)*Math.cos(a),Math.sin(a),Math.cos(h)*Math.cos(a)).multiplyScalar(10))
  return {position,target}
 }
 function status(){
  const s=drive.state,p=extendedRailPose(s.distance,PRIVATE_RAIL_TRACK,s.direction)
  return {zone:'intercityDriver',intercity:true,intercityType:'blue',stationName:'Private Blue Sleeper · Platform 3',intercityPhase:s.phase,intercitySpeed:Math.round(s.physicalSpeed*3.6),intercityDistance:Math.round(s.direction===1?s.distance:REGIONAL_RAIL_LENGTH-s.distance),intercityTotal:Math.round(REGIONAL_RAIL_LENGTH),intercityMap:p,intercityDestination:drive.destination,intercityStation:s.station,intercityNext:drive.nextStation()?.name,privateRailCanTurn:s.phase==='arrived',privateRailCanExit:drive.canReturnToCity(),privateRailThrottle:s.throttle,privateRailBraking:s.braking,privateRailTrack:PRIVATE_STATION_TRACK_NUMBER,privateRailDirection:s.direction,passengerWalking:false,passengerSeated:true}
 }
 render()
 return {root,isPrivate:true,drive,train,traffic,update,getPosition,cameraView,status,controlAt:ray=>train.cockpit?.controlAt(ray)??null,turnAround(){const changed=drive.turnAround();if(changed)render();return changed},canExit:()=>drive.canReturnToCity(),release(){if(released)return;released=true;train.release();traffic.release();puri.release();bbs.release();bbsAccessRoad.release();road.release();streamer.release();root.removeFromParent();for(const [o,v] of hidden)o.visible=v}}
}
