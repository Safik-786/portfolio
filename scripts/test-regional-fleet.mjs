import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive,roadHeight} from '../src/three-world/coastalDrive.js'
import {createRegionalFleet,cloneFleetVehicle} from '../src/three-world/regional/regionalFleet.js'
import {FLEET_HUBS,fleetGroundAt,fleetClearance} from '../src/three-world/regional/fleetHubLayout.js'
import {openRoadClearance,openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
import {puriToOdisha,odishaToPuri,PURI_MAP_OFFSET} from '../src/three-world/odishaMapCoordinates.js'
import {PURI_TEMPLE_FLEET,puriFleetClearance} from '../src/three-world/puriFleetLayout.js'
import {TEMPLE_FRONT_GATE} from '../src/three-world/templeSiteLayout.js'
import {canDrive,carApproach,carContains,findCarExit,roadClearance,stepCar} from '../src/three-world/roadLayout.js'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {bbsTerminalLocal} from '../src/three-world/intercity/bbsStationRoad.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {requestRoofToggle,stepVehicleArticulation} from '../src/three-world/vehicleArticulation.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}

const scene=new THREE.Group(),towerDrive=makeCoastalDrive(scene),fleet=createRegionalFleet(towerDrive.vehicles),templates=towerDrive.vehicles
assert.equal(templates.length,8);assert.equal(towerDrive.cars.length,5);assert.equal(towerDrive.motorcycles.length,3)
assert.equal(FLEET_HUBS.length,13);assert.equal(fleet.records.size,FLEET_HUBS.length*8)
const original=towerDrive.vehicles.map(v=>({...v.home}))
for(const h of FLEET_HUBS){
 const origin=h.localPuri?PURI_MAP_OFFSET:{x:h.x-10,z:h.z-10},observer={x:h.x,z:h.z,y:h.surfaceY}
 fleet.sync(scene,observer,origin);assert.equal(fleet.activeCount,8,h.name+' streams exactly 8 models')
 const records=h.homes.map(p=>fleet.records.get(p.id))
 for(const record of records){
  const r=h.localPuri?odishaToPuri(record):record
  const cars=h.localPuri?records.map(odishaToPuri):records
  const other=cars.filter(c=>c.id!==r.id)
  r.roadClearance=h.localPuri?roadClearance:(x,z)=>openRoadClearance(x,z,h.roadLevel)
  assert.ok(canDrive(r.x,r.z,r.heading,other,r),h.id+' '+r.label+' actual vehicle footprint clears apron')
  const walk=(x,z,pad)=>!cars.some(c=>carContains(c,x,z,pad))&&(h.localPuri?puriFleetClearance(x,z,true)>pad:openFootClearance(x,z,h.roadLevel)>pad)
  const exit=findCarExit(r,walk);assert.ok(exit,h.id+' '+r.label+' physical walk-up / exit available')
  if(h.localPuri)assert.ok(exit[1]>TEMPLE_FRONT_GATE.z+.25,'temple public apron entirely outside gate')
 }
 // The visitor apron joins the route instead of occupying the carriageway:
 // sweep its center driveway, including the seam and the high hill level.
 const from=h.apronEntry,to=h.roadPoint
 for(let i=0;i<=20;i++){const p={x:from.x+(to.x-from.x)*i/20,z:from.z+(to.z-from.z)*i/20};const clearance=h.localPuri?roadClearance(...Object.values(odishaToPuri(p)).slice(0,2)):openRoadClearance(p.x,p.z,h.roadLevel);assert.ok(clearance>=2.8,h.id+' continuous connected driveway')}
 console.log('PASS',h.name,'8 collision-free stalls, pedestrian approaches and driveway')
}
// Geometry sharing and independent animated roof, brake lights, rig markers.
for(const template of templates){
 const h=FLEET_HUBS[0].homes[template.index],clone=cloneFleetVehicle(template,h)
 assert.notEqual(clone.body,template.body);assert.notEqual(clone.riderAnchor,template.riderAnchor)
 assert.equal(clone.wheels.length,template.wheels.length);assert.notEqual(clone.lamps[0].material,template.lamps[0].material)
 let shared=0;const source=new Set();template.rig.traverse(o=>{if(o.geometry)source.add(o.geometry)});clone.rig.traverse(o=>{if(source.has(o.geometry))shared++})
 assert.ok(shared>5,template.label+' reuses source meshes')
 if(clone.convertibleRoof){const before=template.convertibleRoof.progress;assert(requestRoofToggle(clone));for(let i=0;i<45;i++)stepVehicleArticulation(clone,.1);assert.equal(clone.convertibleRoof.progress,1);assert.equal(template.convertibleRoof.progress,before)}
 clone.disposeFleetClone()
}
const puri=FLEET_HUBS.find(h=>h.localPuri),localRecord=fleet.records.get(puri.id+':3')
fleet.sync(scene,puri,PURI_MAP_OFFSET);const localRental=fleet.checkout(localRecord);assert.ok(localRental)
Object.assign(localRental,odishaToPuri(localRecord));towerDrive.group.add(localRental.rig);towerDrive.vehicles.push(localRental);towerDrive.update()
assert.ok(Math.abs(localRental.rig.position.y-roadHeight(localRental.x,localRental.z))<.001,'Puri vehicle tyres supported by road terrain')
for(let n=0;n<180;n++){stepCar(localRental,.45,0,.05,[...towerDrive.vehicles,...fleet.colliders(puriToOdisha(localRental)).map(odishaToPuri)]);if(puri.local(...Object.values(puriToOdisha({x:localRental.x,z:localRental.z}))).z>12)break}
assert.ok(puri.local(...Object.values(puriToOdisha({x:localRental.x,z:localRental.z}))).z>10,'Puri temple car drives onto public avenue')
assert.ok(!towerDrive.guardrails.contains(PURI_TEMPLE_FLEET.x,-221,.35),'parking approach guardrails open')
towerDrive.vehicles.splice(towerDrive.vehicles.indexOf(localRental),1);fleet.park(localRental,{...puriToOdisha(localRental),y:roadHeight(localRental.x,localRental.z),roadY:0});fleet.hide()
assert.deepEqual(templates.map(v=>v.home),original,'tower originals retained')
console.log('PASS actual Puri local rental terrain, connected driveway and open guardrails')
// Genuine private rail exit, paid scanner, public road and on-foot handover.
const ride=createPrivateRailRide(scene,{fleet})
Object.assign(ride.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});ride.update(0)
assert(ride.disembark());assert(!ride.fleetOffer(),'boarding unavailable on paid platform');assert(ride.guideExit())
for(let i=0;i<2000&&!ride.status().intercityTerminalGateNearby;i++)ride.update(.1)
assert(ride.scanTerminalGate());for(let i=0;i<150;i++)ride.update(.1)
assert(!ride.status().intercityTerminalGatePaid);assert(ride.guideExit())
for(let i=0;i<1000&&ride.status().privateRailGuiding;i++)ride.update(.1)
assert(ride.status().privateRailNearCity,'actual exit reached')
const hub=FLEET_HUBS[0],target=fleet.records.get(hub.id+':3'),approach=carApproach(target,1),local=hub.local(...approach)
function walkRail(p){const q=bbsTerminalLocal(p.x,p.z)
 for(let n=0;n<350&&Math.hypot(q.x-ride.foot.x,q.z-ride.foot.z)>.17;n++)ride.update(.1,{forward:1,orbit:Math.atan2(q.x-ride.foot.x,q.z-ride.foot.z),pace:4.2})
 assert.ok(Math.hypot(q.x-ride.foot.x,q.z-ride.foot.z)<.4,'continuous public rail foot movement '+JSON.stringify({q,foot:ride.foot}))
}
walkRail(hub.roadPoint);walkRail(hub.point(0,6));walkRail(hub.point(0,3.7));walkRail(hub.point(local.x,3.7));walkRail({x:approach[0],z:approach[1]})
const offer=ride.fleetOffer();assert.equal(offer?.id,target.id,'walk up to Audi at BBS forecourt')
const picked=fleet.checkout(offer);assert.ok(picked);assert.equal(picked.fleetId,target.id);ride.release()
const region=createRegionalDrive(scene,picked,{freeDrive:true,fleet,initialWorldPose:offer})
const initial=region.mapPosition();assert.ok(Math.hypot(initial.x-offer.x,initial.z-offer.z)<.01,'rail-to-car handoff at exact physical parking coordinates')
for(let n=0;n<140;n++){region.update({throttle:.45,steer:0},.05);if(hub.local(region.mapPosition().x,region.mapPosition().z).z>12)break}
const moved=region.mapPosition();assert.ok(hub.local(moved.x,moved.z).z>10,'drives from stall into station approach');assert.ok(Math.hypot(moved.x-initial.x,moved.z-initial.z)>12)
for(let n=0;n<150&&Math.abs(picked.speed)>.12;n++)region.update({brake:1,handbrake:true},.05)
assert(region.enterFoot(),'safe exit on public approach');const pedestrian=region.walk({},0);assert.ok(pedestrian&&pedestrian.y>=.08)
assert(region.board(),'reboard actual parked vehicle');assert(region.enterFoot())
const bikeRecord=fleet.records.get(hub.id+':6'),bikeApproach=carApproach(bikeRecord,1),oldPark={...region.mapPosition()},oldCarPose={x:region.driver.freePose.x,z:region.driver.freePose.z,heading:region.driver.freePose.heading,halfWidth:picked.halfWidth,halfLength:picked.halfLength}
const walkAllowed=(x,z)=>openFootClearance(x,z,hub.roadLevel)>.29&&!fleet.contains(x,z,.29,picked.fleetId)&&!carContains(oldCarPose,x,z,.29)
const route=findGroundRoute([oldPark.x,oldPark.z],bikeApproach,walkAllowed,.55)
assert.ok(route.length,'connected walk from exited Audi to parked Classic 350')
for(const p of route){for(let n=0;n<150&&Math.hypot(region.mapPosition().x-p[0],region.mapPosition().z-p[1])>.24;n++){const q=region.mapPosition(),dx=p[0]-q.x,dz=p[1]-q.z,d=Math.hypot(dx,dz);region.walk({x:dx/d,z:dz/d},Math.min(.1,d/3.1))}}
for(let n=0;n<50;n++){const q=region.mapPosition(),dx=bikeApproach[0]-q.x,dz=bikeApproach[1]-q.z,d=Math.hypot(dx,dz);if(d<.08)break;region.walk({x:dx/d,z:dz/d},Math.min(.1,d/3.1))}
assert.equal(region.nearbyFleet?.id,bikeRecord.id,'walked to second real vehicle')
const bike=region.boardFleet();assert.ok(bike&&bike.kind==='motorcycle');assert.equal(region.vehicle,bike);assert.equal(fleet.checkedOut,bike);assert.ok(!fleet.records.get(offer.id).occupied);assert.ok(Math.hypot(fleet.records.get(offer.id).x-offer.home.x,fleet.records.get(offer.id).z-offer.home.z)>10,'rental stays at physical parked location after switching')
region.release();assert.equal(fleet.checkedOut,null)
fleet.release();assert.deepEqual(templates.map(v=>v.home),original)
console.log('PASS genuine BBS paid rail exit → on-foot visitor parking → exact Audi position → physical station roadway → exit/reboard/cleanup; Golden Beach tower originals and Puri sacred gate protected')
