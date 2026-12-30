import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {AIRPORT_APPROACH,AIRPORT_Y,airportApproachBarrier,airportApproachSurfaceY} from '../src/three-world/airportLayout.js'
import {worldGroundHeight} from '../src/three-world/coastalLandscape.js'
import {roadClearance,newCar,stepCar} from '../src/three-world/roadLayout.js'
import {canExploreBeach} from '../src/three-world/beachNavigation.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {sweepFootMovement} from '../src/three-world/mobileMovement.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {makeBbiGameAirfield} from '../src/three-world/regional/regionalFlightScenery.js'
import {BBI_GAME_AIRFIELD,bbiFlightWalkSurface} from '../src/three-world/regional/regionalFlight.js'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES,bbiPublicSurface} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_POINTS,BBI_AIRPORT_T1} from '../src/three-world/regional/bbiAirportRoute.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsPublicConnectorGround,bbsPublicRailTerminalSurface,BBS_STATION_CONNECTOR_POINTS,BBS_ACCESS_Y} from '../src/three-world/intercity/bbsStationRoad.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {BBS_METRO_STATIONS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {bbsStationAccessPath} from '../src/three-world/regional/bbsMetroStation.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})};THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function hitSurface(scene,x,z,y,tol=.05){ray.set(new THREE.Vector3(x,y+.24,z),down);ray.far=.48;return ray.intersectObject(scene,true).some(h=>Math.abs(h.point.y-y)<tol)}
// Puri real rendered ramp matches its physical grade and remains connected
// to public arrival road; a car cannot drive up the pedestrian incline.
const root=new THREE.Group(),a=makeAirport(root,{terrainHeight:worldGroundHeight});root.updateMatrixWorld(true)
for(let x=-734.95;x<-725.01;x+=.15)for(const z of [-521.8,-520,-518.2])assert(hitSurface(root,x,z,airportApproachSurfaceY(x,z,worldGroundHeight),.022),'solid exact Puri approach floor '+x+','+z)
assert(Math.abs(airportApproachSurfaceY(-725,-520,worldGroundHeight)-worldGroundHeight(-725,-520)-.085)<1e-8)
assert(airportApproachBarrier(-732,-522.4));assert(!airportApproachBarrier(-725.2,-522.4));assert(roadClearance(-723,-520)>1.1&&roadClearance(-731,-520)<0,'public road driveable to curb, pedestrian grade excluded');const car=newCar({x:-710,z:-520,heading:-Math.PI/2});car.index=0
for(let i=0;i<240;i++)stepCar(car,.7,0,1/60)
assert(car.x<-714&&car.x>-725,'physical public vehicle approaches ramp and decelerates before pedestrian incline');assert(roadClearance(car.x,car.z)>0);a.release()
let outdoors=false,exits=0;const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
const c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return false},onAirportStreetExit(){outdoors=true;exits++}})
assert(c.teleportTo('airport'));assert(!outdoors)
const target=[-725.31,-520],route=findGroundRoute([player.x,player.z],target,c.walkable,.45);assert(route.length)
for(const p of route){for(let n=0;n<500;n++){const dx=p[0]-player.x,dz=p[1]-player.z,l=Math.hypot(dx,dz);if(l<.02)break;const f=Math.min(1,.45/l),prior=player.clone();if(c.zone==='airport'){sweepFootMovement(player,dx*f,dz*f,c.walkableAirportMovement,()=>{player.y=c.onFootHeight(player.x,player.z)});c.afterWalk()}else{sweepFootMovement(player,dx*f,dz*f,(x,z,r)=>!c.groundContains(x,z,r)&&(c.outdoorWalkable(x,z,r)||canExploreBeach(x,z,[],r)));player.y=c.groundHeight(player.x,player.z)}assert(Math.hypot(player.x-prior.x,player.z-prior.z)>.001,'same actual visitor walks through Puri east ramp')}}
assert(outdoors&&exits===1&&!c.zone&&player.x>-725.5,'airport exit changes to actual outdoors, not indoor reception')
for(let n=0;n<200;n++){const x=player.x+.35;if(x>-660)break;assert(!c.groundContains(x,-520,.25)&&(c.outdoorWalkable(x,-520,.25)||canExploreBeach(x,-520,[],.25)),'continuous public road after exit');player.set(x,c.groundHeight(x,-520),-520)}assert(player.x>=-660.5);c.release()
// BBI aircraft-to-T1 physical corridor, including previously missing round
// corners, last-mile road grade and solid actual public forecourt approach.
const bScene=new THREE.Group(),air=makeBbiGameAirfield(bScene),publicScene=makeBbiAirportScene(bScene);air.setOrigin({x:0,z:0});publicScene.setOrigin({x:0,z:0});bScene.updateMatrixWorld(true)
const path=BBI_GAME_AIRFIELD.walkPath;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b));for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=bbiFlightWalkSurface(x,z,.25);assert(y!==null&&hitSurface(air.root,x,z,y,.033),'real terminal walkway floor '+x+','+z)}}
const lobby=BBI_PUBLIC_LOBBIES[0];for(const [i,p] of lobby.path.entries())if(i)for(let j=0;j<=24;j++){const q=lobby.path[i-1],t=j/24,x=q.x+(p.x-q.x)*t,z=q.z+(p.z-q.z)*t;assert(bbiPublicSurface(x,z,.25)!==null&&hitSurface(publicScene.root,x,z,.08,.03),'solid public T1 front door and visitor gallery floor')}
assert.equal(bbiFlightWalkSurface(path.at(-1).x,path.at(-1).z),.08,'no discontinuity where airside arrives at T1 road');const invalid=lobby.world(3.2,0);assert(!lobby.walkable(invalid.x,invalid.z,.25),'cannot walk through glazing beside actual lobby doorway')
publicScene.release();air.release()
const flightScene=new THREE.Group(),ride=createRegionalFlightRide(flightScene,{scenery:false});for(let i=0;i<2500&&ride.flight.stage!=='arrived';i++)ride.update(.15);assert(ride.requestExit());for(let i=0;i<180&&!ride.foot;i++)ride.update(.1);assert(ride.foot&&ride.guideToTerminal());for(let i=0;i<2500&&ride.status().airGuiding;i++)ride.update(.15);assert(!ride.status().airGuiding)
function go(p){for(let i=0;i<1400;i++){const dx=p.x-ride.foot.x,dz=p.z-ride.foot.z,d=Math.hypot(dx,dz);if(d<.08)return;const old={...ride.foot};ride.update(Math.min(.15,d/5),{forward:1,side:0,running:true,controlHeading:Math.atan2(dx,dz)});assert(dist(ride.foot,old)>.001,'actual regional walking blocked at '+JSON.stringify({x:old.x,z:old.z,y:old.y})+' toward '+JSON.stringify(p));assert(Math.abs(ride.foot.y-old.y)<.25,'no unsupported vertical leap')}}
for(const p of lobby.path.slice(1))go(p);assert(lobby.insidePublic(ride.foot.x,ride.foot.z),'air arrival can physically enter public T1 without teleport');go(lobby.door);go(BBI_AIRPORT_T1.publicApproach)
const i=BBI_AIRPORT_POINTS.findIndex(q=>dist(q,BBI_AIRPORT_T1.publicApproach)<.02);for(const p of BBI_AIRPORT_POINTS.slice(i+1,i+4))go(p);assert(dist(ride.foot,BBI_AIRPORT_POINTS[i+3])<.1,'can keep walking from public T1 onto actual mapped city road');assert(openRoadClearance(ride.foot.x,ride.foot.z)>1,'driveable public roadway nearby');ride.release()
const next=BBI_AIRPORT_POINTS[i+1],park=BBI_AIRPORT_T1.publicApproach,heading=Math.atan2(next.x-park.x,next.z-park.z),regionalCar=newCar({...park,heading});regionalCar.index=0;regionalCar.roadClearance=(x,z)=>openRoadClearance(x,z,0)
for(let n=0;n<90;n++)stepCar(regionalCar,.55,0,1/60)
assert(dist(regionalCar,park)>1&&openRoadClearance(regionalCar.x,regionalCar.z,0)>0,'physical vehicle drives off actual BBI public arrival road')
// Canonical BBS public station forecourt (including metro anchor) now has
// actual continuous paving outside the existing terminal hall. Bridge verge
// and road levels correspond to real rendered geometry, not invisible floor.
const stationScene=new THREE.Group(),road=makeBbsStationRoad(stationScene,{northExtension:true,connectorOnly:true}),yard=makeIntercityRailYard({name:'BBS',parked:false,terminal:true}),origin=bbsTerminalWorld(0,0),forward=bbsTerminalWorld(0,1);road.setOrigin({x:0,z:0});yard.root.position.set(origin.x,0,origin.z);yard.root.rotation.y=Math.atan2(forward.x-origin.x,forward.z-origin.z);stationScene.add(yard.root);stationScene.updateMatrixWorld(true)
for(const x of [-23,-10,0,10,23])for(const z of [17.3,25,29,33]){const p=bbsTerminalWorld(x,z);assert.equal(bbsPublicRailTerminalSurface(p.x,p.z),BBS_ACCESS_Y);assert(hitSurface(road.root,p.x,p.z,BBS_ACCESS_Y,.025),'real wide BBS public forecourt under visitor')}
for(const p of BBS_STATION_CONNECTOR_POINTS){const y=bbsPublicConnectorGround(p.x,p.z,.24,true);assert(y!==null&&hitSurface(stationScene,p.x,p.z,y,.10),'physical grade-separated road and sidewalk at canonical BBS station')}
const city=createBbsCityTransit(stationScene,{districts:true,legacyStationRoad:false,roadGroundOverride:(x,z,r)=>bbsPublicRailTerminalSurface(x,z,r)??bbsPublicConnectorGround(x,z,r,true)}),s=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station');city.update(0,{x:0,z:0},s.anchor);assert(city.surface(s.anchor.x,s.anchor.z,.25,BBS_ACCESS_Y)!==null)
for(const p of bbsStationAccessPath(s)){const y=city.surface(p.x,p.z,.25,BBS_ACCESS_Y);assert(y!==null,'connected actual BBS public metro approach')}
city.release();yard.release();road.release();console.log('PASS Puri airport outdoor transition, graded public ramp and road, BBI actual physical flight-to-T1-to-city walking and canonical BBS public forecourt/bridge/metro supported ground.')
