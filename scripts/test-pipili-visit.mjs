import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {makePipiliScene} from '../src/three-world/regional/pipiliGeometry.js'
import {PIPILI_EXIT,PIPILI_LENGTH,PIPILI_MARKET_START,PIPILI_MARKET_END,PIPILI_SHOPS,PIPILI_PARK,pipiliAt,pipiliFootWalkable,pipiliInside,localPoint} from '../src/three-world/regional/pipiliRoute.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS,upcomingDestination} from '../src/three-world/regional/regionalDestinations.js'
assert.equal(REGIONAL_DESTINATIONS.length,3);assert(PIPILI_EXIT>37000&&PIPILI_EXIT<40000);assert(PIPILI_LENGTH>1600&&PIPILI_LENGTH<1800);assert.equal(PIPILI_SHOPS.length,36)
assert.equal(upcomingDestination(PIPILI_EXIT-200).id,'pipili')
const a=highwayAt(PIPILI_EXIT,-5.7),b=pipiliAt(0);assert(Math.hypot(a.x-b.x,a.z-b.z)<.001,'contiguous highway connection')
assert(Math.hypot(pipiliAt(PIPILI_LENGTH).x-PIPILI_PARK.x,pipiliAt(PIPILI_LENGTH).z-PIPILI_PARK.z)<.001)
assert(PIPILI_MARKET_END-PIPILI_MARKET_START>250)
for(const s of PIPILI_SHOPS){const front=localPoint(s,0,3.4),inside=localPoint(s,0,.2),back=localPoint(s,0,-2),side=localPoint(s,2.94,.5)
 assert(pipiliFootWalkable(front.x,front.z,.25),s.id+' open shopfront')
 assert(pipiliFootWalkable(inside.x,inside.z,.25),s.id+' accessible interior')
 assert(!pipiliFootWalkable(back.x,back.z,.25),s.id+' counter collision')
 assert(!pipiliFootWalkable(side.x,side.z,.25),s.id+' side wall collision')
 assert(!pipiliInside(inside.x,inside.z),'no temple attire at secular market')
}
const scene=new THREE.Group(),geo=makePipiliScene(scene)
let draws=0,counts=0;geo.root.traverse(o=>{if(o.isMesh){draws++;if(o.isInstancedMesh)counts+=o.count}})
assert(draws<200&&counts>1000,'bounded instanced fabric/stall geometry')
assert(geo.market.children.some(o=>o.name.includes('umbrella')),'authored Chandua umbrella geometry')
geo.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const drive=makeCoastalDrive(scene),car=drive.cars[0],region=createRegionalDrive(scene,car)
region.driver.distance=PIPILI_EXIT-250;region.driver.speed=18;region.driver.lateral=-3.5;region.update({},0)
assert(region.canTakeExit&&region.beginExit('pipili'))
let old=region.mapPosition()
for(let i=0;i<3500&&!region.canExit;i++){region.update({throttle:1},.1);const p=region.mapPosition();assert(Math.hypot(p.x-old.x,p.z-old.z)<5,'continuous drive');old=p}
assert(region.canExit&&region.driver.route==='pipili'&&region.driver.speed===0)
assert(region.root.getObjectByName('Pipili Chandua roadside shops'))
assert(region.enterFoot()&&region.onFoot);assert(!region.walk({},0).attire)
// Search a small pedestrian graph using exactly the collision predicates
// that the real character uses. Walk each waypoint with the real controller.
function walkTo(goal){
 const begin=region.mapPosition(),step=.55,cell=(p)=>[Math.round(p.x/step),Math.round(p.z/step)],k=(i,j)=>i+','+j,start=cell(begin),end=cell(goal),sk=k(...start),ek=k(...end),queue=[start],parents=new Map([[sk,null]])
 for(let i=0;i<queue.length&&queue.length<16000&&!parents.has(ek);i++){
  const [x,z]=queue[i]
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,nz=z+dz,key=k(nx,nz)
   if(parents.has(key)||!pipiliFootWalkable(nx*step,nz*step,.36)||!Array.from({length:7},(_,j)=>pipiliFootWalkable((x+dx*j/6)*step,(z+dz*j/6)*step,.36)).every(Boolean)||Math.hypot(nx*step-PIPILI_PARK.x,nz*step-PIPILI_PARK.z)<2.38)continue
   parents.set(key,k(x,z));queue.push([nx,nz])
  }
 }
 assert(parents.has(ek),'pedestrian path to shop from parking')
 const path=[];for(let key=ek;key!==sk;key=parents.get(key)){const [x,z]=key.split(',').map(Number);path.push({x:x*step,z:z*step})}
 for(const p of path.reverse().concat(goal)){let arrived=false;for(let i=0;i<100;i++){const q=region.mapPosition(),dx=p.x-q.x,dz=p.z-q.z;if(Math.hypot(dx,dz)<.035){arrived=true;break}region.walk({x:dx*2,z:dz*2},.05)}assert(arrived,'walk waypoint collision '+JSON.stringify({p,current:region.mapPosition(),start:begin,goal}))}
}
const near=localPoint(PIPILI_SHOPS[17],0,.6),opposite=localPoint(PIPILI_SHOPS[35],0,.6)
walkTo(near);assert(!region.walk({},0).attire);assert(!region.board(),'cannot reboard from shop')
walkTo(opposite);assert(!region.walk({},0).attire)
const returnPoint={x:PIPILI_PARK.x-3.4,z:PIPILI_PARK.z};walkTo(returnPoint);assert(region.canBoard&&region.board());assert(region.returnToHighway())
for(let i=0;i<3500&&!region.driver.atMerge;i++)region.update({throttle:1},.1)
assert(region.driver.atMerge&&region.continueHighway());assert(region.driver.route==='highway'&&region.driver.distance>PIPILI_EXIT)
region.release()
console.log('Pipili: mapped 1.695km road, 36 original Chandua shops, real walk-in access both sides, parking/reboard, no temple outfit and highway return PASS')
