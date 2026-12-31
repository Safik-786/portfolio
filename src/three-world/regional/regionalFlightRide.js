import {regionalAircraftAudioFrame} from '../aircraftAudio.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsTerminalLocal,bbsPublicConnectorGround,bbsPublicRailTerminalSurface,bbsNorthBridgeBusRise} from '../intercity/bbsStationRoad.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
import * as THREE from 'three'
import {makeAirport} from '../airportGeometry.js'
import {createGameTowerLocator} from './gameAirportTower.js'
import {createGameFlightBeacon,gameFlightTarget} from './gameFlightDestination.js'
import {createAirportWayfinding} from '../airportWayfinding.js'
import {jetApproach,jetContains} from '../jetFlight.js'
import {odishaToPuri,PURI_MAP_OFFSET} from '../odishaMapCoordinates.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {nearestHighway} from './regionalRoute.js'
import {regionalRailwayNearest} from './regionalRailwayRoute.js'
import {createRegionalRailStreamer} from '../intercity/regionalRailGeometry.js'
import {makeBbiAirportScene,bbiPublicSurface,bbiPublicInteriorConstraint,bbiDepartureCounterAt,BBI_PUBLIC_LOBBIES} from './bbiAirportVisit.js'
import {createBbsCityTransit} from './bbsCityTransit.js'
import {makeBbiGameAirfield,makeFlightTerrain} from './regionalFlightScenery.js'
import {createRegionalFlightState,stepRegionalFlight,engageRegionalAutopilot,cancelRegionalAutopilot,selectRegionalArrival,startRegionalReturn,regionalFlightStatus,regionalFlightCanExit,regionalFlightAirfield,BBI_GAME_AIRFIELD,bbiFlightWalkSurface} from './regionalFlight.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const point=o=>o.getWorldPosition(new THREE.Vector3())
function releaseGeometry(group){
 const gs=new Set(),ms=new Set(),ts=new Set()
 group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.isInstancedMesh)o.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)ms.add(m)})
 for(const m of ms){for(const v of Object.values(m))if(v?.isTexture&&!v.userData?.airportAerialShared)ts.add(v);m.dispose()}
 gs.forEach(g=>g.dispose());ts.forEach(t=>t.dispose());group.removeFromParent()
}
// Standalone regional scene, as in the existing road and rail rides. Keep
// the real playable avatar/sky and restore their original world on release.
export function createRegionalFlightRide(scene,{mode='private',localFlight=null,from='PURI',keepVisible=[],fleet=null,passengerFactory=null,autopilot=true,scenery=true,groundDeparture=null,groundVisitor=null}={}){
 const root=new THREE.Group();root.name='Continuous regional Puri–Bhubaneswar air journey';scene.add(root)
 const hidden=[],keep=new Set([root,...keepVisible])
 for(const o of scene.children)if(!keep.has(o)&&!o.isLight){hidden.push([o,o.visible]);o.visible=false}
 // A real counter purchase enters the existing BBS departure controller
 // on foot at the same exact world coordinate, not directly in a plane.
 const groundPurchase=from==='BBS'&&!!bbiDepartureCounterAt(groundDeparture),groundBrowse=from==='BBS'&&!!groundVisitor&&BBI_PUBLIC_LOBBIES[0].walkable(groundVisitor.x,groundVisitor.z),groundStart=groundPurchase||groundBrowse
 const flight=createRegionalFlightState({mode,localFlight,from,autopilot:groundStart?false:autopilot}),destinationBeacon=createGameFlightBeacon(root),towerLocator=createGameTowerLocator(root)
 if(groundStart)Object.assign(flight,{autopilot:false,route:null,stage:'arrived',speed:0,landed:true,notice:groundBrowse?'Welcome to Biju Patnaik International Airport':mode==='private'?'Pilot ID issued':'Puri passenger ticket issued'})
 const airport=makeAirport(root,{aircraftStyle:flight.aircraftStyle}),privateJet=airport.jet
 privateJet.rig.removeFromParent();root.add(privateJet.rig)
 const charter=mode==='passenger'?(airport.charter??passengerFactory?.(root)??null):null
 if(charter){privateJet.rig.visible=false;charter.root.removeFromParent();root.add(charter.root)}
 const airfield=makeBbiGameAirfield(root),terrain=makeFlightTerrain(root)
 const roadLayer=new THREE.Group();roadLayer.name='Actual regional highway from air';root.add(roadLayer)
 const roads=scenery?createHighwayStreamer(roadLayer,{behind:1,ahead:2}):null,rail=scenery?createRegionalRailStreamer(root):null
 let bbiScene=scenery?makeBbiAirportScene(root):null,bbsRailVisit=null,cityTransit=null,boardingTransition=null,returnGuidance=false,guideLabel=null,origin={x:0,z:0},lastRoad={x:Infinity,z:Infinity},lastRail={x:Infinity,z:Infinity},foot=null,guide=[],released=false,ticket=false,scanned=false,arrival=null
 const path=BBI_GAME_AIRFIELD.walkPath,access=path.at(-1)
 const bbiHome=BBI_GAME_AIRFIELD.home
 const wayfinder=createAirportWayfinding(root,(x,z,r)=>flightGround(x,z,r,foot?.y??BBI_GAME_AIRFIELD.ground)!==null,(x,z)=>flightGround(x,z,0,foot?.y??BBI_GAME_AIRFIELD.ground)??BBI_GAME_AIRFIELD.ground)
 function returnWaypoint(){
  if(!foot||cityTransit?.riding||boardingTransition)return null
  // At the public concourse follow the real aisle/door waypoints instead of pointing through the outer wall.
  if(guideLabel&&guide.length){const q=guide[0];return {id:'bbi-public-'+Math.round(q.x)+':'+Math.round(q.z),point:[q.x,q.z],label:guideLabel,radius:.7}}
  if(!returnGuidance)return null
  if(flight.mode==='passenger'&&ticket&&!scanned)return {id:'bbi-scan',point:[access.x,access.z],label:'Return flight ticket scanner',radius:1.5}
  if(flight.mode==='passenger'&&!scanned)return null
  const pts=boardingPath().reverse()
  const stairs=flight.mode==='private'&&privateJet.boarding
  if(stairs){const [x,z]=stairs.threshold(flight);pts.push({x,z})}
  let best=Infinity,index=1
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((foot.x-a.x)*dx+(foot.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(foot.x-a.x-t*dx,foot.z-a.z-t*dz);if(d<=best){best=d;index=i}}
  if(best>48)return null
  while(index<pts.length-1&&dist(foot,pts[index])<1.1)index++
  const p=pts[index]
  return {id:'bbi-return-'+index,point:[p.x,p.z],label:'Return aircraft',radius:index===pts.length-1?.5:.85}
 }
 function syncWayfinder(dt=0){wayfinder.root.position.set(-origin.x,0,-origin.z);wayfinder.update(returnWaypoint(),foot??flight,dt)}

 function localPose(p){return {...p,x:p.x-origin.x,z:p.z-origin.z}}
 function render(){
  const observer=cityTransit?.pose??foot??flight
  const nextOrigin={x:Math.round(observer.x/512)*512,z:Math.round(observer.z/512)*512},rebased=nextOrigin.x!==origin.x||nextOrigin.z!==origin.z
  origin=nextOrigin
  if(rebased&&cityTransit)cityTransit.update(0,origin,observer)
  airport.root.position.set(PURI_MAP_OFFSET.x-origin.x,0,PURI_MAP_OFFSET.z-origin.z);airport.root.visible=dist(observer,{x:PURI_MAP_OFFSET.x-1700,z:PURI_MAP_OFFSET.z-1600})<2900
  if(airport.root.visible)airport.updateCampusVisibility(odishaToPuri(observer),1230)
  airfield.setOrigin(origin);airfield.root.visible=dist(observer,bbiHome)<2800
  terrain.update(observer,origin,{airborne:!foot&&!boardingTransition})
  // The flight terrain already renders the exact mapped road/rail vectors.
  // Do not instantiate the heavyweight street/rail-player detail while flying.
  // It is only needed when the player actually leaves the aircraft.
  const groundDetail=!!foot||!!boardingTransition
  if(!groundDetail){roadLayer.visible=false;if(rail)rail.group.visible=false;lastRoad.x=lastRail.x=Infinity}
  if(groundDetail&&roads&&(dist(observer,lastRoad)>180||lastRoad.ox!==origin.x||lastRoad.oz!==origin.z)){
   const n=nearestHighway(observer.x,observer.z)
   roadLayer.visible=n.error<2200;if(roadLayer.visible)roads.update(n.distance,flight.to==='BBS'?1:-1,observer)
   lastRoad={x:observer.x,z:observer.z,ox:origin.x,oz:origin.z}
  }
  if(groundDetail&&rail&&(dist(observer,lastRail)>180||lastRail.ox!==origin.x||lastRail.oz!==origin.z)){
   const n=regionalRailwayNearest(observer.x,observer.z)
   if(n.error<2200){const old=rail.update(n.distance,flight.to==='BBS'?1:-1);rail.group.visible=true;rail.group.position.set(old.x-origin.x,0,old.z-origin.z)}
   else rail.group.visible=false
   lastRail={x:observer.x,z:observer.z,ox:origin.x,oz:origin.z}
  }
  if(scenery&&!cityTransit&&dist(observer,bbiHome)<2200){if(!bbiScene&&groundDetail)bbiScene=makeBbiAirportScene(root);if(bbiScene){bbiScene.setOrigin(origin);bbiScene.setAerialView(!groundDetail&&observer.y>24);bbiScene.root.visible=true}}
  else if(bbiScene)bbiScene.root.visible=false
  // Flight visitors have no pre-existing rail-yard parent. Build the same
  // physically connected canonical BBS station as road/rail visitors when
  // approaching it; don't leave the metro anchor on bare grass.
  const railOrigin=bbsTerminalWorld(0,0)
  if(foot&&cityTransit&&dist(observer,railOrigin)<1000){
   if(!bbsRailVisit){const road=makeBbsStationRoad(root,{northExtension:true,connectorOnly:true}),yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),forward=bbsTerminalWorld(0,1);yard.root.rotation.y=Math.atan2(forward.x-railOrigin.x,forward.z-railOrigin.z);root.add(yard.root);bbsRailVisit={road,yard}}
   bbsRailVisit.road.setOrigin(origin,true,observer);bbsRailVisit.yard.root.position.set(railOrigin.x-origin.x,0,railOrigin.z-origin.z)
  }else if(bbsRailVisit){bbsRailVisit.road.release();bbsRailVisit.yard.release();bbsRailVisit=null}
  const pos=localPose(flight)
  if(charter){
   charter.update({...pos,phase:regionalFlightCanExit(flight)?'arrived':'flying'})
   charter.root.rotation.set(flight.pitch,flight.heading,flight.bank,'YXZ')
  }else{
   Object.assign(privateJet.flight,pos);privateJet.update();privateJet.boarding?.update(!foot&&!boardingTransition,regionalFlightCanExit(flight))
  }
  aircraftRoot.updateWorldMatrix(true,true);destinationBeacon.update(flight,origin,!foot&&!boardingTransition);towerLocator.update(!foot&&!boardingTransition?flight:null,flight.to,origin,850)
 }
 let aircraftRoot=charter?.root??privateJet.rig
 function doorApproach(){
  if(!charter){const [x,z]=privateJet.boarding?.bottom?.(flight)??jetApproach(flight);return {x,z,y:BBI_GAME_AIRFIELD.ground,heading:flight.heading}}
  const c=Math.cos(flight.heading),s=Math.sin(flight.heading)
  return {x:flight.x-4.6*c+4.8*s,z:flight.z+4.6*s+4.8*c,y:BBI_GAME_AIRFIELD.ground,heading:flight.heading}
 }
 function flightGround(x,z,r=.25,previous=null){
  const constraint=bbiPublicInteriorConstraint(x,z,r);if(constraint!==null)return constraint?bbiPublicSurface(x,z,r):null
  const approach=doorApproach(),stairs=privateJet.boarding
  if(!charter&&stairs){
   if(stairs.stairGuard?.(flight,x,z,r,true))return null
   const y=stairs.stairSurface?.(flight,x,z,r,true)
   if(y!==null&&y!==undefined)return y
  }
  const onStand=Math.abs(x-bbiHome.x)<20-r&&Math.abs(z-bbiHome.z)<13-r
  if(onStand&&!(charter?Math.abs(x-flight.x)<1.8+r&&Math.abs(z-flight.z)<2.2+r:jetContains(flight,x,z,r)))return BBI_GAME_AIRFIELD.ground
  const onPath=bbiFlightWalkSurface(x,z,r)
  if(onPath!==null)return onPath
  if(dist({x,z},approach)<1.5-r)return approach.y
  const stationPoint=bbsTerminalLocal(x,z);if(Math.abs(stationPoint.x)<60+r&&stationPoint.z>=-82-r&&stationPoint.z<-31.0)return null
  return cityTransit?.surface(x,z,r,previous)??null
 }
 function startBbiVisit(){
  if(bbiScene)bbiScene.root.visible=false
  if(!cityTransit)cityTransit=createBbsCityTransit(root,{districts:true,legacyStationRoad:false,roadGroundOverride:(x,z,r)=>bbiFlightWalkSurface(x,z,r)??bbiPublicSurface(x,z,r)??bbsPublicRailTerminalSurface(x,z,r)??bbsPublicConnectorGround(x,z,r,true),busRise:bbsNorthBridgeBusRise})
  cityTransit.update(0,origin,foot)
 }
 function requestExit(){
  if(foot||boardingTransition||!regionalFlightCanExit(flight))return false
  const code=regionalFlightAirfield(flight)
  if(code==='PURI'){
   returnGuidance=false;arrival={code,mode:flight.mode,localFlight:odishaToPuri({...flight,route:null})}
   return true
  }
  if(code!=='BBS')return false
  if(charter||privateJet.boarding){
   const points=charter?charterSteps(false):privateSteps(false);boardingTransition={points,elapsed:0,kind:'exit',pose:points[0]};return true
  }
  foot={...doorApproach(),code:'BBS',controlHeading:flight.heading};ticket=false;scanned=false;guide=[];startBbiVisit();render();return true
 }
 function getPosition(){
  if(boardingTransition)return {...localPose(boardingTransition.pose),controlHeading:boardingTransition.pose.heading}
  if(cityTransit?.pose)return {...localPose(cityTransit.pose),controlHeading:cityTransit.pose.heading}
  if(foot)return {...localPose(foot),controlHeading:foot.controlHeading??foot.heading}
  if(charter){const v=point(charter.anchor);return {x:v.x,y:v.y,z:v.z,heading:flight.heading,controlHeading:flight.heading}}
  const v=point(privateJet.anchor);return {x:v.x,y:v.y,z:v.z,heading:flight.heading,controlHeading:flight.heading}
 }
 function boardingPath(){
  const a=doorApproach()
  // Walk outward past the nose, not laterally through its guarded stairs or wings.
  return !charter&&privateJet.boarding?[a,{x:bbiHome.x+15,z:a.z},{x:bbiHome.x+15,z:path[0].z},...path.slice(1)]:[a,...path]
 }
 function publicHallExit(){
  const l=BBI_PUBLIC_LOBBIES.find(l=>l.insidePublic(foot.x,foot.z)||l.walkable(foot.x,foot.z,.25))
  if(!l)return null
  const p=l.local(foot.x,foot.z)
  return l.insidePublic(foot.x,foot.z)?[l.world(0,p.z),l.door,l.path[0]]:[l.path[0]]
 }
 function canLeaveVisit(){return !!foot&&!boardingTransition&&!cityTransit?.riding}
 function atPublicExit(){return !!foot&&BBI_PUBLIC_LOBBIES.some(l=>dist(foot,l.path[0])<5)}
 // Rejoin the already-authored walkway at its nearest actual segment.
 // This supports reversing direction half-way along a long corridor.
 function joinRoute(route,range=3.4){
  let best=null
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((foot.x-a.x)*dx+(foot.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),q={x:a.x+dx*t,z:a.z+dz*t},d=dist(foot,q)
   if(!best||d<best.d)best={d,i,q}
  }
  return best&&best.d<range?[best.q,...route.slice(best.i)]:null
 }
 function exitRoute(){
  if(!canLeaveVisit()||atPublicExit())return null
  const hall=publicHallExit();if(hall)return hall
  const route=boardingPath()
  return dist(foot,doorApproach())<18?route:joinRoute(route)
 }
 function guideToExit(){
  if(!canLeaveVisit())return false
  if(atPublicExit()){guide=[];returnGuidance=false;guideLabel=null;syncWayfinder();return true}
  const route=exitRoute();if(!route)return false
  guide=route;guideLabel='Airport exit / public transport';returnGuidance=false;syncWayfinder();return true
 }
 function guideToTerminal(){
  const route=exitRoute()
  if(!route||dist(route.at(-1),access)>2)return false
  if(!guideToExit())return false
  if(flight.mode==='passenger'&&!scanned&&guide.length)guideLabel=ticket?'Ticket scanner':'Return ticket counter'
  return true
 }
 function canGuideCounter(){
  if(!groundBrowse||!canLeaveVisit())return false
  const l=BBI_PUBLIC_LOBBIES[0]
  return l.insidePublic(foot.x,foot.z)||l.walkable(foot.x,foot.z,.25)||dist(foot,access)<6
 }
 function guideToCounter(){
  if(!canGuideCounter())return false
  const l=BBI_PUBLIC_LOBBIES[0],p=l.local(foot.x,foot.z),q=l.amenities.find(a=>a.type==='counter'),z=q.z-q.d/2-1.2
  if(l.insidePublic(foot.x,foot.z))guide=[l.world(0,p.z),l.world(0,z),l.world(q.x,z)]
  else if(l.walkable(foot.x,foot.z,.25)||dist(foot,access)<6)guide=[access,l.door,l.world(0,z),l.world(q.x,z)]
  else return false
  guideLabel='Ticket / pilot counter';syncWayfinder();return true
 }
 function guideToPlane(){
  if(groundBrowse||!foot||cityTransit?.riding||flight.mode==='passenger'&&!scanned)return false
  const hall=publicHallExit();if(hall&&dist(hall.at(-1),access)>2)return false
  const list=boardingPath().reverse(),joined=hall?[...hall,...list]:joinRoute(list);if(!joined)return false
  returnGuidance=true;guideLabel='Return aircraft';guide=joined;if(!charter&&privateJet.boarding){const [x,z]=privateJet.boarding.threshold(flight);guide.push({x,z})}return true
 }
 function buyTicket(){
  if(!foot||flight.mode!=='passenger'||dist(foot,access)>12||ticket)return false
  ticket=true;returnGuidance=true;syncWayfinder();return true
 }
 function scanTicket(){
  if(!foot||flight.mode!=='passenger'||!ticket||scanned||dist(foot,access)>12)return false
  scanned=true;returnGuidance=true;syncWayfinder();return true
 }
 function charterSteps(reverse){
  const c=Math.cos(flight.heading),s=Math.sin(flight.heading),map=([x,y,z])=>({x:flight.x+c*x+s*z,z:flight.z-s*x+c*z,y:flight.y+y,heading:flight.heading})
  const points=[[.78,1.35,-.24],[0,1.35,-.24],[0,1.35,4.8],[-1.36,1.35,4.8],[-4.6,0,4.8]].map(map)
  return reverse?[...points].reverse():points
 }
 function privateSteps(reverse){
  const b=privateJet.boarding,e=b.entry,c=Math.cos(flight.heading),s=Math.sin(flight.heading),map=([x,y,z])=>({x:flight.x+c*x+s*z,z:flight.z-s*x+c*z,y:flight.y+y,heading:flight.heading})
  const a=privateJet.anchor.position,points=[[a.x,a.y,a.z],[-.36,e.floor,e.z],[e.thresholdX,e.floor,e.z],[e.landingX,e.floor,e.z],[e.startX,0,e.z],[e.startX-.2,0,e.z]].map(map)
  return reverse?points.slice(0,3).reverse():points
 }
 function canSelectAircraft(){return !groundBrowse&&flight.mode==='private'&&!!foot&&!boardingTransition&&!cityTransit?.riding&&!guide.length&&dist(foot,doorApproach())<3&&foot.y<=BBI_GAME_AIRFIELD.ground+.18&&dist(foot,{x:flight.x,z:flight.z})>4}
 function selectAircraft(style){
  if(!canSelectAircraft()||!['executive','sport'].includes(style))return false
  if(style===flight.aircraftStyle)return true
  const previous=privateJet.rig
  // Keep inactive aircraft hidden and owned by the airport for disposal.
  airport.root.add(previous);privateJet.selectStyle(style)
  privateJet.rig.removeFromParent();root.add(privateJet.rig);aircraftRoot=privateJet.rig;flight.aircraftStyle=style;render();return true
 }
 function returnNearPlane(){
  if(!foot)return false
  const b=!charter&&privateJet.boarding
  if(b){const [x,z]=b.threshold(flight);return dist(foot,{x,z})<.55&&foot.y>flight.y+b.entry.floor-.23}
  return dist(foot,doorApproach())<3.5
 }
 function finishBoardReturn(){
  if(!startRegionalReturn(flight))return false
  returnGuidance=false;wayfinder.clear();cityTransit?.release();cityTransit=null;foot=null;guide=[];fleet?.hide();arrival=null;render();return true
 }
 function boardReturn(){
  if(groundBrowse||!foot||boardingTransition||cityTransit?.riding||!returnNearPlane()||flight.mode==='passenger'&&!scanned)return false
  if(charter||privateJet.boarding){const points=[{...foot},...(charter?charterSteps(true):privateSteps(true))];boardingTransition={points,elapsed:0,kind:'board',pose:points[0]};guide=[];return true}
  return finishBoardReturn()
 }
 function stepBoarding(dt){
  const t=boardingTransition;if(!t)return
  let remaining=dt*2.2
  while(remaining>1e-5&&t.points.length>1){
   const next=t.points[1],p=t.pose,d=Math.hypot(next.x-p.x,next.y-p.y,next.z-p.z),n=Math.min(d,remaining),f=d>1e-5?n/d:1
   t.pose={x:p.x+(next.x-p.x)*f,y:p.y+(next.y-p.y)*f,z:p.z+(next.z-p.z)*f,heading:Math.atan2(next.x-p.x,next.z-p.z)}
   remaining-=n
   if(n>=d-1e-6){t.points.shift();t.pose={...next}}
  }
  if(t.points.length>1)return
  const kind=t.kind;boardingTransition=null
  if(kind==='exit'){foot={...doorApproach(),code:'BBS',controlHeading:flight.heading};ticket=false;scanned=false;guide=[];startBbiVisit()}
  else finishBoardReturn()
 }
 function walk(dt,input){
  const manual=Math.abs(input.forward??0)+Math.abs(input.side??0)>.04,heading=(input.controlHeading??foot.controlHeading??foot.heading)+(input.orbit??0)
  let dx=0,dz=0
  if(manual){guide=[];guideLabel=null;const n=Math.max(1,Math.hypot(input.forward??0,input.side??0)),pace=input.running?5:2.8;dx=(Math.sin(heading)*(input.forward??0)+Math.cos(heading)*(input.side??0))*pace*dt/n;dz=(Math.cos(heading)*(input.forward??0)-Math.sin(heading)*(input.side??0))*pace*dt/n}
  else if(guide.length){while(guide.length&&dist(foot,guide[0])<.18)guide.shift();if(guide.length){const p=guide[0],d=dist(foot,p),step=Math.min(d,8*dt);dx=(p.x-foot.x)*step/d;dz=(p.z-foot.z)*step/d}}
  const pieces=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07))
  function move(x,z){if(fleet?.contains(x,z,.25))return false;const h=flightGround(x,z,.25,foot.y);if(h===null||Math.abs(h-foot.y)>.245)return false;foot.x=x;foot.z=z;foot.y=h;return true}
  for(let i=0;i<pieces;i++)if(!move(foot.x+dx/pieces,foot.z+dz/pieces)&&!move(foot.x+dx/pieces,foot.z))move(foot.x,foot.z+dz/pieces)
  if(Math.hypot(dx,dz)>.001)foot.heading=Math.atan2(dx,dz)
 }
 function update(dt,input={}){
  if(released)return null
  dt=clamp(Number(dt)||0,0,.15)
  if(boardingTransition)stepBoarding(dt)
  else if(foot){
   if(!cityTransit?.riding)walk(dt,input)
   if(cityTransit){const p=cityTransit.pose??foot,h=p.heading+(input.orbit??0),n=Math.max(1,Math.hypot(input.forward??0,input.side??0)),x=(Math.sin(h)*(input.forward??0)+Math.cos(h)*(input.side??0))/n,z=(Math.cos(h)*(input.forward??0)-Math.sin(h)*(input.side??0))/n
    cityTransit.update(dt,origin,p,{x,z});const a=cityTransit.takeArrival();if(a){foot.x=a.x;foot.z=a.z;foot.y=a.y;foot.heading=a.heading;foot.controlHeading=a.heading}}
   fleet?.sync(root,cityTransit?.pose??foot,origin)
  }else stepRegionalFlight(flight,dt,input)
  render();syncWayfinder(dt);return getPosition()
 }
 // Upload the previously built destination assets under the existing loader,
 // rather than causing the first visible GPU upload on the approach.
 function warmArrivalScenery(camera,draw){
  if(!bbiScene||flight.to!=='BBS'||foot||boardingTransition)return false
  const oldBbi=bbiScene.root.visible,oldAirfield=airfield.root.visible,oldTerrain=terrain.group.visible,oldAerial=bbiScene.aerialView
  bbiScene.setAerialView(false);bbiScene.setOrigin(origin);bbiScene.root.visible=true;airfield.root.visible=true;terrain.group.visible=false
  try{camera.position.set(bbiHome.x-origin.x-160,180,bbiHome.z-origin.z+260);camera.lookAt(bbiHome.x-origin.x+40,0,bbiHome.z-origin.z-110);draw(camera)}
  finally{bbiScene.setAerialView(oldAerial);bbiScene.root.visible=oldBbi;airfield.root.visible=oldAirfield;terrain.group.visible=oldTerrain}
  return true
 }
 function cameraView(orbit=0,pitch=0,exterior=false){
  const p=getPosition(),h=(foot?(p.controlHeading??p.heading):p.heading)+orbit
  if(foot||boardingTransition){
   const city=cityTransit?.camera(h,pitch)
   if(city&&cityTransit?.riding)return {position:new THREE.Vector3(city.position.x-origin.x,city.position.y,city.position.z-origin.z),target:new THREE.Vector3(city.target.x-origin.x,city.target.y,city.target.z-origin.z)}
   const target=new THREE.Vector3(p.x,p.y+1.1,p.z),d=4.8
   return {position:new THREE.Vector3(target.x-Math.sin(h)*d,target.y+2.5+pitch,target.z-Math.cos(h)*d),target}
  }
  if(!exterior){
   const camera=charter?point(charter.anchor).add(new THREE.Vector3(0,1.15,0)):point(privateJet.camera),look=h,tilt=clamp(pitch,-.75,.75)
   return {position:camera,target:camera.clone().add(new THREE.Vector3(Math.sin(look)*12,Math.sin(tilt)*5,Math.cos(look)*12))}
  }
  const target=aircraftRoot.position.clone().add(new THREE.Vector3(0,2.2,0)),a=h+PI_OVER_THREE,d=44
  return {position:new THREE.Vector3(target.x-Math.sin(a)*d,target.y+12+pitch*14,target.z-Math.cos(a)*d),target}
 }
 function status(){
  const st=regionalFlightStatus(flight),world=cityTransit?.pose??foot??flight,city=foot?cityTransit?.status(world)??null:null
  return {zone:foot?'regionalAirFoot':'regionalFlight',regionalFlight:true,airRole:flight.mode,aircraftStyle:flight.aircraftStyle,airCanSelectAircraft:canSelectAircraft(),airFoot:!!foot||!!boardingTransition,airBoarding:boardingTransition?.kind??null,airAirport:foot?'BBS':st.airport,airFrom:st.from,airTo:st.to,airAutopilot:st.autopilot,airArrivalRunwayId:st.arrivalRunwayId,airCanSelectArrival:!foot&&!boardingTransition&&st.canSelectArrival,
   airStage:st.stage,airSpeed:st.speedKmh,airAltitude:st.altitude,airThrottle:Math.round(flight.throttle*100)/100,airLanded:flight.landed,airDistance:st.distance,airTotal:st.total,airRemaining:st.remaining,airTarget:!foot&&!boardingTransition?gameFlightTarget(flight):null,airNotice:st.notice,airCanExit:!foot&&!boardingTransition&&st.canExit,airCanReturn:!groundBrowse&&!!foot&&!boardingTransition&&!cityTransit?.riding&&returnNearPlane()&&(flight.mode!=='passenger'||scanned),
   airNearTicket:!!foot&&dist(foot,access)<12,airPilotId:groundPurchase&&flight.mode==='private',airVisitor:groundBrowse,airCounter:groundBrowse&&!!foot&&!cityTransit?.riding?bbiDepartureCounterAt(foot)?.label??null:null,airTicket:ticket,airScanned:scanned,airGuiding:guide.length>0,airGuideLabel:guide.length?guideLabel:null,airCanFastTravel:canLeaveVisit(),airAtExit:atPublicExit(),airExitAvailable:!!exitRoute(),airCanGuideCounter:canGuideCounter(),airCanGuideTerminal:canLeaveVisit()&&dist(exitRoute()?.at(-1)??{x:Infinity,z:Infinity},access)<2,airNearPlane:!!foot&&dist(foot,doorApproach())<5,airFleetOffer:foot&&!cityTransit?.riding?fleet?.nearby(foot)?.label??null:null,cityTransit:city,location:{x:world.x,z:world.z,heading:world.heading},airMap:{x:world.x,z:world.z,heading:world.heading}}
 }
 if(groundStart){const sp=groundPurchase?groundDeparture:groundVisitor;foot={...sp,y:BBI_PUBLIC_LOBBIES[0].walkHeight(),code:'BBS',heading:sp.heading??flight.heading,controlHeading:sp.heading??flight.heading};ticket=groundPurchase&&flight.mode==='passenger';scanned=false;startBbiVisit();returnGuidance=true}
 render()
 return {root,flight,privateJet,get aircraftRoot(){return aircraftRoot},selectAircraft,update,getPosition,cameraView,warmArrivalScenery,status,aircraftAudioState:interior=>regionalAircraftAudioFrame(flight,{onFoot:!!foot||!!boardingTransition,interior}),get foot(){return foot},get arrival(){return arrival},get seated(){return !boardingTransition&&(!foot||!!cityTransit?.status(cityTransit.pose??foot)?.seated)},
  wayfindingStatus:()=>wayfinder.status(),sceneryStatus:()=>({terrainTiles:terrain.activeTiles,highwayTiles:roads?.activeTiles?.length??0,railTiles:rail?.activeTiles?.length??0}),fleetOffer:()=>foot&&!cityTransit?.riding?fleet?.nearby(foot)??null:null,stopGuide:()=>{guide=[];guideLabel=null},cityTransitStatus:()=>foot?cityTransit?.status(cityTransit.pose??foot)??null:null,requestExit,boardReturn,guideToExit,canLeaveVisit,guideToTerminal,guideToPlane,guideToCounter,buyTicket,scanTicket,selectArrival(id){return !foot&&!boardingTransition&&selectRegionalArrival(flight,id)},toggleAutopilot(){if(foot||flight.mode!=='private')return false;return flight.autopilot?cancelRegionalAutopilot(flight):engageRegionalAutopilot(flight)},
  cityTransitBuy:(mode,to)=>foot&&cityTransit?.buy(mode,to,foot),cityTransitScan:()=>foot&&cityTransit?.scan(foot),cityTransitBoard:()=>foot&&cityTransit?.board(foot),cityTransitExit:()=>cityTransit?.exit(),cityTransitSeat:()=>cityTransit?.seat(),rideTargets:()=>flight.mode==='private'&&!foot?{grips:privateJet.grips,feet:privateJet.feet}:null,
  release(){if(released)return;released=true;wayfinder.release();destinationBeacon.release();towerLocator.release();fleet?.hide();cityTransit?.release();bbiScene?.release();bbsRailVisit?.road.release();bbsRailVisit?.yard.release();roads?.release();rail?.release();terrain.release();airfield.release();airport.release?.();releaseGeometry(airport.root);releaseGeometry(privateJet.rig);if(charter)releaseGeometry(charter.root);root.removeFromParent();for(const [o,v] of hidden)o.visible=v}
 }
}
const PI_OVER_THREE=Math.PI/3
