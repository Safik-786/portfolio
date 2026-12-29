import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalLandscape,worldGroundHeight} from '../src/three-world/coastalLandscape.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {LANDMARK_ROADS,LANDMARK_ROAD_DESTINATIONS,LANDMARK_ARRIVAL_PATHS} from '../src/three-world/landmarkRoads.js'
import {newCar,stepCar,canDrive,findCarExit,carContains} from '../src/three-world/roadLayout.js'
import {canExploreBeach} from '../src/three-world/beachNavigation.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const oldLoad=THREE.TextureLoader.prototype.load;THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const scene=new THREE.Group(),land=makeCoastalLandscape(scene),district=makeDistrictGeometry(new THREE.Group(),METRO_STATIONS,{heightAt:worldGroundHeight}),rails=makeGuardrailLayout()
const controller=createTransportController({scene,player:new THREE.Vector3(),avatar:{root:new THREE.Group()},coastalObstacles:land.coastalObstacles,skylineFootprints:land.skylineFootprints,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return false}})
THREE.TextureLoader.prototype.load=oldLoad
const blocked=(x,z,r=.3)=>controller.groundContains(x,z,r)||district.coastalObstacles.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r)
const walk=(x,z,r=.25)=>!blocked(x,z,r)&&!rails.contains(x,z,r)&&(canExploreBeach(x,z,land.coastalObstacles,r)||controller.outdoorWalkable(x,z,r))
for(const s of LANDMARK_ROADS){
 const dx=s.x1-s.x0,dz=s.z1-s.z0,len=Math.hypot(dx,dz),h=Math.atan2(dx,dz)
 for(let i=0;i<=Math.ceil(len);i++){
  const t=i/Math.ceil(len)
  for(const offset of [-2.5,0,2.5]){
   const x=s.x0+dx*t+Math.cos(h)*offset,z=s.z0+dz*t-Math.sin(h)*offset
   assert(canDrive(x,z,h),s.access+' road footprint')
   assert(!blocked(x,z,1.1),s.access+' road intersects scenery at '+x+','+z)
  }
 }
}
for(const d of LANDMARK_ROAD_DESTINATIONS){
 const r=LANDMARK_ROADS.filter(s=>s.access===d.id).at(-1),h=Math.atan2(r.x1-r.x0,r.z1-r.z0)
 const car=newCar({x:d.x-Math.sin(h)*12,z:d.z-Math.cos(h)*12,heading:h});car.index=1;car.speed=8
 for(let j=0;j<90&&car.speed>.55;j++)stepCar(car,0,0,1/60,[],true)
 assert(Math.abs(car.speed)<=.55,'button can stop car before exit')
 const p=findCarExit(car,walk,-1);assert(p,d.name+' safe roadside exit')
 assert(!carContains(car,...p,.25))
 const parked={...car,x:d.x,z:d.z,speed:0}
 assert(findCarExit(parked,walk,-1),d.name+' safe exit at arrival')
}
for(const route of LANDMARK_ARRIVAL_PATHS){
 const misses=[]
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.25)
  for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;if(!walk(x,z,.25))misses.push([x,z,blocked(x,z),rails.contains(x,z,.25)])}
 }
 assert.deepEqual(misses,[],route.station+' pedestrian path')
 console.log(route.station,'road-to-public precinct walking PASS')
}
controller.release();district.release();land.release()
console.log('All landmark road lanes and safe park/exit checks PASS')
