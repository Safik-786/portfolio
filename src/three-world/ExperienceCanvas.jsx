import {renderWorld,queueVisiblePrograms} from './worldLighting.js'
import {createReceptionCulling} from './receptionCulling.js'
import {createWorldStream} from './worldStream.js'
import {WorldScene} from './WorldScene.js'
import {loadMeshes} from './meshAssets.js'
import {mapHudKey} from './railMapTracking.js'
import {TELEPORT_LOCATIONS} from './locationDirectory.js'
import {keyboardMode,createGameKeydown} from './keyboardControls.js'
import {stationSeatAvailable} from './stationSeatPose.js'
import {railBridgeMix} from './intercity/railBridgeLayout.js'
import {createCabinSceneryCulling} from './cabinSceneryCulling.js'
import {worldGroundHeight} from './coastalLandscape.js'
import {createRegionalFlightRide} from './regional/regionalFlightRide.js'
import {bbiDepartureCounterAt,BBI_PUBLIC_LOBBIES} from './regional/bbiAirportVisit.js'
import {jetAttitudeInput} from './flightControlsInput.js'
import {applyFlightViewRange} from './flightCameraPolicy.js'
import {regionalFlightInput,regionalFlightHud} from './regional/regionalFlightBridge.js'
import {createRegionalRailRide} from './intercity/regionalRailRide.js'
import {createPrivateRailRide} from './intercity/privateRailRide.js'
import {updateRoomVisibility} from './roomVisibility.js'
import {createExteriorVisibility} from './exteriorVisibility.js'
import {createReceptionVisibility,warmStartupViews,prepareTeleportViews} from './startupVisibility.js'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { makeWorld } from './geometry.js'
import { createVegetation } from './vegetation.js'
import { makeTower } from './towerGeometry.js'
import { TOWER_HEIGHT, GROUND_HEIGHT, ROOF_HEIGHT, CALL_MARKER, RECEPTION_START, newJourney, beginLift, tickLift, liftAction, liftLabel, canWalkReception, inCab, inDoorway as liftDoorway, isCabOpen, isMovingLift, isGround, isTopLanding, isRoofLanding, finishLanding } from './towerJourney.js'
import {stepHelicopter,parkHelicopter,canExitHelicopter,helicopterApproach,helicopterContains,padDistance} from './helicopterFlight.js'
import {canWalkRoof} from './roofLayout.js'
import { makePlayer } from './player.js'
import {sampleRideTargets,createRideTargetCache} from './rideTargetCache.js'
import {jetSkiRideTargets} from './beachGeometry.js'
import { movementInput,approachVelocity,WALK_SPEED,SPRINT_SPEED ,BOOST_ACCELERATION,sweepFootMovement,footSimulationDelta} from './mobileMovement.js'
import {createEngineAudio} from './carAudio.js'
import {createWorldAudio} from './worldAudio.js'
import { CAR_HOMES, MOTORCYCLE_HOMES, carApproach, carContains, nearestCar, stepCar, resetCar, canDrive, findCarExit } from './roadLayout.js'
import { EXIT_Z, EXIT_X, EXIT_HALF, RAMP_END, DOCK_X, DOCK_END, atExit, exitPassage, canExploreBeach, beachHeight, nearestSki, skiApproach, resetSki, stepSki } from './beachNavigation.js'
import { CHASE_ZOOM, CHASE_PITCH, CHASE_FOV, cameraLook,transportCameraLook, safeCameraDistance, chasePose, outdoorChasePose } from './cameraRig.js'
import { nearbyOfficeDoor, toggleOfficeDoor, doorMoving, inDoorway } from './officeDoors.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { Sky } from 'three/addons/objects/Sky.js'
import { roomAt, roomById, roomSpawn, roomHeading } from './worldData.js'
import { canWalk, findPath, safePoint } from './navigation.js'
import {findGroundRoute} from './groundPath.js'
import {worldPixelRatio,createResolutionController,targetFrameRate,createFrameCadence,createUpdateGate,equalHudSnapshot} from './performancePolicy.js'
import {createTransportController} from './transportController.js'
import {religiousAttireAt} from './districtLayout.js'
import {PURI_HIGHWAY_GATE,atPuriHighwayGate} from './regional/regionalGateway.js'
import {PURI_MAP_OFFSET,puriToOdisha,odishaToPuri} from './odishaMapCoordinates.js'
import {puriFleetClearance} from './puriFleetLayout.js'
import {createRegionalFleet} from './regional/regionalFleet.js'
import {createRegionalDrive} from './regional/regionalDriving.js'
import {HIGHWAY_LENGTH} from './regional/regionalRoute.js'
import {articulationState,articulationBusy,setArticulation,requestRoofToggle,stepVehicleArticulation,roofUi,canMoveWithArticulation,advanceScissorSequence} from './vehicleArticulation.js'

const clamp = THREE.MathUtils.clamp
function dispose(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set()
  root.traverse(o => {
    if(o.geometry) geometries.add(o.geometry)
    for(const m of Array.isArray(o.material) ? o.material : [o.material]) if(m) {
      materials.add(m)
      for(const v of Object.values(m)) if(v?.isTexture) textures.add(v)
    }
  })
  geometries.forEach(g => g.dispose())
  textures.forEach(t => t.dispose())
  materials.forEach(m => m.dispose())
}
const visible = o => {
  for(let item=o; item; item=item.parent) if(!item.visible) return false
  return true
}

