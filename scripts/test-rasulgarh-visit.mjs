import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
import {mappedRouteElevation} from '../src/three-world/regional/bbsRoadCorridors.js'
import {RASULGARH_DESTINATION as D,RASULGARH_GATEWAY_DESTINATION as G,RASULGARH_VISIT_STOPS as stops,ESPLANADE_LAYOUT as L,ESPLANADE_WALK,makeRasulgarhScene} from '../src/three-world/regional/rasulgarhVisit.js'
import {RASULGARH_MALL as M,RASULGARH_HIGHWAY_EXIT,RASULGARH_GATE,rasulgarhAt} from '../src/three-world/regional/rasulgarhRoute.js'
import {OLD_TOWN_DESTINATION} from '../src/three-world/regional/oldTownVisit.js'
import {createRegionalDrive,stepRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {SQUARE_METRO_LIFT,SQUARE_METRO_PLATFORM,SQUARE_METRO_WALK,shuttlePoint,createRasulgarhShuttle,shuttleSnapshot} from '../src/three-world/regional/rasulgarhMetro.js'
import {highwayAt,HIGHWAY_LENGTH} from '../src/three-world/regional/regionalRoute.js'
const near=(a,b,r=.04)=>Math.hypot(a.x-b.x,a.z-b.z)<r
assert(near(D.at(0),OLD_TOWN_DESTINATION.park));assert(near(G.at(0),highwayAt(RASULGARH_HIGHWAY_EXIT,G.entryLateral)))
assert(near(D.returnAt(D.returnLength),G.at(0)))
const scene=new THREE.Group(),site=makeRasulgarhScene(scene);site.root.updateMatrixWorld(true)
const mall=site.root.getObjectByName('Nexus Esplanade One · playable luxury shopping mall');assert(mall);assert.equal(mall.userData.referenceSiteAcres,5.06);assert(Math.abs(mall.userData.gameBuildingFootprintSquareMeters-8587.8)<.01);assert(mall.getObjectByName('Continuous sculptural wave canopy'));
const road=[];site.root.traverse(o=>{if(o.isMesh&&o.name==='Mapped Old Town road surface')road.push(o)})
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),cityRoads=createBbsCityRoadScene(scene,{includeHighway:false})
for(const [at,length] of [[D.at,D.length],[D.returnAt,D.returnLength],[G.at,G.length]])for(let d=0;d<=length;d+=79){const p=at(d);cityRoads.update(M.center,p);scene.updateMatrixWorld(true);const city=[];cityRoads.root.traverse(o=>{if(o.name==='Connected mapped transit carriageway')city.push(o)});ray.set(new THREE.Vector3(p.x-M.center.x,15,p.z-M.center.z),down);ray.far=20;assert(ray.intersectObjects([...road,...city]).length,'connected rendered road '+d)}
assert(L.walkable(L.toWorld(0,0).x,L.toWorld(0,0).z,.25,0))
assert(!L.walkable(L.toWorld(0,0).x,L.toWorld(0,0).z,.25,1))
assert(L.walkable(L.toWorld(0,0).x,L.toWorld(0,0).z,.25,2))
assert(!L.walkable(L.toWorld(0,5).x,L.toWorld(0,5).z,.25,2))
const p=L.toWorld(L.lift.x,L.lift.z)
site.setLiftPose(11.2,0);assert(Math.abs(site.cabin.position.y-11.2)<.001);cityRoads.release();site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],reg=createRegionalDrive(scene,car)
reg.driver.route='old-town';reg.driver.distance=OLD_TOWN_DESTINATION.exit;reg.driver.branchDistance=OLD_TOWN_DESTINATION.length;reg.driver.stopIndex=OLD_TOWN_DESTINATION.stops.length-1;reg.driver.atParking=true;reg.driver.speed=0
reg.update({},0)
assert(reg.canExit&&reg.nextStop.id==='esplanade');assert(reg.continueDistrict());assert.equal(reg.driver.route,D.id);assert(near(regionalDriverPose(reg.driver),RASULGARH_GATE))
function advance(){for(let i=0;i<20000&&!reg.canExit&&!reg.driver.atMerge;i++)stepRegionalDriver(reg.driver,{throttle:1},.1);reg.update({},0);assert(reg.canExit||reg.driver.atMerge)}
function go(target){for(let i=0;i<1700;i++){const q=reg.mapPosition(),dx=target.x-q.x,dz=target.z-q.z;if(Math.hypot(dx,dz)<.07)return;reg.walk({x:dx*2,z:dz*2},.05)}assert.fail('walk blocked '+JSON.stringify({target,current:reg.mapPosition(),local:L.toLocal(reg.mapPosition().x,reg.mapPosition().z)}))}
advance();assert.equal(reg.destination.id,'esplanade');assert(reg.enterFoot())
const start=reg.mapPosition(),points=ESPLANADE_WALK.slice(1)
for(const p of points)go(p)
go(L.toWorld(0,5));go(L.toWorld(20,0));go(L.toWorld(L.lift.x-2.7,0));go(L.toWorld(L.lift.x-1,0))
assert(reg.liftStatus().near&&!reg.requestLiftFloor(4));assert(reg.requestLiftFloor(2));assert(!reg.requestLiftFloor(1))
let last=0;for(let i=0;i<150;i++){const p=reg.walk({x:-1,z:0},.05);assert(p.y>=last-.001);last=p.y;if(!reg.liftStatus().moving)break}
assert.equal(reg.liftStatus().level,2);assert(reg.metroTicket());go(L.toWorld(40,0));assert(reg.metroScan());assert(Math.abs(last-11.28)<.04);assert(!reg.canBoard)
go(L.toWorld(0,0));assert(Math.abs(reg.walk({},0).y-11.28)<.04)
const center=reg.mapPosition();for(let i=0;i<120;i++)reg.walk({x:Math.sin(L.heading),z:Math.cos(L.heading)},.05)
assert(Math.abs(L.toLocal(reg.mapPosition().x,reg.mapPosition().z).z)<3.2,'cannot walk on rail')
go(L.toWorld(0,0));
// Wait at either real middle coach door. Track 1/2 share 40-second
// arrival headway; ticket stays valid for the return ride.
function waitBoard(station){
 for(let i=0;i<1700;i++){const q=reg.metroStatus();if(q?.board)return;if(i%80===0&&q?.track!==null){if(station===0){const local=L.toLocal(reg.mapPosition().x,reg.mapPosition().z),z=q.track===0?2.95:-2.95;if(Math.abs(local.z-z)>.5)go(L.toWorld(-6,z))}else{const x=SQUARE_METRO_PLATFORM.x+(q.track===0?2.95:-2.95),z=SQUARE_METRO_PLATFORM.z+6;if(Math.abs(reg.mapPosition().x-x)>.5)go({x,z})}}reg.walk({},.05)}
 assert.fail('train failed to arrive at physical door '+station)
}
function arriveAt(station){
 for(let i=0;i<1800;i++){const q=reg.metroStatus();if(q?.riding&&q.station===station&&q.exit)return;reg.walk({},.05)}
 assert.fail('train did not reach destination '+station)
}
go(L.toWorld(-6,reg.metroStatus().track===0?2.95:-2.95));waitBoard(0);assert(reg.metroBoard());arriveAt(1);assert(reg.metroExit());assert.equal(reg.destination.id,'rasulgarh');assert.equal(reg.liftStatus().level,1)
const sq=reg.mapPosition();go({x:SQUARE_METRO_PLATFORM.x,z:sq.z});go({x:SQUARE_METRO_LIFT.x,z:SQUARE_METRO_LIFT.z+3});go(SQUARE_METRO_LIFT);assert(reg.requestLiftFloor(0));for(let i=0;i<150&&reg.liftStatus().moving;i++)reg.walk({},.05);assert.equal(reg.liftStatus().level,0);for(const p of SQUARE_METRO_WALK.slice(0,-1).reverse())go(p);for(const p of SQUARE_METRO_WALK.slice(1))go(p);assert(reg.requestLiftFloor(1));for(let i=0;i<150&&reg.liftStatus().moving;i++)reg.walk({},.05);assert.equal(reg.liftStatus().level,1);go({x:SQUARE_METRO_PLATFORM.x,z:SQUARE_METRO_LIFT.z+4});go({x:SQUARE_METRO_PLATFORM.x,z:SQUARE_METRO_PLATFORM.z+6});go({x:SQUARE_METRO_PLATFORM.x+(reg.metroStatus().track===0?2.95:-2.95),z:SQUARE_METRO_PLATFORM.z+6});waitBoard(1);assert(reg.metroBoard());arriveAt(0);assert(reg.metroExit());assert.equal(reg.destination.id,'esplanade')
go(L.toWorld(-6,0));go(L.toWorld(0,0));go(L.toWorld(L.lift.x-1,0));assert(reg.requestLiftFloor(0))
for(let i=0;i<150&&reg.liftStatus().moving;i++)reg.walk({},.05)
assert.equal(reg.liftStatus().level,0)
go(L.toWorld(20,0));go(L.toWorld(0,5));go(L.entrance)
for(const p of ESPLANADE_WALK.slice(1,-1).reverse())go(p)
go(start);assert(reg.canBoard&&reg.board());assert(reg.continueDistrict());advance();assert.equal(reg.destination.id,'rasulgarh');assert(reg.enterFoot());assert(reg.canBoard&&reg.board());assert(reg.returnToHighway());advance();assert(reg.driver.atMerge&&reg.continueHighway());assert(Math.abs(reg.driver.distance-HIGHWAY_LENGTH)<.01)
reg.release()
// Direct NH316 gateway option: also serves the same physical mall.
const direct=createRegionalDrive(scene,car);direct.driver.distance=HIGHWAY_LENGTH-200;direct.driver.speed=15;direct.driver.lateral=-4.7;direct.update({},0);assert(direct.beginExit('rasulgarh-gateway'));for(let i=0;i<20000&&!direct.canExit;i++)stepRegionalDriver(direct.driver,{throttle:1},.1);direct.update({},0);assert(direct.canExit&&direct.destination.id==='esplanade');direct.release()
// Timetable guarantees two simultaneous trains, safe independent tracks,
// short wait at both stations and a genuine walkable seat.
for(let t=0;t<80;t+=.5){const r=shuttleSnapshot(t);assert.equal(r.length,2);for(let station=0;station<2;station++){let wait=0;while(wait<=43&&!shuttleSnapshot(t+wait).some(s=>s.station===station&&s.doors>=.99))wait+=.25;assert(wait<=43)}}
const shuttle=createRasulgarhShuttle(),door=shuttlePoint(-6,0);shuttle.buyTicket();assert(!shuttle.board(0,door.x-2.1,door.z));assert(shuttle.scanTicket());assert(shuttle.board(0,door.x-2.1,door.z));for(let i=0;i<8;i++)shuttle.walk(1,0,.05);for(let i=0;i<18;i++)shuttle.walk(0,-1,.05);assert(shuttle.toggleSeat());assert(shuttle.position().seated);assert(shuttle.toggleSeat());assert(!shuttle.position().seated)
console.log('Rasulgarh connected BBS–mall–square–NH316 drive, open mall entry, four-floor lift, metro platform collision and return PASS')
