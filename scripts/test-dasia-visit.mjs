import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {makeDasiaScene} from '../src/three-world/regional/dasiaGeometry.js'
import {DASIA_CENTER as C,DASIA_GATE as G,DASIA_EXIT,DASIA_LENGTH,DASIA_HEIGHT,DASIA_PARK,DASIA_ROADSIDE_GATE_DISTANCE,dasiaFootWalkable,dasiaAt,dasiaInside} from '../src/three-world/regional/dasiaRoute.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS,upcomingDestination} from '../src/three-world/regional/regionalDestinations.js'
assert.equal(REGIONAL_DESTINATIONS.length,2);assert(DASIA_EXIT>26000&&DASIA_EXIT<29000);assert(DASIA_LENGTH>2700&&DASIA_LENGTH<2950)
const a=highwayAt(DASIA_EXIT,-5.7),b=dasiaAt(0);assert(Math.hypot(a.x-b.x,a.z-b.z)<.0001)
assert.equal(upcomingDestination(DASIA_EXIT-200).id,'dasia')
const scene=new THREE.Group(),site=makeDasiaScene(scene);site.root.updateMatrixWorld(true)
assert(Math.abs(new THREE.Box3().setFromObject(site.group).max.y-DASIA_HEIGHT)<.025,'55 ft main tower actual bounds')
const p=dasiaAt(DASIA_ROADSIDE_GATE_DISTANCE);assert(Math.hypot(site.arch.position.x-(p.x-C.x),site.arch.position.z-(p.z-C.z))<.001)
const beam=site.arch.getObjectByName('Clear overhead landmark sign beam');assert(beam.position.y-beam.scale.y/2>5,'drive-through clearance')
for(const col of site.arch.children.filter(o=>o.name==='Roadside gate column'))assert(Math.abs(col.position.x)-col.scale.x/2>3.9)
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(scene),car=drive.cars[0],reg=createRegionalDrive(scene,car)
reg.driver.distance=DASIA_EXIT-250;reg.driver.speed=18;reg.driver.lateral=-3.5;reg.update({},0)
assert.equal(reg.upcoming.id,'dasia');assert(!reg.beginExit('sakhigopal'));assert(reg.beginExit('dasia'))
let old=reg.mapPosition()
for(let i=0;i<3500&&!reg.canExit;i++){reg.update({throttle:1},.1);const p=reg.mapPosition();assert(Math.hypot(p.x-old.x,p.z-old.z)<5,'no gate snap');old=p}
assert(reg.canExit&&reg.driver.route==='dasia'&&reg.driver.speed===0)
assert(reg.root.getObjectByName('Nirmala Dasia Bauri roadside entrance arch'));assert(reg.root.getObjectByName('Bhakta Dasia Pitha public temple architecture'))
assert(reg.enterFoot()&&reg.onFoot)
function walkTo(x,z){for(let i=0;i<2000;i++){const p=reg.mapPosition(),dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)<.18)return;reg.walk({x:dx,z:dz},.05)}throw Error('Blocked '+JSON.stringify(reg.mapPosition())+' target '+x+','+z)}
walkTo(DASIA_PARK.x-5,DASIA_PARK.z);walkTo(G.x+3,G.z);walkTo(G.x-3,G.z)
assert(dasiaInside(reg.mapPosition().x,reg.mapPosition().z));assert(reg.walk({},0).attire)
assert(!dasiaFootWalkable(C.x-11,C.z,.25),'closed shrine');assert(!dasiaFootWalkable(C.x-11,C.z+16,.25),'lotus pond collision');assert(!dasiaFootWalkable(G.x,G.z+5,.25),'gate wall')
assert(!reg.board());walkTo(G.x+3,G.z);walkTo(DASIA_PARK.x-4,DASIA_PARK.z);assert(reg.canBoard&&reg.board());assert(reg.returnToHighway())
for(let i=0;i<3500&&!reg.driver.atMerge;i++)reg.update({throttle:1},.1)
assert(reg.driver.atMerge&&reg.continueHighway());assert(reg.driver.route==='highway'&&reg.driver.distance>DASIA_EXIT)
reg.release();assert(!scene.children.includes(reg.root))
console.log('Nirmala/Baligaon: continuous 2.809km public-road branch, real drive-through arch, 55ft rendered temple, parking, robe/gate/pond collision, reboard and highway return PASS')
