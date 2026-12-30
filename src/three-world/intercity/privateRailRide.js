import {createBbsCityTransit} from '../regional/bbsCityTransit.js'
import {createPrivateTerminalVisit} from './privateTerminalVisit.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsTerminalLocal} from './bbsStationRoad.js'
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
 let origin={x:0,z:0},lastRoad=-Infinity,lastOrigin=null,elapsed=0,released=false,visit=null,cityTransit=null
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
 function update(dt,{throttle=0,brake=0,inside=true,forward=0,side=0,orbit=0,pace=2.7}={}){
  if(released)return null
  if(visit){
   if(!cityTransit?.riding)visit.update(dt,{forward,side,orbit,pace})
   if(!cityTransit&&!visit.access.paid&&visit.foot.z>=-5)cityTransit=createBbsCityTransit(root,{districts:true})
   if(cityTransit){const f=visit.foot,observer=cityTransit.pose??bbsTerminalWorld(f.x,f.z),heading=(cityTransit.pose?.heading??bbs.root.rotation.y)+orbit,n=Math.max(1,Math.hypot(forward,side)),x=(Math.sin(heading)*forward+Math.cos(heading)*side)/n,z=(Math.cos(heading)*forward-Math.sin(heading)*side)/n
    cityTransit.update(dt,origin,observer,{x,z});const arrival=cityTransit.takeArrival()
    if(arrival){const q=bbsTerminalLocal(arrival.x,arrival.z);visit.relocate(q.x,q.z,arrival.y,arrival.heading)}
   }
   bbs.setFareGate(visit.access.lane,visit.access.amount);return getPosition()
  }
  elapsed+=Math.max(0,Math.min(.15,dt||0));drive.update(dt,{throttle,brake});render(inside);return getPosition()
 }
 function getPosition(){
  if(visit&&cityTransit?.pose){const p=cityTransit.pose;return {...p,x:p.x-origin.x,z:p.z-origin.z,controlHeading:p.heading,transitRiding:true}}
  if(visit){const f=visit.foot,p=bbs.root.localToWorld(new THREE.Vector3(f.x,f.y,f.z));return {x:p.x,y:p.y,z:p.z,heading:f.heading,controlHeading:bbs.root.rotation.y}}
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
 function disembark(){
  if(visit||!drive.canDisembark()||drive.atTerminal!=='BBS')return false
  render(false);root.updateMatrixWorld(true);const p=getPosition(),q=bbs.root.worldToLocal(new THREE.Vector3(p.x,p.y,p.z))
  // Adjacent Platform 3, same cab longitude, away from the live rail.
  visit=createPrivateTerminalVisit({x:Math.max(-54.8,Math.min(54.8,q.x)),z:-65.65,heading:bbs.root.rotation.y,rotation:bbs.root.rotation.y,externalSurface:(x,z,r)=>cityTransit?.walkable(x,z,r)?cityTransit.groundHeight(x,z):null})
  drive.state.throttle=0;drive.state.braking=false;traffic.root.visible=false;bbsAccessRoad.setOrigin(origin,true);return true
 }
 function boardReturn(){if(!visit?.canBoard()||cityTransit?.riding)return false;cityTransit?.release();cityTransit=null;visit=null;render();return true}
 function status(){
  const s=drive.state,p=extendedRailPose(s.distance,PRIVATE_RAIL_TRACK,s.direction)
  if(visit){const f=visit.foot,m=cityTransit?.pose??bbsTerminalWorld(f.x,f.z),cityTransitStatus=cityTransit?.status(m)??null;return {zone:'intercity',intercity:true,privateRailFoot:true,intercityType:'blue',intercityFoot:true,intercityTerminal:'BBS',intercityStation:'Bhubaneswar Railway Station',stationName:'Bhubaneswar Railway Station',intercityPhase:'station',intercitySpeed:0,intercityDistance:REGIONAL_RAIL_LENGTH,intercityTotal:REGIONAL_RAIL_LENGTH,intercityMap:{x:m.x,z:m.z,heading:m.heading??f.heading,distance:s.distance},intercityCanReturn:!cityTransit?.riding&&visit.canBoard(),passengerWalking:true,passengerSeated:!!cityTransitStatus?.seated,intercitySitting:!!cityTransitStatus?.seated,cityTransit:cityTransitStatus,...visit.status()}}

  return {zone:'intercityDriver',intercity:true,intercityType:'blue',stationName:'Private Blue Sleeper · Platform 3',intercityPhase:s.phase,intercitySpeed:Math.round(s.physicalSpeed*3.6),intercityDistance:Math.round(s.direction===1?s.distance:REGIONAL_RAIL_LENGTH-s.distance),intercityTotal:Math.round(REGIONAL_RAIL_LENGTH),intercityMap:p,intercityDestination:drive.destination,intercityStation:s.station,intercityNext:drive.nextStation()?.name,privateRailCanTurn:s.phase==='arrived',privateRailCanExit:drive.canDisembark(),privateRailExitStation:drive.atTerminal,privateRailThrottle:s.throttle,privateRailBraking:s.braking,privateRailTrack:PRIVATE_STATION_TRACK_NUMBER,privateRailDirection:s.direction,passengerWalking:false,passengerSeated:true}
 }
 render()
 return {root,isPrivate:true,drive,train,traffic,update,getPosition,cameraView,status,get foot(){return visit?.foot??null},disembark,boardReturn,cityTransitStatus:()=>visit?cityTransit?.status(cityTransit.pose??bbsTerminalWorld(visit.foot.x,visit.foot.z))??null:null,
 cityTransitBuy:(mode,to)=>visit&&!visit.access.paid&&cityTransit?.buy(mode,to,bbsTerminalWorld(visit.foot.x,visit.foot.z)),cityTransitScan:()=>visit&&cityTransit?.scan(bbsTerminalWorld(visit.foot.x,visit.foot.z)),cityTransitBoard:()=>visit&&!visit.access.paid&&cityTransit?.board(bbsTerminalWorld(visit.foot.x,visit.foot.z)),cityTransitExit:()=>cityTransit?.exit(),cityTransitSeat:()=>cityTransit?.seat(),
 cityTransitCamera:(orbit,pitch)=>{if(!cityTransit?.riding)return null;const u=cityTransit.status(cityTransit.pose);if(!['moving','stop','arrived'].includes(u?.phase))return null;const p=cityTransit.camera((cityTransit.pose?.heading??0)+Math.PI+orbit,pitch);return p?{position:[p.position.x-origin.x,p.position.y,p.position.z-origin.z],target:[p.target.x-origin.x,p.target.y,p.target.z-origin.z]}:null},scanTerminalGate:()=>visit?.scan()??false,guideExit:()=>visit?.access.paid?visit.guideToExit():visit?.guideToCity()??false,stopGuide:()=>visit?.stopGuide(),controlAt:ray=>train.cockpit?.controlAt(ray)??null,turnAround(){if(visit)return false;const changed=drive.turnAround();if(changed)render();return changed},canExit:()=>!visit&&drive.canDisembark(),release(){if(released)return;released=true;cityTransit?.release();train.release();traffic.release();puri.release();bbs.release();bbsAccessRoad.release();road.release();streamer.release();root.removeFromParent();for(const [o,v] of hidden)o.visible=v}}
}
