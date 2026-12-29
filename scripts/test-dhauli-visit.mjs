import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDhauliScene} from '../src/three-world/regional/dhauliGeometry.js'
import {DHAULI_CENTER as C,DHAULI_EXIT,DHAULI_LENGTH,DHAULI_PARK,DHAULI_PARK_HEIGHT,DHAULI_PARKED,DHAULI_STALL,DHAULI_STAIR_START,DHAULI_STAIR_END,DHAULI_TERRACE_HEIGHT,DHAULI_TERRACE_RADIUS,DHAULI_FOOT_LENGTH,DHAULI_FOOT_POINTS,dhauliAt,dhauliFootAt,dhauliWalkable,dhauliWalkHeight} from '../src/three-world/regional/dhauliRoute.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive} from '../src/three-world/regional/regionalDriving.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
assert(DHAULI_EXIT>49000&&DHAULI_EXIT<51000&&DHAULI_LENGTH>2900&&DHAULI_LENGTH<3200)
const start=highwayAt(DHAULI_EXIT,-5.7),branch=dhauliAt(0);assert(Math.hypot(start.x-branch.x,start.z-branch.z)<.01)
let maxGrade=0;for(let d=0;d<=DHAULI_LENGTH;d+=3)maxGrade=Math.max(maxGrade,Math.abs(dhauliAt(d).grade))
assert(maxGrade<.10)
const scene=new THREE.Group(),geo=makeDhauliScene(scene)
geo.root.updateMatrixWorld(true)
const road=geo.root.getObjectByName('Grounded graded Dhauli public road'),terrain=geo.root.getObjectByName('Copernicus DEM hill with authored visitor path grading')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let maxCover=-Infinity
for(let d=Math.max(0,DHAULI_LENGTH-650);d<DHAULI_LENGTH-10;d+=4){
 const p=dhauliAt(d);if(Math.abs(p.x-C.x)>496||Math.abs(p.z-C.z)>496)continue
 ray.set(new THREE.Vector3(p.x-C.x,p.y+15,p.z-C.z),down);ray.far=35
 const surfaces=ray.intersectObject(road);assert(surfaces.length,'road surface '+d)
 const th=ray.intersectObject(terrain)[0];if(th)maxCover=Math.max(maxCover,th.point.y-surfaces[0].point.y)
}
console.log('max terrain over road',maxCover)
assert(maxCover<.055,'hill must not cover public road surface')
for(const p of [...DHAULI_PARKED,DHAULI_STALL])assert(!dhauliWalkable(p.x,p.z),'actual parked vehicle/stall collision')
const treads=geo.root.getObjectByName('Continuous public hill staircase actual treads and risers')
for(let d=3;d<DHAULI_FOOT_LENGTH-.2;d+=.81){const p=dhauliFootAt(d);ray.set(new THREE.Vector3(p.x-C.x,p.y+2,p.z-C.z),down);ray.far=4;const hit=ray.intersectObject(treads)[0];assert(hit&&Math.abs(hit.point.y-p.y-.08)<.18,'walkable tread exact height '+d)}

const bounds=new THREE.Box3().setFromObject(geo.grounds);assert(Math.abs(bounds.max.y-DHAULI_TERRACE_HEIGHT-22.08)<.12)
geo.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],region=createRegionalDrive(scene,car)
region.driver.distance=DHAULI_EXIT-250;region.driver.speed=18;region.driver.lateral=-3.5;region.update({},0)
assert(region.beginExit('dhauli'))
for(let i=0;i<6500&&!region.canExit;i++)region.update({throttle:1},.1)
assert(region.canExit&&Math.abs(car.rig.position.y-DHAULI_PARK_HEIGHT-.045)<.07)
assert(region.enterFoot()&&region.onFoot)
function go(p){for(let i=0;i<500;i++){const q=region.mapPosition(),dx=p.x-q.x,dz=p.z-q.z;if(Math.hypot(dx,dz)<.05)return;region.walk({x:dx*2,z:dz*2},.05)}assert.fail('blocked Dhauli walkway '+JSON.stringify({p,current:region.mapPosition()}))}
const begin=region.mapPosition(),st=dhauliFootAt(5);go({x:DHAULI_PARK.x-3.4,z:DHAULI_PARK.z-3.8});go(st)
let prev=region.walk({},0).y,maxStep=0
for(let d=5.2;d<DHAULI_FOOT_LENGTH;d+=.30){go(dhauliFootAt(d));const h=region.walk({},0).y;maxStep=Math.max(maxStep,Math.abs(h-prev));prev=h}
go(DHAULI_STAIR_START)
for(let x=DHAULI_STAIR_START.x+.3;x<=DHAULI_STAIR_END.x;x+=.3){go({x,z:C.z});const h=region.walk({},0).y;maxStep=Math.max(maxStep,Math.abs(h-prev));prev=h}
console.log('max step',maxStep,'terrace',prev);assert(maxStep<.36&&prev>DHAULI_TERRACE_HEIGHT-.2)
assert(!dhauliWalkable(C.x,C.z),'respectful exterior only')
const r=18;for(let i=0;i<=125;i++){const a=Math.PI+2*Math.PI*i/125;go({x:C.x+Math.cos(a)*r,z:C.z+Math.sin(a)*r})}
go({x:DHAULI_STAIR_END.x,z:C.z})
for(let x=DHAULI_STAIR_END.x-.25;x>=DHAULI_STAIR_START.x;x-=.25)go({x,z:C.z})
go(DHAULI_STAIR_START)
for(let d=DHAULI_FOOT_LENGTH-.25;d>=5;d-=.25)go(dhauliFootAt(d))
go(st);go({x:DHAULI_PARK.x-3.4,z:DHAULI_PARK.z-3.8});go({x:DHAULI_PARK.x-3.4,z:DHAULI_PARK.z});assert(region.canBoard&&region.board()&&region.returnToHighway())
for(let i=0;i<6500&&!region.driver.atMerge;i++)region.update({throttle:1},.1)
assert(region.driver.atMerge&&region.continueHighway());region.release()
console.log('Dhauli mapped graded highway turnoff, public stair access, hilltop terrace walk, parking and return PASS')
