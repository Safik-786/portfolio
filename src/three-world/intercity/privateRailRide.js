import {makeStationGuideArrow,bbsStationVisible} from './bbsStationJourneyGuide.js'
import {fleetGroundAt,fleetReserved} from '../regional/fleetHubLayout.js'
import {createBbsCityTransit} from '../regional/bbsCityTransit.js'
import {RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import {createPrivateTerminalVisit} from './privateTerminalVisit.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsTerminalLocal,bbsNorthBridgeGround,bbsNorthBridgeBusRise} from './bbsStationRoad.js'
import * as THREE from 'three'
import {createCorridorSidePreview} from '../regional/corridorSideGeometry.js'
import {REGIONAL_RAIL_LENGTH} from '../regional/regionalRailwayRoute.js'
import {railDoorsForModel} from './intercityBoarding.js'
import {INTERCITY_CAR_OFFSETS} from './intercityTrainLayout.js'
import {extendedRailPose} from './intercityJourney.js'
import {NAND_RAIL_PARK_APPROACH,nandRailLocalToWorld,nandRailWorldToLocal} from '../regional/nandankananRailRoute.js'
import {nandRailTerminalSurface,createNandRailStreamer,makeNandRailTerminal} from './nandankananRailGeometry.js'
import {makeNandankananScene,nandWalkable,NAND_PUBLIC_PATH} from '../regional/nandankananVisit.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {makeIntercityRailYard} from './intercityStationGeometry.js'
import {createRegionalRailStreamer} from './regionalRailGeometry.js'
import {MAPPED_RAIL_GEOMETRY,makeRailSwitchPreview} from './mappedRailGeometry.js'
import {createPrivateRailDrive, PRIVATE_RAIL_TRACK, PRIVATE_STATION_TRACK_NUMBER} from './privateRailDrive.js'

const axis=new THREE.Vector3(0,1,0)
export function createPrivateRailRide(scene,{keepVisible=[],fleet=null}={}){
 const root=new THREE.Group();root.name='Dedicated private Blue Sleeper driving corridor';scene.add(root)
 const keep=new Set([root,...keepVisible]),hidden=[]
 for(const o of scene.children)if(!keep.has(o)&&!o.isLight){hidden.push([o,o.visible]);o.visible=false}
 let streamer=createRegionalRailStreamer(root),activeRoute='compact'
 const switchPreview=makeRailSwitchPreview(root),northStreamer=createNandRailStreamer(root),roadGroup=new THREE.Group(),road=createCorridorSidePreview(roadGroup,'road'),train=makeIntercityTrain('blue',{driverCab:true})
 const puri=makeIntercityRailYard({name:'Grand Central Railway · Puri',parked:false,terminal:true,runningRails:false}),bbs=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true,runningRails:false})
 root.add(train.root,puri.root,bbs.root,roadGroup)
 const stationGuideFrame=new THREE.Group();stationGuideFrame.name='BBS station guide frame';root.add(stationGuideFrame);const stationArrow=makeStationGuideArrow(stationGuideFrame)
 const bbsAccessRoad=makeBbsStationRoad(root,{northExtension:true,fleetReserved})
 const drive=createPrivateRailDrive()
 // The Platform 3 alignment is reserved exclusively by this isolated driving
 // session. No public AI is spawned on it; AI visual service uses corridor index 2.
 const traffic=makeIntercityTrain('vande');root.add(traffic.root);traffic.setDoors(0)
 let origin={x:0,z:0},lastRoad=-Infinity,lastOrigin=null,elapsed=0,released=false,visit=null,cityTransit=null,preparedCity=null,nandTerminal=null,nandScene=null
 function prepareCity(){if(preparedCity||cityTransit)return;const p=bbsTerminalWorld(0,-5),holder=new THREE.Group();preparedCity=createBbsCityTransit(holder,{districts:true,roadGroundOverride:bbsNorthBridgeGround,busRise:bbsNorthBridgeBusRise,railwayStreaming:true});preparedCity.prepareAt({x:Math.round(p.x/512)*512,z:Math.round(p.z/512)*512},p);preparedCity.root.removeFromParent()}
 function activateCity(){prepareCity();cityTransit=preparedCity;preparedCity=null;root.add(cityTransit.root)}
 const q=new THREE.Quaternion(),inv=new THREE.Quaternion(),carQ=new THREE.Quaternion(),vec=new THREE.Vector3()
 function placeModel(model,track,direction,distance){
  const pose=drive.route.pose,p=pose(distance,track,direction)
  q.setFromAxisAngle(axis,p.heading);inv.copy(q).invert()
  model.root.position.set(p.x-origin.x,0,p.z-origin.z);model.root.quaternion.copy(q)
  for(let i=0;i<model.cars.length;i++){
   const c=model.cars[i],s=pose(distance+direction*INTERCITY_CAR_OFFSETS[i],track,direction)
   c.position.copy(vec.set(s.x-p.x,0,s.z-p.z).applyQuaternion(inv));c.quaternion.copy(inv).multiply(carQ.setFromAxisAngle(axis,s.heading))
  }
  model.updateGangways();model.root.updateWorldMatrix(true,false)
 }
 function placeTerminal(yard,distance,routeDistance,inside){
  const p=extendedRailPose(distance,1);yard.root.position.set(p.x+p.nx*57-origin.x,0,p.z+p.nz*57-origin.z)
  yard.root.rotation.y=p.heading-Math.PI/2;yard.root.visible=Math.abs(drive.state.distance-routeDistance)<(inside?340:720);if(yard.root.visible)yard.setCoachService(PRIVATE_STATION_TRACK_NUMBER,yard===bbs?'private':'blue',drive.state.direction)
 }
 function render(inside=true){
  const s=drive.state,profile=drive.route
  if(activeRoute!==profile.id){streamer.release();activeRoute=profile.id;streamer=createRegionalRailStreamer(root,activeRoute==='mapped'?MAPPED_RAIL_GEOMETRY:undefined);lastRoad=-Infinity}
  train.cockpit?.update(s)
  const oldOrigin=streamer.update(Math.min(s.distance,profile.length),s.direction),p=profile.pose(s.distance,1)
  origin=s.distance<=profile.length?oldOrigin:{x:Math.round(p.x/512)*512,z:Math.round(p.z/512)*512}
  streamer.group.visible=s.distance-profile.length<1300;streamer.group.position.set(oldOrigin.x-origin.x,0,oldOrigin.z-origin.z)
  northStreamer.update(profile.northChainage(s.distance),origin);switchPreview.update(profile.id,p,origin)
  const nearNand=Math.abs(s.distance-profile.end)<1200
  if(nearNand&&!nandTerminal)nandTerminal=makeNandRailTerminal(root,origin)
  if(nandTerminal){nandTerminal.setOrigin(origin);nandTerminal.root.visible=nearNand;if(nearNand)nandTerminal.yard.setCoachService(1,'blue',s.direction)}
  if(Math.abs(s.distance-profile.end)<600&&!nandScene)nandScene=makeNandankananScene(root,'zoo-tour',{localOnly:true})
  if(nandScene){nandScene.setOrigin(origin);nandScene.root.visible=nearNand}
  if(Math.abs(s.distance-lastRoad)>40||lastOrigin?.x!==origin.x||lastOrigin?.z!==origin.z){road.update(profile.pose(Math.min(s.distance,profile.length),1),origin);lastRoad=s.distance;lastOrigin={...origin}}
  roadGroup.visible=s.distance-profile.length<500;placeTerminal(puri,0,0,inside);placeTerminal(bbs,REGIONAL_RAIL_LENGTH,profile.length,inside);stationGuideFrame.position.copy(bbs.root.position);stationGuideFrame.rotation.copy(bbs.root.rotation);bbsAccessRoad.setOrigin(origin,Math.abs(s.distance-profile.length)<950,p)
  placeModel(train,PRIVATE_RAIL_TRACK,s.direction,s.distance)
  const travel=(elapsed*420)%(2*profile.length),trafficDirection=travel<profile.length?1:-1,trafficDistance=travel<profile.length?travel:2*profile.length-travel
  traffic.root.visible=Math.abs(s.distance-trafficDistance)<(inside?240:700)
  if(traffic.root.visible)placeModel(traffic,2,trafficDirection,trafficDistance)
 }
 function update(dt,{throttle=0,brake=0,inside=true,forward=0,side=0,orbit=0,pace=2.7}={}){
  if(released)return null
  if(visit){
   if(!cityTransit?.riding)visit.update(dt,{forward,side,orbit,pace});if(visit.lifts)bbs.railLifts?.set(visit.lifts.states)
   if(visit.doorState?.door)train.setCabDoors?.(visit.doorState.amount,visit.doorState.door.side);else train.setCabDoors?.(0,-1)
   if(visit.boarded?.()&&!cityTransit?.riding){finishReturn();return getPosition()}
   if(visit.foot.code==='BBS'&&!cityTransit&&!visit.access.paid&&visit.foot.z>=-5)activateCity()
   if(cityTransit){const f=visit.foot,observer=cityTransit.pose??bbsTerminalWorld(f.x,f.z),heading=(cityTransit.pose?.heading??bbs.root.rotation.y)+orbit,n=Math.max(1,Math.hypot(forward,side)),x=(Math.sin(heading)*forward+Math.cos(heading)*side)/n,z=(Math.cos(heading)*forward-Math.sin(heading)*side)/n
    cityTransit.update(dt,origin,observer,{x,z});const arrival=cityTransit.takeArrival()
    if(arrival){const q=bbsTerminalLocal(arrival.x,arrival.z);visit.relocate(q.x,q.z,arrival.y,arrival.heading)}
   }
   stationArrow.set(visit.foot.code==='BBS'&&!cityTransit?.riding?visit.guideStatus():null,dt);
   (visit.foot.code==='NAND'?nandTerminal.yard:bbs).setFareGate(visit.access.lane,visit.access.amount);nandScene?.updateAnimals(dt);const f=visit.foot,m=f.code==='NAND'?nandRailLocalToWorld(f.x,f.z):cityTransit?.pose??bbsTerminalWorld(f.x,f.z);if(f.code==='BBS'){bbs.root.visible=visit.access.paid||bbsStationVisible(m,bbs.root.visible);bbsAccessRoad.setOrigin(origin,true,m)};fleet?.sync(root,m,origin);return getPosition()
  }
  elapsed+=Math.max(0,Math.min(.15,dt||0));drive.update(dt,{throttle,brake});render(inside);return getPosition()
 }
 function getPosition(){
  if(visit&&cityTransit?.pose){const p=cityTransit.pose;return {...p,x:p.x-origin.x,z:p.z-origin.z,controlHeading:p.heading,transitRiding:true}}
  if(visit){const f=visit.foot,frame=f.code==='NAND'?nandTerminal.yard.root:bbs.root,p=frame.localToWorld(new THREE.Vector3(f.x,f.y,f.z));return {x:p.x,y:p.y,z:p.z,heading:f.heading,controlHeading:frame.rotation.y,seated:visit.seated}}
  const {car,x,y,z}=train.driverCab,cab=train.cars[car],v=cab.localToWorld(new THREE.Vector3(x,y,z)),s=drive.state
  const p=drive.route.pose(s.distance+s.direction*INTERCITY_CAR_OFFSETS[car],PRIVATE_RAIL_TRACK,s.direction)
  return {x:v.x,y:v.y,z:v.z,heading:p.heading,controlHeading:p.heading}
 }
 function cameraView(orbit=0,pitch=0,exterior=false){
  const p=getPosition(),h=p.heading+orbit,a=THREE.MathUtils.clamp(-pitch,-1.05,.85)
  if(exterior){
   const s=drive.state,center=drive.route.pose(s.distance,PRIVATE_RAIL_TRACK,s.direction),angle=center.heading+Math.PI+Math.PI/3+orbit
   const target=new THREE.Vector3(center.x-origin.x,2.35,center.z-origin.z)
   const d=64,position=new THREE.Vector3(target.x+Math.sin(angle)*d,Math.max(5,10+Math.sin(pitch)*d*.65),target.z+Math.cos(angle)*d)
   return {position,target}
  }
  const position=new THREE.Vector3(p.x,p.y,p.z),target=position.clone().add(new THREE.Vector3(Math.sin(h)*Math.cos(a),Math.sin(a),Math.cos(h)*Math.cos(a)).multiplyScalar(10))
  return {position,target}
 }
 function disembark(){
  if(visit||!drive.canDisembark()||!['BBS','NAND'].includes(drive.atTerminal))return false
  render(false);root.updateMatrixWorld(true);const isNand=drive.atTerminal==='NAND',frame=isNand?nandTerminal.yard.root:bbs.root,door=railDoorsForModel('private',train,frame,1)[0]
  if(isNand&&!nandScene){nandScene=makeNandankananScene(root,'zoo-tour',{localOnly:true});nandScene.setOrigin(origin)}
  // Nandankanan's concourse faces west; track index 0 aligns with local track 1.
  const options=isNand?{code:'NAND',worldPoint:nandRailLocalToWorld,vehicleBlocked:(x,z,r)=>fleet?.contains(x,z,r),accessSurface:(x,z,r)=>(fleet?fleetGroundAt(x,z,r):null)??nandRailTerminalSurface(x,z,.24,r)??(nandWalkable(x,z,r)?.08:null)}:{accessSurface:(x,z,r)=>(fleet?fleetGroundAt(x,z,r):null)??bbsNorthBridgeGround(x,z,r),vehicleBlocked:(x,z,r)=>fleet?.contains(x,z,r),externalBlocked:(x,z,r,y)=>(cityTransit??preparedCity)?.blocksFoot(x,z,r,y),externalSurface:(x,z,r,y)=>cityTransit?.surface(x,z,r,y)??null}
  if(!door)return false
  train.setCabDoors?.(1,door.side)
  visit=createPrivateTerminalVisit({x:door.approach.x,z:door.approach.z,boardingDoor:door,heading:frame.rotation.y,rotation:frame.rotation.y,...options})
  drive.state.throttle=0;drive.state.braking=false;traffic.root.visible=false;bbsAccessRoad.setOrigin(origin,!isNand);return true
 }
 function finishReturn(){stationArrow.set(null,0);const side=visit?.doorState?.door?.side??-1;train.setCabDoors?.(0,side);cityTransit?.release();cityTransit=null;visit=null;fleet?.hide();render();return true}
 function boardReturn(){if(!visit?.canBoard()||cityTransit?.riding)return false;return visit.requestBoard()}
 function fleetOffer(){if(!visit||visit.access.paid||cityTransit?.riding)return null;const f=visit.foot,m=f.code==='NAND'?nandRailLocalToWorld(f.x,f.z):bbsTerminalWorld(f.x,f.z);return fleet?.nearby({...m,y:f.y})??null}
 function guideCityBay(){if(!visit||visit.access.paid||cityTransit?.riding)return false;const s=cityTransit?.status(bbsTerminalWorld(visit.foot.x,visit.foot.z));if(!s?.boardingBay||s.ticket?.mode!=='bus'||!s.ticket.scanned)return false;const q=bbsTerminalLocal(s.boardingBay.x,s.boardingBay.z);return visit.guideToPublic([q.x,q.z],'Mo Bus boarding bay')}
 function status(){
  const s=drive.state,p=drive.route.pose(s.distance,PRIVATE_RAIL_TRACK,s.direction)
  if(visit){const f=visit.foot,isNand=f.code==='NAND',m=isNand?nandRailLocalToWorld(f.x,f.z):cityTransit?.pose??bbsTerminalWorld(f.x,f.z),name=isNand?'Nandankanan Park Access':'Bhubaneswar Railway Station',cityTransitStatus=!visit.access.paid?cityTransit?.status(m)??null:null;return {zone:'intercity',intercity:true,privateRailFoot:true,intercityType:'blue',intercityFoot:true,intercityTerminal:f.code,intercityStation:name,stationName:name,intercityPhase:'station',intercitySpeed:0,intercityDistance:drive.legDistance,intercityTotal:drive.legLength,intercityMap:{x:m.x,z:m.z,heading:m.heading??f.heading,distance:s.distance},intercityCanReturn:!cityTransit?.riding&&visit.canBoard(),passengerWalking:true,passengerSeated:!!cityTransitStatus?.seated||visit.seated,intercitySitting:!!cityTransitStatus?.seated||visit.seated,cityTransit:cityTransitStatus,...visit.status(),railStationNearby:!isNand&&!visit.access.paid&&!cityTransit?.riding&&Math.abs(f.x)<60&&f.z>=-31&&f.z<55,privateRailParkOutside:isNand&&f.z>18,fleetOffer:fleetOffer()?.label??null,fleetMotorcycle:fleetOffer()?.kind==='motorcycle'}}

  return {zone:'intercityDriver',intercity:true,intercityType:'blue',stationName:'Private Blue Sleeper · Platform 3',intercityPhase:s.phase,intercitySpeed:Math.round(s.physicalSpeed*3.6),intercityDistance:Math.round(drive.legDistance),intercityTotal:Math.round(drive.legLength),intercityMap:p,intercityDestination:drive.destination,intercityStation:s.station,intercityStationName:drive.route.stations.find(t=>t.code===s.station)?.name,intercityNext:drive.nextStation()?.name,intercityNextCode:drive.nextStation()?.code,intercityNextDisplayDistance:Math.round(drive.route.remaining(s.distance,drive.nextStation()?.distance??s.distance)),intercityDisplayDistance:Math.round(drive.displayLeg.distance),intercityDisplayTotal:Math.round(drive.displayLeg.total),intercityDistanceKind:drive.displayLeg.kind,privateRailStationPrompt:drive.stationPrompt(),privateRailRoute:drive.route.id,privateRailPendingRoute:drive.pendingRoute,privateRailCanTurn:s.phase==='arrived',privateRailCanContinue:drive.canContinue(),privateRailContinueTarget:s.direction>0?'Nandankanan':'Puri',privateRailCanExit:drive.canDisembark(),privateRailExitStation:drive.atTerminal,privateRailThrottle:s.throttle,privateRailBraking:s.braking,privateRailTrack:drive.atTerminal==='NAND'?1:PRIVATE_STATION_TRACK_NUMBER,privateRailDirection:s.direction,passengerWalking:false,passengerSeated:true}
 }
 render()
 prepareCity()
 return {root,isPrivate:true,fleetOffer,drive,train,traffic,update,getPosition,cameraView,status,seat:()=>visit?.toggleSeat(),buyPlatformTicket:()=>visit?.buyPlatformTicket(),buyRailReturnTicket:()=>visit?.buyTerminalTicket('private'),guideRailGate:()=>visit?.guideToGate(),guideRailTickets:()=>visit?.guideToTickets(),guideRailExit:()=>visit?.access.paid?visit.guideToExit():visit?.guideToCity(),guideCityBay:()=>guideCityBay(),railLiftAction:()=>visit?.railLiftAction(),get foot(){return visit?.foot??null},disembark,boardReturn,cityTransitStatus:()=>visit&&!visit.access.paid?cityTransit?.status(cityTransit.pose??bbsTerminalWorld(visit.foot.x,visit.foot.z))??null:null,
 cityTransitBuy:(mode,to)=>visit&&!visit.access.paid&&cityTransit?.buy(mode,to,bbsTerminalWorld(visit.foot.x,visit.foot.z)),cityTransitScan:()=>{if(!visit||visit.access.paid)return false;const ok=cityTransit?.scan(bbsTerminalWorld(visit.foot.x,visit.foot.z));if(ok)guideCityBay();return ok},cityTransitBoard:()=>{if(!visit||visit.access.paid)return false;const ok=cityTransit?.board(bbsTerminalWorld(visit.foot.x,visit.foot.z));if(ok)visit.stopGuide();return ok},cityTransitExit:()=>cityTransit?.exit(),cityTransitSeat:()=>cityTransit?.seat(),
 cityTransitCamera:(orbit,pitch)=>{if(!cityTransit)return null;const u=cityTransit.status(cityTransit.pose);if(u?.riding&&u.mode!=='bus'&&!u.stationVisit&&!['moving','stop','arrived'].includes(u?.phase))return null;const p=cityTransit.camera((cityTransit.pose?.heading??bbs.root.rotation.y)+Math.PI+orbit,pitch);return p?{position:[p.position.x-origin.x,p.position.y,p.position.z-origin.z],target:[p.target.x-origin.x,p.target.y,p.target.z-origin.z]}:null},scanTerminalGate:()=>visit?.scan()??false,guideEngine:()=>visit?.guideToTrain()??false,guideExit:()=>visit?.access.paid?visit.guideToExit():visit?.guideToCity()??false,guidePark:()=>visit?.foot.code==='NAND'&&!visit.access.paid&&visit.guideWaypoints([...NAND_RAIL_PARK_APPROACH,...NAND_PUBLIC_PATH.slice(1)].map(p=>nandRailWorldToLocal(p.x,p.z))),guideParkReturn:()=>visit?.foot.code==='NAND'&&(visit.access.paid?visit.guideToTrain():visit.guideWaypoints([...NAND_PUBLIC_PATH.slice(1).reverse(),...NAND_RAIL_PARK_APPROACH.slice().reverse()].map(p=>nandRailWorldToLocal(p.x,p.z)).concat([{x:0,z:RAIL_GATE_OUTER_Z}]))),stopGuide:()=>visit?.stopGuide(),selectRoute:id=>{if(visit)return false;const changed=drive.selectRoute(id);if(changed)render();return changed},bridgeMix:()=>drive.route.bridgeMix(drive.state.distance),chooseStation:(code,choice)=>!visit&&drive.chooseStation(code,choice),continueJourney(){if(visit)return false;const changed=drive.continueJourney();if(changed)render();return changed},controlAt:ray=>train.cockpit?.controlAt(ray)??null,turnAround(){if(visit)return false;const changed=drive.turnAround();if(changed){prepareCity();render()}return changed},canExit:()=>!visit&&drive.canDisembark(),release(){if(released)return;released=true;fleet?.hide();cityTransit?.release();preparedCity?.release();train.release();traffic.release();puri.release();stationArrow.release();bbs.release();bbsAccessRoad.release();road.release();streamer.release();northStreamer.release();switchPreview.release();nandTerminal?.release();nandScene?.release();root.removeFromParent();for(const [o,v] of hidden)o.visible=v}}
}