export default function ExperienceCanvas({initialRoom,commands,onRoom,onSelect,onError,onReady,onProgress,onRecovering,onRailPreparing,onTeleportPreparing,onStatus,onAutoRun,onBoostRun,onJourney,onSeat,onDoor,onBeach,onTransport,reducedMotion,quality,overlayOpen=false}) {
  const host=useRef(null), callbacks=useRef({onRoom,onSelect,onError,onReady,onProgress,onRecovering,onRailPreparing,onTeleportPreparing,onStatus,onAutoRun,onBoostRun,onJourney,onSeat,onDoor,onBeach,onTransport})
  const prefs=useRef({reducedMotion,quality,overlayOpen})
  useEffect(()=>{callbacks.current={onRoom,onSelect,onError,onReady,onProgress,onRecovering,onRailPreparing,onTeleportPreparing,onStatus,onAutoRun,onBoostRun,onJourney,onSeat,onDoor,onBeach,onTransport}},[onRoom,onSelect,onError,onReady,onProgress,onRecovering,onRailPreparing,onTeleportPreparing,onStatus,onAutoRun,onBoostRun,onJourney,onSeat,onDoor,onBeach,onTransport])
  useEffect(()=>{prefs.current={reducedMotion,quality,overlayOpen}},[reducedMotion,quality,overlayOpen])

  useEffect(()=>{
    const el=host.current
    if(!el)return
    let renderer,world,tower,scene,avatar,vegetation,environment,bronzeReflection,transport,fleet,region=null,intercity=null,airRide=null,railPreparing=false,teleportPreparing=false,frame=0,resize,disposed=false
    let displayedProgress=0,assetFraction=0,geometryReady=false,assetsSettled=false,rendered=false,readySent=false,readyTimer=null,assetDeadline=null,warming=false,warmup=()=>Promise.resolve()
    const stage=(progress,label)=>{if(disposed)return;displayedProgress=Math.max(displayedProgress,Math.min(100,progress));callbacks.current.onProgress?.({progress:displayedProgress,stage:label})}
    const checkReady=()=>{if(disposed||readySent||!geometryReady||!rendered||!assetsSettled)return;readySent=true;clearTimeout(assetDeadline);stage(98,'Preparing camera views');Promise.resolve().then(warmup).catch(()=>{}).finally(()=>{if(disposed)return;stage(100,'Ready to explore');readyTimer=setTimeout(()=>{if(!disposed)callbacks.current.onReady?.()},350)})}
    const manager=THREE.DefaultLoadingManager,previous={onStart:manager.onStart,onProgress:manager.onProgress,onLoad:manager.onLoad}
    manager.onStart=(...args)=>{assetsSettled=false;previous.onStart?.(...args)}
    manager.onProgress=(url,loaded,total)=>{previous.onProgress?.(url,loaded,total);assetFraction=total?loaded/total:0;if(geometryReady)stage(77+Math.floor(21*assetFraction),'Loading world assets')}
    manager.onLoad=(...args)=>{previous.onLoad?.(...args);assetsSettled=true;checkReady()}
    const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const cleanups=[],engineAudio=createEngineAudio(),worldAudio=createWorldAudio();cleanups.push(()=>engineAudio.dispose(),()=>worldAudio.dispose())
    async function setup(){try {
      const meshes=loadMeshes().then(()=>null,error=>error)
      stage(6,'Preparing graphics');await paint();if(disposed)return
      renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
      renderer.outputColorSpace=THREE.SRGBColorSpace
      renderer.toneMapping=THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure=1.28
      renderer.shadowMap.enabled=true
      renderer.shadowMap.type=THREE.PCFSoftShadowMap
      renderer.domElement.className='w-full h-full block touch-none outline-none'
      renderer.domElement.tabIndex=0
      renderer.domElement.setAttribute('aria-label','Third-person 3D portfolio. Use WASD or arrows to walk, Shift to run, drag to orbit and scroll to zoom.')
      el.appendChild(renderer.domElement)
      scene=new WorldScene()
      scene.background=new THREE.Color(0xb8d6e6)
      scene.fog=new THREE.Fog(0xe2d8ca,28,75)
      stage(15,'Building portfolio rooms');await paint();if(disposed)return
      vegetation=createVegetation()
      world=makeWorld(vegetation)
      world.root.position.y=TOWER_HEIGHT;scene.add(world.root);const exteriorVisibility=createExteriorVisibility(world.root,roomById,TOWER_HEIGHT)
      stage(30,'Loading vehicle models');await paint()
      const meshError=await meshes
      if(disposed)return
      if(meshError)throw meshError
      stage(34,'Building coastal tower')
      tower=makeTower(vegetation);scene.add(tower.root);fleet=createRegionalFleet(tower.drive.vehicles)
      const cabinScenery=createCabinSceneryCulling(tower.coast,{exclude:[tower.drive.group,tower.beach.group].filter(Boolean)})
      // A neutral high-contrast reflection studio for the bronze and glass,
      // rather than the warm interior HDR washing them into flat orange.
      // It is rendered once into a small PMREM, not added to the world.
      stage(45,'Preparing light and reflections');await paint();if(disposed)return
      const refreshReflection=()=>{
      try{
        const reflectionScene=new THREE.Scene();reflectionScene.background=new THREE.Color(0x353b43)
        const softbox=(x,y,z,w,h,intensity)=>{
          const material=new THREE.MeshBasicMaterial({color:new THREE.Color(intensity,intensity,intensity),side:THREE.DoubleSide,toneMapped:false})
          const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);mesh.lookAt(0,0,0);reflectionScene.add(mesh)
        }
        softbox(-4,1.8,2.5,1.6,6.0,2.35);softbox(4,1.2,2.0,.52,5.7,3.1);softbox(0,4.8,-.2,4.0,1.35,1.95);softbox(1,-1.7,-4,3.8,2.3,.75)
        const pmrem=new THREE.PMREMGenerator(renderer)
        try{bronzeReflection?.dispose();bronzeReflection=pmrem.fromScene(reflectionScene,.028,.1,25,{size:128});tower.setReflectionEnvironment(bronzeReflection.texture)}
        finally{pmrem.dispose();dispose(reflectionScene)}
      }catch{/* Standard scene reflections remain available on constrained devices. */}
      };refreshReflection()
            const ambient=new THREE.HemisphereLight(0xfff2db,0x8c7662,1.65);scene.add(ambient)
      new HDRLoader().load(new URL('./assets/interior.hdr',import.meta.url).href,texture=>{
        if(disposed){texture.dispose();return}
        environment=texture;texture.mapping=THREE.EquirectangularReflectionMapping
        scene.environment=texture;scene.environmentIntensity=.68;ambient.intensity=.85
      },undefined,()=>{})
            const sky=new Sky()
      sky.name='Unobstructed atmospheric coastal sky';sky.scale.setScalar(10000);sky.frustumCulled=false
      const atmosphere=sky.material.uniforms
      atmosphere.turbidity.value=2.8;atmosphere.rayleigh.value=2.2;atmosphere.mieCoefficient.value=.005;atmosphere.mieDirectionalG.value=.82
      atmosphere.sunPosition.value.set(-.48,.71,-.30).normalize().multiplyScalar(1000)
      atmosphere.cloudCoverage.value=.23;atmosphere.cloudDensity.value=.25;atmosphere.cloudScale.value=.00025;atmosphere.cloudSpeed.value=.000006
      // Compress the overly white atmospheric horizon without changing the
      // lift or interior lighting exposure. Keep cloud detail and sun glow.
      sky.material.fragmentShader=sky.material.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', 'vec3 coastalSky=mix(vec3(.43,.64,.76),vec3(.12,.38,.62),smoothstep(0.0,.65,direction.y)); texColor=texColor/(1.0+.65*max(texColor.r,max(texColor.g,texColor.b))); texColor=mix(texColor,coastalSky,.40); gl_FragColor = vec4( texColor, 1.0 );')
      sky.renderOrder=-100;scene.add(sky)
      const fill=new THREE.DirectionalLight(0xfff0d6,1.05)
      fill.position.set(-3,3,4);scene.add(fill)
      const light=new THREE.PointLight(0xffdfac,26,14,2);scene.add(light)
      const sun=new THREE.SpotLight(0xffe4be,75,22,Math.PI/3,.8,2)
      sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004
      scene.add(sun,sun.target)

      const camera=new THREE.PerspectiveCamera(CHASE_FOV,1,.06,1450)
      const receptionVisibility=createReceptionVisibility({groundHeight:GROUND_HEIGHT,exitZ:EXIT_Z,exitHalf:EXIT_HALF}),warmCamera=new THREE.PerspectiveCamera()
      const entry=roomById[initialRoom]||roomById.entrance
      const journey=newJourney(initialRoom!=='reception')
      const initial=journey.phase==='complete'?(safePoint(roomSpawn(entry),world.colliders)||safePoint(roomSpawn(roomById.entrance),world.colliders)):RECEPTION_START
      if(!initial)throw new Error('No unobstructed starting point.')
            const player=new THREE.Vector3(initial[0],journey.phase==='complete'?TOWER_HEIGHT:GROUND_HEIGHT,initial[1])
      stage(54,'Preparing character');await paint();if(disposed)return
      avatar=makePlayer();scene.add(avatar.root);avatar.root.position.copy(player)
      let boom=CHASE_ZOOM,zoom=CHASE_ZOOM
      const focus=new THREE.Vector3(),rideCache=createRideTargetCache(),regionalRideCache=createRideTargetCache()
      let yaw=journey.phase==='complete'?roomHeading(entry):Math.PI,pitch=CHASE_PITCH,active=journey.phase==='complete'?entry.id:'reception',path=[],destination=null,lookAt=null,last=performance.now(),drag=null,moving=false,lastQuality=''
      const velocity=new THREE.Vector2(),keys=new Set(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0),ray=new THREE.Raycaster(),point=new THREE.Vector3()
                  const getPosition=()=>[player.x,player.z]
      let airExterior=false,lastAirUi=null,intercityExterior=false,intercityViewMode=0,lastIntercityUi=null,lastJourneyUi='',lastSeatUi='',lastDoorUi='',lastBeachUi=null,seated=null,outdoors=false,ride=null,car=null,heli=null,pilotView=false,rideOrbit=0,ridePitch=CHASE_PITCH,lastTransportZone=null,lastRailArea=false,vehicleDoor=null,exitCarRequest=null
      const journeyGate=createUpdateGate(100),beachGate=createUpdateGate(100),intercityGate=createUpdateGate(100),seatDoorGate=createUpdateGate(100)
      const publishJourney=(force=true,time=performance.now())=>{
        if(!journeyGate.due(time,force))return
        const u=liftLabel(journey,player),signature=[u.phase,u.action,u.height,u.floor,u.target].join('|')
        if(signature!==lastJourneyUi){lastJourneyUi=signature;callbacks.current.onJourney?.(u)}
      }
      const localFleetPoint=()=>puriToOdisha({x:player.x,y:player.y,z:player.z})
      const localFleetOffer=()=>!region&&!intercity&&!ride&&!car&&(outdoors||transport?.zone==='street')?fleet.nearby(localFleetPoint()):null
      const localFleetObstacles=()=>fleet.colliders(puriToOdisha(car??player),car?.fleetId).map(odishaToPuri)
      const removeLocalRental=v=>{const i=tower.drive.vehicles.indexOf(v);if(i>=0)tower.drive.vehicles.splice(i,1)}
      const walkable=(x,z,r=.25)=>{
        const map=puriToOdisha({x,z});if(!region&&!intercity&&(outdoors||transport?.zone==='street')&&fleet.contains(map.x,map.z,r,car?.fleetId))return false
        if(transport?.zone){if(transport.zone==='street'&&puriFleetClearance(x,z,true)>r)return !tower.drive.guardrails?.contains(x,z,r);return transport.walkable(x,z,r)}
        if(isGround(journey)){
          if(tower.beachDoor.target===1&&exitPassage(x,z,r))return true
          if(outdoors)return !transport?.groundContains(x,z,r)&&(canExploreBeach(x,z,tower.coastalObstacles,r)||transport?.outdoorWalkable(x,z,r))&&!tower.drive.guardrails?.contains(x,z,r)&&!tower.drive.vehicles.some(c=>carContains(c,x,z,r))
          return canWalkReception(x,z,journey,tower.colliders,r)
        }
        if(isTopLanding(journey)||isRoofLanding(journey)){
          if(isCabOpen(journey)&&(liftDoorway(x,z,r)||inCab(x,z,r)))return true
          if(isRoofLanding(journey))return canWalkRoof(x,z,r)&&!helicopterContains(tower.roof.heli.flight,x,z,r)
          return canWalk(x,z,world.colliders,r)
        }
        return inCab(x,z,r)
      }
      const clearWalk=(a,end)=>{
        const n=Math.max(1,Math.ceil(Math.hypot(end[0]-a[0],end[1]-a[1])/.20))
        for(let i=1;i<=n;i++){const t=i/n;if(!walkable(a[0]+(end[0]-a[0])*t,a[1]+(end[1]-a[1])*t))return false}
        return true
      }
      const straightRoute=end=>clearWalk(getPosition(),end)?[end]:[]
      // Small collision-aware A* for the reception and coastal footpaths.
      const groundRoute=(end,step=1.2)=>transport?.railwayVisit?transport.railwayGroundRoute(end,step):transport?.zone==='platform'?transport.metroPlatformGroundRoute(end,step):findGroundRoute(getPosition(),end,walkable,step)
      // Authenticated pilot guidance has mandatory physical corridor
      // waypoints. Compose the same collision solver per leg instead of
      // letting auto-walk cut across the public promenade or scanner lane.
      const groundRouteVia=(end,via)=>{let at=getPosition(),out=[]
        for(const q of [...via,end]){if(Math.hypot(q[0]-at[0],q[1]-at[1])<.05)continue;const leg=findGroundRoute(at,q,walkable,.65);if(!leg.length)return [];out.push(...leg);at=q}
        return out
      }
      const stick={x:0,y:0},flightStick={x:0,y:0}
      let autoRunning=false,touchSprint=false,blockedTime=0,pathRun=false
      const setAutoRun=on=>{
        if(autoRunning===on)return
        autoRunning=on;callbacks.current.onAutoRun?.(on)
        if(!on)blockedTime=0
      }
      const setBoostRun=on=>{if(touchSprint===on)return;touchSprint=on;callbacks.current.onBoostRun?.(on)}
      const clearInput=()=>{keys.clear();stick.x=stick.y=flightStick.x=flightStick.y=0;if(drag?.cabControl)drag=null;setBoostRun(false);setAutoRun(false)}
      const stopPath=()=>{path=[];destination=null;lookAt=null;moving=false;pathRun=false;velocity.set(0,0);callbacks.current.onStatus?.('')}
            const stop=()=>{clearInput();stopPath();intercity?.stopGuide?.();airRide?.stopGuide?.();if(ride)ride.speed=0;if(car)car.speed=0;if(region)region.driver.speed=0}
            const nearbySeat=()=>{
        if(seated)return seated
        if(ride||transport?.zone&&!transport.waitingSeats().length||outdoors&&!transport?.zone)return null
        const currentRoom=roomAt(player.x,player.z)
        const candidates=transport?.zone?transport.waitingSeats():journey.phase==='complete'?(currentRoom==='agency'?world.agencySeats:currentRoom==='cafe'?world.cafeSeats:currentRoom==='entrance'?world.entranceSeats:[]):isGround(journey)&&player.z<34&&!isMovingLift(journey)?tower.seats:[]
        let nearest=null,distance=1.13
        for(const item of candidates){
          const d=Math.hypot(player.x-item.approach[0],player.z-item.approach[1])
          if(d<distance&&stationSeatAvailable(item,player,walkable)){distance=d;nearest=item}
        }
        return nearest
      }
      const publishSeat=()=>{
        const seat=nearbySeat(),signature=seat?seat.id+(seated?':seated':':near'):'none'
        if(lastSeatUi===signature)return
        lastSeatUi=signature
        callbacks.current.onSeat?.(seat?{label:seat.label,work:seat.work,seated:!!seated}:null)
      }
      const actSeat=()=>{
        if(seated){
          const chair=seated;seated=null;stop()
          player.set(chair.approach[0],chair.floorY??GROUND_HEIGHT,chair.approach[1]);yaw=chair.heading+Math.PI;pitch=CHASE_PITCH;zoom=CHASE_ZOOM
          if(chair.stationBench)avatar.resetLocomotion()
          publishSeat();return
        }
        const chair=nearbySeat();if(!chair)return
        stop();seated=chair
        // Waiting benches use the real chair clip's calibrated root offset.
        // Keep the other legacy room/vehicle anchors unchanged.
        if(chair.stationBench){player.set(chair.x,chair.floorY,chair.z);avatar.resetLocomotion('Sitting')}
        else player.set(chair.x+Math.sin(chair.heading)*.21,(chair.floorY??GROUND_HEIGHT)+chair.level,chair.z+Math.cos(chair.heading)*.21)
        avatar.root.rotation.y=chair.heading;yaw=chair.heading+Math.PI
        publishSeat()
      }
      const currentOfficeDoor=()=>!transport?.zone&&journey.phase==='complete'&&roomAt(player.x,player.z)==='agency'&&!seated?nearbyOfficeDoor(world.agencyDoors,player):null
      const publishDoor=()=>{
        const door=currentOfficeDoor(),busy=door?doorMoving(door):false,blocked=door?.target===1&&inDoorway(door,player)
        const signature=door?[door.id,door.target,busy,blocked].join(':'):'none'
        if(signature===lastDoorUi)return
        lastDoorUi=signature
        callbacks.current.onDoor?.(door?{title:door.title,open:door.target===1,busy,blocked}:null)
      }
      const actDoor=()=>{
        const door=currentOfficeDoor()
        if(!door)return
        if(!toggleOfficeDoor(door,player,world.colliders)){
          if(!doorMoving(door))callbacks.current.onStatus?.('Step away from the doorway before closing.')
          return
        }
        stop();publishDoor()
      }
      const publishBeach=(force=true,time=performance.now())=>{
        if(!beachGate.due(time,force))return
        const vehicle=ride||car,ski=outdoors&&!vehicle?nearestSki(tower.beach.skis,player.x,player.z):null,nearCar=outdoors&&!vehicle&&!vehicleDoor&&(!transport.zone||["street","airport"].includes(transport.zone))?nearestCar(tower.drive.vehicles,player.x,player.z):null,nearFleet=localFleetOffer()
        const flight=tower.roof.heli.flight,approach=helicopterApproach(flight),near=atExit(player.x,player.z),data={regional:!!region,regionalFreeDrive:!!region?.freeDrive,regionalFoot:!!region?.onFoot,regionalCanBoard:!!region?.canBoard,regionalAirportCounter:region?.onFoot&&!region.cityTransitStatus()?.riding?bbiDepartureCounterAt(region.mapPosition())?.label??null:null,regionalFleetOffer:region?.nearbyFleet?.label??null,regionalFleetMotorcycle:region?.nearbyFleet?.kind==='motorcycle',regionalCanExit:!!region?.canExit,regionalCanTakeExit:!!region?.canTakeExit,regionalExitRequested:!!region?.driver.exitRequested,regionalRoute:region?.driver.route,regionalDestination:region?.destination?.name,regionalStopId:region?.destination?.id,regionalNextStop:region?.nextStop?.name,regionalNextDistricts:region?.nextDistricts??[],regionalReturnLabel:region?.returnLabel,regionalCanReturn:!!region?.canReturn,regionalLift:region?.liftStatus()??null,regionalMetro:region?(()=>{const m=region.metroStatus();if(!m)return null;const {physicalSpeed:_speed,doors:_doors,phase:_phase,stationStops:_stops,announcedStation:_station,announcementId:_id,...ui}=m;return ui})():null,regionalCityTransit:region?.cityTransitStatus()??null,regionalReturning:!!region?.driver.returning,regionalUpcomingId:region?.upcoming?.id,regionalUpcomingName:region?.upcoming?.name,regionalBranchDistance:region?Math.round(region.driver.branchDistance):0,regionalAtParking:!!region?.driver.atParking,regionalAtMerge:!!region?.driver.atMerge,regionalMap:region?(()=>{const p=region.mapPosition();return {x:Math.round(p.x/2)*2,z:Math.round(p.z/2)*2,heading:Math.round(p.heading*12)/12}})():null,regionalDistance:region?Math.round(region.driver.distance):0,regionalTotal:region?Math.round(HIGHWAY_LENGTH):0,regionalArrived:!!region?.driver.arrived,helicopter:!!heli,flightAvailable:!heli&&isRoofLanding(journey)&&flight.landed&&Math.hypot(player.x-approach[0],player.z-approach[1])<2.2,flightHeight:heli?Math.round(flight.y):0,flightSpeed:heli?Math.round(Math.abs(flight.speed)*3.6):0,flightDistance:heli?Math.round(padDistance(flight)):0,flightStage:heli?flight.stage:null,flightParking:!!heli&&flight.parking,flightLanded:!!heli&&flight.landed,pilotView:!!heli&&pilotView,outside:outdoors,nearExit:near,doorOpen:tower.beachDoor.target===1,available:ski?.label||null,availableCar:nearFleet?.label||nearCar?.label||null,localFleetAvailable:!!nearFleet,availableMotorcycle:(nearFleet??nearCar)?.kind==='motorcycle',motorcycle:car?.kind==='motorcycle',bikeStyle:car?.bikeStyle,riding:!!ride,driving:!!car&&!region?.onFoot,vehicleBusy:!!vehicleDoor,exitCarPending:!!exitCarRequest,...roofUi(car),ski:vehicle?.label||null,speed:vehicle?Math.round(Math.abs(vehicle.speed)*3.6):0,x:Math.round((heli?.flight.x??vehicle?.x??player.x)/2)*2,z:Math.round((heli?.flight.z??vehicle?.z??player.z)/2)*2,heading:Math.round((heli?.flight.heading??vehicle?.heading??avatar.root.rotation.y)*12)/12,rpm:car?Math.round((car.rpm??800)/100)*100:0,gear:car?(car.speed<-.25?'R':Math.abs(car.speed)<.25?(car.kind==='motorcycle'?'N':'P'):String(car.lastGear??1)):null,dockDistance:outdoors&&!vehicle?Math.round(Math.hypot(player.x-DOCK_X,player.z-(DOCK_END-1))):0}
        if(!equalHudSnapshot(lastBeachUi,data)){lastBeachUi=data;callbacks.current.onBeach?.(data)}
      }
      const startGroundWalk=(route,message,run=false)=>{if(!route.length){callbacks.current.onStatus?.('Path unavailable. Walk using the movement controls.');return false}stop();path=route;moving=true;pathRun=run;lookAt=route.at(-1);callbacks.current.onStatus?.(message);return true}
      const exitBeach=()=>{
        if(seated)actSeat();if(!isGround(journey)||player.z>35.7||outdoors)return
        tower.beachDoor.target=1;const route=groundRoute([RAMP_END-.25,EXIT_Z],.45);startGroundWalk(route,'Walking through the beach exit.');publishBeach()
      }
      const returnBeach=()=>{
        if(!outdoors||ride||car)return;tower.beachDoor.target=1
        const route=groundRoute([RAMP_END-.25,EXIT_Z],1.2);if(route.length)startGroundWalk([...route,[5.35,EXIT_Z]],'Walking back to reception.')
      }
      const goPier=()=>{if(outdoors&&!ride&&!car)startGroundWalk(groundRoute([DOCK_X,DOCK_END-1.0],1.2),'Walking to the jet ski pier.')}
      const toggleBeachDoor=()=>{
        if(!isGround(journey)||!atExit(player.x,player.z)||ride||car)return
        if(tower.beachDoor.target===1&&Math.abs(player.x-EXIT_X)<.65)return
        tower.beachDoor.target=1-tower.beachDoor.target;publishBeach()
      }
      // Reset every vehicle-specific transform, input and animation before walking resumes.
      const restoreWalking=heading=>{
        clearInput();stopPath();blockedTime=0;drag=null;rideOrbit=0;ridePitch=CHASE_PITCH;pilotView=false
        avatar.root.position.copy(player);avatar.root.rotation.set(0,heading,0);avatar.root.visible=true
        avatar.resetLocomotion();yaw=heading+Math.PI;pitch=CHASE_PITCH;zoom=boom=CHASE_ZOOM
      }
      const mountSki=()=>{const ski=outdoors&&!ride&&!car&&!vehicleDoor?nearestSki(tower.beach.skis,player.x,player.z):null;if(!ski)return;stop();resetSki(ski);ride=ski;worldAudio.start('jetski');rideOrbit=0;ridePitch=CHASE_PITCH;tower.beach.update(performance.now()*.001);ski.rig.updateMatrixWorld(true);ski.riderAnchor.getWorldPosition(player);yaw=ski.heading+Math.PI;zoom=4.8;publishBeach()}
      const dockSki=()=>{if(!ride)return;const ski=ride;stop();resetSki(ski);ride=null;worldAudio.stop();const [x,z]=skiApproach(ski);player.set(x,beachHeight(x,z,tower.coastalSurfaces),z);restoreWalking(Math.PI);publishBeach()}
      const goGarage=(bikes=false)=>{if(!outdoors||ride||car||vehicleDoor)return;const options=(bikes?tower.drive.motorcycles:tower.drive.cars).flatMap(c=>[-1,1].map(side=>carApproach(c,side))).filter(p=>walkable(...p)).sort((a,b)=>Math.hypot(a[0]-player.x,a[1]-player.z)-Math.hypot(b[0]-player.x,b[1]-player.z));for(const p of options){const route=groundRoute(p,1.2);if(route.length){startGroundWalk(route,bikes?'Walking to the motorcycles.':'Walking to the supercars.');return}}callbacks.current.onStatus?.('Walk towards the car park beside the coastal road.')}
      const boardCarNow=found=>{stop();transport.clearZone();exitCarRequest=null;car=found;car.occupied=true;car.speed=0;engineAudio.start(car);rideOrbit=0;ridePitch=CHASE_PITCH;tower.drive.update();car.rig.updateMatrixWorld(true);car.riderAnchor.getWorldPosition(player);yaw=car.heading+Math.PI;zoom=4.8;publishBeach()}
      const leaveCarNow=(vehicle,p)=>{stop();exitCarRequest=null;engineAudio.stop();vehicle.occupied=false;if(vehicle.fleetId){removeLocalRental(vehicle);fleet.park(vehicle,puriToOdisha({x:vehicle.x,z:vehicle.z,heading:vehicle.heading,y:vehicle.rig.position.y,roadY:0}))}car=null;player.set(p[0],Math.max(beachHeight(...p,tower.coastalSurfaces),transport.groundHeight(...p)),p[1]);restoreWalking(vehicle.heading);publishBeach()}
      const driverSide=vehicle=>vehicle.scissorDoor?.side??(vehicle.riderAnchor.position.x>=0?1:-1)
      const openScissor=sequence=>{
        stop();sequence.vehicle.speed=0;sequence.phase='opening';setArticulation(sequence.vehicle,'scissorDoor',true);publishBeach()
      }
      const mountCar=()=>{
        if(!vehicleDoor&&!car&&!ride){
          const record=localFleetOffer()
          if(record){const v=fleet.checkout(record);if(!v)return;Object.assign(v,odishaToPuri(record),{fleetId:record.id});v.occupied=true;tower.drive.group.add(v.rig);tower.drive.vehicles.push(v);outdoors=true;Object.assign(journey,newJourney());boardCarNow(v);if(v.scissorDoor){v.scissorDoor.setProgress(1);v.scissorDoorMotion={progress:1,target:0}}return}
        }
        if(vehicleDoor||car||ride||!outdoors||(transport.zone&&!["street","airport"].includes(transport.zone)))return
        const found=nearestCar(tower.drive.vehicles,player.x,player.z);if(!found)return
        if(!found.scissorDoor){boardCarNow(found);return}
        // The real Aventador driver-side opening must be unobstructed.
        const p=carApproach(found,driverSide(found))
        if(!walkable(...p)){callbacks.current.onStatus?.('Driver-side door is blocked. Move to a clear parking bay.');return}
        vehicleDoor={vehicle:found,action:'enter',phase:'approach',p,hold:0}
        if(Math.hypot(player.x-p[0],player.z-p[1])>1.0){
          if(!startGroundWalk(groundRoute(p,.55),'Walking to the driver-side door.')){vehicleDoor=null;publishBeach();return}
        }else openScissor(vehicleDoor)
        publishBeach()
      }
      const exitCar=(after=null)=>{
        if(region){if(region.freeDrive&&Math.abs(car.speed)>.15){exitCarRequest={vehicle:car,after};clearInput();publishBeach();callbacks.current.onStatus?.('Stopping to exit car.');return}exitCarRequest=null;if(!region.enterFoot()){callbacks.current.onStatus?.('Move to a clear part of the road before exiting.');return}clearInput();engineAudio.stop();avatar.resetLocomotion();const p=region.walk({},0);if(p){player.set(p.x,p.y,p.z);yaw=p.heading+Math.PI}rideOrbit=0;publishBeach();return}
        if(!car||vehicleDoor)return
        if(articulationBusy(car,'convertibleRoof')){callbacks.current.onStatus?.('Wait for the roof before exiting.');return}
        if(Math.abs(car.speed)>.55){exitCarRequest={vehicle:car,after};clearInput();publishBeach();callbacks.current.onStatus?.('Stopping to exit car.');return}
        exitCarRequest=null
        const vehicle=car,p=findCarExit(vehicle,walkable,driverSide(vehicle))
        if(!p){callbacks.current.onStatus?.('No clear driver-side exit. Return to the parking bay.');return}
        if(!vehicle.scissorDoor){leaveCarNow(vehicle,p);after?.();return}
        vehicleDoor={vehicle,action:'exit',phase:'opening',p,hold:0,after};openScissor(vehicleDoor)
      }
      const advanceCarDoor=dt=>{
        const seq=vehicleDoor;if(!seq)return
        const rig=seq.vehicle,m=articulationState(rig,'scissorDoor')
        if(!m){vehicleDoor=null;publishBeach();return}
        if(seq.phase==='approach'){
          if(!outdoors||ride||car){vehicleDoor=null;publishBeach();return}
          if(Math.hypot(player.x-seq.p[0],player.z-seq.p[1])<.75)openScissor(seq)
          else if(!path.length){vehicleDoor=null;publishBeach()}
          return
        }
        if(advanceScissorSequence(seq,dt,()=>{
          if(seq.action==='enter')boardCarNow(rig)
          else leaveCarNow(rig,seq.p)
        })){vehicleDoor=null;clearInput();publishBeach();seq.after?.()}
      }
      const toggleConvertibleRoof=()=>{
        if(!car||vehicleDoor||exitCarRequest||!requestRoofToggle(car))return
        publishBeach()
      }
      const enterRegion=()=>{
        if(region||!car||vehicleDoor||!atPuriHighwayGate(car.x,car.z,car.heading))return false
        stopPath();if(car.fleetId)removeLocalRental(car)
        region=createRegionalDrive(scene,car,{keepVisible:[avatar.root,sky,sun.target],freeDrive:true,fleet,cityBackdrop:{root:tower.root,yOffset:.045-(worldGroundHeight(PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z)+.085)}})
        callbacks.current.onStatus?.('NH316 · Bhubaneswar highway');publishBeach();return true
      }
      const boardFleet=()=>{
        if(vehicleDoor||exitCarRequest)return false
        let picked=null
        if(airRide?.foot){
          const record=airRide.fleetOffer?.();if(!record)return false
          picked=fleet.checkout(record);if(!picked)return false
          clearInput();airRide.release();airRide=null;transport.leaveRegionalFlightAtCity();callbacks.current.onTransport?.({zone:null});outdoors=true;Object.assign(journey,newJourney());publishJourney()
          car=picked;region=createRegionalDrive(scene,car,{keepVisible:[avatar.root,sky,sun.target],freeDrive:true,fleet,initialWorldPose:record,cityBackdrop:{root:tower.root,yOffset:.045-(worldGroundHeight(PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z)+.085)}})
        }else if(intercity?.foot){
          const record=intercity.fleetOffer?.();if(!record)return false
          picked=fleet.checkout(record);if(!picked)return false
          clearInput();intercity.release();intercity=null;worldAudio.updateIntercity(null);worldAudio.clearRailPlatform();transport.clearZone()
          callbacks.current.onTransport?.({zone:null});outdoors=true;Object.assign(journey,newJourney());publishJourney()
          car=picked;region=createRegionalDrive(scene,car,{keepVisible:[avatar.root,sky,sun.target],freeDrive:true,fleet,initialWorldPose:record,cityBackdrop:{root:tower.root,yOffset:.045-(worldGroundHeight(PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z)+.085)}})
        }else if(region?.onFoot){picked=region.boardFleet();if(!picked)return false;car=picked;clearInput()}
        if(!picked)return false
        exitCarRequest=null;avatar.setReligiousAttire(null);avatar.resetLocomotion();car.speed=0;car.occupied=true
        if(car.scissorDoor){car.scissorDoor.setProgress(1);car.scissorDoorMotion={progress:1,target:0}}
        engineAudio.start(car);rideOrbit=0;ridePitch=CHASE_PITCH;car.rig.updateMatrixWorld(true);car.riderAnchor.getWorldPosition(player);yaw=car.heading+Math.PI;publishBeach();callbacks.current.onStatus?.('Driving '+car.label);return true
      }
      const leaveRegion=(seamless=false)=>{
        if(!region)return false
        if(!seamless)stop();avatar.setReligiousAttire(null);const rental=!!car?.fleetId;region.release(seamless);region=null;tower.drive.update();if(rental){engineAudio.stop();car=null;clearInput();teleportTo('tower');return true}
        car.rig.updateMatrixWorld(true);car.riderAnchor.getWorldPosition(player)
        yaw=car.heading+Math.PI;if(!seamless)rideOrbit=0;publishBeach();return true
      }
      const returnCar=(after=null)=>{
        if(region){leaveRegion();return}
        if(!car||vehicleDoor||exitCarRequest||articulationBusy(car,'convertibleRoof'))return
        const bay=[car.fleetId?odishaToPuri(car.home):car.home,...(car.kind==='motorcycle'?MOTORCYCLE_HOMES:CAR_HOMES)].find(h=>canDrive(h.x,h.z,h.heading,[...tower.drive.vehicles,...localFleetObstacles()],car))
        if(!bay){callbacks.current.onStatus?.('All parking bays are occupied. Stop and exit here.');return}
        stop();resetCar(car);Object.assign(car,bay);tower.drive.update();exitCar(after)
      }
      const returnToTower=()=>{
       if(region){leaveRegion();return}
       if(!outdoors||vehicleDoor)return
       if(ride)dockSki()
       if(car){returnCar(()=>returnToTower());return}
       stop();tower.beachDoor.target=1
       // Explicit fast-travel control places the visitor at the safe ramp,
       // then uses the normal reception doorway transition.
       player.set(RAMP_END-.25,beachHeight(RAMP_END-.25,EXIT_Z,tower.coastalSurfaces),EXIT_Z)
       avatar.root.rotation.set(0,-Math.PI/2,0);yaw=Math.PI/2;pitch=CHASE_PITCH;zoom=CHASE_ZOOM
       startGroundWalk([[5.35,EXIT_Z]],'Returning to the tower reception.');publishBeach()
      }
      const goHelipad=()=>{
        if(!isRoofLanding(journey)||heli)return
        const end=helicopterApproach(tower.roof.heli.flight),route=groundRoute(end,.85)
        if(route.length)startGroundWalk(route,'Walking to the helicopter.');else callbacks.current.onStatus?.('Walk to the helicopter on the helipad.')
      }
      const mountHeli=()=>{
        if(!isRoofLanding(journey)||heli)return
        const h=tower.roof.heli,a=helicopterApproach(h.flight)
        if(!h.flight.landed||Math.hypot(player.x-a[0],player.z-a[1])>2.2)return
        stop();heli=h;worldAudio.start('helicopter');pilotView=false;rideOrbit=0;ridePitch=CHASE_PITCH
        h.update(performance.now()*.001);h.rig.updateMatrixWorld(true);h.anchor.getWorldPosition(player);yaw=h.flight.heading+Math.PI;publishBeach()
      }
      const dismountHeli=()=>{
        if(!heli||!canExitHelicopter(heli.flight)){callbacks.current.onStatus?.('Land on the rooftop helipad before exiting.');return}
        const h=heli.flight,a=helicopterApproach(h);stop();heli=null;worldAudio.stop();pilotView=false;player.set(a[0],ROOF_HEIGHT,a[1]);restoreWalking(h.heading);publishBeach()
      }
      const parkHeli=()=>{if(!heli)return;clearInput();if(heli.flight.parking){heli.flight.parking=false;heli.flight.stage="flight"}else parkHelicopter(heli.flight);publishBeach()}
      const switchPilotView=()=>{if(!heli)return;pilotView=!pilotView;rideOrbit=0;ridePitch=pilotView?0:CHASE_PITCH;publishBeach()}
      const lookAtTower=()=>{if(!outdoors)return;const targetYaw=Math.atan2(player.x,player.z-28),distance=Math.max(1,Math.hypot(player.x,player.z-28)),targetPitch=clamp((-Math.atan2(ROOF_HEIGHT+2-player.y,distance)-.1)/1.4,-1.1,.8);if(ride||car){rideOrbit=targetYaw-((ride||car).heading+Math.PI);ridePitch=targetPitch}else{yaw=targetYaw;pitch=targetPitch}}
      const actLift=(target=null)=>{
        if(transport?.zone||outdoors||ride||heli)return
        const action=liftAction(journey,player)
        if(!action){callbacks.current.onStatus?.(liftLabel(journey,player).instruction);return}
        if(action==='choose'&&!target){callbacks.current.onStatus?.('Choose either destination.');return}
        stop()
        if(beginLift(journey,action,player,target)){
          worldAudio.unlock()
          if(action==='choose'){yaw=Math.PI;pitch=CHASE_PITCH;avatar.root.rotation.y=0;zoom=2.2}
          publishJourney()
        }
      }
            const goToLift=()=>{
        if(seated)actSeat()
        if(!isTopLanding(journey)&&!isRoofLanding(journey)&&!isGround(journey)||outdoors)return
        const end=[CALL_MARKER.x,CALL_MARKER.z],route=isTopLanding(journey)?findPath(getPosition(),end,world.colliders):groundRoute(end,isGround(journey)?.45:1)
        if(!route.length){callbacks.current.onStatus?.('Walk toward the lift marker.');return}
        stop();path=route;moving=true;lookAt=[0,38];callbacks.current.onStatus?.('Walking to the observation lift.')
      }
      const goTo=id=>{
        if(seated)actSeat()
        const room=roomById[id]
        if(!room||journey.phase!=='complete')return
        stop()
        const end=safePoint(roomSpawn(room),world.colliders)
        const route=end?findPath(getPosition(),end,world.colliders):[]
        if(!route.length){callbacks.current.onStatus?.('Path unavailable. Walk toward the corridor.');return}
        destination=room;lookAt=null;path=route;moving=true
        callbacks.current.onStatus?.('Walking to '+room.name)
      }
      const inspect=(room,index)=>{
        if(seated)actSeat()
        if(journey.phase!=='complete')return
        const office=room==='agency'?world.agencyDoors.find(d=>d.index===index):null
        if(office&&office.target===0){
          const goal=office.axis==='z'?[office.x,office.z+(player.z>office.z?1.18:-1.18)]:[office.x+(player.x>office.x?1.18:-1.18),office.z],end=safePoint(goal,world.colliders)
          const route=end?findPath(getPosition(),end,world.colliders):[]
          if(route.length){stop();path=route;moving=true;lookAt=[office.x,office.z];callbacks.current.onStatus?.('Walk to the cabin door, then open it.')}
          return
        }
        const object=world.targets.find(o=>o.userData.hotspot?.room===room&&o.userData.hotspot?.index===index)
        if(!object||prefs.current.reducedMotion)return
        stop()
        const v=object.getWorldPosition(new THREE.Vector3())
        let best=null,bestCost=Infinity
        for(const radius of [1.5,2,2.5,3])for(let i=0;i<12;i++){
          const a=i*Math.PI/6,p=[v.x+Math.cos(a)*radius,v.z+Math.sin(a)*radius]
          if(roomAt(...p)!==room||!canWalk(...p,world.colliders))continue
          const dist=Math.hypot(p[0]-player.x,p[1]-player.z)
          if(dist<bestCost){best=p;bestCost=dist}
        }
        if(!best)return
        const route=findPath(getPosition(),best,world.colliders)
        if(!route.length)return
        path=route;moving=true;destination=null;lookAt=[v.x,v.z];callbacks.current.onStatus?.('Moving to exhibit')
      }
      const select=()=>{
        if(airRide){const a=airRide.status();if(a.airFleetOffer)return boardFleet();if(a.airCanExit)return commands.current.regionalFlightExit();if(a.airCanReturn)return commands.current.regionalFlightReturn();if(a.airNearTicket&&a.airRole==='passenger')return a.airTicket?commands.current.regionalFlightScan():commands.current.regionalFlightTicket();return}
        if(intercity){if(intercity.status().railLift?.action)return commands.current.railLiftAction();if(intercity.fleetOffer?.())return boardFleet();if(intercity.isPrivate){if(intercity.foot){const f=intercity.status();if(f.intercityTerminalGateNearby)commands.current.intercityTerminalScan();else if(f.intercityCanReturn)commands.current.intercityReturn()}return}const f=intercity.status();if(f.intercityCanExit)intercity.requestExit();else if(f.intercityCanReturn)intercity.boardReturn();else if(f.intercityFurniture)intercity.seat();return}
        if(region?.onFoot){if(region.nearbyFleet)return boardFleet();if(region.board()){avatar.setReligiousAttire(null);engineAudio.start(car);clearInput();publishBeach()}return}
        if(vehicleDoor)return
        if(localFleetOffer()){mountCar();return}
        if(transport?.zone){if(seated||nearbySeat()){actSeat();return}transport.interact();return}
        if(heli){dismountHeli();return}
        if(isRoofLanding(journey)){const a=helicopterApproach(tower.roof.heli.flight);if(Math.hypot(player.x-a[0],player.z-a[1])<2.2){mountHeli();return}}
        if(ride){dockSki();return}
        if(car){exitCar();return}
        if(outdoors&&nearestCar(tower.drive.vehicles,player.x,player.z)){mountCar();return}
        if(outdoors&&nearestSki(tower.beach.skis,player.x,player.z)){mountSki();return}
        if(isGround(journey)&&atExit(player.x,player.z)){toggleBeachDoor();return}
        if(outdoors)return
        if(seated){actSeat();return}
        if(liftAction(journey,player)){actLift();return}
        if(currentOfficeDoor()){actDoor();return}
        if(nearbySeat()){actSeat();return}
        if(journey.phase!=='complete'){actLift();return}
        focus.copy(player);focus.y=player.y+1.45
        let best=null,d=3.3
        for(const o of world.targets){
          if(!visible(o)||o.userData.hotspot.room!==roomAt(player.x,player.z))continue
          const n=o.getWorldPosition(point).distanceTo(focus)
          if(n<d){d=n;best=o}
        }
        if(best){stop();callbacks.current.onSelect(best.userData.hotspot)}
        else callbacks.current.onStatus?.('Move closer to an exhibit or use the room directory.')
      }
      const stream=createWorldStream();cleanups.push(stream.clear)
      stage(62,'Preparing city routes');await paint();if(disposed)return
      transport=createTransportController({
        scene,stream,player,avatar,vegetation,coastalObstacles:tower.coastalObstacles,skylineFootprints:tower.skylineFootprints??[],
        notify:message=>callbacks.current.onStatus?.(message),stop,restoreWalking,
        onState:data=>{if(!intercity&&data.intercityStation)worldAudio.queueRailPlatform(['blue','vande'].includes(data.intercityTicket)?data.intercityTicket:null);if(lastRailArea&&!data.intercityStation)queueMicrotask(()=>{if(!intercity)worldAudio.clearRailPlatform()});lastRailArea=!!data.intercityStation;if(data.zone==='train'&&data.role==='driver'&&lastTransportZone!=='train'){rideOrbit=0;ridePitch=0;drag=null}lastTransportZone=data.zone;if(!intercity&&!airRide)callbacks.current.onTransport?.(data)},onIntercityBoard:(type,local)=>{if(intercity||railPreparing)return false;stop();clearInput();railPreparing=true;callbacks.current.onRailPreparing?.(true)
         // Paint the explicit rail transition once before expensive offscreen
         // city preparation. Do not block an already-controllable character.
         paint().then(()=>{if(disposed)return;try{intercity=type==='private'?createPrivateRailRide(scene,{fleet,keepVisible:[avatar.root,sky,sun.target]}):createRegionalRailRide(scene,{type,local,fleet,keepVisible:[avatar.root,sky,sun.target]});avatar.setReligiousAttire(null);rideOrbit=0;ridePitch=type==='private'?.22:0;intercityExterior=false;intercityViewMode=0;lastIntercityUi=null;intercityGate.reset();clearInput();worldAudio.clearRailPlatform();if(intercity.isPrivate)callbacks.current.onTransport?.({...intercity.status(),intercityExterior:false,location:intercity.status().intercityMap})}catch(e){callbacks.current.onError(e?.message||'Railway preparation failed. Reload to try again.')}finally{railPreparing=false;last=performance.now();simulationCadence.reset();renderCadence.reset();callbacks.current.onRailPreparing?.(false)}})
         return true},onLiftArrival:()=>worldAudio.arrival(),onAirportStreetExit:()=>{outdoors=true;Object.assign(journey,newJourney(),{height:GROUND_HEIGHT});publishJourney();publishBeach()},walkTo:(end,message,via=[])=>startGroundWalk(via.length?groundRouteVia(end,via):groundRoute(end,transport?.zone==='platform'||transport?.railwayVisit&&/gate|door/i.test(message)? .65:1.2),message,transport?.zone==='platform'||!transport?.zone&&isRoofLanding(journey))
      })
      tower.coastalObstacles.push(...transport.fuelObstacles)
      const openings=createReceptionCulling(receptionVisibility.portals,GROUND_HEIGHT)
      cleanups.push(openings.dispose)
      const exteriorRoots=[tower.coast,...transport.exteriorRoots]
      let receptionView=null
      // Three has updated the camera and object matrices before this hook.
      scene.onBeforeRender=(_renderer,_scene,view)=>{
        openings.filterMeshes(exteriorRoots)
        vegetation.cull(view,openings.accepts)
        if(!rendered||warming)queueVisiblePrograms(renderer,scene,view)
      }
      const drawView=view=>{
        // Skip occluded stations and trains before the scene graph updates.
        try{
          openings.prepare(view,view===receptionView,null,transport.metroScenery)
          renderWorld(renderer,scene,view)
        }finally{openings.restore();receptionView=null}
      }

      const canTeleportFromAirVisit=id=>!!airRide?.canLeaveVisit()&&TELEPORT_LOCATIONS.some(q=>q.id===id)
      const teleportDirect=id=>{
        if(intercity||ride||car||heli||vehicleDoor||isMovingLift(journey)||(!airRide&&transport.mounted())||(airRide&&!canTeleportFromAirVisit(id)))return false
        const leavingAirVisit=!!airRide
        // This is the existing on-foot fast-travel feature, not flight boarding.
        // An occupied aircraft or city transit ride can never reach this branch.
        if(leavingAirVisit){
          stop();airRide.release();airRide=null;lastAirUi=null;airExterior=false;rideOrbit=0;ridePitch=CHASE_PITCH
          transport.leaveRegionalFlightAtCity();transport.clearZone();worldAudio.updateAircraft(null);avatar.resetLocomotion();intercityGate.reset()
          callbacks.current.onTransport?.({zone:null})
        }
        const fallback=()=>{if(!leavingAirVisit)return false;const ok=teleportDirect('tower');callbacks.current.onStatus?.('Destination is blocked. Returned to the tower.');return ok}
        if(seated)actSeat()
        if(id==='airport:bbs'){
          if(region||vehicleDoor)return false
          stop();clearInput();transport.clearZone();const l=BBI_PUBLIC_LOBBIES[0],point=l.world(0,2.5)
          airRide=createRegionalFlightRide(scene,{mode:'private',from:'BBS',groundVisitor:{...point,heading:Math.atan2(l.n.x,l.n.z)},autopilot:false,fleet,keepVisible:[avatar.root,sky,sun.target]})
          avatar.setReligiousAttire(null);airExterior=false;rideOrbit=0;ridePitch=0;lastAirUi=null;outdoors=true;intercityGate.reset();publishBeach()
          callbacks.current.onTransport?.(regionalFlightHud(airRide.status(),{seated:false,exterior:false}));return true
        }
        if(id.startsWith('station:')||id.startsWith('landmark:')||id==='airport'){
          const oldOutdoors=outdoors;outdoors=false
          if(!transport.teleportTo(id)){outdoors=oldOutdoors;return fallback()}
          Object.assign(journey,newJourney(),id==='station:tower'?{phase:'roof',floor:'H',height:ROOF_HEIGHT}:{height:GROUND_HEIGHT});publishJourney();publishBeach();return true
        }
        // Resolve a collision-free target before clearing existing zone.
        let nextPhase='waiting',floor='G',height=GROUND_HEIGHT,position=RECEPTION_START,heading=Math.PI,nextOutdoors=false
        if(id.startsWith('room:')){
          const room=roomById[id.slice(5)];if(!room)return false
          position=safePoint(roomSpawn(room),world.colliders);nextPhase='complete';floor='20';height=TOWER_HEIGHT;heading=roomHeading(room)+Math.PI
        }else if(id==='roof'){
          position=[0,29];nextPhase='roof';floor='H';height=ROOF_HEIGHT;heading=Math.PI
        }else if(['beach','pier','garage','motorcycles','fuel'].includes(id)){
          nextOutdoors=true
          const options=id==='pier'?[[DOCK_X,DOCK_END-1.8]]:id==='garage'||id==='motorcycles'?(id==='garage'?tower.drive.cars:tower.drive.motorcycles).flatMap(c=>[-1,1].map(side=>carApproach(c,side))):id==='fuel'?[[47.5,-238],[53,-238],[58,-238],[32,-238],[47.5,-259],[30,-238],[65,-238],[47.5,-249]]:[[RAMP_END-.25,EXIT_Z],[18,34],[20,35]]
          position=options.find(([x,z])=>canExploreBeach(x,z,tower.coastalObstacles,.32)&&!transport.groundContains(x,z,.32)&&!tower.drive.guardrails?.contains(x,z,.32)&&!tower.drive.vehicles.some(c=>carContains(c,x,z,.32)))
          if(position)height=beachHeight(...position,tower.coastalSurfaces)
        }else if(id!=='tower')return false
        if(!position){callbacks.current.onStatus?.('Destination is blocked. Choose another location.');return fallback()}
        if(!transport.clearZone())return false
        stop();outdoors=nextOutdoors;Object.assign(journey,newJourney(),{phase:nextPhase,floor,height:floor==='G'?GROUND_HEIGHT:height})
        player.set(position[0],height,position[1]);restoreWalking(heading);publishJourney();publishBeach();callbacks.current.onStatus?.('Arrived at your selected location.');return true
      }
      const prepareDestination=move=>{
        if(railPreparing||teleportPreparing)return false
        teleportPreparing=true;clearInput()
        const active=()=>!disposed&&!contextLost&&!document.hidden
        let remoteWarmed=false
        const view=(offset,restore=false)=>{
          const v=restore?camera:warmCamera.copy(camera,false)
          if(airRide){
            const p=airRide.getPosition(),pose=airRide.cameraView(rideOrbit+offset,ridePitch,airExterior)
            player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.rotation.set(0,p.heading,0);avatar.root.visible=true
            v.position.copy(pose.position);v.lookAt(pose.target);if(restore)focus.copy(pose.target)
            sky.visible=true;sky.renderOrder=-100;scene.fog.color.setHex(0xa5c4d4);applyFlightViewRange(v,scene.fog,airRide.status().airFoot?'regionalFoot':'regionalFlight')
          }else if(transport.zone==='jet'){
            const pose=transport.cameraPose(rideOrbit+offset,ridePitch)
            if(!pose)return
            v.position.set(...pose.position);v.lookAt(new THREE.Vector3(...pose.target));if(restore)focus.set(...pose.target)
            avatar.root.position.copy(player);avatar.root.visible=!pose.hideAvatar
            applyViewVisibility(v,'transport',performance.now());applyFlightViewRange(v,scene.fog,'localFlight')
          }else{
            const angle=yaw+offset,d=safeCameraDistance(player.x,player.z,angle,zoom,walkable)
            const pose=outdoorChasePose(player,angle,pitch,d,zoom)
            v.position.set(...pose.position);v.lookAt(...pose.target);if(restore){focus.set(...pose.target);boom=d}
            avatar.root.position.copy(player);avatar.root.visible=d>.55;world.root.visible=false
            tower.reception.visible=player.y<20;tower.exterior.visible=true;tower.roof.root.visible=true
            applyViewVisibility(v,'transport',performance.now())
          }
          sky.position.copy(v.position);renderWorld(renderer,scene,v)
        }
        prepareTeleportViews({active,nextFrame:()=>new Promise(resolve=>requestAnimationFrame(resolve)),now:()=>performance.now(),
          move:()=>{if(!move())return false;cabinScenery.update(false,camera.position,performance.now());return true},
          draw:offset=>{if(!remoteWarmed&&airRide?.warmArrivalScenery){remoteWarmed=true;airRide.warmArrivalScenery(warmCamera.copy(camera,false),v=>{sky.position.copy(v.position);applyFlightViewRange(v,scene.fog,'regionalFlight');renderWorld(renderer,scene,v)})}view(offset)},finish:()=>view(0,true),
          progress:(progress,stage)=>callbacks.current.onTeleportPreparing?.({progress,stage})
        }).catch(e=>{if(!disposed)callbacks.current.onError(e?.message||'Destination preparation failed. Reload to try again.')}).finally(()=>{
          teleportPreparing=false;if(disposed)return;clearInput();last=performance.now();simulationCadence.reset();renderCadence.reset();callbacks.current.onTeleportPreparing?.(null)
        })
        return true
      }
      const teleportTo=id=>{
        if(railPreparing||teleportPreparing||intercity||ride||car||heli||vehicleDoor||isMovingLift(journey)||(!airRide&&transport.mounted())||(airRide&&!canTeleportFromAirVisit(id)))return false
        if(!(id==='airport'||id==='airport:bbs'||id.startsWith('station:')||id.startsWith('landmark:')))return teleportDirect(id)
        return prepareDestination(()=>teleportDirect(id))
      }
      const goMetro=()=>{if(isRoofLanding(journey)&&!heli&&!transport.zone)transport.goMetro()}
      const launchRegionalFlight=mode=>{
       if(airRide||intercity||region||ride||car||heli)return false
       const source=transport.regionalFlightSource(mode);if(!source){callbacks.current.onStatus?.('Board the correct aircraft before choosing the regional flight.');return false}
       return prepareDestination(()=>{
        stop();clearInput();airExterior=mode==='private'?!transport.interiorCamera:false;rideOrbit=0;ridePitch=0;lastAirUi=null
        airRide=createRegionalFlightRide(scene,{mode,localFlight:source,fleet,keepVisible:[avatar.root,sky,sun.target]});transport.departRegionalFlight(mode);avatar.setReligiousAttire(null);worldAudio.clearRailPlatform();worldAudio.updateIntercity(null);intercityGate.reset()
        callbacks.current.onTransport?.(regionalFlightHud(airRide.status(),{seated:airRide.seated,exterior:airExterior}));return true
       })
      }
      const departBbiCounter=mode=>{
       if(!['private','passenger'].includes(mode))return false
       const point=airRide?.status().airVisitor&&!airRide.cityTransitStatus()?.riding?airRide.foot:region?.onFoot&&!region.cityTransitStatus()?.riding?region.mapPosition():null
       if(!bbiDepartureCounterAt(point))return false
       return prepareDestination(()=>{
        stop();clearInput();if(airRide){airRide.release();airRide=null}else{region.release();region=null;car=null;engineAudio.stop()}transport.clearZone();airExterior=false;rideOrbit=0;ridePitch=0;lastAirUi=null
        airRide=createRegionalFlightRide(scene,{mode,from:'BBS',groundDeparture:point,autopilot:false,fleet,keepVisible:[avatar.root,sky,sun.target]})
        avatar.setReligiousAttire(null);worldAudio.clearRailPlatform();worldAudio.updateIntercity(null);intercityGate.reset();publishBeach()
        callbacks.current.onTransport?.(regionalFlightHud(airRide.status(),{seated:false,exterior:false}));return true
       })
      }
      const exitRegionalFlight=()=>{
       if(!airRide?.requestExit())return false
       const arrival=airRide.arrival
       clearInput();rideOrbit=0;ridePitch=CHASE_PITCH;avatar.resetLocomotion();intercityGate.reset()
       if(arrival){airRide.release();airRide=null;lastAirUi=null;transport.arriveRegionalFlight(arrival);publishBeach();publishJourney()}
       return true
      }
      commands.current={goMetro,teleportTo,departBbiCounter,regionalFlightStart:launchRegionalFlight,regionalFlightSelectAircraft:style=>airRide?.selectAircraft(style),regionalFlightSelectArrival:id=>{if(airRide?.selectArrival(id)){clearInput();intercityGate.reset();return true}return false},regionalFlightExit:exitRegionalFlight,regionalFlightReturn:()=>{if(airRide?.boardReturn()){clearInput();rideOrbit=0;ridePitch=0;airExterior=false;intercityGate.reset();return true}return false},regionalFlightAutopilot:()=>{if(airRide?.toggleAutopilot()){clearInput();intercityGate.reset();return true}return false},regionalFlightCamera:()=>{if(airRide){airExterior=!airExterior;rideOrbit=0;ridePitch=0;intercityGate.reset()}},regionalFlightGuideCounter:()=>{clearInput();return airRide?.guideToCounter()},regionalFlightGuideTerminal:()=>{clearInput();return airRide?.guideToTerminal()},regionalFlightGuideExit:()=>{clearInput();return airRide?.guideToExit()},regionalFlightGuidePlane:()=>{clearInput();return airRide?.guideToPlane()},regionalFlightTicket:()=>airRide?.buyTicket(),regionalFlightScan:()=>airRide?.scanTicket(),goIntercityTickets:transport.goIntercityTickets,buyIntercityTicket:type=>intercity?.foot?type==='platform'&&intercity.buyPlatformTicket?.():transport.buyIntercityTicket(type),goIntercityPlatform:transport.goIntercityPlatform,goIntercityGate:transport.goIntercityGate,scanIntercityTicket:transport.scanIntercityTicket,intercityBoard:transport.intercityBoard,intercityStart:()=>intercity?.start?.(),intercitySeat:(id)=>{const foot=!!intercity?.foot,ok=intercity?.seat?.(id);if(ok&&foot){clearInput();avatar.resetLocomotion(intercity.status().intercitySitting?'Sitting':undefined)}return ok},intercitySleep:(id)=>intercity?.sleep?.(id),intercityExit:()=>intercity?.requestExit?.(),intercityVisitTemple:()=>{clearInput();intercity?.visitTemple?.()},intercityVisitHighway:()=>{clearInput();intercity?.visitHighway?.()},intercityReturnToStation:()=>{clearInput();intercity?.returnToStation?.()},intercityGuideDoor:()=>{clearInput();intercity?.guideReturnDoor?.()},intercityReturn:()=>{if(intercity?.boardReturn?.()){clearInput();rideOrbit=0;ridePitch=intercity.isPrivate ? .22 : 0;intercityExterior=false;intercityGate.reset();worldAudio.clearRailPlatform()}},intercityCamera:()=>{if(intercity?.isPrivate){intercityExterior=!intercityExterior;rideOrbit=0;ridePitch=intercityExterior?0:.22;return}intercityViewMode=(intercityViewMode+1)%3;intercityExterior=intercityViewMode===2},intercityTerminalScan:()=>intercity?.scanTerminalGate?.(),railLiftAction:()=>{clearInput();return intercity?.railLiftAction?.()},guideRailExit:()=>{clearInput();return intercity?.guideRailExit?.()},guideRailGate:()=>{clearInput();return intercity?.guideRailGate?.()},guideRailTickets:()=>{clearInput();return intercity?.guideRailTickets?.()},buyRailReturnTicket:()=>{clearInput();return intercity?.buyRailReturnTicket?.()},guideCityBay:()=>{clearInput();return intercity?.guideCityBay?.()},privateRailGuideEngine:()=>{if(intercity?.isPrivate&&intercity.foot){clearInput();intercity.guideEngine?.()}},privateRailGuideExit:()=>{if(intercity?.isPrivate&&intercity.foot){clearInput();if(!intercity.guideExit())callbacks.current.onStatus?.('Walk toward the station exit.')}},intercityBackToCity:()=>{
        if(!intercity)return
        if(intercity.isPrivate&&['BBS','NAND'].includes(intercity.drive.atTerminal)){
          if(intercity.disembark()){clearInput();rideOrbit=0;ridePitch=CHASE_PITCH;intercityExterior=false;intercityGate.reset();worldAudio.updateIntercity(null);avatar.resetLocomotion();const p=intercity.getPosition();player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.visible=true;callbacks.current.onTransport?.({...intercity.status(),location:intercity.status().intercityMap})}
          return
        }
        if(!(intercity.isPrivate?intercity.canExit():intercity.foot?.code==='PURI'&&intercity.canLeaveTerminal?.()))return
        const wasPrivate=intercity.isPrivate;clearInput();intercity.release();intercity=null;worldAudio.updateIntercity(null);if(teleportTo('landmark:central')&&wasPrivate)transport.arrivePrivateRailPlatform?.()
       },
       cityTransitBuy:(mode,to)=>{if(airRide?.foot)airRide.cityTransitBuy?.(mode,to);else if(intercity?.foot)intercity.cityTransitBuy?.(mode,to);else if(region?.cityTransitBuy(mode,to))publishBeach();intercityGate.reset()},
       cityTransitScan:()=>{if(airRide?.foot)airRide.cityTransitScan?.();else if(intercity?.foot)intercity.cityTransitScan?.();else if(region?.cityTransitScan())publishBeach();intercityGate.reset()},
       cityTransitBoard:()=>{const ok=airRide?.foot?airRide.cityTransitBoard?.():intercity?.foot?intercity.cityTransitBoard?.():region?.cityTransitBoard();if(ok){clearInput();rideOrbit=0;ridePitch=CHASE_PITCH;intercityGate.reset();publishBeach()}},
       cityTransitExit:()=>{const ok=airRide?.foot?airRide.cityTransitExit?.():intercity?.foot?intercity.cityTransitExit?.():region?.cityTransitExit();if(ok){clearInput();intercityGate.reset();publishBeach()}},
       cityTransitSeat:()=>{const ok=airRide?.foot?airRide.cityTransitSeat?.():intercity?.foot?intercity.cityTransitSeat?.():region?.cityTransitSeat();if(ok){clearInput();const state=airRide?.foot?airRide.cityTransitStatus?.():intercity?.foot?intercity.cityTransitStatus?.():region?.cityTransitStatus();avatar.resetLocomotion(state?.seated?'Sitting':'Idle');intercityGate.reset();publishBeach()}},
       privateRailSelectRoute:id=>{if(intercity?.isPrivate&&intercity.selectRoute?.(id))intercityGate.reset()},privateRailChooseStation:(code,choice)=>{if(intercity?.isPrivate&&intercity.chooseStation?.(code,choice))intercityGate.reset()},privateRailContinue:()=>{if(intercity?.isPrivate&&intercity.continueJourney()){clearInput();rideOrbit=0;ridePitch=.22;intercityGate.reset()}},privateRailGuideParkReturn:()=>{if(intercity?.isPrivate&&intercity.foot){clearInput();intercity.guideParkReturn?.();intercityGate.reset()}},privateRailGuidePark:()=>{if(intercity?.isPrivate&&intercity.foot){clearInput();intercity.guidePark?.();intercityGate.reset()}},privateRailTurn:()=>{if(intercity?.isPrivate&&intercity.turnAround()){clearInput();rideOrbit=0;ridePitch=0}},
       metroPower:value=>{if(transport.zone==='train'&&!transport.passengerWalking)stick.y=-clamp(Number.isFinite(value)?value:0,0,1)},metroHorn:()=>{if(transport.zone==='train'&&!transport.passengerWalking)worldAudio.playMetroHorn()},
       privateRailPower:value=>{if(intercity?.isPrivate)stick.y=-clamp(Number.isFinite(value)?value:0,0,1)},privateRailHorn:()=>{if(intercity?.isPrivate)worldAudio.playPrivateRailHorn()},
       metroBackToRoof:transport.metroBackToRoof,goTicketMachine:transport.goTicketMachine,metroTicket:transport.metroTicket,metroGate:transport.metroGate,goStationBoarding:transport.goStationBoarding,
       requestMetroDrive:transport.requestMetroDrive,metroBoard:transport.metroBoard,metroExit:transport.metroExit,metroDoors:transport.metroDoors,metroSkip:transport.metroSkip,passengerSeatAction:transport.passengerSeatAction,transportCamera:()=>{rideOrbit=0;ridePitch=0;drag=null;transport.toggleCamera()},goStationLift:transport.goStationLift,metroCallLift:transport.metroCallLift,metroEnterLift:transport.metroEnterLift,
       metroTravelLift:transport.metroTravelLift,metroLeaveLift:transport.metroLeaveLift,goTemple:transport.goTemple,airportShuttleAction:transport.airportShuttleAction,airportPassengerAction:transport.airportPassengerAction,goAirportJet:transport.goAirportJet,selectAirportAircraft:transport.selectAirportAircraft,mountJet:()=>prepareDestination(()=>{rideOrbit=0;ridePitch=0;return transport.mountJet()}),exitJet:transport.exitJet,parkJet:transport.parkJet,
       muteAudio:value=>{engineAudio.setMuted(value);worldAudio.setMuted(value)},goTo,goToLift,stop,exitBeach,returnBeach,goPier,toggleBeachDoor,mountSki,dockSki,mountCar,exitCar,returnCar,leaveRegion,takeRegionalExit:id=>{if(region?.beginExit(id))publishBeach()},takeSakhigopalExit:()=>{if(region?.beginExit())publishBeach()},boardFleet,boardRegionalCar:()=>{if(region?.board()){avatar.setReligiousAttire(null);engineAudio.start(car);clearInput();publishBeach()}},regionalMetroTicket:()=>{if(region?.metroTicket())publishBeach()},regionalMetroScan:()=>{if(region?.metroScan())publishBeach()},regionalMetroBoard:()=>{if(region?.metroBoard()){clearInput();publishBeach()}},regionalMetroExit:()=>{if(region?.metroExit()){clearInput();publishBeach()}},regionalMetroSeat:()=>{if(region?.metroSeat())publishBeach()},regionalLiftFloor:level=>{if(region?.requestLiftFloor(level)){clearInput();publishBeach()}},continueRegionalDistrict:id=>{if(region?.continueDistrict(id))publishBeach()},returnRegionalHighway:()=>{if(region?.returnToHighway())publishBeach()},continueRegionalHighway:()=>{if(region?.continueHighway())publishBeach()},toggleConvertibleRoof,goGarage,goMotorcycles:()=>goGarage(true),returnToTower,goHelipad,mountHeli,parkHeli,dismountHeli,switchPilotView,lookAtTower,liftAction:actLift,seatAction:actSeat,doorAction:actDoor,joystick:(x,y)=>{stick.x=clamp(x,-1,1);stick.y=clamp(y,-1,1);if(Math.hypot(stick.x,stick.y)>.01)setAutoRun(false)},sprint:on=>{setBoostRun(on)},boost:on=>{if(on&&(transport?.zone==='lift'||(car&&!region?.onFoot)||ride||heli||seated))return;if(path.length||moving){const before=velocity.clone();stopPath();velocity.copy(before)}setBoostRun(on);if(on)setAutoRun(true)},autoRun:on=>{stopPath();stick.x=stick.y=0;if(!on)setBoostRun(false);setAutoRun(on)},flightStick:(x,y)=>{flightStick.x=clamp(x,-1,1);flightStick.y=clamp(y,-1,1)},key:(k,on)=>on?keys.add(k):keys.delete(k),interact:select,inspect,rotateChair:index=>{const chairs=world.agencyChairs.filter(c=>c.department===index);let nearest=null,distance=Infinity;for(const c of chairs){const d=c.base.getWorldPosition(point).distanceTo(player);if(d<distance){distance=d;nearest=c}}if(nearest)nearest.seat.rotation.y+=Math.PI/4},flipCard:index=>{const card=world.hanging.find(c=>c.index===index);if(card)card.flipped=!card.flipped},rotateProduct:index=>{const device=world.deviceGroups[index];if(device)device.rotation.y+=Math.PI/4}}
      const listen=(t,e,fn,opts)=>{t.addEventListener(e,fn,opts);cleanups.push(()=>t.removeEventListener(e,fn,opts))}
      listen(window,'pointerdown',()=>worldAudio.unlock(),{passive:true})
      const currentKeyboardMode=()=>airRide?(airRide.status().airFoot?'regionalFoot':'jet'):keyboardMode({intercity:intercity?{isPrivate:intercity.isPrivate,foot:intercity.foot}:null,regionalFoot:region?.onFoot,car:!!car,ski:!!ride,heli:!!heli,zone:transport.zone,passengerWalking:transport.passengerWalking})
      const canRun=()=>airRide?airRide.status().airFoot&&!airRide.seated:!seated&&!transport.seated&&!transport.liftTransferring&&!vehicleDoor&&!isMovingLift(journey)&&!(intercity&&(!intercity.isPrivate||intercity.foot)&&(intercity.status().intercitySitting||intercity.status().intercitySleeping))&&!region?.metroStatus()?.seated&&!region?.cityTransitStatus()?.seated&&!intercity?.cityTransitStatus?.()?.seated
      const keyboardActions={
        interact:()=>{
          const city=airRide?.foot?airRide.cityTransitStatus?.():intercity?.foot?intercity.cityTransitStatus?.():region?.cityTransitStatus()
          if(city){if(city.riding){if(city.seat)commands.current.cityTransitSeat();else if(city.canExit)commands.current.cityTransitExit();return}if(city.canBoard)return commands.current.cityTransitBoard();if(city.canScan)return commands.current.cityTransitScan()}
          if(intercity&&!intercity.isPrivate&&intercity.foot&&intercity.status().intercityTerminalGateNearby){commands.current.intercityTerminalScan();return}
          if(region?.onFoot){const m=region.metroStatus();if(m?.riding){if(m.seat)commands.current.regionalMetroSeat();else if(m.exit)commands.current.regionalMetroExit();return}if(m?.board)return commands.current.regionalMetroBoard();if(m?.canScan&&m.purchased&&!m.ticket)return commands.current.regionalMetroScan();if(m?.canBuy&&!m.purchased)return commands.current.regionalMetroTicket()}
          select()
        },
        stop:()=>{if(seated)actSeat();else stop();keys.clear();renderer.domElement.blur()},
        boost:()=>{if(canRun())commands.current.boost(!touchSprint)},
        autoRun:()=>{if(canRun())commands.current.autoRun(!autoRunning)},
        camera:()=>{if(airRide)commands.current.regionalFlightCamera();else if(intercity)commands.current.intercityCamera();else if(heli)switchPilotView();else commands.current.transportCamera()},
        horn:()=>intercity?.isPrivate?commands.current.privateRailHorn():commands.current.metroHorn(),
        metroDoors:()=>transport.metroDoors(),skipStation:()=>transport.skipNextStation(),
        startJourney:()=>{if(intercity?.status().intercityPhase==='boarding')intercity.start()},
        switchRailRoute:()=>{if(intercity?.isPrivate){const active=intercity.drive.pendingRoute??intercity.drive.route.id;commands.current.privateRailSelectRoute(active==='compact'?'mapped':'compact')}},continueTrain:()=>commands.current.privateRailContinue(),turnTrain:()=>commands.current.privateRailTurn(),roof:()=>toggleConvertibleRoof(),
        park:()=>{if(airRide)commands.current.regionalFlightAutopilot();else if(heli)parkHeli();else if(ride)dockSki();else if(transport.zone==='jet')transport.parkJet();else if(car&&!region?.freeDrive)returnCar()},
        exit:()=>{if(airRide&&!airRide.foot){exitRegionalFlight();return}const city=airRide?.foot?airRide.cityTransitStatus?.():intercity?.foot?intercity.cityTransitStatus?.():region?.cityTransitStatus();if(city?.riding){if(city.canExit)commands.current.cityTransitExit();return}if(airRide?.foot){commands.current.regionalFlightGuideExit();return}if(intercity){if(intercity.isPrivate||intercity.foot)commands.current.intercityBackToCity();else if(intercity.status().intercityCanExit)intercity.requestExit();return}if(region?.onFoot){if(region.metroStatus()?.exit)commands.current.regionalMetroExit();return}if(heli)dismountHeli();else if(ride)dockSki();else if(car)exitCar();else if(transport.zone==='jet')transport.exitJet();else if(transport.zone==='train')transport.metroExit();else if(transport.zone==='lift')transport.metroLeaveLift()},
        door:()=>{if(currentOfficeDoor())actDoor();else if(isGround(journey)&&atExit(player.x,player.z))toggleBeachDoor()},
        lift:()=>{if(seated)actSeat();if(transport.zone)transport.keyboardLift();else if(liftAction(journey,player)==='call')actLift();else goToLift()},
      }
      function chooseKeyboardFloor(n){
        if(region?.onFoot){const l=region.liftStatus();if(l?.near&&!l.moving&&n-1<l.max)commands.current.regionalLiftFloor(n-1);return}
        if(transport.zone==='lift'){if(n===1||n===2)transport.metroTravelLift(n===1?'street':'platform');return}
        if(liftAction(journey,player)==='choose'&&n<=3)actLift(['G','20','H'][n-1])
      }
      listen(window,'keydown',createGameKeydown({
        getMode:currentKeyboardMode,overlayOpen:()=>prefs.current.overlayOpen,
        onOverlayEscape:()=>{stop();keys.clear()},
        onAction:action=>{worldAudio.unlock();if(action.startsWith('floor'))chooseKeyboardFloor(Number(action.slice(5)));else keyboardActions[action]?.()},
        onHold:k=>{worldAudio.unlock();if(['s','arrowdown',' '].includes(k)){if(intercity?.isPrivate)commands.current.privateRailPower(0);else if(transport.zone==='train'&&!transport.passengerWalking)commands.current.metroPower(0)};if(k!=='shift')setAutoRun(false);keys.add(k)},
      }))
      listen(window,'keyup',e=>keys.delete(e.key.toLowerCase()))
      listen(window,'blur',()=>{stop();drag=null})
      listen(window,'orientationchange',()=>{stop();drag=null})
      listen(renderer.domElement,'pointerdown',e=>{
        if(drag||(e.button!==0&&e.pointerType==='mouse'))return
        renderer.domElement.focus({preventScroll:true})
        drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,id:e.pointerId,moved:false,touch:e.pointerType!=='mouse'}
        // Hold the actual 3D power/brake handle to drive; releasing or
        // cancelling the pointer stops that control. Camera drags elsewhere
        // and existing keyboard/touch pedals remain fully independent.
        if(intercity?.isPrivate&&!intercity.foot&&!intercityExterior){const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);drag.cabControl=intercity.controlAt(ray)}
        try{renderer.domElement.setPointerCapture(e.pointerId)}catch{/* pointer already released */}
      })
      listen(renderer.domElement,'pointermove',e=>{
        if(!drag||drag.id!==e.pointerId||drag.cabControl)return
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y
        if(drag.moved||Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>5){
          drag.moved=true
          if(moving)stopPath();if(airRide||intercity||ride||(car&&!region?.onFoot)||heli||transport?.mounted()){const next=airRide?transportCameraLook(rideOrbit,ridePitch,dx,dy,drag.touch,!airExterior&&!airRide.status().airFoot):intercity?transportCameraLook(rideOrbit,ridePitch,dx,dy,drag.touch,!intercityExterior):['train','lift'].includes(transport?.zone)?transportCameraLook(rideOrbit,ridePitch,dx,dy,drag.touch,transport.zone==='lift'||transport.interiorCamera,transport.zone==='lift'):cameraLook(rideOrbit,ridePitch,dx,dy,drag.touch,true);rideOrbit=next.yaw;ridePitch=next.pitch}else{const next=cameraLook(yaw,pitch,dx,dy,drag.touch,!!transport?.zone||outdoors||isRoofLanding(journey)&&player.z<36);yaw=next.yaw;pitch=next.pitch}
        }
        drag.x=e.clientX;drag.y=e.clientY
      })
      listen(renderer.domElement,'pointerup',e=>{
        if(!drag||drag.id!==e.pointerId)return
        const click=!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6
        drag=null;if(!click||airRide||intercity||seated||ride||car||heli||transport?.mounted())return
        const rect=renderer.domElement.getBoundingClientRect()
        ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera)
        const hit=journey.phase==='complete'?ray.intersectObjects(world.targets.filter(o=>visible(o)&&o.userData.hotspot.room===roomAt(player.x,player.z)),false)[0]:null
        if(hit&&hit.distance<20){
          stop();const target=hit.object.userData.hotspot
          callbacks.current.onSelect(target);inspect(target.room,target.index);return
        }
        floor.constant=-player.y
        if(ray.ray.intersectPlane(floor,point)&&walkable(point.x,point.z)){
          const route=transport?.zone?groundRoute([point.x,point.z],.85):journey.phase==='complete'?findPath(getPosition(),[point.x,point.z],world.colliders):isRoofLanding(journey)?groundRoute([point.x,point.z],1):straightRoute([point.x,point.z])
          if(route.length){stop();path=route;destination=null;lookAt=null;moving=true}
        }
      })
            listen(renderer.domElement,'pointercancel',()=>drag=null)
      listen(renderer.domElement,'lostpointercapture',()=>drag=null)
      listen(renderer.domElement,'wheel',e=>{e.preventDefault();zoom=clamp(zoom+e.deltaY*.006,1.8,4.8)},{passive:false})
      let paused=false,contextLost=false,rebuildReflection=false,recoveryTimer=0,firstFrame=true,touch=window.matchMedia('(pointer: coarse)').matches
      const resolution=createResolutionController()
      let lastActivity=performance.now(),pendingResize=false
      const simulationCadence=createFrameCadence(),renderCadence=createFrameCadence()
      const diagnostics=new URLSearchParams(window.location.search).has('perf')?{frames:0,started:performance.now(),samples:[],last:null}:null
      let perfPanel=null
      if(diagnostics){perfPanel=document.createElement('div');perfPanel.setAttribute('data-testid','performance-overlay');perfPanel.style.cssText='position:absolute;left:10px;bottom:90px;z-index:45;pointer-events:none;padding:5px 8px;background:#10251ddd;color:white;font:11px monospace;white-space:pre;border-radius:6px';el.appendChild(perfPanel);cleanups.push(()=>perfPanel?.remove())}
      const renderFrame=(time,limit=0)=>{
        if(warming)return false
        const fps=limit||targetFrameRate({touch,quality:prefs.current.quality})
        // Active frames already passed the simulation timer.
        if(limit){
          resolution.reset()
          if(!renderCadence.due(time,fps))return false
        }else{
          renderCadence.reset()
          if(readySent&&prefs.current.quality==='auto'&&resolution.sample(time,fps))pendingResize=true
        }
        // Reallocating the drawing buffer mid-drag causes a visible hitch.
        if(pendingResize&&!drag)size()
        const start=diagnostics?performance.now():0
        vegetation?.update(camera.position,time,{quality:touch&&prefs.current.quality==='auto'?'low':prefs.current.quality,reducedMotion:prefs.current.reducedMotion});drawView(camera)
        if(diagnostics){const now=performance.now();diagnostics.frames++;if(diagnostics.last!==null)diagnostics.samples.push(time-diagnostics.last);diagnostics.last=time;if(now-diagnostics.started>=1000){const f=diagnostics.frames*1000/(now-diagnostics.started),p95=diagnostics.samples.slice().sort((a,b)=>a-b)[Math.floor(diagnostics.samples.length*.95)]??0;perfPanel.textContent=`FPS ${f.toFixed(1)} / ${fps} · p95 ${p95.toFixed(1)}ms\nCalls ${renderer.info.render.calls} · triangles ${renderer.info.render.triangles.toLocaleString()}\nRender CPU ${(now-start).toFixed(1)}ms · DPR ${renderer.getPixelRatio().toFixed(2)}`;diagnostics.started=now;diagnostics.frames=0;diagnostics.samples=[]}}return true}
      const pause=()=>{paused=true;engineAudio.pause();worldAudio.pause();stop();drag=null;cancelAnimationFrame(frame);frame=0;clearTimeout(recoveryTimer)}
      const waitForGraphics=()=>{
        callbacks.current.onRecovering?.(true);clearTimeout(recoveryTimer)
        if(!document.hidden)recoveryTimer=setTimeout(()=>{if(contextLost&&!disposed)callbacks.current.onError('The graphics context could not recover. Reload to try again.')},8000)
      }
      cleanups.push(()=>clearTimeout(recoveryTimer))
      const drawingSize=new THREE.Vector2()
      const size=()=>{
        const w=el.clientWidth,h=el.clientHeight
        if(!w||!h)return
        const q=prefs.current.quality||'auto'
        touch=window.matchMedia('(pointer: coarse)').matches
        resolution.reset()
        pendingResize=false
        const ratio=worldPixelRatio(w,h,devicePixelRatio,touch,q,resolution.scale)
        renderer.getSize(drawingSize)
        if(drawingSize.x!==w||drawingSize.y!==h||renderer.getPixelRatio()!==ratio)renderer.setDrawingBufferSize(w,h,ratio)
        camera.aspect=w/h;camera.updateProjectionMatrix()
        renderer.shadowMap.enabled=q!=='low'&&!(q==='auto'&&(w<700||touch))
        lastQuality=q
      }
      resize=new ResizeObserver(size);resize.observe(el);size()
      const applyViewVisibility=(view,current,time)=>{
        const onFootInside=!transport.zone&&!outdoors&&!heli&&!car&&!ride
        const inReception=onFootInside&&current==='reception'&&isGround(journey)&&!isMovingLift(journey)
        const showExterior=inReception
          ?receptionVisibility.show(view,{fullyInside:true})
          :exteriorVisibility.show(view,current,{fullyInside:onFootInside&&journey.phase==='complete',shadows:renderer.shadowMap.enabled})
        receptionView=inReception&&showExterior?view:null
        tower.coast.visible=showExterior
        // The atmosphere is an expensive full-screen shader. An opaque
        // interior with no visible exterior cannot show it.
        sky.visible=showExterior
        // Sky writes no depth and sits at the far plane. In reception,
        // draw it after opaque surfaces so the GPU can reject wall/ceiling
        // fragments before running the atmosphere shader. Transparent
        // glazing still renders afterward as usual.
        sky.renderOrder=inReception?10000:-100
        if(showExterior)stream.prepare(view,inReception)
        transport.setExteriorVisible(showExterior)
        transport.updateVisibility(view.position,time,prefs.current.quality)
        tower.drive.updateVisibility(view.position,car||vehicleDoor?.vehicle,prefs.current.quality)
      }
      warmup=async()=>{
        if(disposed||contextLost||document.hidden)return
        warming=true
        const initialYaw=yaw,initialPitch=pitch
        try{
          // The live view has already rendered. Cover the first drag in
          // both directions before spending remaining time on wider turns.
          await warmStartupViews({
            angles:[-.25,.25,-.52,.52,-Math.PI/2,Math.PI/2,Math.PI],required:4,
            active:()=>!disposed&&!contextLost&&!document.hidden,
            nextFrame:()=>new Promise(resolve=>requestAnimationFrame(resolve)),
            now:()=>performance.now(),
            draw:offset=>{
              warmCamera.copy(camera,false)
              const angle=initialYaw+offset,d=safeCameraDistance(player.x,player.z,angle,zoom,walkable)
              const pose=chasePose(player,angle,initialPitch,d,zoom,inCab(player.x,player.z,.05))
              warmCamera.position.set(...pose.position);warmCamera.lookAt(...pose.target)
              applyViewVisibility(warmCamera,active,performance.now())
              sky.position.copy(warmCamera.position)
              // Keep the same projections, materials and shader variants.
              // Only a tiny area needs fragments for the hidden warmup.
              renderer.setScissor(0,0,8,8)
              renderer.setScissorTest(true)
              try{drawView(warmCamera)}
              finally{renderer.setScissorTest(false)}
            }
          })
        }finally{
          warming=false
          if(!disposed&&!contextLost&&!document.hidden){
            applyViewVisibility(camera,active,performance.now())
            sky.position.copy(camera.position)
            // Restore the live camera before the loader fades.
            drawView(camera)
          }
        }
      }
      const loop=time=>{
        frame=0
        if(disposed||paused||contextLost||document.hidden)return
        // Start compiling the first view while assets load. Loader callbacks and
        // warmup have their own scheduling and do not need a second game loop.
        if(warming||(rendered&&!assetsSettled&&!readySent)||railPreparing||teleportPreparing){frame=requestAnimationFrame(loop);return}
        if(lastQuality!==prefs.current.quality)size()
        if(!simulationCadence.due(time,targetFrameRate({touch,quality:prefs.current.quality}))){frame=requestAnimationFrame(loop);return}
        const elapsed=Math.max(0,(time-last)/1000),dt=Math.min(.05,elapsed);last=time
        if(!airRide&&transport.zone!=='jet'&&transport.zone!=='airportPassenger'){applyFlightViewRange(camera,scene.fog,'ground');worldAudio.updateAircraft(null)}
        if(airRide){
          const before=player.clone(),wasFoot=airRide.status().airFoot,m=movementInput(keys,stick,autoRunning,touchSprint),p=airRide.update(dt,regionalFlightInput(keys,stick,m,rideOrbit,wasFoot,flightStick)),u=airRide.status()
          worldAudio.updateAircraft(airRide.aircraftAudioState(!airExterior))
          if(wasFoot!==u.airFoot){clearInput();rideOrbit=0;ridePitch=0;intercityGate.reset()}
          if(p){
           player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.rotation.set(0,p.heading,0);avatar.setReligiousAttire(null)
           const targets=airRide.rideTargets(),sitting=airRide.seated
           if(targets&&!u.airFoot)airRide.privateJet.body.getWorldQuaternion(avatar.root.quaternion)
           avatar.update(dt,sitting?0:Math.min(5,Math.hypot(player.x-before.x,player.z-before.z)/Math.max(dt,.001)),prefs.current.reducedMotion,sitting,targets?sampleRideTargets(targets.grips,targets.feet,regionalRideCache):null,null)
           const view=airRide.cameraView(rideOrbit,ridePitch,airExterior);camera.position.copy(view.position);focus.copy(view.target);camera.lookAt(focus);avatar.root.visible=u.airFoot||airExterior
          }
          sky.visible=true;sky.renderOrder=-100;sky.position.copy(camera.position);atmosphere.time.value=time*.001;scene.fog.color.setHex(0xa5c4d4);applyFlightViewRange(camera,scene.fog,u.airFoot?'regionalFoot':'regionalFlight')
          light.position.set(player.x,player.y+3.6,player.z);sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
          if(intercityGate.due(time)){const data=regionalFlightHud(u,{seated:airRide.seated,exterior:airExterior}),key={...data,location:mapHudKey(data.location),airMap:null};if(!equalHudSnapshot(lastAirUi,key)){lastAirUi=key;callbacks.current.onTransport?.(data)}}
          try{renderFrame(time)}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}frame=requestAnimationFrame(loop);return
        }
        if(intercity?.isPrivate&&intercity.foot){
          const m=movementInput(keys,stick,autoRunning,touchSprint),footDt=footSimulationDelta(elapsed,true),before=player.clone(),p=intercity.update(footDt,{forward:m.forward,side:m.side,orbit:rideOrbit,pace:m.speed,inside:false}),u=intercity.status()
          if(!intercity.foot){clearInput();rideOrbit=0;ridePitch=.22;intercityExterior=false;intercityGate.reset();worldAudio.clearRailPlatform();frame=requestAnimationFrame(loop);return}
          if(p){player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.rotation.set(0,p.heading,0);avatar.root.visible=true;avatar.update(footDt,p.seated?0:p.transitRiding?Math.hypot(m.forward,m.side)>.05?2.6:0:Math.hypot(player.x-before.x,player.z-before.z)/Math.max(footDt,.001),prefs.current.reducedMotion,!!p.seated,null,p.seated?null:()=>player.y);const view=intercity.cityTransitCamera?.(rideOrbit,ridePitch)??outdoorChasePose(player,(p.controlHeading??p.heading)+Math.PI+rideOrbit,ridePitch,4.3,4.3);camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus)}
          if(u.intercityTerminalGatePaid)worldAudio.queueRailPlatform('blue',{station:'BBS',direction:-1});else if(lastIntercityUi?.intercityTerminalGatePaid)worldAudio.clearRailPlatform()
          sky.visible=true;sky.renderOrder=-100;sky.position.copy(camera.position);atmosphere.time.value=time*.001;scene.fog.color.setHex(0xa5c4d4);scene.fog.near=110;scene.fog.far=950;light.position.set(player.x,player.y+3.6,player.z);sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
          if(intercityGate.due(time)){const data={...u,location:u.intercityMap};const key={...data,intercityMap:mapHudKey(u.intercityMap),location:null};if(!equalHudSnapshot(lastIntercityUi,key)){lastIntercityUi=key;callbacks.current.onTransport?.(data)}}
          try{renderFrame(time)}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}frame=requestAnimationFrame(loop);return
        }
        if(intercity?.isPrivate){
          const throttle=keys.has('w')||keys.has('arrowup')||drag?.cabControl==='power'?1:Math.max(0,-stick.y),brake=keys.has('s')||keys.has('arrowdown')||keys.has(' ')||drag?.cabControl==='brake'?1:Math.max(0,stick.y)
          const wasAtStation=intercity.drive.state.phase==='stationStop',p=intercity.update(dt,{throttle,brake,inside:!intercityExterior}),u=intercity.status();if(!wasAtStation&&u.intercityPhase==='stationStop')clearInput()
          if(p){player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.visible=false;const view=intercity.cameraView(rideOrbit,ridePitch,intercityExterior);camera.position.copy(view.position);focus.copy(view.target);camera.lookAt(focus)}
          const ds=intercity.drive.state
          worldAudio.updateIntercity({privateDriver:true,type:'blue',speed:ds.physicalSpeed,bridge:intercity.bridgeMix?.()??railBridgeMix(ds.distance),phase:ds.phase,doors:0,stationStops:ds.stationStops,direction:ds.direction,station:ds.station})
          sky.visible=true;sky.renderOrder=-100;sky.position.copy(camera.position);atmosphere.time.value=time*.001;scene.fog.color.setHex(0xa5c4d4);scene.fog.near=110;scene.fog.far=950;light.position.set(player.x,player.y+3.6,player.z);sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
          if(intercityGate.due(time)){const data={...u,intercityExterior,location:u.intercityMap};const key={...data,intercityMap:mapHudKey(data.intercityMap),location:null};if(!equalHudSnapshot(lastIntercityUi,key)){lastIntercityUi=key;callbacks.current.onTransport?.(data)}}
          try{renderFrame(time)}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}frame=requestAnimationFrame(loop);return
        }
        if(intercity){
          const wasFoot=!!intercity.foot,m=movementInput(keys,stick,autoRunning,touchSprint),before=player.clone(),railDt=wasFoot?footSimulationDelta(elapsed,true):dt,p=intercity.update(railDt,{forward:m.forward,side:m.side,orbit:rideOrbit,running:m.speed>1.7,inside:!intercityExterior}),u=intercity.status()
          if(wasFoot&&!intercity.foot){clearInput();rideOrbit=0;ridePitch=0;intercityExterior=false;intercityViewMode=0;intercityGate.reset();worldAudio.clearRailPlatform();frame=requestAnimationFrame(loop);return}
          if(p){player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.rotation.set(0,p.heading,0)
           const asleep=u.intercitySleeping,sitting=u.intercitySitting
           avatar.setReligiousAttire(u.intercityVisitorInsideTemple?'temple':null)
           if(asleep){avatar.root.rotation.setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,p.heading,0,'YXZ')));avatar.root.position.x-=Math.sin(p.heading)*.82;avatar.root.position.z-=Math.cos(p.heading)*.82;avatar.root.position.y+=.12}
           avatar.update(railDt,asleep||sitting?0:u.intercityFoot&&!p.transitRiding?Math.min(4.8,Math.hypot(player.x-before.x,player.z-before.z)/Math.max(railDt,.001)):Math.hypot(m.forward,m.side)>.05?(m.speed>1.7?4.8:2.7):0,prefs.current.reducedMotion,sitting,null,null)
           if(u.intercityFoot||intercityExterior){const d=u.intercityFoot?4.3:21,view=intercity.cityTransitCamera?.(rideOrbit,ridePitch)??outdoorChasePose(player,(p.controlHeading??p.heading)+Math.PI+rideOrbit,ridePitch,d,d);camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus);avatar.root.visible=true}
           else if(intercityViewMode===1||asleep){const view=intercity.passengerCamera(rideOrbit,ridePitch);camera.position.copy(view.position);focus.copy(view.target);camera.lookAt(focus);avatar.root.visible=!view.hideAvatar}
           else {const h=(p.controlHeading??p.heading)+rideOrbit,a=clamp(-ridePitch,-1.05,.85),origin=player.clone();origin.y+=asleep?.20:sitting?1.12:1.55;camera.position.copy(origin);focus.copy(origin).add(new THREE.Vector3(Math.sin(h)*Math.cos(a),Math.sin(a),Math.cos(h)*Math.cos(a)).multiplyScalar(8));camera.lookAt(focus);avatar.root.visible=false}
          }
          if(u.intercityFoot&&u.intercityTerminal==='BBS'&&u.intercityTerminalGatePaid)worldAudio.queueRailPlatform(u.intercityType,{station:'BBS',direction:-1})
          if(u.intercityVisitAvailable||u.intercityTerminal==='BBS'&&!u.intercityTerminalGatePaid)worldAudio.updateIntercity(null);else worldAudio.updateIntercity({type:u.intercityType,speed:intercity.journey.state.physicalSpeed,bridge:railBridgeMix(intercity.journey.state.distance),phase:u.intercityPhase,doors:intercity.journey.state.doors,stationStops:intercity.journey.state.stationStops,direction:intercity.journey.state.trip.direction,station:intercity.journey.state.station?.code})
          sky.visible=true;sky.renderOrder=-100;sky.position.copy(camera.position);atmosphere.time.value=time*.001;scene.fog.color.setHex(0xa5c4d4);scene.fog.near=110;scene.fog.far=950;light.position.set(player.x,player.y+3.6,player.z);sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
          if(intercityGate.due(time)){const data={...u,intercityViewMode,zone:'intercity',stationName:u.intercityStation??'Puri–Bhubaneswar Railway',passengerWalking:true,passengerSeated:u.intercitySitting||u.intercitySleeping,location:u.intercityMap};const key={...data,intercityMap:mapHudKey(data.intercityMap),location:null};if(!equalHudSnapshot(lastIntercityUi,key)){lastIntercityUi=key;callbacks.current.onTransport?.(data)}}
          try{renderFrame(time)}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}frame=requestAnimationFrame(loop);return
        }
        if(region&&car){
          const throttle=keys.has('w')||keys.has('arrowup')||drag?.cabControl==='power'?1:Math.max(0,-stick.y),brake=keys.has('s')||keys.has('arrowdown')||keys.has(' ')||drag?.cabControl==='brake'?1:Math.max(0,stick.y),steer=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)||stick.x
          if(region.onFoot){
            const forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)-stick.y+(autoRunning?1:0),side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stick.x
            const dx=-Math.sin(yaw)*forward+Math.cos(yaw)*side,dz=-Math.cos(yaw)*forward-Math.sin(yaw)*side
            const old=region.mapPosition(),p=region.walk({x:dx,z:dz,boost:touchSprint||keys.has('shift')},dt),current=region.mapPosition()
            if(p){player.set(p.x,p.y,p.z);avatar.root.position.copy(player);avatar.root.visible=true;avatar.root.rotation.set(0,p.heading,0);avatar.setReligiousAttire(p.attire?'temple':null);avatar.update(dt,p.metroRiding?(p.seated?0:p.walkSpeed):Math.hypot(current.x-old.x,current.z-old.z)/Math.max(dt,.001),prefs.current.reducedMotion,!!p.seated,null,p.seated?null:()=>p.y)}
            const view=region.metroCamera(yaw,pitch)??outdoorChasePose(player,yaw,pitch,4.4,4.4);camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus)
          }else{
          stepVehicleArticulation(car,dt,prefs.current.reducedMotion)
          region.update(canMoveWithArticulation(car)&&!exitCarRequest?{throttle,brake,steer,handbrake:keys.has(' ')}:{throttle:0,brake:0,steer:0,handbrake:true},dt)
          if(exitCarRequest&&Math.abs(car.speed)<=.15){const req=exitCarRequest;exitCarRequest=null;exitCar(req.after);frame=requestAnimationFrame(loop);return}
          if(!exitCarRequest&&region.shouldReturnCity){leaveRegion(true);frame=requestAnimationFrame(loop);return}
          car.riderAnchor.getWorldPosition(player);car.body.getWorldQuaternion(avatar.root.quaternion)
          avatar.root.position.copy(player);avatar.root.visible=true
          avatar.update(dt,0,prefs.current.reducedMotion,true,sampleRideTargets(car.grips,car.feet,regionalRideCache,{bike:car.kind==='motorcycle'?car:null}),null)
          const chase=car.kind==='motorcycle'?4.4:6.5,view=outdoorChasePose(player,car.heading+Math.PI+rideOrbit,ridePitch,chase,chase)
          camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus)
          engineAudio.update(car,throttle,dt)
          }
          sky.visible=true;sky.renderOrder=-100;sky.position.copy(camera.position);atmosphere.time.value=time*.001
          scene.fog.color.setHex(0xa5c4d4);scene.fog.near=region.driver.route==='dhauli'?270:100;scene.fog.far=region.driver.route==='dhauli'?2000:640
          light.position.set(player.x,player.y+3.6,player.z);sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
          const regionalMetro=region.metroStatus();worldAudio.updateMetro(regionalMetro?.riding?{speed:regionalMetro.physicalSpeed,doors:regionalMetro.doors,phase:regionalMetro.phase,stationStops:regionalMetro.stationStops}:null);worldAudio.updateMetroAnnouncement(regionalMetro?.riding&&regionalMetro.stationStops>0?{eventId:regionalMetro.announcementId,stationId:regionalMetro.announcedStation===0?'esplanade':'rasulgarh',audible:true}:null)
          publishBeach(false,time)
          try{renderFrame(time);if(firstFrame){firstFrame=false;callbacks.current.onRecovering?.(false)}}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}
          frame=requestAnimationFrame(loop);return
        }

        const was=journey.phase;tickLift(journey,Math.min(elapsed,2),prefs.current.reducedMotion,()=>worldAudio.arrival());tower.update(journey,time,{drive:!car&&!(transport.zone==='train'&&transport.interiorCamera),beach:!ride&&!(transport.zone==='train'&&transport.interiorCamera),heli:!heli&&!(transport.zone==='train'&&transport.interiorCamera)});tower.updateBeachDoor(dt)
        if(outdoors||transport.zone==='street')fleet.sync(tower.root,localFleetPoint(),PURI_MAP_OFFSET);else fleet.hide()
        if(!transport.zone){
          if(isMovingLift(journey))player.y=journey.height
          else if(isTopLanding(journey))player.y=TOWER_HEIGHT
          else if(isRoofLanding(journey))player.y=ROOF_HEIGHT
        }
        if(seated){clearInput();if(path.length||moving)stopPath();velocity.set(0,0)}
        if(was!=='exit'&&journey.phase==='exit'){yaw=0;pitch=CHASE_PITCH;zoom=CHASE_ZOOM;avatar.root.rotation.y=Math.PI}
        if(finishLanding(journey,player)){zoom=CHASE_ZOOM;publishJourney()}
        publishJourney(false,time);world.updateOfficeDoors(dt,prefs.current.reducedMotion);if(seatDoorGate.due(time)){publishSeat();publishDoor()}
        for(const v of tower.drive.vehicles)stepVehicleArticulation(v,dt,prefs.current.reducedMotion)
        advanceCarDoor(dt)
        if(exitCarRequest&&car===exitCarRequest.vehicle&&Math.abs(car.speed)<=.55){
          const req=exitCarRequest;exitCarRequest=null;exitCar(req.after)
        }else if(exitCarRequest&&car!==exitCarRequest.vehicle)exitCarRequest=null
        const doorLocked=!!vehicleDoor&&vehicleDoor.phase!=='approach'
        const oldX=player.x,oldZ=player.z
        transport.recognizeTowerRoof(isRoofLanding(journey)&&!heli&&!ride&&!car)
        transport.recognizeStreetLift(outdoors&&isGround(journey)&&!heli&&!ride&&!car&&!seated)
        const aircraftAttitude=transport.zone==='jet'?jetAttitudeInput(keys,stick,flightStick):null
        const transportInput={throttle:keys.has('w')||keys.has('arrowup')?1:Math.max(0,-stick.y),brake:keys.has('s')||keys.has('arrowdown')||(transport.zone==='train'&&!transport.passengerWalking&&keys.has(' '))?1:Math.max(0,stick.y),
          steer:aircraftAttitude?.steer??((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)||stick.x),
          vertical:aircraftAttitude?.vertical??((keys.has('r')?1:0)-(keys.has('f')?1:0)),handbrake:keys.has(' ')}
        transport.step(dt,transportInput,time);worldAudio.updateAircraft(transport.aircraftAudioState());worldAudio.updateMetro(transport.metroAudioState());worldAudio.updateMetroAnnouncement(transport.metroAnnouncementState())
        if(doorLocked&&!car){clearInput();velocity.set(0,0)}
        else if(transport.passengerWalking){const m=movementInput(keys,stick,autoRunning,touchSprint);transport.movePassengerWalk(m.forward,m.side,dt,rideOrbit,m.speed>1.7);velocity.set(0,0);yaw=transport.heading+Math.PI}
        else if(transport.mounted()&&!transport.walkInLift){velocity.set(0,0);yaw=transport.heading+Math.PI}
        else if(heli){
          const h=heli.flight,forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),turn=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),vertical=(keys.has('r')||keys.has(' ')?1:0)-(keys.has('f')?1:0)
          stepHelicopter(h,forward,turn,vertical,dt,true);worldAudio.updateHelicopter(h);heli.update(time*.001);heli.rig.updateMatrixWorld(true);heli.anchor.getWorldPosition(player);yaw=h.heading+Math.PI;heli.body.getWorldQuaternion(avatar.root.quaternion);velocity.set(0,0)
        }else if(ride||car){
          const vehicle=ride||car
          const throttle=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)
          const steer=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)
          if(ride){stepSki(ride,throttle||-stick.y,steer||stick.x,dt,tower.beach.skis);worldAudio.updateSki(ride,throttle||-stick.y);tower.beach.update(time*.001)}else{
           if(doorLocked||!canMoveWithArticulation(car)){clearInput();car.speed=0;car.steer=0;engineAudio.update(car,0,dt)}
           else{const stopping=!!exitCarRequest;const power=stopping?0:throttle||-stick.y;stepCar(car,power,stopping?0:steer||stick.x,dt,[...tower.drive.vehicles,...localFleetObstacles()],stopping||keys.has(' '));engineAudio.update(car,power,dt)}
           if(!exitCarRequest&&atPuriHighwayGate(car.x,car.z,car.heading)&&car.speed>.2&&enterRegion()){frame=requestAnimationFrame(loop);return}
           tower.drive.update(undefined,dt)
          }
          vehicle.rig.updateMatrixWorld(true);vehicle.riderAnchor.getWorldPosition(player)
          yaw=vehicle.heading+Math.PI;vehicle.body.getWorldQuaternion(avatar.root.quaternion);velocity.set(0,0)
        }else{
        if(transport.walkInLift)yaw=transport.heading+Math.PI+rideOrbit
        const footDt=footSimulationDelta(elapsed,transport.railwayVisit||transport.zone==='platform'||!transport.zone&&isRoofLanding(journey))
        const {forward:f,side:s,speed}=movementInput(keys,stick,autoRunning,touchSprint)
        const manual=f!==0||s!==0
        if(manual){
          if(moving)stopPath()
          velocity.x=approachVelocity(velocity.x,(-Math.sin(yaw)*f+Math.cos(yaw)*s)*speed,footDt,touchSprint?BOOST_ACCELERATION:5.2)
          velocity.y=approachVelocity(velocity.y,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*speed,footDt,touchSprint?BOOST_ACCELERATION:5.2)
        }else if(path.length){
          const target=path[0],dx=target[0]-player.x,dz=target[1]-player.z,dist=Math.hypot(dx,dz)
          if(dist<.12){
            path.shift()
            if(!path.length){
              if(destination){yaw=roomHeading(destination);pitch=CHASE_PITCH}
              if(lookAt){yaw=Math.atan2(player.x-lookAt[0],player.z-lookAt[1]);pitch=CHASE_PITCH}
              stop()
            }
          }else{
            const rate=destination||pathRun?SPRINT_SPEED:WALK_SPEED
            velocity.set(approachVelocity(velocity.x,dx/dist*rate,footDt),approachVelocity(velocity.y,dz/dist*rate,footDt))
            if(dist<rate*footDt)velocity.set(dx/footDt,dz/footDt)
            if((destination||lookAt)&&!prefs.current.reducedMotion){
              const desired=Math.atan2(-dx,-dz)
              yaw+=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw))*Math.min(1,dt*4)
            }
          }
        }else velocity.set(approachVelocity(velocity.x,0,footDt),approachVelocity(velocity.y,0,footDt))
        // Keep each 16cm railway movement substep on solid supported floor;
        // a boosted walk cannot drop through its bridge or stair guardrails.
        if(transport.zone==='airport')sweepFootMovement(player,velocity.x*footDt,velocity.y*footDt,transport.walkableAirportMovement,()=>{player.y=transport.onFootHeight(player.x,player.z)})
        else if(transport.railwayVisit)sweepFootMovement(player,velocity.x*footDt,velocity.y*footDt,transport.walkableRailMovement,()=>{player.y=transport.onFootHeight(player.x,player.z)})
        else sweepFootMovement(player,velocity.x*footDt,velocity.y*footDt,walkable)
                if((autoRunning||touchSprint)&&dt>0){
          blockedTime=Math.hypot(player.x-oldX,player.z-oldZ)<.001?blockedTime+dt:0
          if(blockedTime>.4){setAutoRun(false);setBoostRun(false);velocity.set(0,0);callbacks.current.onStatus?.('Auto run stopped at an obstacle.')}
        }
        if(moving&&dt>0&&Math.hypot(player.x-oldX,player.z-oldZ)<.0001&&velocity.length()>.1){
          stop();callbacks.current.onStatus?.('Path blocked. Choose another point.')
        }
        if(transport.zone&&!seated){player.y=transport.zone==='street'&&puriFleetClearance(player.x,player.z,true)>-.1?worldGroundHeight(player.x,player.z)+.085:transport.onFootHeight(player.x,player.z);if(transport.afterWalk()){Object.assign(journey,newJourney(),{phase:'roof',floor:'H',height:ROOF_HEIGHT});player.y=ROOF_HEIGHT;publishJourney()}}
        else if(!transport.zone&&isGround(journey)){
          if(!outdoors&&player.x>EXIT_X+.1&&Math.abs(player.z-EXIT_Z)<1.2)outdoors=true
          else if(outdoors&&player.x<5.72&&player.x>4.8&&Math.abs(player.z-EXIT_Z)<1.2)outdoors=false
          if(outdoors||exitPassage(player.x,player.z,0)&&player.x>5.7)player.y=Math.max(beachHeight(player.x,player.z,tower.coastalSurfaces),transport.groundHeight(player.x,player.z))
          else if(!seated)player.y=GROUND_HEIGHT
        }
        }
        if(!heli&&tower.roof.heli.flight.rotor>0){stepHelicopter(tower.roof.heli.flight,0,0,0,dt,false);tower.roof.heli.update(time*.001)}
        publishBeach(false,time)
        const dx=player.x-oldX,dz=player.z-oldZ,motionDt=!transport.mounted()&&!ride&&!car&&!heli&&(transport.railwayVisit||transport.zone==='platform'||!transport.zone&&isRoofLanding(journey))?footSimulationDelta(elapsed,true):dt,actualSpeed=motionDt>0?Math.hypot(dx,dz)/motionDt:0
        avatar.root.position.copy(player)
        if(actualSpeed>.08&&!ride&&!car&&!heli&&(!transport.mounted()||transport.liftTransferring||transport.walkInLift)){
          const desired=Math.atan2(dx,dz)
          avatar.root.rotation.y+=Math.atan2(Math.sin(desired-avatar.root.rotation.y),Math.cos(desired-avatar.root.rotation.y))*Math.min(1,dt*14)
        }
        const vehicle=ride||car||heli,rideTargets=ride?jetSkiRideTargets(ride,rideCache):vehicle?sampleRideTargets(vehicle.grips,vehicle.feet,rideCache,{bike:vehicle.kind==='motorcycle'?vehicle:null}):null
        avatar.setReligiousAttire(religiousAttireAt(player.x,player.z,{onFoot:!vehicle&&!seated&&!transport.mounted(),street:transport.zone==='street'||outdoors,previous:avatar.religiousAttire}))
        if(seated?.stationBench)avatar.placeStationSeat(seated)
        avatar.update(motionDt,transport.passengerWalking?transport.passengerWalkSpeed:transport.liftTransferring?Math.min(actualSpeed,1.6):transport.mounted()&&!transport.walkInLift?0:actualSpeed,prefs.current.reducedMotion,!!seated||!!vehicle||transport.seated,transport.rideTargets()??rideTargets,!vehicle&&!seated&&!transport.seated?(transport.zone?()=>player.y:outdoors?(x,z)=>Math.max(beachHeight(x,z,tower.coastalSurfaces),transport.groundHeight(x,z)):()=>player.y):null)
        // A close, shoulder-level third-person camera with collision-aware boom.
        // A swipe changes the viewing direction independently of the joystick.
        const transportCamera=transport.cameraPose(rideOrbit,ridePitch)
        if(!vehicle&&!transportCamera&&!seated){
        const safe=safeCameraDistance(player.x,player.z,yaw,zoom,walkable)
        boom=safe<boom?safe:THREE.MathUtils.lerp(boom,safe,1-Math.exp(-dt*9))
        const pose=(!!transport.zone||outdoors||isRoofLanding(journey)&&player.z<36)?outdoorChasePose(player,yaw,pitch,boom,zoom):chasePose(player,yaw,pitch,boom,zoom,inCab(player.x,player.z,.05))
        camera.position.set(...pose.position);focus.set(...pose.target);camera.lookAt(focus)
        avatar.root.visible=boom>.55
        }
        if(seated){
          camera.position.set(seated.camera[0],(seated.floorY??GROUND_HEIGHT)+2.08,seated.camera[1])
          const focusOffset=seated.stationBench ? .20 : .7
          focus.set(player.x+Math.sin(seated.heading)*focusOffset,(seated.floorY??GROUND_HEIGHT)+(seated.stationBench ? .84 : 1.18),player.z+Math.cos(seated.heading)*focusOffset)
          camera.lookAt(focus);avatar.root.visible=true
        }
        if(heli){
          if(pilotView){heli.camera.getWorldPosition(camera.position);const lookYaw=heli.flight.heading+THREE.MathUtils.clamp(rideOrbit,-1.1,1.1),lookPitch=THREE.MathUtils.clamp(ridePitch,-.48,.40);focus.copy(camera.position).add(new THREE.Vector3(Math.sin(lookYaw)*Math.cos(lookPitch),Math.sin(-lookPitch),Math.cos(lookYaw)*Math.cos(lookPitch)).multiplyScalar(12));camera.lookAt(focus);avatar.root.visible=false}
          else {const view=outdoorChasePose(player,heli.flight.heading+Math.PI+rideOrbit,ridePitch,11.8,11.8);camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus);avatar.root.visible=true}
        }else if(vehicle){const distance=car?.kind==='motorcycle'?4.4:car?6.5:5.1,view=outdoorChasePose(player,vehicle.heading+Math.PI+rideOrbit,ridePitch,distance,distance);camera.position.set(...view.position);focus.set(...view.target);camera.lookAt(focus);avatar.root.visible=true}
        const desiredFov=transportCamera?.fov??(touchSprint&&actualSpeed>3.5&&!prefs.current.reducedMotion?CHASE_FOV+7:CHASE_FOV);const fov=THREE.MathUtils.lerp(camera.fov,desiredFov,1-Math.exp(-dt*7));if(Math.abs(camera.fov-fov)>.001){camera.fov=fov;camera.updateProjectionMatrix()}
        camera.up.fromArray(transportCamera?.up??[0,1,0]);if(transportCamera){camera.position.set(...transportCamera.position);focus.set(...transportCamera.target);camera.lookAt(focus);avatar.root.visible=!transportCamera.hideAvatar}
        // A side three-quarter view actually shows the Aventador door
        // raising and lowering while the passenger enters or exits.
        if(doorLocked){
          const v=vehicleDoor.vehicle,side=driverSide(v);v.body.updateWorldMatrix(true,true)
          const reveal=THREE.MathUtils.smoothstep(articulationState(v,'scissorDoor')?.progress??0,0,.35)
          camera.position.lerp(v.body.localToWorld(new THREE.Vector3(side*4.8,2.7,2.7)),reveal)
          focus.lerp(v.body.localToWorld(new THREE.Vector3(side*.37,1.05,.08)),reveal)
          camera.lookAt(focus);avatar.root.visible=true
        }
        const current=transport.zone?'transport':heli?'helicopter':car?'driving':ride?'jetski':outdoors?'beach':
          isRoofLanding(journey)&&player.z<36?'helipad':
          isTopLanding(journey)&&player.z<36?roomAt(player.x,player.z):
          isGround(journey)&&player.z<36?'reception':'lift'
        if(current!==active){active=current;callbacks.current.onRoom(current)}
        world.root.visible=!transport.zone&&!isRoofLanding(journey)&&(player.y>TOWER_HEIGHT-14||journey.phase==='complete')
        const insideMetro=transport.zone==='train'&&transport.interiorCamera;const towerNear=Math.hypot(player.x,player.z)<160
        tower.reception.visible=player.y<20&&(!insideMetro||towerNear);tower.exterior.visible=!!transport.zone&&(!insideMetro||towerNear)||outdoors||isRoofLanding(journey)||!!heli
        tower.roof.root.visible=!!transport.zone&&(!insideMetro||towerNear)||outdoors||!!heli||player.y>TOWER_HEIGHT-14
        applyViewVisibility(camera,current,time)
        cabinScenery.update(insideMetro||transport.railwayVisit,camera.position,time,insideMetro?310:440)
        tower.shaft.visible=journey.phase!=='complete'||(current==='entrance'&&player.z>31)
        sky.position.copy(camera.position);atmosphere.time.value=time*.001

        scene.fog.color.setHex(0xa5c4d4);scene.fog.near=insideMetro?90:120;scene.fog.far=insideMetro?310:transport.railwayVisit?480:1320
        applyFlightViewRange(camera,scene.fog,transport.zone==='jet'||transport.zone==='airportPassenger'?'localFlight':'ground')
        updateRoomVisibility(world.roomShells,world.roomGroups,roomById,current,player.x,player.z)
        light.position.set(player.x,player.y+3.6,player.z)
        sun.position.set(player.x-.5,player.y+3.9,player.z+1.1);sun.target.position.set(player.x,player.y,player.z-2)
                if(!prefs.current.reducedMotion)for(const f of world.floating)f.o.position.y=f.y+Math.sin(time*.0015+f.phase)*.065
        if(current==='skills')for(const h of world.hanging){
          const angle=h.angle+(h.flipped?Math.PI:0)+(prefs.current.reducedMotion?0:Math.sin(time*.00053+h.phase)*.23)
          h.o.rotation.y=prefs.current.reducedMotion?angle:THREE.MathUtils.lerp(h.o.rotation.y,angle,Math.min(1,dt*5))
        }
        const quietOverlay=prefs.current.overlayOpen&&!moving&&!drag&&velocity.lengthSq()<.0025&&!vehicle&&!transport.zone&&!outdoors&&!isMovingLift(journey)
        if(firstFrame||moving||drag||keys.size||stick.x||stick.y||actualSpeed>.05||vehicle||vehicleDoor||transport.zone||isMovingLift(journey))lastActivity=time
        const idle=time-lastActivity>4000
        try{if(renderFrame(time,quietOverlay?10:idle?15:0)){if(!rendered){rendered=true;checkReady()}if(firstFrame){firstFrame=false;callbacks.current.onRecovering?.(false)}}}catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.');return}
        frame=requestAnimationFrame(loop)
      }
      const resume=()=>{
        if(disposed||document.hidden)return
        if(renderer.getContext().isContextLost()){contextLost=true;pause();waitForGraphics();return}
        if(contextLost) return // Wait for Three.js to finish its restoration handler.
        if(!paused&&frame)return
        clearTimeout(recoveryTimer);paused=false;engineAudio.resume();worldAudio.resume();firstFrame=true;last=performance.now();simulationCadence.reset();renderCadence.reset();beachGate.reset();journeyGate.reset();seatDoorGate.reset();intercityGate.reset()
        try{
          renderer.resetState();size()
          if(rebuildReflection){rebuildReflection=false;refreshReflection();if(environment)environment.needsUpdate=true}
          frame=requestAnimationFrame(loop)
        }catch{pause();callbacks.current.onError('Graphics could not resume. Reload to try again.')}
      }
      listen(renderer.domElement,'webglcontextlost',e=>{e.preventDefault();contextLost=true;rebuildReflection=true;pause();waitForGraphics()})
      listen(renderer.domElement,'webglcontextrestored',()=>{contextLost=false;clearTimeout(recoveryTimer);resume()})
      listen(document,'visibilitychange',()=>{if(document.hidden)pause();else resume()})
      listen(window,'pagehide',pause);listen(window,'pageshow',resume);listen(window,'focus',resume)
      avatar.root.rotation.y=yaw+Math.PI;callbacks.current.onRoom(active);publishJourney()
      geometryReady=true;stage(77+Math.floor(21*assetFraction),'Loading world assets');assetDeadline=setTimeout(()=>{assetsSettled=true;checkReady()},18000);checkReady();resume()
    }catch(e){if(!disposed)callbacks.current.onError(e?.message||'WebGL is unavailable.')}}
    setup()
    return ()=>{
      disposed=true;clearTimeout(readyTimer);clearTimeout(assetDeadline);manager.onStart=previous.onStart;manager.onProgress=previous.onProgress;manager.onLoad=previous.onLoad;cancelAnimationFrame(frame);cleanups.forEach(fn=>fn());resize?.disconnect()
      commands.current=null
      airRide?.release();intercity?.release();region?.release();fleet?.release();avatar?.release();transport?.release?.();world?.release?.();tower?.release?.();vegetation?.release();environment?.dispose();if(scene)dispose(scene);bronzeReflection?.dispose()
      renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove()
    }
  },[initialRoom,commands])
  return <div ref={host} className="absolute inset-0 h-full w-full"/>
}

