import {indexSurfaces} from './groundSurfaceIndex.js'
import {createGameTowerLocator} from './regional/gameAirportTower.js'
import {gameFlightTarget} from './regional/gameFlightDestination.js'
import {puriToOdisha,PURI_MAP_OFFSET} from './odishaMapCoordinates.js'
import {localAircraftAudioFrame} from './aircraftAudio.js'
import {findGroundRoute} from './groundPath.js'
import {airportWaypoint,createAirportWayfinding} from './airportWayfinding.js'
import {pilotGuideVia} from './pilotAccessLayout.js'
import {METRO_COACH_X_SCALE,METRO_CABIN_THRESHOLD,METRO_WALK_PACE,METRO_RUN_PACE} from './metroCabinDimensions.js'
import {islandClearance} from './highwayJunctionLayout.js'
import {templeFrontApproach} from './templeSiteLayout.js'
import {sampleRideTargets,createRideTargetCache} from './rideTargetCache.js'
import {createUpdateGate,equalHudSnapshot} from './performancePolicy.js'
import {railwayYardLocal,railwayYardReserved} from './districtLayout.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z,createRailAccess,buyRailAccess,railTicketPlatform,railGateApproach,railGateNearby,requestRailGate,stepRailAccess,railAccessWalkable,completeRailCrossing,canBoardRailAccess,resetRailAccess} from './intercity/intercityFareAccess.js'
import {createRailBoarding,resetRailBoarding,stepRailBoarding,puriTrainDoors,nearestRailDoor,railDoorNear,nearRailConsist,railDoorPassage,railDoorCrossed,railDoorLocalAvatar,railPlatformGuide} from './intercity/intercityBoarding.js'
import {intercityYardWalkable,intercityYardHeight,intercityYardSurface,intercityWaitingSeats,INTERCITY_PLATFORM_HEIGHT,intercityTicketNearby,nearestIntercityTicket} from './intercity/intercityStationLayout.js'
import {roofBridgeHeight,roofBridgeBarrier,roofBridgeEntry,roofBridgeGroundClearance} from './metroRoofBridge.js'
import {createPassengerJourney} from './metroPassengerJourney.js'
import {puriMetroTicketPlan} from './metroRouteChoice.js'
import {metroGuideWaypoint,makeMetroDirectionalGuide} from './metroDirectionalGuide.js'
import {DUAL_TRACKS,trackDoorAlong,trackDoorLocal} from './metroDualLayout.js'
import {createForwardMetroFleet} from './metroForwardFleet.js'
import {safeCameraDistance,chasePose} from './cameraRig.js'
import {DRIVER_BOARD_POINT,driverBayBoardNearby,driverBayHeight,driverBayBarrier,metroDriverPoint} from './metroDriverBay.js'
import {PASSENGER_CAR_OFFSETS,passengerContains} from './metroPassengerSpace.js'
import {makeTourismGeometry} from './tourismGeometry.js'
import {tourismWalkable} from './tourismLayout.js'
import * as THREE from 'three'
import {METRO_STATIONS,stationPoint,metroBoardPoint,metroLiftApproachPoint,metroLiftPoint,metroStreetPoint,metroPlatformContains,metroLiftCallNearby,metroLiftInterior,metroLiftDoorPassage,metroLiftPastDoor,metroStreetRampHeight,METRO_LIFT_LATERAL,METRO_LIFT_SHAFT_HALF,METRO_LIFT_SHAFT_DEPTH,METRO_STREET_RAMP_END,METRO_STREET_LANDING_END,METRO_STREET_LANDING_HALF_DEPTH,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER,METRO_TRACK_SEPARATION,METRO_BOARD_LATERAL} from './metroLayout.js'
import {makeMetroTransit,stepMetroTransit,requestMetroTrain,buyMetroTicket,useMetroGate as scanMetroGate,boardMetro,leaveMetro,metroCanDrive,metroCanLeave,openMetroDoors,closeMetroDoors,callMetroLift,metroLiftCanEnter,metroLiftEta,enterMetroLift,travelMetroLift,metroLiftCanLeave,leaveMetroLift,metroStatus,metroTrainEta,canSkipMetroStation,skipMetroStation} from './metroTransit.js'
import {makeMetro} from './metroGeometry.js'
import {makeDistrictGeometry} from './districtGeometry.js'
import {makeFuelStationGeometry} from './fuelStationGeometry.js'
import {worldGroundHeight} from './coastalLandscape.js'
import {canWalkRoof} from './roofLayout.js'
import {onRoad} from './roadLayout.js'
import {metroAccessContains} from './metroAccess.js'
import {makeMetroAccessPaths} from './metroAccessGeometry.js'
import {FARE_GATE_Z,FARE_GATE_CENTER,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH,PLATFORM_TICKET_OFFSETS,PLATFORM_WAITING_OFFSETS,fareGateBlocks,fareGatePassable} from './metroFareGate.js'
import {pilotStairSurface,pilotStairGuard,pilotStairBottom,pilotThreshold} from './privateJetBoarding.js'
import {regionalFlightSourceAllowed} from './regional/regionalFlightBridge.js'
import {charterAction,CHECK_IN,GATE,CLAIM,STAIR_BOTTOM,BOARD_POINT,charterSurface,SHUTTLE_PICKUP,SHUTTLE_DROPOFF,shuttleBlocks,PILOT_ID,PILOT_GATE} from './puriPassengerFlight.js'
import {makeAirport} from './airportGeometry.js'
import {AIRPORT_Y,airportReserved,canWalkAirport,airportApproach,airportApproachSurfaceY,airportApproachFoot,airportApproachBarrier} from './airportLayout.js'
import {stepJet,parkJet,cancelJetPark,canExitJet,jetContains,jetAltitude,jetApproach} from './jetFlight.js'

