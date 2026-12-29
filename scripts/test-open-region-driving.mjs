import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {stepCar,newCar,canDrive} from '../src/three-world/roadLayout.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {openRoadClearance,OPEN_MEDIAN_INTERVALS,locateOpenRoad} from '../src/three-world/regional/openRoadLayout.js'
import {planOpenRoadGuide,openRoadTarget} from '../src/three-world/regional/openRoadNavigation.js'
import {REGIONAL_DESTINATIONS} from '../src/three-world/regional/regionalDestinations.js'
import {REGIONAL_MAP_ENTRIES} from '../src/three-world/regional/mapDestinations.js'
import {PURI_HIGHWAY_GATE as G} from '../src/three-world/regional/regionalGateway.js'
import {odishaToPuri} from '../src/three-world/odishaMapCoordinates.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
// Same car physics, both carriageways, obstacle median and physical turn gaps.
for(const side of [-1,1]){
 const p=highwayAt(190,side*5.7),car=newCar({x:p.x,z:p.z,heading:p.heading+(side>0?Math.PI:0)})
 car.roadClearance=openRoadClearance;car.index=0
 assert(canDrive(car.x,car.z,car.heading,[],car))
 const before={...car};for(let i=0;i<12;i++)stepCar(car,1,0,.05)
 assert(car.speed>0&&Math.hypot(car.x-before.x,car.z-before.z)>.1)
 for(let i=0;i<80;i++)stepCar(car,-1,0,.05)
 assert(car.speed<0,'brake then reverse with exact same drivetrain')
}
const m=highwayAt(190);assert(openRoadClearance(m.x,m.z)<0,'physical planted center barrier')
const [a,b]=OPEN_MEDIAN_INTERVALS.find(v=>v[0]>100),u=highwayAt((a+b)/2);assert(openRoadClearance(u.x,u.z)>7,'physical median turn opening')
for(const entry of REGIONAL_MAP_ENTRIES){assert(planOpenRoadGuide(openRoadTarget('puri-gateway'),entry.id),'all places reachable outbound '+entry.id);assert(planOpenRoadGuide(openRoadTarget(entry.id),'puri-gateway'),'all places reachable back to Puri '+entry.id)}
for(const d of REGIONAL_DESTINATIONS)for(let m=3;m<d.length-3;m+=12){const p=d.at(m);assert(canDrive(p.x,p.z,p.heading,[],{roadClearance:openRoadClearance}),d.id+' entire road physical footprint at '+m)}
const scene=new THREE.Group(),drive=makeCoastalDrive(scene),car=drive.cars[0];car.x=G.x-4.7;car.z=G.z;car.heading=Math.PI;car.speed=0;drive.update()
const region=createRegionalDrive(scene,car,{freeDrive:true})
assert(region.freeDrive)
const first=region.mapPosition()
for(let i=0;i<80;i++)region.update({throttle:1},.05)
const advanced=region.mapPosition();assert(Math.hypot(advanced.x-first.x,advanced.z-first.z)>10,'real car moves forward on extension')
for(let i=0;i<1200&&!region.shouldReturnCity;i++)region.update({brake:1},.05)
assert(region.shouldReturnCity,'reverse all the way through city seam, no teleport')
const crossing=odishaToPuri(region.mapPosition());region.release(true);assert(Math.hypot(car.x-crossing.x,car.z-crossing.z)<.001,'same car pose when crossing into existing city');assert(car.speed<0)
console.log('PASS: both carriageways free movement, true reverse, planted median, physical U-turn openings, all regional places route both ways, seamless city return')
