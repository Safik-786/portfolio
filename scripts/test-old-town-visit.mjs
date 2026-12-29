import assert from 'node:assert/strict'
import * as THREE from 'three'
import {OLD_TOWN_DESTINATION as D,OLD_TOWN_VISIT_STOPS as stops,OLD_TOWN_VISIT_ORIGIN as origin,LINGARAJ_PUBLIC_PLATFORM as P,makeOldTownScene} from '../src/three-world/regional/oldTownVisit.js'
import {OLD_TOWN_LINGARAJ as L,OLD_TOWN_BINDU_SAGAR as B,OLD_TOWN_EXIT,OLD_TOWN_LENGTH,oldTownAt,oldTownReturnAt} from '../src/three-world/regional/oldTownRoute.js'
import {LINGARAJ_TOWER_HEIGHT} from '../src/three-world/regional/lingarajArchitecture.js'
import {VIEW_PLATFORM_HEIGHT} from '../src/three-world/regional/lingarajPublic.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive,stepRegionalDriver,makeRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
const close=(a,b,r=.02)=>Math.hypot(a.x-b.x,a.z-b.z)<r
assert(close(highwayAt(D.exit,D.entryLateral),oldTownAt(0)))
assert.equal(stops.length,7);assert(OLD_TOWN_LENGTH>9000&&OLD_TOWN_LENGTH<9200)
const scene=new THREE.Group(),site=makeOldTownScene(scene);site.root.updateMatrixWorld(true)
assert(Math.abs(new THREE.Box3().setFromObject(site.temple).max.y-LINGARAJ_TOWER_HEIGHT)<.01)
const road=[];site.root.traverse(o=>{if(o.isMesh&&o.name==='Mapped Old Town road surface')road.push(o)})
assert(road.length>12,'spatial road batches')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const [at,length] of [[D.at,D.length],[D.returnAt,D.returnLength]])for(let d=0;d<=length;d+=79){
 const p=at(d);ray.set(new THREE.Vector3(p.x-origin.x,2,p.z-origin.z),down);ray.far=4
 assert(ray.intersectObjects(road).length,'continuous rendered asphalt '+d)
}
assert(!stops[0].walkable(L.mainSanctum.x,L.mainSanctum.z)&&!stops[1].walkable(L.mainSanctum.x,L.mainSanctum.z),'sacred interior inaccessible')
assert(!stops[2].walkable(B.center.x,B.center.z),'sacred water inaccessible')
for(let x=P.stair.minX+.1,last=.08;x<=0;x+=.1){const a=P.toWorld(x,0),h=P.height(a.x,a.z);assert(stops[1].walkable(a.x,a.z,.1));assert(h-last<.17);last=h}
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],reg=createRegionalDrive(scene,car)
reg.driver.distance=OLD_TOWN_EXIT-250;reg.driver.speed=18;reg.driver.lateral=-4.7;reg.update({},0)
assert(reg.beginExit('old-town'))
// Fast pure-driving progression on the same game controller, actual scene
// updated at every stop. Verify that parking/boarding state stays in sync.
function advanceUntil(test){for(let i=0;i<20000&&!test();i++)stepRegionalDriver(reg.driver,{throttle:1},.1);assert(test(),'reached intended stop');reg.update({},0)}
function go(p){for(let i=0;i<900;i++){const q=reg.mapPosition(),dx=p.x-q.x,dz=p.z-q.z;if(Math.hypot(dx,dz)<.07)return;reg.walk({x:dx*2,z:dz*2},.05)}assert.fail('walk blocked '+JSON.stringify({target:p,current:reg.mapPosition(),local:P.toLocal(reg.mapPosition().x,reg.mapPosition().z)}))}
for(let i=0;i<stops.length;i++){
 const s=stops[i];advanceUntil(()=>reg.canExit)
 assert.equal(reg.destination.id,s.id);assert(close(regionalDriverPose(reg.driver),s.park,.03));assert.equal(reg.canReturn,i===stops.length-1)
 assert(reg.enterFoot(),'exit at '+s.id);assert(Math.abs(reg.walk({},0).y-.08)<.22,'no elevated spawn')
 const spawn=reg.mapPosition()
 if(s.id==='lingaraj-view'){
  console.log('view spawn',P.toLocal(spawn.x,spawn.z))
  // Approach from east, round the exterior northern walkway, then climb.
  for(const q of [[7.5,-4.9],[-18,-4.9],[P.stair.minX-1.5,-4.9],[P.stair.minX-1.5,0]])go(P.toWorld(...q))
  for(let x=P.stair.minX+.12;x<=P.platform.minX+.4;x+=.14)go(P.toWorld(x,0))
  go(P.toWorld(0,0));assert(Math.abs(reg.walk({},0).y-(VIEW_PLATFORM_HEIGHT+.08))<.06)
  for(let x=P.platform.minX-.12;x>=P.stair.minX-.2;x-=.14)go(P.toWorld(x,0))
  for(const q of [[P.stair.minX-1.5,0],[P.stair.minX-1.5,-4.9],[-18,-4.9],[7.5,-4.9]])go(P.toWorld(...q))
  go(spawn)
 }
 assert(reg.canBoard&&reg.board(),'return to car '+s.id)
 if(i<stops.length-1)assert(reg.continueDistrict())
}
assert(reg.returnToHighway());advanceUntil(()=>reg.driver.atMerge);assert(reg.continueHighway());assert(reg.driver.distance>D.merge)
reg.release()
console.log('Old Town real road geometry, 180ft Lingaraj, viewpoint climb/reboard, Bindu Sagar boundary, all seven driveable stops and directed return PASS')
