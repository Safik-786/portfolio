import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive,makeRegionalDriver,stepRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
import {makeSakhigopalScene} from '../src/three-world/regional/sakhigopalGeometry.js'
import {SAKHIGOPAL_CENTER as C,SAKHIGOPAL_GATE as G,SAKHIGOPAL_EXIT,SAKHIGOPAL_LENGTH,SAKHIGOPAL_HEIGHT,SAKHIGOPAL_PARK,sakhigopalFootWalkable,sakhigopalAt,sakhigopalInside} from '../src/three-world/regional/sakhigopalRoute.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
assert(SAKHIGOPAL_EXIT>17000&&SAKHIGOPAL_EXIT<18500);assert(SAKHIGOPAL_LENGTH>1250&&SAKHIGOPAL_LENGTH<1500)
const a=highwayAt(SAKHIGOPAL_EXIT,-5.7),b=sakhigopalAt(0);assert(Math.hypot(a.x-b.x,a.z-b.z)<.0001,'actual contiguous highway exit')
assert(Math.hypot(sakhigopalAt(SAKHIGOPAL_LENGTH).x-SAKHIGOPAL_PARK.x,sakhigopalAt(SAKHIGOPAL_LENGTH).z-SAKHIGOPAL_PARK.z)<1e-6)
const scene=new THREE.Group(),site=makeSakhigopalScene(scene)
site.root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(site.group)
assert(Math.abs(bounds.max.y-SAKHIGOPAL_HEIGHT)<.025,'60-foot main tower exact rendered mesh '+bounds.max.y)
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(scene),car=drive.cars[0],reg=createRegionalDrive(scene,car)
assert(!reg.enterFoot(),'cannot leave moving highway vehicle')
reg.driver.distance=SAKHIGOPAL_EXIT-250;reg.driver.speed=18;reg.driver.lateral=-3.5;reg.update({},0)
assert(reg.canTakeExit&&reg.beginExit());let old=reg.mapPosition(),switched=false
for(let i=0;i<2500&&!reg.canExit;i++){
 reg.update({throttle:1},.1)
 const p=reg.mapPosition(),jump=Math.hypot(p.x-old.x,p.z-old.z);assert(jump<5,'continuous rendered travel and exit '+jump);old=p
 if(reg.driver.route==='sakhigopal')switched=true
}
assert(switched&&reg.canExit&&reg.driver.speed===0,'actual driver reached visitor parking')
assert(reg.root.getObjectByName('Sakhigopal Temple east-facing Kalinga architecture'))
assert(reg.enterFoot()&&reg.onFoot)
function walkTo(x,z){for(let i=0;i<1500;i++){const p=reg.mapPosition(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.18)return;reg.walk({x:dx,z:dz,boost:false},.05)}throw Error('Pedestrian path blocked: '+JSON.stringify(reg.mapPosition())+' target '+x+','+z)}
walkTo(SAKHIGOPAL_PARK.x-5,SAKHIGOPAL_PARK.z);walkTo(G.x+3,G.z);walkTo(G.x-3,G.z)
assert(sakhigopalInside(reg.mapPosition().x,reg.mapPosition().z))
const foot=reg.walk({},0);assert(foot.attire,'temple outfit trigger')
assert(!sakhigopalFootWalkable(C.x-13,C.z,.25),'closed sacred shrine')
assert(!sakhigopalFootWalkable(G.x,G.z+8,.25),'wall collision')
assert(!reg.board(),'cannot reboard remotely')
walkTo(G.x+4,G.z);walkTo(SAKHIGOPAL_PARK.x-4,SAKHIGOPAL_PARK.z)
assert(reg.canBoard&&reg.board())
assert(reg.returnToHighway())
for(let i=0;i<2500&&!reg.driver.atMerge;i++)reg.update({throttle:1},.1)
assert(reg.driver.atMerge&&reg.continueHighway());assert(reg.driver.route==='highway'&&reg.driver.distance>SAKHIGOPAL_EXIT)
reg.release();assert(!scene.children.includes(reg.root))
console.log('Sakhigopal: actual 1.379km road, 60ft rendered temple, continuous drive, parking, pedestrian gate/attire, restricted shrine, return highway PASS')