const BOARD_ALIGN_DISTANCE=3.72
const vector=()=>new THREE.Vector3()
const wp=o=>o.getWorldPosition(vector())
const near=(p,q,range=2.2)=>Math.hypot(p.x-(q.x??q[0]),p.z-(q.z??q[1]))<=range
const inside=(x,z,b,r=0)=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r
export function createTransportController({scene,stream,player,avatar,vegetation,notify,stop,walkTo,restoreWalking,onState,onLiftArrival=()=>{},onIntercityBoard=()=>false,onAirportStreetExit=()=>{},coastalObstacles=[],skylineFootprints=[]}){
 const district=makeDistrictGeometry(scene,METRO_STATIONS,{heightAt:worldGroundHeight,vegetation,progressive:!!stream})
 const fuel=makeFuelStationGeometry(scene,{heightAt:worldGroundHeight})
 const airport=makeAirport(scene,{terrainHeight:worldGroundHeight,vegetation,stream}),towerLocator=createGameTowerLocator(scene)
 const surfaces=[...district.coastalSurfaces,...(fuel.coastalSurfaces??fuel.surfaces??[]),...(airport.surfaces??[])]
 const ob=[...coastalObstacles,...district.coastalObstacles,...(fuel.coastalObstacles??fuel.obstacles??[]),...(airport.obstacles??[]),
  ...skylineFootprints.map(p=>[p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2])]
 const surfaceHeight=indexSurfaces(surfaces)
 const ground=(x,z)=>{
  if(airportReserved(x,z))return airport.surfaceY(x,z)
  if(airportApproach(x,z))return airportApproachSurfaceY(x,z,worldGroundHeight)
  return surfaceHeight(x,z,worldGroundHeight(x,z)+(onRoad(x,z,.10)?.085:0))
 }
 // Use the rendered station's exact raised landing height for simulation.
 const metro=makeMetro(scene,{terrainHeight:ground,progressive:!!stream}),state=makeMetroTransit((_x,_z,st)=>metro.stations[st.index].streetHeight)
 // Track 1 remains a working automatic/driveable service, while nine
 // independent public trains run on Track 2. Start after a short tower dwell.
 state.service=false;state.homeStation=0;state.requested=0;state.dwell=0
 const forwardFleet=createForwardMetroFleet(),journeys=[createPassengerJourney(metro.forwardService,forwardFleet),createPassengerJourney(metro.reverseService)];let passengerIndex=1,passenger=journeys[1];let passengerWalkSpeed=0,passengerExitRequested=false,passengerStopSerial=0,lastPassengerStop=-1,announcement=null
 const accessPaths=makeMetroAccessPaths(scene,ground,stream)
 // One local warm cabin light, reused at every station; avoid eight active lights on mobile.
 const liftLamp=new THREE.PointLight(0xffe7c9,8,5,2);liftLamp.name='Shared premium metro lift ambient light';liftLamp.visible=false;scene.add(liftLamp)
 const tourism=makeTourismGeometry(scene,{heightAt:worldGroundHeight,vegetation});ob.push(...tourism.obstacle)
 const jet=airport.jet,flight=jet.flight??jet.state,charter=airport.charterState,shuttle=airport.shuttleState
 let airportJourneyIntent=null
 const airportWayfinding=createAirportWayfinding(scene,(x,z,r)=>walkable(x,z,r),(x,z)=>airport.surfaceY(x,z))
 const syncAirportGuide=(dt=0)=>airportWayfinding.update(airportWaypoint({zone,intent:airportJourneyIntent,charter,shuttle,pilot:airport.pilotAccess,flight,player}),player,dt)
 const metroGuide=makeMetroDirectionalGuide(scene,(x,z,r)=>walkable(x,z,r+.025),()=>s().y)
 const syncMetroGuide=(dt=0)=>{const target=zone==='platform'&&state.ticket&&!driveRequested?metroGuideWaypoint({zone,ticket:state.ticket,station,paid:farePassed&&paidSide(),scanOpen:fareGatePassable(fareAmount)&&state.gate===station,gate:gate(),crossing:stationPoint(s(),station===0?FARE_GATE_CENTER+.50:FARE_GATE_CENTER,FARE_GATE_Z-1.6),boarding:passengerBoardPoint()}):null;metroGuide.update(target,player,dt)}
 let passengerBoom=0,passengerCameraMode='cabin',liftView='third',zone=null,station=0,leavingRoof=false,signature=null,lastNotice=null,trainSignature=null,liftSignatures=Array(METRO_STATIONS.length).fill(''),jetSignature='',interiorView=false,driveRequested=false,lastVisibility=-Infinity,trainCameraHeading=null,trainCameraOrbit=null,trainCameraPitch=null,trainCameraGrade=null,cameraStep=1/60,metroPower=0,metroBraking=false
 // A local visual hint, not a notification or a change to the interlock.
 let blockedThrottle=false,doorHintRemaining=0,doorHintSerial=0
 const railAccess=createRailAccess(),railBoarding=createRailBoarding();let intercityBoardPending=false,boardingRouteIssued=false,lastRailGateKey='',railGuide=[]
 let fareAmount=0,fareTarget=0,fareDirection=null,farePending=null,fareAfterCross=null,fareExit=false,farePassed=false,fareRearm=true
 let liftTransfer=null,pendingLiftEnter=false,liftEtaCache={key:"",eta:null},arrivalCache={key:"",eta:null}
 const s=()=>METRO_STATIONS[station]
 const railwayDistrict=()=>district.districts.find(d=>d.id==='central')
 const railWorld=(x,z)=>{const d=railwayDistrict();return {x:d.x-x,z:d.z-z,y:d.y}}
 const railLocal=()=>({...railwayYardLocal(player.x,player.z),y:player.y-(railwayDistrict()?.y??0)})
 const atRailway=()=>zone==='street'&&s().id==='railway'
 const nearRailTicket=()=>{if(!atRailway())return false;const p=railLocal();return intercityTicketNearby(p.x,p.z,player.y-(railwayDistrict()?.y??0),false)}
 const railDoors=()=>puriTrainDoors(railAccess.ticket?.type)
 const intercityDoor=()=>nearestRailDoor(railDoors(),railLocal())
 const railAuthorized=()=>atRailway()&&canBoardRailAccess(railAccess)
 const railTrainModel=type=>district.intercityYards[0]?.trains.find(t=>t.type===type)?.model
 const railStopped=type=>!!railTrainModel(type) // parked yard stock; moving service has its own isolated scene
 const nearRailTrain=()=>railAuthorized()&&railStopped(railAccess.ticket.type)&&railDoorNear(intercityDoor(),railLocal())
 const nearRailEngine=()=>railAccess.ticket?.type==='private'&&nearRailTrain()
 const nearRailStock=()=>railAuthorized()&&railStopped(railAccess.ticket.type)&&nearRailConsist(railDoors(),railLocal())
 const railwayPassage=(x,z,r)=>railDoorPassage(railBoarding,x,z,r,railAuthorized(),railStopped(railBoarding.door?.type))
 function setParkedDoor(d,amount){
  const model=railTrainModel(d?.type);if(!model||!d)return
  if(d.type==='private')model.setCabDoors?.(amount,d.side)
  else if(model.setPassengerDoor)model.setPassengerDoor(amount,d.side,d.trainZ)
  else model.setDoors(amount,d.side)
 }
 for(const parked of district.intercityYards[0]?.trains??[]){if(!parked.loaded)continue;parked.model.setDoors(0);parked.model.setCabDoors?.(0,-1)}
 function resetRailDoor(){
  setParkedDoor(railBoarding.door,0);resetRailBoarding(railBoarding)
  intercityBoardPending=false;boardingRouteIssued=false;railGuide=[]
 }
 function guideRail(points,message){
  railGuide=points.map(p=>({x:p.x,z:p.z,message}))
  return nextRailGuide()
 }
 function nextRailGuide(){
  const p=railLocal()
  while(railGuide.length&&Math.hypot(p.x-railGuide[0].x,p.z-railGuide[0].z)<.25)railGuide.shift()
  if(!railGuide.length)return true
  const q=railGuide[0],ok=route(railWorld(q.x,q.z),q.message)
  if(!ok)railGuide=[]
  return ok
 }
 function advanceRailGuide(){
  if(!atRailway()||!railGuide.length)return
  const p=railLocal(),q=railGuide[0]
  if(Math.hypot(p.x-q.x,p.z-q.z)<.27){railGuide.shift();nextRailGuide()}
 }
 function stepParkedRailDoor(dt){
  const p=atRailway()?railLocal():null,authorized=railAuthorized(),type=railAccess.ticket?.type
  const previousAmount=railBoarding.amount,previousDoor=railBoarding.door
  const {closed,door,amount}=stepRailBoarding(railBoarding,dt,{doors:railDoors(),point:p,authorized,stopped:railStopped(type)})
  if(closed)setParkedDoor(closed,0)
  if(door&&(previousAmount!==amount||previousDoor!==door))setParkedDoor(door,amount)
  if(!authorized){intercityBoardPending=false;boardingRouteIssued=false;return}
  if(!intercityBoardPending||!door||amount<.999||boardingRouteIssued)return
  if(!nearRailTrain()){intercityBoardPending=false;return}
  if(intercityDoor()?.trainZ!==door.trainZ)return
  if(Math.abs(p.x-door.x)>.16||door.platformSide*(p.z-door.trackZ)>BOARD_ALIGN_DISTANCE){
   if(!railGuide.length)guideRail([door.approach],'Walking to the railway door');return
  }
  boardingRouteIssued=route(railWorld(door.inside.x,door.inside.z),'Walk through the open railway door')
 }
 const nearRailGate=()=>{if(!atRailway())return false;const p=railLocal();return railGateNearby(railAccess,p.x,p.z)}
 function updateRailGateModel(){const key=railAccess.lane+':'+railAccess.amount;if(lastRailGateKey!==key){lastRailGateKey=key;district.intercityYards[0]?.setFareGate(railAccess.lane,railAccess.amount)}}
 function resetRailGate(){resetRailAccess(railAccess);resetRailDoor();updateRailGateModel()}
 function goIntercityTickets(){if(!atRailway())return;if(railAccess.paid){goIntercityGate();return}const p=railLocal(),k=nearestIntercityTicket(p.x,p.z,false);route(railWorld(k.x,k.z),k.kind==='machine'?'Walk to ticket vending machine':'Railway ticket counter');publish()}
 function buyIntercityTicket(type){if(!atRailway())return;if(!nearRailTicket()){goIntercityTickets();return}if(!buyRailAccess(railAccess,type))return;resetRailDoor();tell(type==='platform'?'Platform ticket ready. Scan it at the entry gate.':'Ticket ready. Scan it at the entry gate.');publish()}
 function goIntercityGate(){if(!atRailway())return;if(railAccess.phase==='open'){route(railWorld(railAccess.lane,railAccess.mode==='entry'?RAIL_GATE_INNER_Z:RAIL_GATE_OUTER_Z),'Walk through the open ticket gate');return}const p=railLocal(),a=railGateApproach(railAccess,p.x);if(railAccess.paid)guideRail(railPlatformGuide(p,{approach:a},1),'Railway exit gate');else route(railWorld(a.x,a.z),'Railway ticket scan gate');publish()}
 function scanIntercityTicket(){
  if(!atRailway())return false
  if(!railAccess.ticket&&!railAccess.paid){tell('Buy a train or platform ticket before entering.');return false}
  if(!nearRailGate()){goIntercityGate();return false}
  const p=railLocal();if(!requestRailGate(railAccess,p.x,p.z))return false
  tell(railAccess.paid?'Exit authorized.':'Ticket verified. Gate opening.');publish();return true
 }
 function stepRailGate(dt){
  const opened=stepRailAccess(railAccess,dt);updateRailGateModel()
  if(opened&&atRailway()){railGuide=[];route(railWorld(railAccess.lane,railAccess.mode==='entry'?RAIL_GATE_INNER_Z:RAIL_GATE_OUTER_Z),railAccess.mode==='entry'?'Walk through verified gate':'Exit through ticket gate')}
 }
 function checkRailGateCrossing(){
  if(!atRailway())return
  const p=railLocal(),result=completeRailCrossing(railAccess,p.x,p.z)
  if(result){tell(result==='entry'?'Welcome to the platforms.':'You have left the paid platform area.');publish()}
 }
 function arrivePrivateRailPlatform(){
  if(!atRailway())return false
  resetRailGate();railAccess.ticket={type:'private',destination:'PURI'};railAccess.paid=true
  const cab=puriTrainDoors('private')[0],p=railWorld(cab.approach.x,cab.approach.z)
  if(!walkable(p.x,p.z,.26)){resetRailGate();return false}
  setPosition(p,p.y+INTERCITY_PLATFORM_HEIGHT);restoreWalking(s().heading);publish();return true
 }
 function goIntercityPlatform(){
  if(!atRailway()||!railAccess.ticket)return
  if(!railAccess.paid){goIntercityGate();return}
  intercityBoardPending=false;boardingRouteIssued=false
  if(railAccess.ticket.type==='platform'){guideRail(railPlatformGuide(railLocal(),null,1),'Railway platform 1');return}
  const door=intercityDoor(),platform=railTicketPlatform(railAccess.ticket.type)
  if(!door)return
  guideRail(railPlatformGuide(railLocal(),door,platform),railAccess.ticket.type==='private'?'Walking to the private engine door':'Walking to the railway boarding door · Platform '+platform);publish()
 }
 function completeRailBoard(type){
  if(!railAuthorized()||railAccess.ticket.type!==type||!railStopped(type)||!railDoorCrossed(railBoarding,railLocal(),true,true))return false
  const local=railDoorLocalAvatar(railBoarding,railLocal())
  stop();if(!onIntercityBoard(type,local))return false
  resetRailGate();zone=null;resetFareGate();publish();return true
 }
 function intercityBoard(){
  if(!railAuthorized()){if(railAccess.ticket&&!railAccess.paid)goIntercityGate();return false}
  if(!nearRailTrain()){goIntercityPlatform();return false}
  intercityBoardPending=true;boardingRouteIssued=false
  stepParkedRailDoor(0)
  if(recognizeIntercityDoor())return true
  if(railBoarding.amount<.999)tell('The railway door is opening.');publish();return true
 }
 function recognizeIntercityDoor(){
  if(!railAuthorized()||!railStopped(railAccess.ticket.type)||railAccess.ticket.type==='private'&&!intercityBoardPending)return false
  if(!railDoorCrossed(railBoarding,railLocal(),true,true))return false
  return completeRailBoard(railAccess.ticket.type)
 }

 const gate=()=>metro.stations[station].gate??stationPoint(s(),FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH)
 const passengerTrack=()=>DUAL_TRACKS[passengerIndex]
 const passengerDoorOffsets=()=>PASSENGER_CAR_OFFSETS.map(z=>trackDoorAlong(passengerIndex,z))
 const passengerBoardPoint=()=>passengerTrack().stations.find(v=>v.index===station).boarding
 const board=()=>driveRequested?DRIVER_BOARD_POINT:passengerBoardPoint()
 const ticketMatchesTrack=()=>!!state.ticket&&state.ticket.station===station&&state.ticket.plan?.track===passengerIndex
 const reverseAtPlatform=()=>ticketMatchesTrack()?passenger.snapshot().find(t=>t.station===station&&t.doors>=.999&&t.speed===0):null
 const doorLateral=()=>passengerIndex===1?METRO_TRACK_SEPARATION-METRO_CABIN_THRESHOLD:METRO_CABIN_THRESHOLD
 function nearestPassengerDoor(along){return passengerDoorOffsets().reduce((a,b)=>Math.abs(b-along)<Math.abs(a-along)?b:a)}
 function reverseDoorNear(x,z,r=.25){const {lateral,along}=stationLocal(x,z),nearDoor=Math.abs(along-nearestPassengerDoor(along))<1.04-r,side=passengerIndex===1?lateral>=METRO_PLATFORM_OUTER-.85-r&&lateral<=METRO_TRACK_SEPARATION-1.02:lateral>=1.02&&lateral<=METRO_PLATFORM_EDGE+1.4+r;return side&&nearDoor&&!!reverseAtPlatform()&&farePassed&&paidSide()&&!driveRequested&&state.ticket?.station===station}
 const liftApproach=()=>zone==='street'||zone==='airport'?metro.stations[station].streetExit??metroStreetPoint(s()):metroLiftApproachPoint(s())
 const landingFloor=()=>zone==='platform'?'platform':'street'
 const ticketPoints=()=>zone==='platform'?metro.stations[station].platformTickets:[]
 const nearestTicket=()=>ticketPoints().slice().sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0]
 const nearTicket=()=>{const p=nearestTicket();return !!p&&near(player,p,2.3)}
 function stationLocal(x,z){
  const st=s(),dx=x-st.x,dz=z-st.z,h=st.heading
  return {lateral:(dx*Math.cos(h)-dz*Math.sin(h))*st.side,along:dx*Math.sin(h)+dz*Math.cos(h)}
 }
 function liftAndVendingBlocked(x,z,r){
  const {lateral:l,along:a}=stationLocal(x,z)
  if(zone==='platform')return PLATFORM_TICKET_OFFSETS.some(z=>Math.abs(l-(METRO_PLATFORM_OUTER-.44))<.265+r&&Math.abs(a-z)<.32+r)||PLATFORM_WAITING_OFFSETS.some(z=>Math.abs(l-(METRO_PLATFORM_OUTER-1.08))<.42+r&&Math.abs(a-z)<1.32+r)
  if(!['street','airport'].includes(zone))return false
  // Visitors never walk through the shaft, fixed glass walls or kiosks.
  if(Math.abs(l-METRO_LIFT_LATERAL)<METRO_LIFT_SHAFT_HALF+r&&Math.abs(a-20)<METRO_LIFT_SHAFT_DEPTH+r)return true
  if(l>METRO_LIFT_LATERAL+1.15*1.42-r&&l<10.395+r&&Math.abs(Math.abs(a-20)-2.45)<.025+r)return true
  return false
 }
 function resetFareGate(){
  metro.stations[station]?.setFareGate(0);fareAmount=0;fareTarget=0;fareDirection=null;farePending=null;fareAfterCross=null;fareExit=false;farePassed=false;fareRearm=true
 }
 function openFareGate(direction,end=null,label=''){
  fareDirection=direction;fareTarget=1
  if(end)farePending={end,label}
 }
 function paidSide(){return stationLocal(player.x,player.z).along<FARE_GATE_Z-.75}
 function fareAuthorized(){return state.gate===station||(station===0&&driveRequested)||fareExit||farePassed}
 function fareBlocked(x,z,r){
  const {lateral,along}=stationLocal(x,z)
  if(lateral<METRO_PLATFORM_EDGE-r||lateral>METRO_PLATFORM_OUTER+r)return false
  // A player arriving from the lift/teleport cannot bypass the paid
  // boundary via the tower rooftop, the side partitions, or a fast sprint.
  if(station===0&&(roofBridgeHeight(x,z)??0)>.08)return false
  if(along<FARE_GATE_Z-.30&&!fareAuthorized())return true
  if(station===0&&along<-.15&&along>=-8-r&&lateral>METRO_PLATFORM_OUTER-r)return true
  return fareGateBlocks(lateral,along,r,fareAmount)
 }
 function stepFareGate(dt){
  if(zone!=='platform')return
  const {along,lateral}=stationLocal(player.x,player.z)
  const nearby=Math.abs(along-FARE_GATE_Z)<2.5&&Math.abs(lateral-FARE_GATE_CENTER)<2.4
  if(!nearby)fareRearm=true
  if(!fareDirection&&fareRearm&&nearby&&fareAuthorized())openFareGate(along<FARE_GATE_Z?'exit':'entry')
  fareAmount=THREE.MathUtils.clamp(fareAmount+Math.sign(fareTarget-fareAmount)*Math.min(Math.abs(fareTarget-fareAmount),dt*1.8),0,1)
  metro.stations[station].setFareGate(fareAmount)
  if(farePending&&fareGatePassable(fareAmount)){
   const pending=farePending;farePending=null;fareAfterCross=pending
   // Route across the scanner lane first. A single A* plan across the
   // narrow moving gate to the far platform sometimes failed at the tower.
   const crossing=stationPoint(s(),station===0?FARE_GATE_CENTER+.50:FARE_GATE_CENTER,FARE_GATE_Z+(fareDirection==='exit'?1.6:-1.6))
   route(crossing,'Walk through the open ticket gate')
  }
  if(fareDirection==='entry'&&along<FARE_GATE_Z-.9){farePassed=true;fareTarget=0;fareDirection=null;fareRearm=false;const pending=fareAfterCross;fareAfterCross=null;if(pending)route(pending.end,pending.label)}
  if(fareDirection==='exit'&&along>FARE_GATE_Z+.9){fareExit=false;farePassed=false;fareTarget=0;fareDirection=null;fareRearm=false;const pending=fareAfterCross;fareAfterCross=null;if(pending)route(pending.end,pending.label)}
 }
 function inStreetLanding(x,z,r=0){
  const st=s(),dx=x-st.x,dz=z-st.z,h=st.heading,lateral=(dx*Math.cos(h)-dz*Math.sin(h))*st.side,along=dx*Math.sin(h)+dz*Math.cos(h)
  return lateral>=METRO_LIFT_LATERAL+1.15*1.42+r&&lateral<=METRO_STREET_RAMP_END-r&&Math.abs(along-20)<=METRO_STREET_LANDING_HALF_DEPTH-r
 }

 const nearLift=()=>['platform','street','airport'].includes(zone)&&metroLiftCallNearby(s(),player.x,player.z,landingFloor())
 function liftETA(floor){
  const l=state.lifts[station],key=[station,floor,l.phase,l.target,l.requested,Math.floor(state.elapsed*4)].join(':')
  if(liftEtaCache.key!==key)liftEtaCache={key,eta:metroLiftEta(state,station,floor)}
  return liftEtaCache.eta
 }

 function arrivalEta(){
  if(zone!=='platform'||state.gate!==station&&!driveRequested)return null
  if(!driveRequested){const a=passenger.next(station);return a?Math.ceil(a.eta):null}
  const key=[station,state.phase,state.station,Math.floor(state.elapsed)].join(':')
  if(arrivalCache.key!==key)arrivalCache={key,eta:metroTrainEta(state,station)}
  return arrivalCache.eta
 }
 function tell(m){notify(m)}
 function route(p,label,via=[]){const ok=walkTo([p.x??p[0],p.z??p[1]],label,via);if(!ok)tell('Walk toward '+label.toLowerCase()+'.');return ok}
 function setPosition(p,y=p.y){player.set(p.x??p[0],y,p.z??p[1])}
 const hudGate=createUpdateGate(100),stationChoices=METRO_STATIONS.map(({id,name})=>({id,name}))
 const availableMetroTracks=()=>[!forwardFleet.reserved,true]
 const quoteMetro=(index,alternate=false)=>puriMetroTicketPlan(station,index,{available:availableMetroTracks(),alternate})
 function selectPassengerPlan(plan){passengerIndex=plan.track;passenger=journeys[passengerIndex];return plan}
 function publish(force=true){
  if(force){syncAirportGuide();syncMetroGuide()}
  // When outside a transport zone, internal fleet counters are not HUD data.
  if(!force&&signature?.zone===null&&!zone)return
  if(!hudGate.due(state.elapsed*1000,force))return
  const status=metroStatus(state),st=s(),floor=state.lifts[station],rTrain=passenger.train,role=passenger.ride?'passenger':state.role,nearGate=zone==='platform'&&near(player,gate(),3.0),nearBoard=zone==='platform'&&(driveRequested?near(player,board(),2.25):Math.abs(stationLocal(player.x,player.z).along-nearestPassengerDoor(stationLocal(player.x,player.z).along))<2.25&&Math.abs(stationLocal(player.x,player.z).lateral-(passengerIndex===1?6.8:2.24))<2.25)
  const atLift=nearLift(),desiredFloor=zone==='lift'?floor.target:landingFloor(),eta=(atLift||zone==='lift')?liftETA(desiredFloor):null
  const localAir=zone==='jet'?flight:zone==='airportPassenger'?charter:null,airMap=localAir?puriToOdisha({x:localAir.x,z:localAir.z,y:localAir.y,heading:localAir.heading}):null,airTarget=airMap?gameFlightTarget({...airMap,stage:localAir.stage,to:'PURI',mode:zone==='jet'?'private':'passenger'}):null
  const data={zone,airMap,airTarget,location:zone?{x:Math.round(player.x/4)*4,z:Math.round(player.z/4)*4,heading:zone==='train'?(passenger.position()?.heading??metroDriverPoint(state.distance).heading):zone==='jet'?flight.heading:avatar.root.rotation.y}:undefined,stationId:st.id,stationName:zone==='jet'?(flight.aircraftStyle==='sport'?'Asteria Sport Jet':'Executive Jet'):st.name,role,stations:zone==='platform'?stationChoices.map((q,i)=>({...q,quote:quoteMetro(i),alternateQuote:forwardFleet.reserved?quoteMetro(i,true):null})):stationChoices,
   metroPower:zone==='train'&&role==='driver'?metroPower:undefined,metroBraking:zone==='train'&&role==='driver'?metroBraking:undefined,
   speed:zone==='jet'?Math.round(Math.abs(flight.speed)*3.6):rTrain?Math.round(rTrain.speed*3.6):status.speedKmh,altitude:zone==='jet'?Math.round(jetAltitude(flight)):0,stage:zone==='jet'?flight.stage:rTrain?rTrain.phase:status.phase,
   parking:zone==='jet'&&flight.parking,jetThrottle:zone==='jet'?Math.round(flight.throttle*100)/100:undefined,jetLanded:zone==='jet'?flight.landed:undefined,interiorView,passengerCameraMode,nearGate,nearTicket:nearTicket(),hasTicket:state.ticket?.station===station,ticketDestination:state.ticket?.destination==null?null:METRO_STATIONS[state.ticket.destination].id,ticketPlan:state.ticket?.plan?{...state.ticket.plan,available:availableMetroTracks()[state.ticket.plan.track]}:null,gateOpen:state.gate===station,fareGateOpen:fareGatePassable(fareAmount),fareGateMoving:Math.abs(fareAmount-fareTarget)>.001,arrivalEta:arrivalEta(),arrivalTrack:driveRequested?'Bay':passengerIndex+1,arrivalDirection:driveRequested?'Private driver train':METRO_STATIONS[(station+(passengerIndex===0?1:-1)+METRO_STATIONS.length)%METRO_STATIONS.length].name,trackArrivals:zone==='platform'?[0,1].map(i=>({track:i+1,eta:journeys[i].next(station)?Math.ceil(journeys[i].next(station).eta):null,available:availableMetroTracks()[i],direction:METRO_STATIONS[(station+(i===0?1:-1)+METRO_STATIONS.length)%METRO_STATIONS.length].name})):null,
   doorsOpen:rTrain?rTrain.doors>=.999:zone==='platform'&&!driveRequested?!!reverseAtPlatform():status.doors>=.999,doorHint:zone==='train'&&role==='driver'&&doorHintRemaining>0?doorHintSerial:0,doorHintText:state.phase==='stationStop'?'Please open the doors':'Please close the doors',canBoard:farePassed&&paidSide()&&nearBoard&&!!reverseAtPlatform()&&!driveRequested&&state.ticket?.station===station,canDrive:zone==='platform'&&driverBayBoardNearby(player)&&metroCanDrive(state,station),driveTrainReady:metroCanDrive(state,0),mergeWaiting:forwardFleet.waiting,
   driveAvailable:zone==='platform'&&station===0&&role==='none',driveRequested,canSkip:zone==='train'&&canSkipMetroStation(state),skipTarget:state.target,
   canDoor:role==='driver'&&((['ready','stationStop'].includes(status.phase)&&state.doors<.001)||(status.phase==='dwelling'&&status.doorWaitSeconds===0)),doorWaitSeconds:status.doorWaitSeconds,stopName:rTrain&&rTrain.station>=0?METRO_STATIONS[rTrain.station].name:status.station?.name,stopDistance:Math.ceil(status.remaining),nextName:rTrain?METRO_STATIONS[passenger.ride.destination].name:status.target?.name,nextMetroId:rTrain?METRO_STATIONS[passenger.ride.destination].id:status.target?.id,passengerWalking:!!passenger.ride,passengerSeated:!!passenger.ride?.seat,passengerSeat:passenger.nearbySeat()?.id??null,passengerExitRequested,atTicketDestination:!!(passenger.ride&&rTrain?.station===passenger.ride.destination),
   canExit:zone==='jet'?canExitJet(flight):passenger.ride?!!(rTrain.station>=0&&rTrain.doors>=.999):metroCanLeave(state),
   liftView,nearLift:atLift,liftCanEnter:atLift&&metroLiftCanEnter(state,station,desiredFloor),liftEta:eta,liftCalling:atLift&&eta!==null&&eta>0,liftTransfer:zone==='lift'&&Boolean(liftTransfer),
   liftFloor:floor.floor,liftTarget:floor.target,liftMoving:floor.phase!=='open'||Boolean(liftTransfer),canExitLift:!liftTransfer&&metroLiftCanLeave(state,station),
   shuttle:zone==='airport'||zone==='airportShuttle'?{phase:shuttle.phase,nearPickup:near(player,SHUTTLE_PICKUP,2),available:charter.scanned&&charter.phase==='waiting'}:null,charter:zone==='airport'||zone==='airportPassenger'?{ticket:charter.ticket,scanned:charter.scanned,phase:charter.phase,nearTicket:near(player,CHECK_IN,2),nearGate:near(player,GATE,2),nearBoard:near(player,BOARD_POINT,.75)&&player.y>AIRPORT_Y+1.1,nearClaim:near(player,CLAIM,2),speed:Math.round(charter.speed*3.6),altitude:Math.round(charter.y-AIRPORT_Y)}:null,aircraftStyle:flight.aircraftStyle??'executive',pilot:zone==='airport'?{...airport.pilotAccess,canSelect:airport.pilotAccess.verified&&near(player,PILOT_GATE,3)&&canExitJet(flight)&&Math.hypot(flight.x+850,flight.z+535)<5,nearId:near(player,PILOT_ID,2),nearGate:near(player,PILOT_GATE,2)}:null,nearJet:zone==='airport'&&airport.pilotAccess.verified&&near(player,pilotThreshold(flight),.48)&&player.y>flight.y+1.35,intercityStation:atRailway(),intercityNearTicket:nearRailTicket(),intercityTicket:railAccess.ticket?.type??null,intercityNearTrain:nearRailTrain(),intercityNearEngine:nearRailEngine(),intercityNearConsist:nearRailStock(),intercityDoorOpening:!!railBoarding.door&&railBoarding.amount<.999,intercityGatePaid:railAccess.paid,intercityNearGate:nearRailGate(),intercityGateMoving:['opening','closing'].includes(railAccess.phase),intercityGateOpen:railAccess.phase==='open',intercityPlatform:railTicketPlatform(railAccess.ticket?.type)}
  if(!equalHudSnapshot(data,signature)){signature=data;onState(data)}
 }
 // Fast travel is a deliberate on-foot action; never abandon an occupied
 // train, aircraft, or moving lift, and never spawn inside a wall.
 function clearZone(){
  if(mounted())return false
  airportJourneyIntent=null;airportWayfinding.clear()
  resetFareGate();driveRequested=false;pendingLiftEnter=false;leavingRoof=false;zone=null;resetRailGate();state.ticket=null;state.gate=null;publish();return true
 }
 function teleportTo(id){
  if(mounted())return false
  let nextStation=-1,nextZone='street',point=null
  if(id.startsWith('station:')){
   nextStation=METRO_STATIONS.findIndex(v=>v.id===id.slice(8));nextZone='platform'
   if(nextStation>=0)point=metro.stations[nextStation].gate
  }else if(id==='airport'){
   nextStation=METRO_STATIONS.findIndex(v=>v.id==='airport');nextZone='airport'
   point=metro.stations[nextStation].streetExit
  }else if(id.startsWith('landmark:')){
   const d=district.districts.find(v=>v.id===id.slice(9))
   if(d){nextStation=METRO_STATIONS.findIndex(v=>v.id===d.station);point=d.entrance}
  }
  if(!point||nextStation<0)return false
  const oldZone=zone,oldStation=station
  resetFareGate();resetRailGate();zone=nextZone;station=nextStation
  let safe=walkable(point.x,point.z,.34)?point:null
  for(let r=.7;!safe&&r<=10;r+=.7)for(let i=0;i<16;i++){
   const p={x:point.x+r*Math.cos(i*Math.PI/8),z:point.z+r*Math.sin(i*Math.PI/8)}
   if(walkable(p.x,p.z,.34)){safe=p;break}
  }
  if(!safe){zone=oldZone;station=oldStation;tell('This destination has no open visiting point.');return false}
  stop();driveRequested=false;pendingLiftEnter=false;leavingRoof=false;state.ticket=null;state.gate=null
  setPosition(safe,nextZone==='platform'?s().y:ground(safe.x,safe.z));lastVisibility=-Infinity;restoreWalking(s().heading);publish();return true
 }
 function goMetro(){
  stop();resetFareGate();zone='platform';station=0;leavingRoof=false;driveRequested=false
  route(gate(),'Walking to the rooftop metro');publish()
 }
 function recognizeTowerRoof(isRoof){
  if(!zone&&isRoof&&roofBridgeEntry(player.x,player.z)){station=0;zone='platform';publish()}
 }
 function recognizeStreetLift(isOutdoors){
  if(zone){if(zone==='airport'&&nearLift())publish();return false}
  if(!isOutdoors)return false
  const railwayLocal=railwayYardLocal(player.x,player.z);if(railwayYardReserved(player.x,player.z,0)||(Math.abs(railwayLocal.x)<61&&railwayLocal.z>=-32&&railwayLocal.z<=43)){station=METRO_STATIONS.findIndex(v=>v.id==='railway');zone='street';publish();return true}
  if(airportReserved(player.x,player.z)&&airport.canWalk(player.x,player.z)){station=METRO_STATIONS.findIndex(v=>v.id==='airport');zone='airport';publish();return true}
  const st=METRO_STATIONS.find(st=>metroLiftCallNearby(st,player.x,player.z,'street')&&Math.abs(player.y-ground(player.x,player.z))<1.2)
  if(!st)return false
  station=st.index;zone=st.id==='airport'?'airport':'street';driveRequested=false;pendingLiftEnter=false;publish();return true
 }
 function metroBackToRoof(){
  if(zone!=='platform'||station!==0)return
  driveRequested=false;leavingRoof=true;route({x:-24,z:16},'Walking back to the rooftop terrace')
 }
 function goTicketMachine(){
  if(zone!=='platform')return
  driveRequested=false;pendingLiftEnter=false;const point=nearestTicket();if(point){if(paidSide()&&fareAuthorized())openFareGate('exit',point,'Ticket vending machine');else route(point,'Ticket vending machine')}publish()
 }
 function metroTicket(destination,alternate=false){
  driveRequested=false
  if(zone!=='platform')return
  if(!nearTicket()){goTicketMachine();return}
  const index=METRO_STATIONS.findIndex(st=>st.id===destination)
  if(index<0||index===station){tell('Select your destination at the ticket machine.');return}
  if(state.ticket?.station===station&&state.ticket.destination===index){publish();return}
  const plan=quoteMetro(index,alternate===true)
  if(!plan){tell('No available alternate metro service.');return}
  if(buyMetroTicket(state,station,index)){
   state.ticket.plan=selectPassengerPlan(plan)
   tell(plan.available?'Ticket ready for Track '+plan.trackNumber+' toward '+plan.nextName+'. Scan at the entry gate.':'Track '+plan.trackNumber+' is reserved temporarily. Your short-route ticket will wait for normal service.')
  }
  publish()
 }
 function metroGate(){
  driveRequested=false;pendingLiftEnter=false
  if(zone!=='platform'||!near(player,gate(),3)){route(gate(),'Ticket gates');return}
  if(scanMetroGate(state,station)){openFareGate('entry',board(),'Track '+(passengerIndex+1)+' boarding point');tell('Gate accepted. Follow Track '+(passengerIndex+1)+' for your arriving train.')}else tell('Buy a valid ticket before entering.');publish()
 }
 function goStationBoarding(){
  pendingLiftEnter=false
  if(zone!=='platform')return
  if(driveRequested){requestMetroTrain(state,0);route(DRIVER_BOARD_POINT,'Driver bay boarding point');publish();return}
  if(state.gate===station){if(paidSide())route(board(),'Platform boarding point');else openFareGate('entry',board(),'Platform boarding point')}
  else route(gate(),'Ticket gates')
  publish()
 }
 function requestMetroDrive(){
  if(zone!=='platform'||station!==0||state.role!=='none')return
  if(driverBayBoardNearby(player)&&metroCanDrive(state,0)){metroBoard(null,true);return}
  if(driveRequested){driveRequested=false;state.requested=0;if(state.station===0)state.service=false;farePending=null;fareAfterCross=null;stop();publish();return}
  driveRequested=true;requestMetroTrain(state,0)
  // The driver train waits in its own bay. The grade-separated bridge
  // reaches the bay without passing through an active railway track.
  if(!driverBayBoardNearby(player))route(DRIVER_BOARD_POINT,'Walking to the private driver bay')
  else tell('The driver train is returning to Saffix Tower.')
  publish()
 }
 function metroBoard(dest,driver=false){
  if(zone!=='platform')return
  if(!driver){if(!farePassed||!paidSide()||!ticketMatchesTrack()){tell('Scan your ticket first.');return}if(dest&&METRO_STATIONS[state.ticket.destination]?.id!==dest){tell('Board using your selected ticket destination.');return}if(!reverseAtPlatform()){tell('Wait for Track '+(passengerIndex+1)+' to arrive.');return}const along=nearestPassengerDoor(stationLocal(player.x,player.z).along),threshold=stationPoint(s(),doorLateral(),along);route(threshold,'Walk through the open train door');return}
  if(!driverBayBoardNearby(player)){route(DRIVER_BOARD_POINT,'Private driver bay');return}
  const index=driver?-1:state.ticket?.destination
  if(!driver&&(!Number.isInteger(index)||index===station)){tell('Choose a destination at the ticket machine.');return}
  if(!driver&&dest&&METRO_STATIONS[index]?.id!==dest){tell('Board using your selected ticket destination.');return}
  if(!boardMetro(state,station,{driver,quickDriver:driver,destination:index<0?null:index})){tell(driver?'Driving is available only at Saffix Tower Central.':'Get and scan a ticket, then wait for open train doors.');return}
  resetFareGate();driveRequested=false;stop();zone='train';leavingRoof=false;interiorView=driver;resetTrainCamera();blockedThrottle=false;doorHintRemaining=0
  metro.update(state)
  const a=driver?metro.train.driverAnchor:metro.train.passengerAnchor
  player.copy(wp(a));avatar.root.quaternion.copy(a.getWorldQuaternion(new THREE.Quaternion()))
  tell(driver?'Ready to drive. Press accelerate.':'On board. The metro stops at your selected station.');publish()
 }
 function beginPassengerBoard(){
  const t=reverseAtPlatform();if(!t||!state.ticket||driveRequested||!farePassed||!paidSide())return false
  const local=stationLocal(player.x,player.z),along=nearestPassengerDoor(local.along)
  if((passengerIndex===1?local.lateral<METRO_PLATFORM_OUTER+.08:local.lateral>METRO_PLATFORM_EDGE-.08)||Math.abs(local.along-along)>.75)return false
  if(!passenger.board(station,state.ticket.destination,t.id,{x:1.20*METRO_COACH_X_SCALE,z:trackDoorLocal(passengerIndex,along)},{ticketScanned:true,ticketPlan:state.ticket.plan}))return false
  passengerExitRequested=false;lastPassengerStop=t.station;state.ticket=null;state.gate=null;resetFareGate();stop();zone='train';interiorView=true;passengerCameraMode='cabin';leavingRoof=false;resetTrainCamera()
  const p=passenger.position();setPosition(p,p.y);restoreWalking(p.heading);publish();return true
 }
 function passengerSeatAction(){const seat=passenger.nearbySeat();if(passenger.ride&&(passenger.ride.seat||seat)){passenger.toggleSeat(seat?.id);const p=passenger.position();setPosition(p,p.y);publish()}}
 function movePassengerWalk(f,side,dt,orbit,running=false){
  if(!passenger.ride)return
  if(passengerExitRequested){
   const t=passenger.train;if(t.station<0||t.doors<.999){passengerExitRequested=false;publish();return}
   if(passenger.ride.seat)passenger.toggleSeat()
   const p=passenger.ride.local,door=PASSENGER_CAR_OFFSETS.reduce((a,b)=>Math.abs(a-p.z)<Math.abs(b-p.z)?a:b),rate=2.8*dt
   if(Math.abs(p.x)>.17&&Math.abs(p.z-door)>.22)passenger.walk(-Math.sign(p.x)*Math.min(Math.abs(p.x),rate),0)
   else if(Math.abs(p.z-door)>.10)passenger.walk(0,Math.sign(door-p.z)*Math.min(Math.abs(door-p.z),rate))
   else passenger.walk(Math.min(METRO_CABIN_THRESHOLD+.02-p.x,rate),0)
   const v=passenger.position();setPosition(v,v.y);passengerWalkSpeed=2.8
   if(passenger.canExit()&&passenger.ride.local.x>=METRO_CABIN_THRESHOLD-.06)metroExit();return
  }
  const old={...passenger.ride.local};const pace=running?METRO_RUN_PACE:METRO_WALK_PACE,n=Math.max(1,Math.hypot(f,side))
  passenger.walk((Math.sin(orbit)*f+Math.cos(orbit)*side)*pace*dt/n,(Math.cos(orbit)*f-Math.sin(orbit)*side)*pace*dt/n)
  const p=passenger.position();setPosition(p,p.y);passengerWalkSpeed=dt>0?Math.hypot(passenger.ride.local.x-old.x,passenger.ride.local.z-old.z)/dt:0
  if(passenger.canExit()&&passenger.ride.local.x>=METRO_CABIN_THRESHOLD-.06)metroExit()
 }
 function metroSkip(target){
  if(zone!=='train'||!skipMetroStation(state,target))return false
  tell('Station skipped. Next: '+METRO_STATIONS[state.target].name);publish();return true
 }
 function metroDoors(){
  if(zone!=='train'||state.role!=='driver')return
  if(state.doors>.99){if(closeMetroDoors(state,{start:true}))doorHintRemaining=0}else if(openMetroDoors(state))doorHintRemaining=0
  publish()
 }
 function metroExit(){
  if(passenger.ride){const at=passenger.train;if(at.station<0||at.doors<.999){tell('Wait for the next station stop.');return}const arrived=passenger.exit();if(!arrived){passengerExitRequested=true;if(passenger.ride.seat)passenger.toggleSeat();tell('Walking to the open door.');publish();return}station=arrived.station;passengerExitRequested=false;zone='platform';resetFareGate();fareExit=true;farePassed=true;interiorView=false;resetTrainCamera();stop();const p=stationPoint(s(),passengerIndex===1?METRO_TRACK_SEPARATION-METRO_BOARD_LATERAL:METRO_BOARD_LATERAL,trackDoorAlong(passengerIndex,arrived.local.z));setPosition(p,s().y);if(station!==arrived.destination){const continued=puriMetroTicketPlan(station,arrived.destination,{lockedTrack:arrived.ticketPlan?.track??passengerIndex,available:availableMetroTracks()});state.ticket={station,destination:arrived.destination,plan:continued?selectPassengerPlan({...continued,fare:arrived.ticketPlan?.fare??continued.fare}):null};state.gate=station;tell('Ticket still valid. You can take the next train.')}else{state.ticket=null;state.gate=null;tell('Destination reached.')}restoreWalking(s().heading);publish();return}
  if(zone!=='train'||!metroCanLeave(state)){tell('Wait for the train to stop and the doors to open.');return}
  const at=state.station;leaveMetro(state,at);resetFareGate();station=at;zone='platform';fareExit=true;farePassed=true;interiorView=false;resetTrainCamera();blockedThrottle=false;doorHintRemaining=0
  stop();setPosition(at===0?DRIVER_BOARD_POINT:metroBoardPoint(s()),s().y);restoreWalking(s().heading);publish()
 }
 function goStationLift(){
  driveRequested=false;pendingLiftEnter=false
  if(!['platform','street','airport'].includes(zone))return
  if(!near(player,liftApproach(),.45)){if(zone==='platform'&&paidSide())openFareGate('exit',liftApproach(),'Station lift');else route(liftApproach(),'Station lift')}
  publish()
 }
 function metroCallLift(){
  if(!nearLift())return
  driveRequested=false;callMetroLift(state,station,landingFloor());publish()
 }
 function beginLiftEntry(){
  if(!near(player,liftApproach(),.55)||Math.abs(stationLocal(player.x,player.z).along-20)>.23||!metroLiftCanEnter(state,station,landingFloor()))return false
  if(!enterMetroLift(state,station,landingFloor()))return false
  pendingLiftEnter=false;stop();zone='lift';liftView='third'
  const p=metroLiftPoint(s()),y=state.lifts[station].y
  liftTransfer={from:player.clone(),to:new THREE.Vector3(p.x,y,p.z),elapsed:0,duration:.85,exit:false}
  publish();return true
 }
 function metroEnterLift(){
  driveRequested=false
  if(!nearLift())return
  const floor=landingFloor()
  if(!metroLiftCanEnter(state,station,floor)){metroCallLift();return}
  if(beginLiftEntry())return
  pendingLiftEnter=route(liftApproach(),'Entering lift');if(pendingLiftEnter)beginLiftEntry();publish()
 }
 function metroTravelLift(to){if(zone==='lift'&&!liftTransfer&&travelMetroLift(state,station,to)){stop()}publish()}
 function metroLeaveLift(){
  if(zone!=='lift'||liftTransfer||!metroLiftCanLeave(state,station))return
  const f=state.lifts[station].floor,p=f==='platform'?metroLiftApproachPoint(s()):metroStreetPoint(s())
  stop();liftTransfer={from:player.clone(),to:new THREE.Vector3(p.x,f==='platform'?s().y:state.lifts[station].streetY,p.z),elapsed:0,duration:.85,exit:true}
  publish()
 }
 function stepLiftTransfer(dt){
  if(!liftTransfer)return false
  const t=liftTransfer;t.elapsed=Math.min(t.duration,t.elapsed+dt)
  const u=t.elapsed/t.duration,e=u*u*(3-2*u);player.copy(t.from).lerp(t.to,e)
  if(u>=1){
   liftTransfer=null
   if(t.exit){const f=state.lifts[station].floor;leaveMetroLift(state,station);zone=f==='platform'?'platform':s().id==='airport'?'airport':'street';restoreWalking(s().heading)}
  }
  return true
 }
 function goTemple(){
  if(zone!=='street'||s().id!=='heritage')return
  const landmark=district.districts.find(d=>d.id==='temple');if(landmark)route(landmark.entrance,'Walking to Jagannath Temple')
 }
 function airportShuttleAction(){
 if(zone==='airportShuttle'){if(shuttle.phase!=='arrived')return;zone='airport';stop();setPosition(SHUTTLE_DROPOFF,ground(...SHUTTLE_DROPOFF));restoreWalking(Math.PI);shuttle.phase='delivered';publish();return}
 if(zone!=='airport'||!charter.scanned||charter.phase!=='waiting'||shuttle.phase!=='waiting')return
 if(!near(player,SHUTTLE_PICKUP,2)){route(SHUTTLE_PICKUP,'Airport transfer shuttle');return}
 // Private pilot must be parked clear of this controlled apron crossing.
 if(!canExitJet(flight)||Math.hypot(flight.x+850,flight.z+535)>5){tell('Shuttle is waiting for the airfield to clear.');return}
 stop();shuttle.phase='driving';shuttle.elapsed=0;zone='airportShuttle';player.copy(wp(airport.shuttle.anchor));publish()
 }
 function airportPassengerAction(){
  if(zone==='airportPassenger'){if(charterAction(charter,'exit',player.x,player.z)){zone='airport';stop();setPosition(BOARD_POINT,airport.surfaceY(...BOARD_POINT));restoreWalking(Math.PI);publish()}return}
  if(zone!=='airport')return
  const action=charter.phase==='claim'?'claim':!charter.ticket?'ticket':!charter.scanned?'scan':'board'
  const point=action==='claim'?CLAIM:action==='ticket'?CHECK_IN:action==='scan'?GATE:BOARD_POINT
  if(action==='board'&&(!near(player,point,.75)||player.y<AIRPORT_Y+1.1)){route(near(player,STAIR_BOTTOM,2)?BOARD_POINT:STAIR_BOTTOM,'Aircraft boarding stairs');publish();return}
  if(charterAction(charter,action,player.x,player.z)){airportJourneyIntent=action==='claim'?null:'passenger';if(action==='claim'&&shuttle.phase==='delivered'){shuttle.phase='returning';shuttle.elapsed=0}if(action==='board'){stop();zone='airportPassenger';interiorView=true;player.copy(wp(airport.charter.anchor))}publish()}else route(point,'Airport '+action)
 }
 function goAirportJet(){
  if(zone!=='airport')return
  if(!airport.pilotAccess.card){if(near(player,PILOT_ID,2)){airport.pilotAccess.card=true;airportJourneyIntent='pilot';publish()}else route(PILOT_ID,'Pilot ID counter');return}
  if(!airport.pilotAccess.verified){if(near(player,PILOT_GATE,2)){airport.pilotAccess.verified=true;airportJourneyIntent='pilot';airport.update(0);publish()}else route(PILOT_GATE,'Private pilot access gate',pilotGuideVia(player,false,flight));return}
  airportJourneyIntent='pilot';const onStair=near(player,pilotStairBottom(flight),2.2)||pilotStairSurface(flight,player.x,player.z)!==null
  route(onStair?pilotThreshold(flight):pilotStairBottom(flight),'Private jet boarding stair',onStair?[]:pilotGuideVia(player,true,flight));publish()
 }
 function selectAirportAircraft(style){
  if(zone!=='airport'||!airport.pilotAccess.verified||!near(player,PILOT_GATE,3)||!canExitJet(flight)||Math.hypot(flight.x+850,flight.z+535)>=5||!['sport','executive'].includes(style))return false
  jet.selectStyle(style);airport.update(0);publish();return true
 }
 function mountJet(){
  if(zone!=='airport'||!airport.pilotAccess.verified||!near(player,pilotThreshold(flight),.48)||player.y<flight.y+1.35||!canExitJet(flight)){tell('Walk to the parked private jet.');return false}
  stop();airportJourneyIntent=null;zone='jet';interiorView=true;airport.update(0,0,true);player.copy(wp(jet.anchor));publish();return true
 }
 function exitJet(){
  if(zone!=='jet'||!canExitJet(flight)){tell('Land and park before leaving the jet.');return}
  const p=pilotThreshold(flight);zone='airport';interiorView=false;stop();airport.update(0);setPosition(p,ground(p[0],p[1]));restoreWalking(flight.heading);publish()
 }
 function regionalFlightSource(mode){
  const allowed=regionalFlightSourceAllowed(mode,{zone,pilotVerified:airport.pilotAccess.verified,passengerTicket:charter.ticket,passengerScanned:charter.scanned,passengerWaiting:charter.phase==='waiting',nearBoard:near(player,BOARD_POINT,.75)&&player.y>AIRPORT_Y+1.1})
  if(!allowed)return null
  return mode==='private'?{...flight}:{x:charter.x,y:charter.y,z:charter.z,heading:charter.heading,speed:0,landed:true}
 }
 function departRegionalFlight(mode){
  if(mode==='passenger'){charter.phase='regional';zone='airportPassenger'}
  stop();return true
 }
 function arriveRegionalFlight(arrival){
  if(arrival?.code!=='PURI'||!arrival.localFlight)return false
  const a=arrival.localFlight
  if(arrival.mode==='passenger'){
   airportJourneyIntent='passenger'
   // The regional passenger route ends at the original charter stand.
   // Restore the open boarding stair and luggage-claim workflow.
   Object.assign(charter,{x:a.x,y:a.y,z:a.z,heading:a.heading,speed:0,elapsed:126,phase:'claim',ticket:true,scanned:true})
   zone='airport';interiorView=false;airport.update(0);setPosition(BOARD_POINT,airport.surfaceY(...BOARD_POINT));restoreWalking(Math.PI)
  }else{
   const {x,y,z,heading,gear,wheelSpin}=a
   jet.selectStyle(a.aircraftStyle);Object.assign(flight,{x,y,z,heading,gear,wheelSpin,speed:0,verticalSpeed:0,throttle:0,bank:0,pitch:0,landed:true,parking:false,parked:true,stage:'parked',notice:'Parked at Puri'})
   zone='airport';interiorView=false;airport.update(0);const p=jet.boarding?.threshold?.(flight)??jetApproach(flight);setPosition(p,jet.boarding?flight.y+jet.boarding.entry.floor:ground(p[0],p[1]));restoreWalking(flight.heading)
  }
  publish();return true
 }
 function leaveRegionalFlightAtCity(){zone=null;interiorView=false;publish();return true}
 function parkJetAction(){if(zone!=='jet')return;if(flight.parking)cancelJetPark(flight);else parkJet(flight);publish()}
 const mounted=()=>['train','jet','lift','airportPassenger','airportShuttle'].includes(zone)
 function walkable(x,z,r=.25){
  if(zone==='street'&&s().id==='railway'&&railwayYardReserved(x,z,r)){const p=railwayYardLocal(x,z);if(!railAccessWalkable(railAccess,p.x,p.z,r))return false;return railwayPassage(p.x,p.z,r)||intercityYardWalkable(p.x,p.z,r,false)}
  const lift=state.lifts[station]
  if(zone==='lift'){
   if(liftTransfer)return false
   return metroLiftInterior(s(),x,z,r)||(metroLiftCanLeave(state,station)&&metroLiftDoorPassage(s(),x,z,lift.floor,r))
  }
  if(['platform','street','airport'].includes(zone)&&metroLiftCanEnter(state,station,landingFloor())&&
   (metroLiftInterior(s(),x,z,r)||metroLiftDoorPassage(s(),x,z,landingFloor(),r)))return true
  if(zone==='platform'&&reverseDoorNear(x,z,r))return true
  if(zone==='platform'&&station===0&&driverBayHeight(x,z)!==null)return !driverBayBarrier(x,z,r)
  if(liftAndVendingBlocked(x,z,r))return false
  if(zone==='platform'){
   if(fareBlocked(x,z,r))return false
   // The rooftop connector is grade-separated above the outside track.
   // Its balustrades and continuous ramp form the only cross-track passage.
   if(station===0){
    if(farePassed&&player.y-s().y<.30&&metroPlatformContains(s(),x,z,r,false)&&roofBridgeGroundClearance(x,z,r))return true
    if(roofBridgeBarrier(x,z,r))return false
    const one=(a,b)=>roofBridgeHeight(a,b)!==null||driverBayHeight(a,b)!==null||canWalkRoof(a,b,0)||metroPlatformContains(s(),a,b,0,false)
    if(!one(x,z))return false
    for(let i=0;i<12;i++){const q=i*Math.PI/6;if(!one(x+Math.cos(q)*r,z+Math.sin(q)*r))return false}
    return true
   }
   return metroPlatformContains(s(),x,z,r,false)
  }
  if(['street','airport'].includes(zone)&&inStreetLanding(x,z,r)&&!metro.groundContains(x,z,r))return true
  if(zone==='airport')return !airportApproachBarrier(x,z,r)&&(airportApproachFoot(x,z,r)||canWalkAirport(x,z,airport.obstacles??[],r))&&(!jetContains(flight,x,z,r)||(airport.pilotAccess.verified&&pilotStairSurface(flight,x,z,r)!==null))&&!pilotStairGuard(flight,x,z,r)&&(airport.pilotAccess.verified||pilotStairSurface(flight,x,z)===null)&&!airport.charterBlocks(x,z,r)&&!shuttleBlocks(shuttle,x,z,r)&&!airport.pilotGateBlocks(x,z,r)
  if(zone==='street'){
   const p=metroStreetPoint(s()),d=district.districts.find(d=>d.station===s().id)
   const allowed=Math.hypot(x-p.x,z-p.z)<210||(d&&Math.abs(x-d.x)<d.w/2+20&&Math.abs(z-d.z)<d.d/2+20)
   return Boolean(allowed&&!metro.groundContains(x,z,r)&&!ob.some(b=>inside(x,z,b,r)))
  }
  return false
 }
 // Physical sweeping requires support at the avatar's current level. The
 // planar route planner remains useful for reaching the real stairs.
 function walkableRailMovement(x,z,r=.25){
  if(!atRailway())return walkable(x,z,r)
  const districtY=railwayDistrict()?.y??0,previous=player.y-districtY
  const inYard=railwayYardReserved(x,z,r)
  if(!inYard)return previous<=INTERCITY_PLATFORM_HEIGHT+.25&&walkable(x,z,r)
  const p=railwayYardLocal(x,z)
  if(!railAccessWalkable(railAccess,p.x,p.z,r))return false
  if(intercityYardSurface(p.x,p.z,previous,r,false)!==null)return true
  if(Math.abs(previous-INTERCITY_PLATFORM_HEIGHT)<.26&&railwayPassage(p.x,p.z,r))return true
  return false
 }
 // Direct same-level links are valid (including the low underpass), but
 // a global planar route must use the staircase to cross the tracks.
 function metroPlatformGroundRoute(end,step=.65){
  const start=[player.x,player.z]
  // The motion loop sweeps every few centimetres. Plan at least as finely
  // and preserve a small extra margin around lift shaft/fare-gate corners.
  const conservative=(x,z)=>walkable(x,z,.275)
  return findGroundRoute(start,end,conservative,Math.min(.65,step),.07)
 }
 function railwayGroundRoute(end,step=1.2){
  const start=[player.x,player.z],n=Math.max(1,Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/.20))
  let clear=true
  for(let i=1;i<=n;i++){const t=i/n;if(!walkableRailMovement(start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t)){clear=false;break}}
  return clear?[end]:findGroundRoute(start,end,walkable,step)
 }
 function outdoorWalkable(x,z,r=.25){
  if(airportApproach(x,z,r)||airportReserved(x,z))return !airportApproachBarrier(x,z,r)&&(airportApproachFoot(x,z,r)||airport.canWalk(x,z,r)||x>=-725-r&&airportApproach(x,z,r))&&(!jetContains(flight,x,z,r)||(airport.pilotAccess.verified&&pilotStairSurface(flight,x,z,r)!==null))&&!pilotStairGuard(flight,x,z,r)&&(airport.pilotAccess.verified||pilotStairSurface(flight,x,z)===null)&&!airport.charterBlocks(x,z,r)&&!shuttleBlocks(shuttle,x,z,r)&&!airport.pilotGateBlocks(x,z,r)
  if(railwayYardReserved(x,z,r)){const p=railwayYardLocal(x,z);return railAccessWalkable(railAccess,p.x,p.z,r)&&intercityYardWalkable(p.x,p.z,r,false)}
  // Walk from the new road-side temple drop-off into the real precinct.
  const temple=district.districts.find(d=>d.id==='temple')
  const inTemple=temple&&Math.abs(x-temple.x)<temple.w/2+2&&Math.abs(z-temple.z)<temple.d/2+2
  const inDistrict=district.districts.some(d=>Math.abs(x-d.x)<d.w/2+2&&Math.abs(z-d.z)<d.d/2+2)
  const approach=templeFrontApproach(x,z,r)
  return Boolean((inTemple||inDistrict||approach||tourismWalkable(x,z,r)||metroAccessContains(x,z,-r))&&!metro.groundContains(x,z,r)&&!ob.some(b=>inside(x,z,b,r)))
 }
 function onFootHeight(x,z){
  if(zone==='street'&&s().id==='railway'&&railwayYardReserved(x,z,0)){const p=railwayYardLocal(x,z),base=district.districts.find(d=>d.id==='central')?.y??ground(x,z),h=intercityYardSurface(p.x,p.z,player.y-base,0,false)??intercityYardHeight(p.x,p.z);if(h!==null)return base+h;if(railwayPassage(p.x,p.z,0))return base+INTERCITY_PLATFORM_HEIGHT;return Math.max(base,ground(x,z))}
  if(zone==='lift')return state.lifts[station].y
  if(zone==='platform'){if(station===0&&farePassed&&player.y-s().y<.30&&metroPlatformContains(s(),x,z,0,false)&&roofBridgeGroundClearance(x,z,.25))return s().y;return s().y+(station===0?(driverBayHeight(x,z)??roofBridgeHeight(x,z)??0):0)}
  if(['street','airport'].includes(zone)&&metroLiftCanEnter(state,station,'street')&&
   (metroLiftInterior(s(),x,z,0)||metroLiftDoorPassage(s(),x,z,'street',0)))return state.lifts[station].streetY
  if(inStreetLanding(x,z)){const {lateral,along}=stationLocal(x,z),h=metro.stations[station].streetHeight
   if(lateral<=METRO_STREET_LANDING_END)return h
   return Math.max(ground(x,z),metroStreetRampHeight(s(),lateral,along,h,ground))
  }
  return ground(x,z)
 }
 function afterWalk(){
  syncAirportGuide();syncMetroGuide()
  if(zone==='airport'&&player.x>-725.5&&Math.abs(player.z+520)<2.4){zone=null;onAirportStreetExit({x:player.x,z:player.z,y:ground(player.x,player.z)});publish();return false}
  checkRailGateCrossing();advanceRailGuide();if(recognizeIntercityDoor())return false
  if(zone==='platform'&&beginPassengerBoard())return false
  // The visible door opening is the interaction. Approaching a closed
  // cabin offers Call lift; entering an open cabin requires no button.
  const lift=state.lifts[station]
  if(['platform','street','airport'].includes(zone)&&metroLiftInterior(s(),player.x,player.z,.25)&&metroLiftCanEnter(state,station,landingFloor())){
   if(enterMetroLift(state,station,landingFloor())){pendingLiftEnter=false;stop();zone='lift';liftView='third';player.y=lift.y;publish()}
  }else if(zone==='lift'&&!liftTransfer&&metroLiftCanLeave(state,station)&&metroLiftPastDoor(s(),player.x,player.z,lift.floor)){
   const at=lift.floor
   if(leaveMetroLift(state,station)){zone=at==='platform'?'platform':s().id==='airport'?'airport':'street';player.y=onFootHeight(player.x,player.z);publish()}
  }
  if(leavingRoof&&zone==='platform'&&station===0&&player.x>-26.3&&player.y<=s().y+.12){resetFareGate();leavingRoof=false;zone=null;publish();return true}
 }
 function step(dt,input,time){
  // Actual driver input, not an inferred speed or cosmetic percentage.
  const drivingMetro=zone==='train'&&state.role==='driver'&&!passenger.ride
  metroBraking=drivingMetro&&Number(input.brake??0)>.01
  metroPower=drivingMetro&&!metroBraking?Math.round(Math.min(1,Math.max(0,Number(input.throttle??0)))*100)/100:0
  syncAirportGuide(dt);syncMetroGuide(dt)
  cameraStep=Math.min(.10,Math.max(0,dt))
  stepFareGate(dt);stepRailGate(dt);stepParkedRailDoor(dt)
  // Trigger once per attempted acceleration (keyboard or mobile hold).
  // Holding throttle cannot spam or extend the brief hint indefinitely.
  doorHintRemaining=Math.max(0,doorHintRemaining-dt)
  const waitingForDoors=zone==='train'&&state.role==='driver'&&(state.phase==='dwelling'||state.phase==='opening'||state.phase==='stationStop')
  const blocked=waitingForDoors&&Number(input.throttle??input.accelerate??0)>.05
  const newDoorHint=blocked&&!blockedThrottle
  if(newDoorHint){doorHintRemaining=1.8;doorHintSerial++}
  blockedThrottle=blocked
  if(!waitingForDoors)doorHintRemaining=0
  const previousLiftPhase=state.lifts[station].phase,previousTrainPhase=state.phase,previousZone=zone
  const driveInput=forwardFleet.driverInput(state,zone==='train'&&!passenger.ride?input:{},dt,state.elapsed);stepMetroTransit(state,dt,driveInput);const forwardSnapshot=forwardFleet.update(dt,state.elapsed,state)
  for(const j of journeys)j.update(state.elapsed);if(passenger.ride){const at=passenger.train.station;if(at>=0&&at!==lastPassengerStop){lastPassengerStop=at;passengerStopSerial++}else if(at<0)lastPassengerStop=-1}const serviceTrain=passenger.ride?.id??(zone==='platform'&&!driveRequested&&ticketMatchesTrack()?passenger.next(station)?.trainId:null);metro.updateFleet(state.elapsed,serviceTrain,player,forwardSnapshot,zone==='train'&&interiorView);if(forwardFleet.reserved&&state.station>=0)metro.stations[state.station].setScreen(state.doors)
  const arriving=passenger.ride?passenger.train:zone==='platform'?(passengerIndex===0?metro.forwardSnapshot:metro.reverseSnapshot).find(v=>v.station===station):null
  if(arriving?.station>=0){
   const id=Number(arriving.id.split('-').at(-1))-1,cycle=Math.floor(((passengerIndex===0?forwardFleet.serviceTime:state.elapsed)+id*(passengerIndex===0?metro.forwardService:metro.reverseService).headway)/(passengerIndex===0?metro.forwardService:metro.reverseService).lap),eventId=arriving.id+':'+arriving.station+':'+cycle
   announcement={eventId,stationId:METRO_STATIONS[arriving.station].id,audible:true}
  }else if((zone==='train'&&!passenger.ride||zone==='platform'&&state.station===station)&&state.station>=0&&state.speed<.025&&state.phase!=='ready'){
   announcement={eventId:'manual:'+state.stationStops+':'+state.station,stationId:METRO_STATIONS[state.station].id,audible:true}
  }else if(zone!=='train'&&(zone!=='platform'||announcement?.stationId!==s().id))announcement=null

  if(previousLiftPhase==='opening'&&state.lifts[station].phase==='open'&&(nearLift()||zone==='lift'))onLiftArrival()
  const trainKey=[state.distance,state.station,state.doors,state.doorSide,state.speed,state.acceleration,state.phase,state.target,state.quickDriver]
  if(!equalHudSnapshot(trainKey,trainSignature)){metro.update(state);trainSignature=trainKey}
  for(const l of state.lifts){
   const key=l.y+':'+l.doors
   if(liftSignatures[l.station]!==key){metro.setLift(l.station,(l.y-l.streetY)/Math.max(.01,l.platformY-l.streetY),l.doors);liftSignatures[l.station]=key}
  }
  const liftP=metroLiftPoint(s()),liftY=state.lifts[station].y
  liftLamp.position.set(liftP.x,liftY+2.76,liftP.z)
  liftLamp.visible=zone==='lift'||(['platform','street','airport'].includes(zone)&&Math.hypot(player.x-liftP.x,player.z-liftP.z)<8&&Math.abs(player.y-liftY)<4)
  if(zone==='jet'||flight.parking)stepJet(flight,input.throttle-input.brake,input.steer,input.vertical,dt,zone==='jet'||flight.parking,input.handbrake)
  const jetKey=[flight.x,flight.y,flight.z,flight.heading,flight.speed,flight.gear,flight.bank,flight.pitch].join(':')
  if(jetKey!==jetSignature||zone==='jet'||zone==='airportPassenger'||zone==='airportShuttle'||shuttle.phase==='returning'){airport.update(time,dt,zone==='jet');jetSignature=jetKey}
  const localAir=zone==='jet'?flight:zone==='airportPassenger'?charter:null;towerLocator.update(localAir?puriToOdisha({x:localAir.x,z:localAir.z,y:localAir.y}):null,'PURI',PURI_MAP_OFFSET,850)
  if(passenger.ride){const p=passenger.position();setPosition(p,p.y);avatar.root.rotation.y=p.avatarHeading??p.heading}
  else if(zone==='train'){
   const driver=state.role==='driver',a=driver?metro.train.driverAnchor:metro.train.passengerAnchor
   player.copy(wp(a));a.getWorldQuaternion(avatar.root.quaternion)
  }else if(zone==='airportShuttle'){player.copy(wp(airport.shuttle.anchor));avatar.root.rotation.y=shuttle.heading}
  else if(zone==='airportPassenger'){player.copy(wp(airport.charter.anchor));avatar.root.rotation.y=charter.heading}
  else if(zone==='jet'){player.copy(wp(jet.anchor));jet.body.getWorldQuaternion(avatar.root.quaternion)}
  else if(zone==='lift'&&!stepLiftTransfer(dt))player.y=state.lifts[station].y
  if(pendingLiftEnter&&(Math.abs(input.throttle??0)+Math.abs(input.brake??0)+Math.abs(input.steer??0)>.1||!nearLift()))pendingLiftEnter=false
  if(pendingLiftEnter&&nearLift())beginLiftEntry()
  if(driveRequested&&zone==='platform'&&station===0&&driverBayBoardNearby(player)&&metroCanDrive(state,0))metroBoard(null,true)
  if(flight.notice&&flight.notice!==lastNotice&&zone==='jet')tell(flight.notice);lastNotice=flight.notice
  publish(newDoorHint||previousZone!==zone||previousTrainPhase!==state.phase||previousLiftPhase!==state.lifts[station].phase)
 }
 const targetCache=createRideTargetCache()
 function rideTargets(){
  const p=zone==='train'&&state.role==='driver'?metro.train:zone==='jet'?jet:null
  if(!p)return null
  return sampleRideTargets(p.driverGrips??p.grips,p.driverFeet??p.feet,targetCache)
 }
 function resetTrainCamera(){trainCameraHeading=trainCameraOrbit=trainCameraPitch=trainCameraGrade=null;passengerBoom=0}
 function toggleCamera(){if(zone==='airportPassenger'){interiorView=!interiorView;publish();return}if(passenger.ride){passengerCameraMode=passengerCameraMode==='cabin'?'exterior':passengerCameraMode==='exterior'?'first':'cabin';interiorView=passengerCameraMode!=='exterior';resetTrainCamera();publish();return}if(zone==='lift'){liftView=liftView==='third'?'first':'third';publish();return}if(zone==='train'||zone==='jet'){interiorView=!interiorView;resetTrainCamera();publish()}}
 function cameraPose(orbit,pitch){
  if(zone==='airportShuttle'){const h=shuttle.heading+orbit,t=new THREE.Vector3(shuttle.x,AIRPORT_Y+1.5,shuttle.z);return {position:[t.x-Math.sin(h)*10,t.y+4,t.z-Math.cos(h)*10],target:t.toArray()}}
  if(zone==='airportPassenger'){const h=charter.heading+orbit,t=new THREE.Vector3(charter.x,charter.y+2,charter.z);if(interiorView){const o=player.clone().add(new THREE.Vector3(0,1.04,0));return {position:o.toArray(),target:o.clone().add(new THREE.Vector3(Math.sin(h),0,Math.cos(h)).multiplyScalar(5)).toArray(),hideAvatar:true,fov:74}}return {position:[t.x-Math.sin(h)*24,t.y+8,t.z-Math.cos(h)*24],target:t.toArray()}}
  if(passenger.ride){
   const p=passenger.position(),t=passenger.train;if(!p||!t)return null
   const heading=p.heading+orbit,tilt=THREE.MathUtils.clamp(-pitch,-.9,.8),origin=player.clone().add(new THREE.Vector3(0,passenger.ride.seat?1.13:1.56,0))
   if(passengerCameraMode==='cabin'&&!passenger.ride.seat){
    const l=passenger.ride.local;let d=0
    for(let n=.18;n<=2.85;n+=.12){if(!passengerContains(l.x-Math.sin(orbit)*n,l.z-Math.cos(orbit)*n,.09))break;d=n}
    passengerBoom=Math.min(d,passengerBoom+(d-passengerBoom)*(1-Math.exp(-cameraStep*14)))
    if(passengerBoom>.60){const q=passenger.localWorld(l.x-Math.sin(orbit)*passengerBoom,l.z-Math.cos(orbit)*passengerBoom),target=player.clone().add(new THREE.Vector3(0,1.30,0));return {position:[q.x,q.y+1.72+THREE.MathUtils.clamp(pitch,-.85,.7)*.45,q.z],target:target.toArray(),hideAvatar:false,fov:84}}
   }
   if(interiorView)return {position:origin.toArray(),target:origin.clone().add(new THREE.Vector3(Math.sin(heading)*Math.cos(tilt),Math.sin(tilt),Math.cos(heading)*Math.cos(tilt)).multiplyScalar(6)).toArray(),hideAvatar:true,fov:78}
   const q=passengerTrack().point(t.distance),target=new THREE.Vector3(q.x,q.y+2,q.z);return {position:[target.x+Math.sin(heading+Math.PI)*22,target.y+7.5,target.z+Math.cos(heading+Math.PI)*22],target:target.toArray()}
  }
  if(zone==='lift'){
   const heading=s().heading+orbit,tilt=THREE.MathUtils.clamp(-pitch,-1.22,1.22),back=heading+Math.PI
   // Third-person view uses the actual cabin footprint so the camera never
   // enters steel panels. Switch to eye-level for a panoramic look around.
   if(liftView==='third'&&!liftTransfer){
    const distance=safeCameraDistance(player.x,player.z,back,2.15,(x,z,r)=>metroLiftInterior(s(),x,z,r))
    if(distance>.44){const p=chasePose(player,back,THREE.MathUtils.clamp(pitch,-.65,.5),distance,2.15,true)
     p.position[1]=Math.min(player.y+2.76,p.position[1]);return {...p,hideAvatar:false,fov:82}}
   }
   const origin=player.clone().add(new THREE.Vector3(0,1.56,0))
   const target=origin.clone().add(new THREE.Vector3(Math.sin(heading)*Math.cos(tilt),Math.sin(tilt),Math.cos(heading)*Math.cos(tilt)).multiplyScalar(6))
   return {position:origin.toArray(),target:target.toArray(),hideAvatar:true,fov:78}
  }
  if(zone!=='train'&&zone!=='jet')return null
  const pos=zone==='train'?metroDriverPoint(state.distance):flight
  // The camera remains inside the actual cab (so it cannot lag through a
  // windshield), but all angular components use frame-rate independent
  // damping. Shortest-angle interpolation crosses the route seam cleanly.
  let cameraHeading=pos.heading,viewOrbit=orbit,viewPitch=pitch,grade=0
  if(zone==='train'){
   const track=interiorView?metroDriverPoint(state.distance+metro.train.cars[state.role==='driver'?2:1].offset):pos
   const targetOrbit=Math.atan2(Math.sin(orbit),Math.cos(orbit))
   const targetPitch=interiorView?THREE.MathUtils.clamp(pitch,-.90,.75):pitch
   const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
   const follow=(current,target,rate)=>current===null?target:current+angleDelta(current,target)*(1-Math.exp(-cameraStep*rate))
   trainCameraHeading=follow(trainCameraHeading,track.heading,interiorView?10:7.5)
   // Bound the bearing lag to the windshield even on tighter bends.
   const lag=angleDelta(track.heading,trainCameraHeading)
   trainCameraHeading=track.heading+THREE.MathUtils.clamp(lag,-.18,.18)
   trainCameraOrbit=follow(trainCameraOrbit,targetOrbit,11)
   trainCameraPitch=follow(trainCameraPitch,targetPitch,10)
   trainCameraGrade=follow(trainCameraGrade,track.pitch??0,8)
   cameraHeading=trainCameraHeading;viewOrbit=trainCameraOrbit;viewPitch=trainCameraPitch;grade=trainCameraGrade
  }
  if(zone==='jet'&&interiorView&&jet.cockpitPose)return jet.cockpitPose(viewOrbit,viewPitch)
  if(interiorView){
   const h=cameraHeading+(zone==='train'?viewOrbit:THREE.MathUtils.clamp(viewOrbit,-1.15,1.15)),origin=zone==='jet'?wp(jet.camera):state.role==='driver'?wp(metro.train.cockpitCamera):player.clone().add(new THREE.Vector3(0,1.55,0))
   const a=THREE.MathUtils.clamp(-viewPitch-(zone==='train'&&state.role==='driver'?.24:0)+grade,zone==='train'?-.90:-.40,zone==='train'?.70:.44),target=origin.clone().add(new THREE.Vector3(Math.sin(h)*Math.cos(a),Math.sin(a),Math.cos(h)*Math.cos(a)).multiplyScalar(13))
   return {position:origin.toArray(),target:target.toArray(),hideAvatar:true,fov:zone==='train'&&state.role==='driver'?78:undefined}
  }
  const heading=cameraHeading+Math.PI+viewOrbit,d=zone==='train'?24:19,h=zone==='train'?7.5:5.8
  const target=zone==='train'?new THREE.Vector3(pos.x,pos.y+2.0,pos.z):new THREE.Vector3(flight.x,flight.y+1.6,flight.z)
  return {position:[target.x+Math.sin(heading)*d,target.y+Math.max(2.4,h+viewPitch*d*.9),target.z+Math.cos(heading)*d],target:target.toArray()}
 }
 // Static scenery is culled at the group/tile level as well as ordinary
 // frustum culling. The rooftop and active carriage / aircraft stay visible.
 let exteriorVisible=true,lastCabinVisibility=null
 function setExteriorVisible(value){
  if(value===exteriorVisible)return;exteriorVisible=value;lastVisibility=-Infinity
  for(const g of [metro.root,district.districtRoot,fuel.root,airport.root,tourism.root,accessPaths])if(g)g.visible=value
 }
 function updateVisibility(camera,time,quality='auto'){
  if(!exteriorVisible)return
  const inside=zone==='train'&&interiorView
  if(inside===lastCabinVisibility&&time-lastVisibility<250)return;lastVisibility=time;lastCabinVisibility=inside
  const range=inside?180:atRailway()?340:quality==='low'?520:850
  for(const st of metro.stations){
   const p=st.group.position
   st.group.visible=(!inside&&zone&&st.station.index===station)||Math.hypot(p.x-camera.x,p.z-camera.z)<range
  }
  for(const o of metro.track.layer.children){
   const p=o.boundingSphere?.center
   if(p)o.visible=Math.hypot(p.x-camera.x,p.z-camera.z)<range+100
  }
  for(const d of district.districts){const visible=Math.hypot(d.x-camera.x,d.z-camera.z)<range+100;for(const o of district.districtRoot.children){if(o.userData.districtId===d.id)o.visible=visible}}
  // Parked rail stock is detailed only when close enough to view. The
  // complete static station remains visible from the city/metro.
  const railDistrict=railwayDistrict()
  if(railDistrict)for(const yard of district.intercityYards)for(const train of yard.trains){
   const distance=Math.hypot(railDistrict.x-camera.x,railDistrict.z-train.z-camera.z)
   // Prepare each platform before the original 175-unit visibility boundary.
   if(train.loaded||atRailway()||distance<230+train.track*30)
    train.model.root.visible=atRailway()||distance<175
  }
  fuel.root.visible=Math.hypot(fuel.root.position.x+47.5-camera.x,fuel.root.position.z-248-camera.z)<range
  const trainPos=metro.train.root.position
  metro.train.root.visible=zone==='train'&&!passenger.ride||Math.hypot(trainPos.x-camera.x,trainPos.z-camera.z)<(inside?110:360)
  airport.root.visible=zone==='airport'||zone==='jet'||zone==='airportPassenger'||zone==='airportShuttle'||airportReserved(camera.x,camera.z,range+100)
  if(airport.root.visible)airport.updateCampusVisibility(camera,zone==='jet'||zone==='airportPassenger'?1230:range)
 }
 function interact(){
  if(atRailway()&&nearRailGate()&&railAccess.phase==='closed'){scanIntercityTicket();return true}
  if(atRailway()&&nearRailTrain()){intercityBoard();return true}
  if(passenger.ride){if(passenger.nearbySeat()){passengerSeatAction();return true}metroExit();return true}
  if(zone==='train'){metroExit();return true}
  if(zone==='jet'){exitJet();return true}
  if(zone==='airportPassenger'){airportPassengerAction();return true}
  if(zone==='airportShuttle'){airportShuttleAction();return true}
  if(zone==='lift'){metroLeaveLift();return true}
  if(['platform','street','airport'].includes(zone)&&nearTicket()&&state.ticket?.station!==station){metroTicket();return true}
  if(zone==='platform'&&station===0&&driverBayBoardNearby(player)&&metroCanDrive(state,0)){metroBoard(null,true);return true}
  if(zone==='platform'&&near(player,gate(),2.8)){if(!state.ticket)metroTicket();else metroGate();return true}
  if(nearLift()){metroEnterLift();return true}
  if(zone==='airport'&&near(player,pilotThreshold(flight),.48)){mountJet();return true}
  if(zone==='airport'&&(near(player,PILOT_ID,2)||near(player,PILOT_GATE,2))){goAirportJet();return true}
  if(zone==='airport'&&[CHECK_IN,GATE,CLAIM,BOARD_POINT].some(p=>near(player,p,2))){airportPassengerAction();return true}
  return false
 }
 return {waitingSeats:()=>{if(zone==='platform')return metro.stations[station].waitingSeats;if(zone==='street'&&s().id==='railway'){const d=district.districts.find(v=>v.id==='central');return intercityWaitingSeats().map(v=>({...v,x:d.x-v.x,z:d.z-v.z,heading:v.heading+Math.PI,floorY:d.y+v.floorY,approach:[d.x-v.approach[0],d.z-v.approach[1]],camera:[d.x-v.camera[0],d.z-v.camera[1]]}))}return []},get zone(){return zone},get railwayVisit(){return atRailway()},get heading(){return zone==='train'?(passenger.position()?.heading??metroDriverPoint(state.distance).heading):zone==='jet'?flight.heading:s().heading},
  get interiorCamera(){return interiorView},get passengerWalking(){return !!passenger.ride},get passengerWalkSpeed(){return passengerWalkSpeed},movePassengerWalk,passengerSeatAction,metroAnnouncementState:()=>announcement,get seated(){return !!passenger.ride?.seat||zone==='jet'||zone==='airportPassenger'||zone==='airportShuttle'||zone==='train'&&state.role==='driver'},get liftTransferring(){return Boolean(liftTransfer)},get walkInLift(){return zone==='lift'&&!liftTransfer},aircraftAudioState:()=>localAircraftAudioFrame({zone,flight,charter,ground:AIRPORT_Y,interior:interiorView}),metroAudioState:()=>passenger.ride?{...passenger.train,stationStops:passengerStopSerial}:zone==='train'?{speed:state.speed,acceleration:state.acceleration,doors:state.doors,phase:state.phase,stationStops:state.stationStops}:null,mounted,walkable,walkableRailMovement,walkableAirportMovement:(x,z,r)=>{if(!walkable(x,z,r))return false;const surface=(a,b)=>(airport.pilotAccess.verified?pilotStairSurface(flight,a,b):null)??charterSurface(charter,a,b);const here=surface(player.x,player.z),next=surface(x,z);return here===null?(next===null||next<AIRPORT_Y+.24):next!==null?Math.abs(next-here)<.24:here<AIRPORT_Y+.24},railwayGroundRoute,metroPlatformGroundRoute,onFootHeight,afterWalk,recognizeTowerRoof,recognizeStreetLift,step,rideTargets,cameraPose,toggleCamera,metroScenery:metro,exteriorRoots:[metro.root,district.districtRoot,fuel.root,airport.root,tourism.root,accessPaths],updateVisibility,setExteriorVisible,groundContains:(x,z,r=.25)=>airportApproachBarrier(x,z,r)||islandClearance(x,z)<=r||metro.groundContains(x,z,r)||tourism.obstacle.some(b=>inside(x,z,b,r)),groundHeight:ground,outdoorWalkable,interact,clearZone,teleportTo,
  goIntercityTickets,buyIntercityTicket,goIntercityPlatform,goIntercityGate,scanIntercityTicket,intercityBoard,arrivePrivateRailPlatform,fuelObstacles:fuel.coastalObstacles,goMetro,metroBackToRoof,goTicketMachine,metroTicket,metroGate,goStationBoarding,requestMetroDrive,metroBoard,metroExit,metroDoors,metroSkip,skipNextStation:()=>metroSkip(state.target),keyboardLift:()=>nearLift()?metroEnterLift():goStationLift(),goStationLift,metroCallLift,metroEnterLift,metroTravelLift,metroLeaveLift,goTemple,regionalFlightSource,departRegionalFlight,arriveRegionalFlight,leaveRegionalFlightAtCity,airportShuttleAction,airportPassengerAction,goAirportJet,selectAirportAircraft,mountJet,exitJet,parkJet:parkJetAction,airportWayfindingStatus:()=>airportWayfinding.status(),metroWayfindingStatus:()=>metroGuide.status(),release(){towerLocator.release();airportWayfinding.release();metroGuide.release();liftLamp.removeFromParent();liftLamp.dispose();tourism.release();district.release?.();fuel.release?.();airport.release?.();accessPaths.removeFromParent();const mats=new Set();accessPaths.traverse(o=>{if(o.isMesh){o.geometry.dispose();mats.add(o.material)}});for(const m of mats)m.dispose()}}
}
