import {bbsPaidPlatformPath,bbsExitGatePath,bbsEntryGatePath,bbsTicketGuidePath,stationStreetPath,stationPublicDetour,guideInfo,makeStationGuideArrow,bbsStationVisible} from './bbsStationJourneyGuide.js'
import {createBbsRailLifts} from './bbsRailLifts.js'
import {bbsStationExteriorBlocks} from './bbsStationExterior.js'
import {fleetGroundAt,fleetReserved} from '../regional/fleetHubLayout.js'
import {railDisplayLeg} from './railDistanceDisplay.js'
import {createBbsCityTransit} from '../regional/bbsCityTransit.js'
import {bbsTerminalWorld,bbsTerminalLocal,bbsStationRoadContains,bbsFlatPublicGround,BBS_ACCESS_Y,makeBbsStationRoad} from './bbsStationRoad.js'
import {createRailAccess,buyRailAccess,railGateNearby,requestRailGate,stepRailAccess,railAccessWalkable,completeRailCrossing,resetRailAccess,RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import {railAnnouncement} from './railAnnouncements.js'
import {createCorridorSidePreview} from '../regional/corridorSideGeometry.js'
import * as THREE from 'three'
import {createIntercityJourney,extendedRailPose} from './intercityJourney.js'
import {createRegionalRailStreamer} from './regionalRailGeometry.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {makeIntercityRailYard} from './intercityStationGeometry.js'
import {createRailBoarding,resetRailBoarding,stepRailBoarding,railDoorsForModel,railDoorNear,railDoorPassage,railDoorCrossed,railDoorLocalAvatar,nearestRailDoor,nearRailConsist} from './intercityBoarding.js'
import {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,INTERCITY_FLOOR,trainAisleCenter,trainCarAt,recoverTrainPosition,trainWalkable} from './intercityTrainLayout.js'
import {stationSeatRoot,stationSeatAvailable} from '../stationSeatPose.js'
import {intercityYardHeight,intercityYardSurface,INTERCITY_PLATFORM_HEIGHT,intercityTicketNearby,intercityWaitingSeats,platformAt} from './intercityStationLayout.js'
import {SAKHI_STATION_FRAME,SAKHI_PLATFORM_HEIGHT,sakhiStationWorld,sakhiStationLocal,sakhiStationSurface,sakhiStationGuide,sakhiVisitorInsideTemple} from '../regional/sakhigopalStationLayout.js'
import {REGIONAL_RAIL_LENGTH} from '../regional/regionalRailwayRoute.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function createRegionalRailRide(scene,{type='vande',keepVisible=[],local=null,from='PURI',to='BBS',fleet=null}={}){
 const root=new THREE.Group();root.name='Explore Odisha intercity rail journey';scene.add(root)
 const preserve=new Set([root,...keepVisible]),hidden=[]
 for(const o of scene.children)if(!preserve.has(o)&&!o.isLight){hidden.push([o,o.visible]);o.visible=false}
 const streamer=createRegionalRailStreamer(root),arrivalYard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true,runningRails:false}),puriYard=makeIntercityRailYard({name:'Grand Central Railway · Puri',parked:false,terminal:true,runningRails:false})
 root.add(puriYard.root,arrivalYard.root)
 const stationGuideFrame=new THREE.Group();stationGuideFrame.name='BBS station guide frame';root.add(stationGuideFrame);const stationArrow=makeStationGuideArrow(stationGuideFrame)
 const bbsAccessRoad=makeBbsStationRoad(root,{fleetReserved})
 const roadPreview=createCorridorSidePreview(root,'road');let lastRoadPreview=-Infinity,lastPreviewOrigin=null
 let interiorMode=false,visitorGuide=null,sakhiBoarding=null,cityTransit=null,preparedCity=null,terminalSeat=null
 // Prepare in the explicit rail boarding/setup transition, not a walking
 // frame. The city root remains detached, so the train scene never draws it.
 function prepareCity(){if(preparedCity)return;const p=bbsTerminalWorld(0,-5),holder=new THREE.Group();preparedCity=createBbsCityTransit(holder,{districts:true,railwayStreaming:true});preparedCity.prepareAt({x:Math.round(p.x/512)*512,z:Math.round(p.z/512)*512},p);preparedCity.root.removeFromParent()}
 function activateCity(){prepareCity();cityTransit=preparedCity;preparedCity=null;root.add(cityTransit.root)}
 const railLifts=createBbsRailLifts()
 const terminalAccess=createRailAccess(),returnBoarding=createRailBoarding();let returnDoors=[],returnGuide=[],guideLabel=null,stallTime=0,replanCooldown=0
 let journey=createIntercityJourney(type,from,to),train=makeIntercityTrain(type),returnTrain=null,foot=null,exitRequested=false,origin={x:0,z:0},released=false
 if(local)journey.state.local=recoverTrainPosition(type,local,{doors:false,side:-1})
 root.add(train.root);const opposing=makeIntercityTrain(type==='blue'?'vande':'blue');root.add(opposing.root)
 function terminalPose(code){const distance=code==='PURI'?0:REGIONAL_RAIL_LENGTH,p=extendedRailPose(distance,1),rotation=p.heading-Math.PI/2;return {p,rotation,x:p.x+p.nx*57,z:p.z+p.nz*57}}
 function yardPose(code,yard){const p=terminalPose(code);yard.root.position.set(p.x-origin.x,0,p.z-origin.z);yard.root.rotation.y=p.rotation;yard.root.visible=Math.abs(journey.state.distance-p.p.distance)<(interiorMode&&!foot?340:720)
  if(yard.root.visible){const trip=journey.state.trip,active=3-trip.trackIndex,returns=code==='BBS'&&returnTrain;for(const track of [1,2,3])if(track!==active&&!(returns&&track===1))yard.clearCoachService(track);yard.setCoachService(active,type,trip.direction);if(returns)yard.setCoachService(1,type,-1)}
 }
 const poseAt=(track,direction,d)=>extendedRailPose(d,track,direction)
 const axis=new THREE.Vector3(0,1,0),relative=new THREE.Vector3(),q=new THREE.Quaternion(),inv=new THREE.Quaternion(),carQ=new THREE.Quaternion()
 function positionTrain(model,track,direction,distance){
  const p=poseAt(track,direction,distance);q.setFromAxisAngle(axis,p.heading);inv.copy(q).invert()
  model.root.position.set(p.x-origin.x,0,p.z-origin.z);model.root.quaternion.copy(q)
  for(let i=0;i<model.cars.length;i++){const car=model.cars[i],s=poseAt(track,direction,distance+direction*INTERCITY_CAR_OFFSETS[i]);car.position.copy(relative.set(s.x-p.x,0,s.z-p.z).applyQuaternion(inv));car.quaternion.copy(inv).multiply(carQ.setFromAxisAngle(axis,s.heading))}
  model.updateGangways()
 }
 function render(){
  origin=streamer.update(journey.state.distance,journey.state.trip.direction)
  if(Math.abs(journey.state.distance-lastRoadPreview)>40||lastPreviewOrigin?.x!==origin.x||lastPreviewOrigin?.z!==origin.z){roadPreview.update(extendedRailPose(journey.state.distance,1),origin);lastRoadPreview=journey.state.distance;lastPreviewOrigin={...origin}}
  yardPose('PURI',puriYard);yardPose('BBS',arrivalYard);stationGuideFrame.position.copy(arrivalYard.root.position);stationGuideFrame.rotation.copy(arrivalYard.root.rotation)
  bbsAccessRoad.setOrigin(origin,foot?.code==='BBS'||Math.abs(journey.state.distance-REGIONAL_RAIL_LENGTH)<950,foot?.code==='BBS'?(cityTransit?.pose??bbsTerminalWorld(foot.x,foot.z)):journey.position())
  positionTrain(train,journey.state.trip.trackIndex,journey.state.trip.direction,journey.state.distance);train.setDoors(journey.state.doors,-1)
  const direction=-journey.state.trip.direction,oppositeDistance=direction<0?Math.max(0,REGIONAL_RAIL_LENGTH-journey.elapsed*475):Math.min(REGIONAL_RAIL_LENGTH,journey.elapsed*475);opposing.root.visible=!foot&&Math.abs(oppositeDistance-journey.state.distance)<(interiorMode?235:800);if(opposing.root.visible){positionTrain(opposing,direction===1?0:2,direction,oppositeDistance);opposing.setDoors(0)}
  if(returnTrain){const code=foot?.code??journey.state.trip.to.code;positionTrain(returnTrain,code==='BBS'?2:0,code==='BBS'?-1:1,code==='BBS'?REGIONAL_RAIL_LENGTH:0);}
  // No full recursive scene update each frame: only moving train roots are dirty.
  train.root.updateWorldMatrix(true,false)
 }
 function getPosition(){
  if(foot?.code==='BBS'&&cityTransit?.pose){const p=cityTransit.pose;return {...p,x:p.x-origin.x,z:p.z-origin.z,controlHeading:p.heading,transitRiding:true}}
  if(foot?.code==='SIL'){const p=sakhiStationWorld(foot.x,foot.z);return {x:p.x-origin.x,y:foot.y,z:p.z-origin.z,heading:foot.heading??SAKHI_STATION_FRAME.heading,controlHeading:SAKHI_STATION_FRAME.heading}}
  if(foot){const y=foot.y??intercityYardHeight(foot.x,foot.z)??.24,p=(foot.code==='BBS'?arrivalYard:puriYard).root.localToWorld(new THREE.Vector3(foot.x,y,foot.z));return {x:p.x,y:p.y,z:p.z,heading:foot.heading??0,controlHeading:terminalPose(foot.code).rotation,seated:!!terminalSeat}}
  const p=journey.position();return {...p,x:p.x-origin.x,z:p.z-origin.z}
 }
 function leaveTrain(){
  if(!journey.canExit()||!journey.state.finished&&journey.state.station?.code!=='SIL')return false
  if(journey.state.station?.code==='SIL'){
   const p=journey.position(),h=p.controlHeading??p.heading,out=sakhiStationLocal(p.x-Math.cos(h)*.95,p.z+Math.sin(h)*.95)
   const sign=journey.state.trip.direction>0?1:-1
   // Same real, aligned door is retained for boarding the held train.
   sakhiBoarding={x:sign*8.7,z:clamp(out.z,-64,64),y:SAKHI_PLATFORM_HEIGHT,doorZ:journey.state.local.z}
   const safe=sakhiStationSurface(out.x,out.z,SAKHI_PLATFORM_HEIGHT,.24)!==null?out:sakhiBoarding
   foot={code:'SIL',x:safe.x,z:safe.z,y:SAKHI_PLATFORM_HEIGHT,heading:h};exitRequested=false;visitorGuide=null
   render();return true
  }
  const code=journey.state.station.code,terminal=code==='BBS'?arrivalYard:puriYard,p=journey.position(),out=new THREE.Vector3(p.x-origin.x,p.y,p.z-origin.z)
  // Step from the actual train doorway onto the adjacent island.
  out.x-=Math.cos(p.controlHeading??p.heading)*.95;out.z+=Math.sin(p.controlHeading??p.heading)*.95
  const q=terminal.root.worldToLocal(out);foot={code,x:q.x,z:q.z,y:INTERCITY_PLATFORM_HEIGHT,heading:p.heading}
  if(intercityYardSurface(foot.x,foot.z,INTERCITY_PLATFORM_HEIGHT)===null){foot.x=clamp(foot.x,-55,55);foot.z=journey.state.trip.direction===1?-63:-51}
  foot.y=intercityYardHeight(foot.x,foot.z)??INTERCITY_PLATFORM_HEIGHT
  resetRailAccess(terminalAccess);terminalAccess.ticket={type,destination:code};terminalAccess.paid=true
  terminal.setFareGate(null,0)
  exitRequested=false
  if(code==='BBS'){returnTrain=makeIntercityTrain(type);root.add(returnTrain.root);returnTrain.setDoors(0);resetRailBoarding(returnBoarding);returnGuide=[]}
  render()
  if(returnTrain)returnDoors=railDoorsForModel(type,returnTrain,arrivalYard.root,-1)
  return true
 }
 function moveExit(dt){
  if(!exitRequested||foot)return
  if(journey.state.furniture)journey.choose()
  const p=journey.state.local,car=trainCarAt(p.z),center=INTERCITY_CAR_OFFSETS[car],door=INTERCITY_DOORS.reduce((a,b)=>Math.abs(a+center-p.z)<Math.abs(b+center-p.z)?a:b)+center
  const ds=2.5*dt
  const aisle=trainAisleCenter(type,p.z);if(Math.abs(p.x-aisle)>.15&&Math.abs(p.z-door)>.15)journey.move(Math.sign(aisle-p.x)*Math.min(Math.abs(p.x-aisle),ds),0)
  else if(Math.abs(p.z-door)>.1)journey.move(0,Math.sign(door-p.z)*Math.min(Math.abs(door-p.z),ds))
  else journey.move(-Math.min(ds,Math.max(0,p.x+1.87)),0)
  if(journey.canExit()&&p.x<-1.70)leaveTrain()
 }
 const railReturnAuthorized=()=>!!foot&&terminalAccess.paid&&(foot.code!=='BBS'||terminalAccess.ticket?.type===type)
 function terminalSupport(x,z,previousY=foot.y){
  const isBbs=foot.code==='BBS'
  if(isBbs&&bbsStationExteriorBlocks(x,z,.24))return null
  const map=isBbs?bbsTerminalWorld(x,z):null
  if(map&&!terminalAccess.paid&&(fleet?.contains(map.x,map.z,.24)||(cityTransit??preparedCity)?.blocksFoot(map.x,map.z,.24,previousY)))return null
  const lift=isBbs?railLifts.surface(x,z,previousY,.24):undefined
  if(lift!==undefined)return terminalAccess.paid?lift:null
  const y=isBbs&&Math.abs(previousY-INTERCITY_PLATFORM_HEIGHT)<.24&&railDoorPassage(returnBoarding,x,z,.24,railReturnAuthorized(),!!returnTrain)?INTERCITY_PLATFORM_HEIGHT:intercityYardSurface(x,z,previousY,.24)
  if(y!==null)return railAccessWalkable(terminalAccess,x,z,.24)?y:null
  if(!isBbs||terminalAccess.paid)return null
  const next=(fleet?fleetGroundAt(map.x,map.z,.24):null)??bbsFlatPublicGround(map.x,map.z,.24)??cityTransit?.surface(map.x,map.z,.24,previousY)??null
  return next!==null&&Math.abs(previousY-next)<=.245?next:null
 }
 const startGuide=(path,label)=>{if(!path.length)return false;returnGuide=path.map(([x,z])=>({x,z}));guideLabel=label;stallTime=0;replanCooldown=0;return true}
 const currentGuide=()=>foot?.code==='BBS'&&!cityTransit?.riding?guideInfo(foot,returnGuide.map(q=>[q.x,q.z]),guideLabel,terminalSupport):null
 const nearPublicRail=()=>!!foot&&Math.abs(foot.x)<60&&foot.z>=-31&&foot.z<55
 function guideRailExit(){if(foot?.code!=='BBS'||terminalSeat||cityTransit?.riding||!terminalAccess.paid&&!nearPublicRail())return false;return terminalAccess.paid?startGuide(bbsExitGatePath(foot,terminalSupport),'Station exit scanner'):startGuide(stationStreetPath(foot,[0,29],terminalSupport),'Metro entrance')}
 function guideRailGate(){if(foot?.code!=='BBS'||terminalSeat||terminalAccess.paid||!terminalAccess.ticket||cityTransit?.riding||!nearPublicRail())return false;return startGuide(bbsEntryGatePath(foot,terminalSupport),'Railway ticket scanner')}
 function guideRailTickets(){if(foot?.code!=='BBS'||terminalSeat||terminalAccess.paid||cityTransit?.riding||!nearPublicRail())return false;return startGuide(bbsTicketGuidePath(foot,terminalSupport),'Railway ticket counter')}
 function guideCityBay(){if(foot?.code!=='BBS'||terminalAccess.paid||cityTransit?.riding)return false;const s=cityTransit?.status(bbsTerminalWorld(foot.x,foot.z));if(!s?.boardingBay||s.ticket?.mode!=='bus'||!s.ticket.scanned)return false;const q=bbsTerminalLocal(s.boardingBay.x,s.boardingBay.z);return startGuide(stationStreetPath(foot,[q.x,q.z],terminalSupport),'Mo Bus boarding bay')}
 function update(dt,{forward=0,side=0,orbit=0,running=false,inside=false}={}){
  if(released)return null
  interiorMode=inside
  if(!foot){
   journey.update(dt)
   if(exitRequested)moveExit(dt)
   else if(!journey.state.furniture){const n=Math.max(1,Math.hypot(forward,side));journey.move((Math.sin(orbit)*forward+Math.cos(orbit)*side)*(running?4.8:2.7)*dt/n,(Math.cos(orbit)*forward-Math.sin(orbit)*side)*(running?4.8:2.7)*dt/n)}
  }else if(foot.code==='SIL'){
   const pace=running?4.8:2.7
   const n=Math.max(1,Math.hypot(forward,side));let dx=(Math.sin(orbit)*forward+Math.cos(orbit)*side)*pace*dt/n,dz=(Math.cos(orbit)*forward-Math.sin(orbit)*side)*pace*dt/n
   if(Math.abs(forward)+Math.abs(side)>.04)visitorGuide=null
   else if(visitorGuide){
    // Move over the physical corridor in continuous substeps, unlike a
    // teleport. Auto itinerary is deliberately quick for a 1km walk.
    let target=visitorGuide.path[0]
    while(target&&Math.hypot(target.x-foot.x,target.z-foot.z)<.16){visitorGuide.path.shift();target=visitorGuide.path[0]}
    if(!target)visitorGuide=null
    else {const d=Math.hypot(target.x-foot.x,target.z-foot.z),step=Math.min(d,18*dt);dx=(target.x-foot.x)*step/d;dz=(target.z-foot.z)*step/d}
   }
   const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07)),before={x:foot.x,z:foot.z}
   function move(x,z){const p=sakhiStationWorld(x,z);if(fleet?.contains(p.x,p.z,.24))return false;const y=(fleet?fleetGroundAt(p.x,p.z,.24):null)??sakhiStationSurface(x,z,foot.y,.24);if(y===null||Math.abs(y-foot.y)>.25)return false;foot.x=x;foot.z=z;foot.y=y;return true}
   for(let i=0;i<steps;i++)if(!move(foot.x+dx/steps,foot.z+dz/steps)){if(!move(foot.x+dx/steps,foot.z))move(foot.x,foot.z+dz/steps)}
   if(Math.hypot(foot.x-before.x,foot.z-before.z)>.001)foot.heading=SAKHI_STATION_FRAME.heading+Math.atan2(foot.x-before.x,foot.z-before.z)
  }else if(!cityTransit?.riding&&!terminalSeat){
   const p=terminalPose(foot.code),heading=p.rotation+orbit,wx=(Math.sin(heading)*forward+Math.cos(heading)*side)*2.3*dt,wz=(Math.cos(heading)*forward-Math.sin(heading)*side)*2.3*dt
   const c=Math.cos(p.rotation),s=Math.sin(p.rotation);let dx=wx*c-wz*s,dz=wx*s+wz*c
   if(foot.code==='BBS'&&returnTrain){
    const {closed,door,amount}=stepRailBoarding(returnBoarding,dt,{doors:returnDoors,point:foot,authorized:railReturnAuthorized(),stopped:true})
    const setDoor=(d,a)=>{if(!d)return;if(returnTrain.setPassengerDoor)returnTrain.setPassengerDoor(a,d.side,d.trainZ);else returnTrain.setDoors(a,d.side)}
    if(closed)setDoor(closed,0);if(door)setDoor(door,amount)
    if(Math.abs(forward)+Math.abs(side)>.04){returnGuide=[];stallTime=0;replanCooldown=0}
    else if(returnGuide.length){
     while(returnGuide.length&&Math.hypot(returnGuide[0].x-foot.x,returnGuide[0].z-foot.z)<.12)returnGuide.shift()
     if(returnGuide.length){const q=returnGuide[0],d=Math.hypot(q.x-foot.x,q.z-foot.z),length=Math.min(d,(guideLabel==='Board return train'?2.6:4.5)*dt);dx=(q.x-foot.x)*length/d;dz=(q.z-foot.z)*length/d}
    }
   }
   if(foot.code==='BBS'){if(railLifts.step(dt,foot)){dx=0;dz=0;returnGuide=[]}arrivalYard.railLifts?.set(railLifts.states)}
   const fromX=foot.x,fromZ=foot.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.05))
   const terminal=foot.code==='BBS'?arrivalYard:puriYard
   const opened=stepRailAccess(terminalAccess,dt);terminal.setFareGate(terminalAccess.lane,terminalAccess.amount)
   if(opened&&foot.code==='BBS')startGuide([[terminalAccess.lane,terminalAccess.mode==='entry'?RAIL_GATE_INNER_Z:RAIL_GATE_OUTER_Z]],'Walk through open gate')
   const move=(x,z)=>{const y=terminalSupport(x,z);if(y===null)return false;foot.x=x;foot.z=z;foot.y=y;completeRailCrossing(terminalAccess,x,z);return true}
   for(let i=0;i<n;i++){const x=foot.x+dx/n,z=foot.z+dz/n;if(!move(x,z)&&!move(x,foot.z))move(foot.x,z)}
   const movedX=foot.x-fromX,movedZ=foot.z-fromZ,moved=Math.hypot(movedX,movedZ);if(moved>.001)foot.heading=p.rotation+Math.atan2(movedX,movedZ)
   if(foot.code==='BBS'&&!terminalAccess.paid&&terminalAccess.phase==='closed'&&returnGuide.length&&guideLabel!=='Walk through open gate'){
    replanCooldown=Math.max(0,replanCooldown-dt);stallTime=moved>.001?0:stallTime+dt
    if(stallTime>=.45&&replanCooldown===0){const revised=stationPublicDetour(foot,returnGuide.map(q=>[q.x,q.z]),terminalSupport);if(revised.length)returnGuide=revised.map(([x,z])=>({x,z}));replanCooldown=1.2;stallTime=0}
   }else stallTime=0
   if(foot.code==='BBS'&&returnTrain&&railDoorCrossed(returnBoarding,foot,railReturnAuthorized(),true,.24)){finishBoardReturn();return getPosition()}
  }
  if(foot?.code==='BBS'&&!terminalAccess.paid){
   if(!cityTransit&&foot.z>=-5)activateCity()
   if(cityTransit){const h=(cityTransit.pose?.heading??terminalPose('BBS').rotation)+orbit,n=Math.max(1,Math.hypot(forward,side)),x=(Math.sin(h)*forward+Math.cos(h)*side)/n,z=(Math.cos(h)*forward-Math.sin(h)*side)/n
    cityTransit.update(dt,origin,cityTransit.pose??bbsTerminalWorld(foot.x,foot.z),{x,z})
    const a=cityTransit.takeArrival();if(a){const q=bbsTerminalLocal(a.x,a.z);foot.x=q.x;foot.z=q.z;foot.y=a.y;foot.heading=a.heading}
   }
  }
  if(foot?.code==='BBS'){const observer=cityTransit?.pose??bbsTerminalWorld(foot.x,foot.z);arrivalYard.root.visible=terminalAccess.paid||bbsStationVisible(observer,arrivalYard.root.visible)}
  stationArrow.set(currentGuide(),dt)
  // The train and floating origin stay fixed during the city or village visit.
  if(!foot)render();else if(foot.code==='BBS')bbsAccessRoad.setOrigin(origin,true,cityTransit?.pose??bbsTerminalWorld(foot.x,foot.z));if(foot&&['BBS','SIL'].includes(foot.code)){const m=foot.code==='SIL'?sakhiStationWorld(foot.x,foot.z):cityTransit?.pose??bbsTerminalWorld(foot.x,foot.z);fleet?.sync(root,m,origin)}else fleet?.hide();return getPosition()
 }
 function nearTerminalSeat(){
  if(terminalSeat)return terminalSeat
  if(!foot||foot.code==='SIL'||cityTransit?.riding)return null
  let best=null,distance=1.0
  for(const q of intercityWaitingSeats()){const d=Math.hypot(foot.x-q.approach[0],foot.z-q.approach[1]);if(d<distance&&stationSeatAvailable(q,foot,(x,z)=>intercityYardSurface(x,z,q.floorY,.24)!==null&&railAccessWalkable(terminalAccess,x,z,.24))){best=q;distance=d}}
  return best
 }
 function toggleTerminalSeat(){
  if(!foot)return false
  if(terminalSeat){const q=terminalSeat;terminalSeat=null;foot.x=q.approach[0];foot.z=q.approach[1];foot.y=q.floorY;foot.heading=terminalPose(foot.code).rotation+q.heading;return true}
  const q=nearTerminalSeat();if(!q)return false
  terminalSeat=q;returnGuide=[];const p=stationSeatRoot(q);foot.x=p.x;foot.y=p.y;foot.z=p.z;foot.heading=terminalPose(foot.code).rotation+q.heading;return true
 }
 const nearTerminalTicket=()=>!!foot&&foot.code!=='SIL'&&!terminalSeat&&!terminalAccess.paid&&!cityTransit?.riding&&intercityTicketNearby(foot.x,foot.z,foot.y,true,foot.code)
 const buyPlatformTicket=()=>{const ok=nearTerminalTicket()&&buyRailAccess(terminalAccess,'platform');if(ok&&foot.code==='BBS')guideRailGate();return ok}
 function buyRailReturnTicket(){if(foot?.code!=='BBS'||!nearTerminalTicket()||!buyRailAccess(terminalAccess,type))return false;terminalAccess.ticket.destination='PURI';guideRailGate();return true}
 function nearReturn(){
  if(terminalSeat)return false
  if(foot?.code==='SIL')return !!sakhiBoarding&&Math.abs(foot.y-SAKHI_PLATFORM_HEIGHT)<.15&&Math.hypot(foot.x-sakhiBoarding.x,foot.z-sakhiBoarding.z)<2.25
  return !!foot&&foot.code==='BBS'&&railReturnAuthorized()&&!!returnTrain&&railDoorNear(returnBoarding.door,foot)&&returnBoarding.amount>=.999
 }
 function finishBoardReturn(){stationArrow.set(null,0);
  if(!foot||foot.code!=='BBS'||!returnTrain||!railDoorCrossed(returnBoarding,foot,railReturnAuthorized(),true,.24))return false
  const local=railDoorLocalAvatar(returnBoarding,foot)
  cityTransit?.release();cityTransit=null;train.release();train=returnTrain;returnTrain=null;resetRailBoarding(returnBoarding);returnDoors=[];returnGuide=[]
  journey=createIntercityJourney(type,'BBS','PURI');journey.state.local=recoverTrainPosition(type,local,{doors:false,side:-1})
  foot=null;exitRequested=false;render();return true
 }
 function boardReturn(){
  if(!nearReturn())return false
  if(foot.code==='SIL'){journey.state.local={x:-.85,z:sakhiBoarding.doorZ};foot=null;visitorGuide=null;sakhiBoarding=null;journey.resumeFromStation();render();return true}
  const door=returnBoarding.door
  if(!door)return false
  if(railDoorCrossed(returnBoarding,foot,railReturnAuthorized(),true,.24))return finishBoardReturn()
  returnGuide=[door.approach,door.inside];guideLabel='Board return train';return true
 }
 function guideReturnDoor(){
  if(terminalSeat||foot?.code!=='BBS'||!railReturnAuthorized()||!returnTrain)return false
  const door=nearestRailDoor(returnDoors,foot);if(!door)return false
  return startGuide(bbsPaidPlatformPath(foot,[door.approach.x,door.approach.z],terminalSupport),'Return train door')
 }
 function passengerCamera(orbit,pitch){
  if(foot)return null
  const s=journey.state,l=s.local,sleep=s.furniture?.kind==='sleep'
  let d=0
  // Sweep the camera inside the actual open aisle; interpolate across
  // adjoining coach frames instead of snapping to a different car.
  for(let n=.15;n<=2.4;n+=.10){
   const x=l.x+Math.sin(orbit)*n,z=l.z+Math.cos(orbit)*n
   if(!trainWalkable(type,x,z,.085))break;d=n
  }
  const x=s.furniture?trainAisleCenter(type,l.z):l.x+Math.sin(orbit)*d,z=l.z+Math.cos(orbit)*d
  const q=journey.localWorld(x,z),p=journey.localWorld(l.x,l.z)
  const pos=new THREE.Vector3(q.x-origin.x,clamp(2.43+pitch*.60,1.65,3.35),q.z-origin.z)
  const target=new THREE.Vector3(p.x-origin.x,sleep?INTERCITY_FLOOR+(s.furniture?.level??0)+.12:s.furniture?1.83:2.05,p.z-origin.z)
  if(d<.20&&!s.furniture){const h=p.heading+orbit;target.copy(pos).add(new THREE.Vector3(Math.sin(h)*3,-pitch,Math.cos(h)*3))}
  return {position:pos,target,hideAvatar:d<.55&&!s.furniture}
 }
 function guideVisitor(target){if(foot?.code!=='SIL'||!sakhiBoarding)return false;const path=sakhiStationGuide(foot,target,sakhiBoarding);if(!path)return false;visitorGuide={target,path};return true}
 function canRequestExit(){const s=journey.state;return !foot&&(s.finished||s.station?.code==='SIL'&&s.phase==='dwell'&&s.doors>=.999)}
 function fleetOffer(){if(!foot||!['BBS','SIL'].includes(foot.code)||foot.code==='BBS'&&terminalAccess.paid||cityTransit?.riding)return null;const m=foot.code==='SIL'?sakhiStationWorld(foot.x,foot.z):bbsTerminalWorld(foot.x,foot.z);return fleet?.nearby({...m,y:foot.y})??null}
 function status(){const s=journey.state,f=journey.nearFurniture(),silFoot=foot?.code==='SIL',map=extendedRailPose(s.distance,s.trip.trackIndex,s.trip.direction);if(silFoot)Object.assign(map,sakhiStationWorld(foot.x,foot.z));else if(foot?.code==='BBS')Object.assign(map,cityTransit?.pose??bbsTerminalWorld(foot.x,foot.z),{heading:cityTransit?.pose?.heading??foot.heading});const city=!terminalAccess.paid?cityTransit?.status(map)??null:null;const display=railDisplayLeg(s.trip.from.distance,s.trip.to.distance,s.distance);return {intercityDisplayDistance:Math.round(display.distance),intercityDisplayTotal:Math.round(display.total),intercityDistanceKind:display.kind,intercity:true,intercityType:type,intercityFoot:!!foot,stationGuide:currentGuide(),railReturnAuthorized:railReturnAuthorized(),railStationNearby:foot?.code==='BBS'&&!terminalAccess.paid&&!cityTransit?.riding&&Math.abs(foot.x)<60&&foot.z>=-31&&foot.z<55,railLift:foot?.code==='BBS'&&terminalAccess.paid&&!terminalSeat?railLifts.status(foot):null,intercityTerminal:foot?.code??null,intercityDistance:Math.round(Math.abs(s.distance-s.trip.from.distance)),intercityTotal:Math.round(s.trip.length),intercitySpeed:Math.round(s.physicalSpeed*3.6),intercityPhase:s.phase,intercityStation:s.station?.name??null,intercityService:railAnnouncement(type,s.trip.direction,s.station?.code??s.trip.to.code,s.phase==='boarding'),intercityNext:journey.next?.name??null,intercityDestination:s.trip.to.name,cityTransit:city,intercitySitting:!!terminalSeat||!!city?.seated||!foot&&(s.furniture?.kind==='seat'||s.furniture?.kind==='recline'),intercitySleeping:s.furniture?.kind==='sleep',intercityFurniture:!!f&&!foot,intercityCoach:f?f.car+1:null,intercitySeatNumber:s.furniture?.number??null,intercityFurnitureOptions:foot?[]:journey.nearbyFurniture().map(o=>({id:o.id,kind:o.kind,number:o.number,label:o.label})),intercityCanSleep:!!f&&!foot&&type==='blue',intercityCanExit:canRequestExit(),intercityExitRequested:exitRequested,intercityCanReturn:nearReturn(),intercityNearReturnConsist:!!foot&&!terminalSeat&&foot.code==='BBS'&&railReturnAuthorized()&&nearRailConsist(returnDoors,foot),intercityReturnDoorOpening:!!returnBoarding.door&&returnBoarding.amount<.999,intercityWaitingSeat:!!nearTerminalSeat(),intercityNearTicket:nearTerminalTicket(),intercityTerminalTicket:terminalAccess.ticket?.type??null,intercityTerminalGateNearby:!!foot&&!silFoot&&railGateNearby(terminalAccess,foot.x,foot.z),intercityTerminalGateMoving:terminalAccess.phase!=='closed',intercityTerminalGatePaid:terminalAccess.paid,intercityTerminalCanLeave:!!foot&&!silFoot&&!terminalAccess.paid&&foot.z>=-30.9,intercityVisitAvailable:silFoot,intercityVisitTarget:visitorGuide?.target??null,intercityVisitLabel:visitorGuide?{temple:'Walking to Sakhigopal Temple',highway:'Walking to NH316',station:'Returning to the same train'}[visitorGuide.target]:null,intercityVisitorInsideTemple:silFoot&&sakhiVisitorInsideTemple(foot.x,foot.z),intercityMap:map,fleetOffer:fleetOffer()?.label??null,fleetMotorcycle:fleetOffer()?.kind==='motorcycle'}}
 render()
 if(to==='BBS')prepareCity()
 return {root,fleetOffer,get foot(){return foot},get journey(){return journey},update,getPosition,passengerCamera,status,start:()=>journey.start(),seat:(id)=>foot?toggleTerminalSeat():journey.choose('seat',id),buyPlatformTicket,buyRailReturnTicket,guideRailExit,guideRailGate,guideRailTickets,guideCityBay,railLiftAction(){if(foot?.code!=='BBS'||!terminalAccess.paid||terminalSeat)return false;const ok=railLifts.action(foot);if(ok)returnGuide=[];return ok},sleep:(id)=>journey.choose(type==='blue'?'sleep':'recline',id),requestExit(){if(!canRequestExit())return false;if(journey.state.station?.code==='SIL'&&!journey.held&&!journey.holdAtStation())return false;exitRequested=true;return true},visitTemple:()=>guideVisitor('temple'),visitHighway:()=>guideVisitor('highway'),returnToStation:()=>guideVisitor('station'),boardReturn,guideReturnDoor,cityTransitStatus:()=>foot?.code==='BBS'&&!terminalAccess.paid?cityTransit?.status(cityTransit.pose??bbsTerminalWorld(foot.x,foot.z))??null:null,
 cityTransitBuy:(mode,to)=>foot?.code==='BBS'&&!terminalAccess.paid&&cityTransit?.buy(mode,to,bbsTerminalWorld(foot.x,foot.z)),
 cityTransitScan:()=>{if(foot?.code!=='BBS'||terminalAccess.paid)return false;const ok=cityTransit?.scan(bbsTerminalWorld(foot.x,foot.z));if(ok)guideCityBay();return ok},cityTransitBoard:()=>{if(foot?.code!=='BBS'||terminalAccess.paid)return false;const ok=cityTransit?.board(bbsTerminalWorld(foot.x,foot.z));if(ok)returnGuide=[];return ok},cityTransitExit:()=>cityTransit?.exit(),cityTransitSeat:()=>cityTransit?.seat(),
 cityTransitCamera:(orbit,pitch)=>{if(!cityTransit?.riding)return null;const u=cityTransit.status(cityTransit.pose);if(!u?.stationVisit&&!['moving','stop','arrived'].includes(u?.phase))return null;const p=cityTransit.camera((cityTransit.pose?.heading??0)+Math.PI+orbit,pitch);return p?{position:[p.position.x-origin.x,p.position.y,p.position.z-origin.z],target:[p.target.x-origin.x,p.target.y,p.target.z-origin.z]}:null},scanTerminalGate(){const ok=!terminalSeat&&!!foot&&foot.code!=='SIL'&&requestRailGate(terminalAccess,foot.x,foot.z);if(ok)returnGuide=[];return ok},canLeaveTerminal(){return !!foot&&foot.code!=='SIL'&&!terminalAccess.paid&&foot.z>=-30.9},release(){if(released)return;released=true;fleet?.hide();cityTransit?.release();preparedCity?.release();train.release();opposing.release();returnTrain?.release();stationArrow.release();arrivalYard.release();puriYard.release();bbsAccessRoad.release();roadPreview.release();streamer.release();root.removeFromParent();for(const [o,v] of hidden)o.visible=v}}
}
