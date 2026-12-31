import {bbiPublicInteriorConstraint} from './bbiAirportVisit.js'
import {updateMotorcyclePose} from '../motorcycleGeometry.js'
import {createCorridorSidePreview} from './corridorSideGeometry.js'
import {stepCar,findCarExit,carContains,carApproach,resetCar} from '../roadLayout.js'
import {openRoadClearance,openFootClearance,locateOpenRoad,closestVisitorStop,freeRoadInitialPose} from './openRoadLayout.js'
import * as THREE from 'three'
import {advanceTransmission,driveProfile} from '../drivetrain.js'
import {highwayElevation,highwayGrade} from './highwayFlyovers.js'
import {HIGHWAY_LENGTH,highwayAt,nearestHighway} from './regionalRoute.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {REGIONAL_DESTINATIONS,regionalDestination,upcomingDestination} from './regionalDestinations.js'
import {PURI_MAP_OFFSET,odishaToPuri} from '../odishaMapCoordinates.js'
import {PURI_HIGHWAY_GATE} from './regionalGateway.js'
import {createRasulgarhShuttle} from './rasulgarhMetro.js'
import {createBbsCityTransit} from './bbsCityTransit.js'
import {createBbsCityRoadScene} from './bbsCityRoadScene.js'
import {nearBbsMappedRoads,mappedRouteElevation,mappedFootSurface,mappedRoadAt,mappedSegmentRaised} from './bbsRoadCorridors.js'
import {fleetGroundAt,fleetReserved,FLEET_HUBS} from './fleetHubLayout.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsNorthBridgeGround,bbsNorthBridgeBusRise} from '../intercity/bbsStationRoad.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
import {nearestBbsMetro,bbsTransitWalkable} from './bbsCityTransitLayout.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function makeRegionalDriver(speed=0){
 return {distance:0,lateral:-3.2,lateralVelocity:0,speed:clamp(speed,0,12),arrived:false,returning:false,route:"highway",branchDistance:0,stopIndex:0,exitRequested:false,exitId:null,atParking:false}
}
// Road-constrained prototype. Smooth lane changes and acceleration retain
// the chosen car's drivetrain; the centreline is real OSM, the road shell
// is authored. Two northbound lanes are traversable without crossing median.
export function stepRegionalDriver(state,input,dt,profile=driveProfile(0)){
 dt=clamp(dt,0,.1)
 const throttle=clamp(input.throttle??0,0,1),brake=clamp(input.brake??0,0,1),steer=clamp(input.steer??0,-1,1)
 const speed=state.speed
 const branch=regionalDestination(state.route),requested=state.exitRequested?(regionalDestination(state.exitId)??upcomingDestination(state.distance)??REGIONAL_DESTINATIONS[0]):null
 if(branch){
  const stop=branch.stops?.[state.stopIndex??0],targetDistance=stop?.distance??branch.length
  const directedReturn=state.returning&&branch.returnAt, endpoint=directedReturn?branch.returnLength:targetDistance
  const max=13.5,remaining=Math.max(0,state.returning&&!directedReturn?state.branchDistance:endpoint-state.branchDistance)
  const desired=Math.min(max,Math.sqrt(2*5.5*Math.max(0,remaining-.14)))
  if(brake>0)state.speed=Math.max(0,state.speed-brake*7*dt)
  else if(state.speed>desired)state.speed=Math.max(desired,state.speed-7*dt)
  else state.speed=clamp(state.speed+(throttle*profile.accel*(1-state.speed/profile.maxSpeed)-.5)*dt,0,desired)
  state.lateralVelocity+=(steer*Math.min(1.6,state.speed*.15)-state.lateralVelocity)*(1-Math.exp(-dt*5.5))
  state.lateral=clamp(state.lateral+state.lateralVelocity*dt,-1.35,1.35)
  const travel=Math.min(remaining,(speed+state.speed)*.5*dt)
  state.branchDistance+=state.returning&&!directedReturn?-travel:travel
  if(remaining-travel<.35&&state.speed<1){state.speed=0;state.lateralVelocity=0;state.branchDistance=state.returning&&!directedReturn?0:endpoint;state.atParking=!state.returning;state.atMerge=state.returning}
  return state
 }
 if(brake>0)state.speed=Math.max(0,speed-brake*7*dt)
 else state.speed=clamp(speed+(throttle*profile.accel*(1-speed/profile.maxSpeed)-.45-speed*.018)*dt,0,profile.maxSpeed)
 if(requested){
  const remaining=requested.exit-state.distance
  if(remaining<=0){state.route=requested.id;state.distance=requested.exit;state.branchDistance=0;state.stopIndex=0;state.lateral=0;state.speed=Math.min(state.speed,10);state.lateralVelocity=0;state.exitRequested=false;state.arrived=false;return state}
  const limit=Math.sqrt(10**2+2*5.5*remaining)
  if(state.speed>limit)state.speed=Math.max(limit,state.speed-7*dt)
 }
 const target=state.exitRequested?clamp(((requested?.entryLateral??-5.7)-state.lateral)*2,-2.5,2.5):steer*Math.min(2.7,state.speed*.21)
 state.lateralVelocity+=(target-state.lateralVelocity)*(1-Math.exp(-dt*5.5))
 const next=clamp(state.lateral+state.lateralVelocity*dt,-7.15,-2.55)
 if(next===-7.15||next===-2.55)state.lateralVelocity=0
 state.lateral=next
 state.distance=Math.min(requested?requested.exit:HIGHWAY_LENGTH,state.distance+(speed+state.speed)*.5*dt)
 if(requested&&state.distance>=requested.exit-.01){state.route=requested.id;state.branchDistance=0;state.stopIndex=0;state.lateral=0;state.speed=Math.min(state.speed,10);state.lateralVelocity=0;state.exitRequested=false;state.arrived=false}
 if(state.route==='highway'&&state.distance>=HIGHWAY_LENGTH-.01){state.arrived=true;state.speed=0;state.lateralVelocity=0}
 return state
}
export function regionalDriverPose(state){
 if(state.freePose)return {...state.freePose}
 const branch=regionalDestination(state.route),p=branch?(state.returning&&branch.returnAt?branch.returnAt:branch.at)(state.branchDistance,state.lateral):highwayAt(state.distance,state.lateral)
 if(branch&&state.returning&&!branch.returnAt)p.heading+=Math.PI
 if(!branch){p.y=.045+highwayElevation(state.distance);p.grade=highwayGrade(state.distance)}else if(nearBbsMappedRoads(p.x,p.z,0)){const m=mappedRouteElevation(p);p.y=.085+m.y;p.grade=m.grade}
 // Lateral rate rotates the car a small, bounded amount during lane changes.
 return {...p,heading:p.heading-Math.atan2(state.lateralVelocity,Math.max(4,state.speed))}
}
export function createRegionalDrive(scene,vehicle,{keepVisible=[],cityBackdrop=null,freeDrive=false,fleet=null,initialWorldPose=null}={}){
 const root=new THREE.Group();root.name='Explore Odisha regional highway';scene.add(root)
 const preserved=new Set([root,...keepVisible]),hidden=[]
 for(const obj of scene.children)if(!preserved.has(obj)&&!obj.isLight){hidden.push([obj,obj.visible]);obj.visible=false}
 let parent=vehicle.rig.parent,profile=driveProfile(vehicle.index),freeCar=null
 const driver=makeRegionalDriver(vehicle.speed)
 function configureFreeCar(worldPose=null){
  freeCar=freeDrive?{...vehicle,...(worldPose??freeRoadInitialPose(vehicle)),roadY:worldPose?.roadY??0}:null
  if(!freeCar)return
  freeCar.roadClearance=(x,z)=>openRoadClearance(x,z,freeCar.roadY)
  const loc=locateOpenRoad(freeCar.x,freeCar.z,null,freeCar.roadY)
  driver.freePose={x:freeCar.x,z:freeCar.z,heading:freeCar.heading,y:worldPose?.y??loc?.surfaceY??.045}
  driver.speed=freeCar.speed??0;driver.route=loc?.id??'highway';driver.branchDistance=loc?.along??0;driver.distance=driver.route==='highway'?loc?.along??0:regionalDestination(driver.route)?.exit??0;driver.returning=false;driver.atParking=true
  const b=regionalDestination(driver.route),stop=closestVisitorStop(driver.route,freeCar.x,freeCar.z)
  driver.stopIndex=Math.max(0,b?.stops?.findIndex(s=>s.id===stop?.stopId)??0)
 }
 configureFreeCar(initialWorldPose)
 driver.lateral=clamp(vehicle.x-PURI_HIGHWAY_GATE.x,-7.15,-2.55)
 root.add(vehicle.rig);vehicle.rig.visible=true
 const backdropPosition=cityBackdrop?.root.position.clone(),streamer=createHighwayStreamer(root,{signs:REGIONAL_DESTINATIONS.filter(d=>!d.connectedOnly).map(d=>({id:d.id,name:d.name,exit:d.exit}))}),railPreview=createCorridorSidePreview(root,'rail')
 let lastDistance=-Infinity,lastFreeX=Infinity,lastFreeZ=Infinity,released=false,site=null,siteId=null,onFoot=false,visitor=null,liftTrip=null,shuttle=null,transit=null,cityRoads=null,bbsScene=null
 function updatePose(dt=0){
  const p=regionalDriverPose(driver),observer=onFoot&&visitor?visitor:p,chain=onFoot&&(freeDrive||transit?.riding)?nearestHighway(observer.x,observer.z).distance:driver.distance
  if(Math.abs(chain-lastDistance)>16||lastDistance===-Infinity||(freeCar||transit?.riding)&&Math.hypot(observer.x-lastFreeX,observer.z-lastFreeZ)>16){streamer.update(chain,Math.cos(observer.heading??p.heading)>0?-1:1,(freeCar||transit?.riding)?observer:null);railPreview.update(observer,streamer.origin);lastDistance=chain;lastFreeX=observer.x;lastFreeZ=observer.z}
  const origin=streamer.origin
  if(nearBbsMappedRoads(observer.x,observer.z,500)){if(!cityRoads)cityRoads=createBbsCityRoadScene(root,{includeHighway:false});cityRoads.update(origin,observer)}else if(cityRoads){cityRoads.release();cityRoads=null}
  if(!transit&&nearestBbsMetro(observer,700))transit=createBbsCityTransit(root,{roadGroundOverride:bbsNorthBridgeGround,busRise:bbsNorthBridgeBusRise})
  transit?.update(dt,origin,observer)
  if(cityBackdrop){const visible=driver.route==='highway'&&driver.distance<650;cityBackdrop.root.visible=visible;if(visible)cityBackdrop.root.position.set(backdropPosition.x+PURI_MAP_OFFSET.x-origin.x,backdropPosition.y+cityBackdrop.yOffset,backdropPosition.z+PURI_MAP_OFFSET.z-origin.z)}
  const nearby=regionalDestination(onFoot&&visitor?.routeId?visitor.routeId:driver.route)??REGIONAL_DESTINATIONS.find(d=>!d.connectedOnly&&Math.abs(chain-d.exit)<(freeDrive?300:700))
  if(site&&siteId!==nearby?.id){site.release();site=null;siteId=null;shuttle=null}
  if(nearby&&!site){site=nearby.makeScene(root);siteId=nearby.id;if(site.updateMetro)shuttle=createRasulgarhShuttle()}
  site?.setOrigin(origin)
  const station=FLEET_HUBS[0]
  if(fleet&&Math.hypot(observer.x-station.x,observer.z-station.z)<850){
   if(!bbsScene){const road=makeBbsStationRoad(root,{northExtension:true,fleetReserved}),yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),a=bbsTerminalWorld(0,0),b=bbsTerminalWorld(0,1);yard.root.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);root.add(yard.root);bbsScene={road,yard,a}}
   bbsScene.road.setOrigin(origin,true,observer);bbsScene.yard.root.position.set(bbsScene.a.x-origin.x,0,bbsScene.a.z-origin.z);bbsScene.yard.setFareGate(null,0);if(site?.station)site.station.visible=false
  }else if(bbsScene){bbsScene.road.release();bbsScene.yard.release();bbsScene=null;if(site?.station)site.station.visible=true}
  fleet?.sync(root,observer,origin)
  vehicle.x=p.x-origin.x;vehicle.z=p.z-origin.z;vehicle.heading=p.heading;vehicle.speed=driver.speed
  if(vehicle.kind==='motorcycle'){
   const y=p.y??.045,grade=p.grade??0,dy=Math.tan(grade)*.7325
   vehicle.rig.rotation.set(0,p.heading,0,'YXZ')
   updateMotorcyclePose(vehicle,y,y+dy,y-dy,dt);vehicle.rig.updateMatrixWorld(true);return
  }
  vehicle.rig.position.set(vehicle.x,p.y??.045,vehicle.z);vehicle.rig.rotation.set(-(p.grade??0)*(freeDrive?1:driver.returning?-1:1),p.heading,0,'YXZ')
  vehicle.body.rotation.set(0,0,vehicle.steer*Math.min(.025,Math.abs(vehicle.speed)*.0015))
  vehicle.steering.rotation.z=-vehicle.steer*.4
  for(const w of vehicle.wheels){w.spin.rotation.x=vehicle.wheelSpin*.36/vehicle.wheelRadius;if(w.front)w.pivot.rotation.y=-vehicle.steer*.26}
  for(const lamp of vehicle.lamps){lamp.material.emissive.setHex(vehicle.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=vehicle.braking?1.8:.3}
  for(const flame of vehicle.flames)flame.visible=false
  vehicle.rig.updateMatrixWorld(true)
 }
 updatePose()
 const mapPosition=()=>onFoot?{...visitor}:regionalDriverPose(driver)
 function beginExit(id=null){if(freeDrive)return false;const d=upcomingDestination(driver.distance);if(driver.route!=='highway'||!d||id&&id!==d.id)return false;driver.exitRequested=true;driver.exitId=d.id;return true}
 function currentStop(){const branch=regionalDestination(onFoot&&visitor?.routeId?visitor.routeId:driver.route);return (onFoot&&visitor?.stopId?branch?.stops?.find(s=>s.id===visitor.stopId):null)??branch?.stops?.[driver.stopIndex??0]??branch}
 function enterFoot(){
  if(freeDrive){
   if(Math.abs(driver.speed)>.15||onFoot)return false
   const pose=regionalDriverPose(driver),branch=currentStop(),height=freeCar.roadY??0
   const deck=mappedRoadAt(pose.x,pose.z,height,1.2)
   const walkable=(x,z,r=.25)=>deck&&mappedSegmentRaised(deck.s)?!!mappedFootSurface(x,z,r,height+.08):(!fleet?.contains(x,z,r,vehicle.fleetId)&&(fleetGroundAt(x,z,r)!==null||branch?.walkable?.(x,z,r)||transit?.walkable(x,z,r)||openFootClearance(x,z,height)>=r))
   const target=branch?.gate??branch?.center,nearVisit=target&&Math.hypot(target.x-pose.x,target.z-pose.z)<90
   const preferred=nearVisit?Math.sign((target.x-pose.x)*Math.cos(pose.heading)-(target.z-pose.z)*Math.sin(pose.heading))||1:1
   const q=findCarExit({...freeCar,x:pose.x,z:pose.z},walkable,preferred)
   if(!q)return false
   visitor={x:q[0],z:q[1],heading:freeCar.heading,level:0,routeId:branch?.id??null,roadY:height,stopId:branch?.id??null};liftTrip=null;site?.setLiftPose?.(0,1,branch?.id);onFoot=true;vehicle.occupied=false;return true
  }
  if(!driver.atParking||driver.speed>.01||onFoot)return false
  const pose=regionalDriverPose(driver)
  const choices=[{x:pose.x-2.7,z:pose.z},{x:pose.x+2.7,z:pose.z},{x:pose.x,z:pose.z+3},{x:pose.x,z:pose.z-3}]
  const branch=currentStop();if(!branch)return false;const q=choices.find(p=>branch.walkable(p.x,p.z,.32)&&Math.abs((branch.walkHeight?.(p.x,p.z)??.08)-(pose.y??.045))<.25);if(!q)return false
  visitor={...q,heading:-Math.PI/2,level:0,stopId:branch.id};liftTrip=null;site?.setLiftPose?.(0,1,branch.id);onFoot=true;return true
 }
 function requestLiftFloor(level){
  const b=currentStop()
  if(!onFoot||liftTrip||!b?.floors||!Number.isInteger(level)||level<0||level>=b.floors||level===visitor.level||!b.nearLift(visitor.x,visitor.z))return false
  liftTrip={from:visitor.level,target:level,elapsed:0,duration:1.2+Math.abs(level-visitor.level)*1.65};return true
 }
 function liftStatus(){
  const b=currentStop();if(!onFoot||!b?.floors)return null
  return {level:visitor.level,max:b.floors,near:b.nearLift(visitor.x,visitor.z),moving:!!liftTrip,target:liftTrip?.target??null,seconds:liftTrip?Math.ceil(liftTrip.duration-liftTrip.elapsed):0}
 }
 function metroStatus(){
  if(!onFoot||!shuttle)return null;const b=currentStop(),atPlatform=visitor?.level===b?.metroLevel
  if(!atPlatform&&!shuttle.ride)return null
  return {...shuttle.status(atPlatform?b.metroStation:null,visitor.x,visitor.z),canBuy:atPlatform&&!!b.metroPurchaseZone?.(visitor.x,visitor.z),canScan:atPlatform&&!!b.metroScanZone?.(visitor.x,visitor.z)}
 }
 function metroCamera(yaw,pitch){const p=transit?.camera(yaw,pitch)??shuttle?.camera(yaw,pitch);return p?{position:[p.position.x-streamer.origin.x,p.position.y,p.position.z-streamer.origin.z],target:[p.target.x-streamer.origin.x,p.target.y,p.target.z-streamer.origin.z]}:null}
 function metroTicket(){const b=currentStop();if(!onFoot||!shuttle||visitor.level!==b?.metroLevel||liftTrip||!b.metroPurchaseZone?.(visitor.x,visitor.z))return false;shuttle.buyTicket();return true}
 function metroScan(){const b=currentStop();if(!onFoot||!shuttle||visitor.level!==b?.metroLevel||liftTrip||!b.metroScanZone?.(visitor.x,visitor.z)||!shuttle.scanTicket())return false;site?.updateMetro?.(shuttle.snapshot(),true);return true}
 function metroBoard(){const b=currentStop();if(!onFoot||!shuttle||visitor.level!==b?.metroLevel||liftTrip)return false;return shuttle.board(b.metroStation,visitor.x,visitor.z)}
 function metroSeat(){return shuttle?.toggleSeat()??false}
 function metroExit(){if(!shuttle||!onFoot)return false;const q=shuttle.exit();if(!q)return false;const b=regionalDestination(driver.route)?.stops?.find(s=>s.metroStation===q.station);if(!b)return false;visitor={...q,level:b.metroLevel,stopId:b.id};site?.setLiftPose?.(b.liftHeight*b.metroLevel,1,b.id);return true}
 function walk(input,dt){site?.updateAnimals?.(dt);if(!onFoot)return null
  if(transit){
   const pose=transit.update(dt,streamer.origin,visitor,input),arrival=transit.takeArrival()
   if(pose||arrival){
    const p=pose??arrival,loc=arrival?{district:arrival.district,stop:arrival.stationId}:transit.districtAt(p)
    visitor={...visitor,x:p.x,z:p.z,heading:p.heading,level:0,roadY:0,...(loc?.district?{routeId:loc.district,stopId:loc.stop}: {})}
    if(Math.hypot(visitor.x-lastFreeX,visitor.z-lastFreeZ)>16||visitor.routeId&&siteId!==visitor.routeId)updatePose()
    transit.update(0,streamer.origin,visitor)
    return {...p,x:p.x-streamer.origin.x,z:p.z-streamer.origin.z,attire:false,metroRiding:!!pose,walkSpeed:Math.hypot(input.x??0,input.z??0)>.05?2.6:0}
   }
  }
  const branch=currentStop(),level=visitor.level??0
  if(shuttle){site?.updateMetro?.(shuttle.update(dt),shuttle.ticket);if(shuttle.ride){shuttle.walk(input.x??0,input.z??0,dt);const p=shuttle.position();visitor.x=p.x;visitor.z=p.z;visitor.heading=p.heading;return {...p,x:p.x-streamer.origin.x,z:p.z-streamer.origin.z,attire:false,metroRiding:true,walkSpeed:Math.hypot(input.x??0,input.z??0)>0.06?2:0}}}
  if(liftTrip){
   const t=liftTrip;t.elapsed=Math.min(t.duration,t.elapsed+Math.max(0,dt));const movingTime=t.duration-1.0,u=clamp((t.elapsed-.5)/movingTime,0,1),smooth=u*u*(3-2*u)
   const y=(t.from+(t.target-t.from)*smooth)*(branch.liftHeight??5.6),door=t.elapsed<.5?1-t.elapsed/.5:t.elapsed>t.duration-.5?clamp((t.elapsed-t.duration+.5)/.5,0,1):0
   site?.setLiftPose?.(y,door,branch.id)
   if(t.elapsed>=t.duration){visitor.level=t.target;liftTrip=null}
   return {x:visitor.x-streamer.origin.x,y:y+.08,z:visitor.z-streamer.origin.z,heading:visitor.heading,attire:branch?.inside?.(visitor.x,visitor.z)??false}
  }
  const speed=input.boost?6.2:3.1,dx=input.x??0,dz=input.z??0,l=Math.hypot(dx,dz)||1,scale=Math.min(1,l)*speed
  const carPose=mapCar(),parked={...freeCar,...carPose,halfWidth:vehicle.halfWidth,halfLength:vehicle.halfLength}
  const mappedDeck=freeDrive&&level===0?mappedRoadAt(visitor.x,visitor.z,visitor.roadY??0,1.2):null
  const strictDeck=mappedDeck&&mappedSegmentRaised(mappedDeck.s)
  const allowed=(x,z)=>(level!==0||bbiPublicInteriorConstraint(x,z,.28)!==false)&&(strictDeck||level!==0||!fleet?.contains(x,z,.28,vehicle.fleetId))&&(!strictDeck||!!mappedFootSurface(x,z,.28,(visitor.roadY??0)+.08))&&(level!==0||!transit?.blocksFoot(x,z,.28,(visitor.roadY??0)+.08))&&(level!==branch?.metroLevel||shuttle?.ticket||!branch?.metroPaidZone?.(x,z))&&(branch?.walkable?.(x,z,.28,level)||level===0&&fleetGroundAt(x,z,.28)!==null||level===0&&(visitor.roadY??0)<.4&&transit?.walkable(x,z,.28)||freeDrive&&level===0&&!branch?.inside?.(x,z)&&openFootClearance(x,z,visitor.roadY)>.28)&&Math.abs((branch?.walkHeight?.(x,z,level)??.08)-(branch?.walkHeight?.(visitor.x,visitor.z,level)??.08))<=.25&&(level>0||(freeDrive?!carContains(parked,x,z,.25):Math.hypot(x-carPose.x,z-carPose.z)>2.25))
  for(let i=0,n=Math.max(1,Math.ceil(scale*dt/.13));i<n;i++){
   const x=visitor.x+dx/l*scale*dt/n,z=visitor.z+dz/l*scale*dt/n
   if(allowed(x,z)){visitor.x=x;visitor.z=z}
   else if(allowed(x,visitor.z))visitor.x=x
   else if(allowed(visitor.x,z))visitor.z=z
   if(Math.hypot(dx,dz)>.01)visitor.heading=Math.atan2(dx,dz)
  }
  if(freeDrive&&level===0){
   const loc=locateOpenRoad(visitor.x,visitor.z,visitor.routeId,visitor.roadY)
   if(loc){const foot=mappedFootSurface(visitor.x,visitor.z,.28,(visitor.roadY??0)+.08);visitor.roadY=foot?.deckY??loc.y??0;const dest=regionalDestination(loc.id);if(dest){const stop=closestVisitorStop(dest.id,visitor.x,visitor.z);if(visitor.routeId!==dest.id||stop&&stop.distance<35){visitor.routeId=dest.id;visitor.stopId=stop?.stopId??dest.id}}}
   // Streaming follows the person, while the car keeps its actual world pose.
   if(Math.hypot(visitor.x-lastFreeX,visitor.z-lastFreeZ)>16||visitor.routeId&&siteId!==visitor.routeId)updatePose()
  }
  const active=currentStop(),footGrade=freeDrive&&level===0?mappedFootSurface(visitor.x,visitor.z,.25,(visitor.roadY??0)+.08):null;fleet?.sync(root,visitor,streamer.origin)
  return {x:visitor.x-streamer.origin.x,y:footGrade?.raised?footGrade.y:level===0&&fleetGroundAt(visitor.x,visitor.z,.25)!==null?fleetGroundAt(visitor.x,visitor.z,.25):level===0&&bbsNorthBridgeGround(visitor.x,visitor.z,.25)!==null?bbsNorthBridgeGround(visitor.x,visitor.z,.25):level===0&&(visitor.roadY??0)<.4&&transit&&bbsTransitWalkable(visitor.x,visitor.z,.25)?transit.groundHeight(visitor.x,visitor.z):(visitor.roadY??0)>.4&&level===0?(visitor.roadY??0)+.085:active?.walkHeight?.(visitor.x,visitor.z,level)??(visitor.roadY??0)+.08,z:visitor.z-streamer.origin.z,heading:visitor.heading,attire:active?.inside?.(visitor.x,visitor.z)??false}
 }
 const mapCar=()=>({...regionalDriverPose(driver),roadY:freeCar?.roadY??0})
 function ownApproach(){if(!onFoot)return false;if(!freeDrive)return Math.hypot(visitor.x-mapCar().x,visitor.z-mapCar().z)<4.5;return [-1,1].some(side=>{const p=carApproach({...freeCar,...mapCar()},side);return Math.hypot(visitor.x-p[0],visitor.z-p[1])<2.25})}
 function canTransfer(){return onFoot&&!liftTrip&&!shuttle?.ride&&!transit?.riding&&visitor.level===0}
 function nearbyFleet(){if(!fleet||!freeDrive||!canTransfer()||(visitor.roadY??0)>.4)return null;const y=fleetGroundAt(visitor.x,visitor.z,.15)??mapCar().y??.08;return fleet.nearby({...visitor,y},2.25,vehicle.fleetId)}
 function board(){if(!canTransfer()||!ownApproach())return false;onFoot=false;visitor=null;vehicle.occupied=true;return true}
 function boardFleet(){
  const record=nearbyFleet();if(!record)return null
  const oldPose=mapCar(),old=vehicle
  if(old.fleetId){if(!fleet.park(old,oldPose))return null}
  else{fleet.storeOriginal(old,oldPose);parent?.add(old.rig);resetCar(old);old.occupied=false}
  const picked=fleet.checkout(record);if(!picked)return null
  vehicle=picked;parent=null;profile=driveProfile(vehicle.index);root.add(vehicle.rig);vehicle.occupied=true;onFoot=false;visitor=null;configureFreeCar(record);updatePose();return vehicle
 }
 function continueDistrict(id=null){if(freeDrive)return false;const b=regionalDestination(driver.route);if(onFoot||!driver.atParking||driver.returning||!b?.stops)return false
  if(driver.stopIndex>=b.stops.length-1){if(!b.nextDistrict)return false;const next=id??b.nextDistrict;if(!(b.nextDistricts??[b.nextDistrict]).includes(next))return false;const d=regionalDestination(next);if(!d)return false;driver.route=d.id;driver.branchDistance=0;driver.stopIndex=0;driver.lateral=0;driver.atParking=false;driver.speed=0;driver.arrived=false;updatePose();return true}
  driver.stopIndex++;driver.atParking=false;driver.speed=0;return true}
 function canReturn(){if(freeDrive)return false;const b=regionalDestination(driver.route);return driver.atParking&&(!b?.returnAt||driver.stopIndex===b.stops.length-1)}
 function returnToHighway(){if(onFoot||!canReturn())return false;const b=regionalDestination(driver.route);driver.atParking=false;driver.returning=true;driver.speed=0;if(b.returnAt){driver.branchDistance=0;driver.lateral=0}return true}
 function continueHighway(){if(freeDrive)return false;if(onFoot||!driver.atMerge)return false;const branch=regionalDestination(driver.route);if(!branch)return false;driver.atMerge=false;driver.returning=false;if(branch.returnTarget){const target=regionalDestination(branch.returnTarget);if(!target)return false;driver.route=target.id;driver.distance=target.exit;driver.branchDistance=target.length;driver.stopIndex=target.stops.length-1;driver.atParking=true;driver.speed=0;driver.lateral=0;updatePose();return true}driver.route='highway';driver.distance=Math.min(HIGHWAY_LENGTH,(branch.merge??branch.exit)+1);driver.lateral=branch.entryLateral??-5.7;driver.arrived=driver.distance>=HIGHWAY_LENGTH-.01;driver.speed=0;updatePose();return true}
 return {root,driver,freeDrive,get shouldReturnCity(){if(!freeCar||onFoot||vehicle.fleetId)return false;const local=odishaToPuri(freeCar);return Math.abs(local.x-PURI_HIGHWAY_GATE.x)<13&&local.z>PURI_HIGHWAY_GATE.z+8},get onFoot(){return onFoot},get canBoard(){return canTransfer()&&ownApproach()},get nearbyFleet(){return nearbyFleet()},boardFleet,get vehicle(){return vehicle},get canExit(){return freeDrive?Math.abs(driver.speed)<.15&&!onFoot:driver.atParking&&!onFoot},get canTakeExit(){return !freeDrive&&driver.route==='highway'&&!!upcomingDestination(driver.distance)},get upcoming(){return !freeDrive&&driver.route==='highway'?upcomingDestination(driver.distance):null},get destination(){return currentStop()??null},get canReturn(){return !onFoot&&canReturn()},get nextDistricts(){if(freeDrive)return [];const b=regionalDestination(driver.route);return !driver.returning&&b?.stops&&driver.stopIndex===b.stops.length-1?b.nextDistricts?.map(id=>({id,name:regionalDestination(id)?.stops?.[0]?.name??id}))??[]:[]},get returnLabel(){return regionalDestination(driver.route)?.returnLabel??'Return to NH316'},get nextStop(){if(freeDrive)return null;const b=regionalDestination(driver.route);return !driver.returning?(b?.stops?.[(driver.stopIndex??0)+1]??(b?.nextDistrict?regionalDestination(b.nextDistrict)?.stops?.[0]:null)):null},mapPosition,beginExit,enterFoot,walk,board,requestLiftFloor,liftStatus,metroStatus,metroCamera,metroTicket,metroScan,metroBoard,metroSeat,metroExit,cityTransitStatus:()=>onFoot&&!liftTrip&&!shuttle?.ride&&visitor?.level===0?transit?.status(visitor)??null:null,cityTransitBuy:(mode,to)=>onFoot&&visitor?.level===0&&transit?.buy(mode,to,visitor),cityTransitScan:()=>transit?.scan(visitor),cityTransitBoard:()=>transit?.board(visitor),cityTransitExit:()=>transit?.exit(),cityTransitSeat:()=>transit?.seat(),continueDistrict,returnToHighway,continueHighway,update(input,dt){
  if(released)throw Error('regional drive released')
  site?.updateAnimals?.(dt)
  if(freeCar){
   const throttle=clamp((input.throttle??0)-(input.brake??0),-1,1)
   stepCar(freeCar,throttle,input.steer??0,dt,fleet?.colliders(freeCar,vehicle.fleetId)??[],input.handbrake??false)
   const loc=locateOpenRoad(freeCar.x,freeCar.z,driver.route,freeCar.roadY)
   if(loc){driver.route=loc.id;driver.branchDistance=loc.id.startsWith('highway')?0:loc.along;driver.returning=loc.returnPath;driver.distance=loc.id.startsWith('highway')?loc.along:regionalDestination(loc.id)?.exit??driver.distance
    const d=regionalDestination(loc.id),park=closestVisitorStop(loc.id,freeCar.x,freeCar.z);if(park&&d?.stops)driver.stopIndex=Math.max(0,d.stops.findIndex(s=>s.id===park.stopId))
    const p=d?(loc.returnPath&&d.returnAt?d.returnAt:d.at)(loc.along):null
    const grade=loc.mapped?loc.grade:p?.grade??(loc.id==='highway'?highwayGrade(loc.along):0)
    freeCar.roadY=loc.y??0
    driver.freePose={x:freeCar.x,z:freeCar.z,heading:freeCar.heading,y:loc.surfaceY??(loc.mapped ? .085+freeCar.roadY : p?.y??(.045+freeCar.roadY)),grade:grade*Math.cos(freeCar.heading-(loc.mapped?loc.heading:p?.heading??highwayAt(loc.along).heading))}
    driver.atParking=!!park&&park.distance<7&&Math.abs(freeCar.speed)<.15
   }else driver.freePose={...driver.freePose,x:freeCar.x,z:freeCar.z,heading:freeCar.heading}
   driver.speed=freeCar.speed;driver.arrived=driver.distance>=HIGHWAY_LENGTH-1
   for(const k of ['steer','braking','wheelSpin','reverseBlend','reverseHold','reversePhase','rpm','lastGear','shiftLock','shiftHold','flame','contact','lastImpact','impactId','damageEpoch'])vehicle[k]=freeCar[k]
   updatePose(onFoot?0:dt);if(shuttle)site?.updateMetro?.(shuttle.update(dt),shuttle.ticket);return driver
  }
  const old=regionalDriverPose(driver);stepRegionalDriver(driver,input,dt,profile)
  vehicle.steer=clamp(input.steer??0,-1,1);vehicle.braking=(input.brake??0)>.05;vehicle.speed=driver.speed
  vehicle.wheelSpin=(vehicle.wheelSpin??0)+Math.hypot(regionalDriverPose(driver).x-old.x,regionalDriverPose(driver).z-old.z)/.36
  advanceTransmission(vehicle,clamp(input.throttle??0,0,1),dt);updatePose(onFoot?0:dt);if(shuttle)site?.updateMetro?.(shuttle.update(dt),shuttle.ticket)
  return driver
 },release(seamless=false){
  if(released)return;released=true
  if(vehicle.fleetId)fleet?.park(vehicle,mapCar());else parent?.add(vehicle.rig);const returned=freeCar&&seamless?odishaToPuri(freeCar):null;if(!vehicle.fleetId){vehicle.x=returned?.x??PURI_HIGHWAY_GATE.returnX;vehicle.z=returned?.z??PURI_HIGHWAY_GATE.returnZ;vehicle.heading=returned?.heading??PURI_HIGHWAY_GATE.returnHeading;vehicle.speed=returned?.speed??0;vehicle.steer=returned?.steer??0;vehicle.braking=returned?.braking??false}
  fleet?.hide();site?.release();transit?.release();cityRoads?.release();bbsScene?.road.release();bbsScene?.yard.release();railPreview.release();streamer.release();root.removeFromParent();if(cityBackdrop)cityBackdrop.root.position.copy(backdropPosition);for(const [o,wasVisible] of hidden)o.visible=wasVisible
 }}
}
