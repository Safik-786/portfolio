import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {ROOF_HEIGHT} from '../src/three-world/towerJourney.js'
import {ROOF_BRIDGE_RAIL_CHAINS,roofBridgeBarrier,roofBridgeHeight} from '../src/three-world/metroRoofBridge.js'
import {DRIVER_BRIDGE_RAIL_CHAINS,driverBayBarrier,driverBayHeight,DRIVER_BOARD_POINT} from '../src/three-world/metroDriverBay.js'
import {alongRail} from '../src/three-world/metroBridgeRailing.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(-27.8,ROOF_HEIGHT,9),avatar={root:new THREE.Group()}
let ui={},time=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(){return true}})
t.goMetro();scene.updateMatrixWorld(true)
let railSamples=0,cornerSamples=0,walkSteps=0,draws=0,triangles=0
for(const [chains,barrier,height,name] of [[ROOF_BRIDGE_RAIL_CHAINS,roofBridgeBarrier,roofBridgeHeight,'Continuous roof connector stainless railings'],[DRIVER_BRIDGE_RAIL_CHAINS,driverBayBarrier,driverBayHeight,'Continuous driver bay bridge stainless railings']]){
 const group=scene.getObjectByName(name);assert(group,name);assert.equal(group.children.length,6)
 for(const m of group.children){assert(m.isInstancedMesh);draws++;triangles+=m.geometry.index.count/3*m.count}
 const tubes=group.getObjectByName('Continuous tubular handrails and intermediate rails')
 const posts=group.getObjectByName('Anchored vertical railing posts')
 const caps=group.getObjectByName('Finished rounded rail joints and end caps')
 const plates=group.getObjectByName('Seated stainless railing base plates')
 const edgeFrames=group.getObjectByName('Continuous anchored edge frame')
 assert.equal(posts.count,plates.count)
 for(const chain of chains){
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1],b=chain[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.25)
   for(let k=0;k<=n;k++){
    const p=alongRail(a,b,k/n);assert(Math.abs(height(p[0],p[2])-p[1])<1e-5,'rail on actual deck')
    assert(barrier(p[0],p[2],.25),'actual collision at rail center '+p)
    const ray=new THREE.Raycaster(new THREE.Vector3(p[0],ROOF_HEIGHT+p[1]+1.40,p[2]),new THREE.Vector3(0,-1,0),0,.6)
    assert(ray.intersectObject(tubes).some(hit=>Math.abs(hit.point.y-(ROOF_HEIGHT+p[1]+1.16))<.09),'continuous top tube ray '+p)
    const edgeRay=new THREE.Raycaster(new THREE.Vector3(p[0]+.07,ROOF_HEIGHT+p[1]+.07,p[2]),new THREE.Vector3(0,-1,0),0,.22)
    if(Math.abs(a[0]-b[0])<1e-6)assert(edgeRay.intersectObject(edgeFrames).length,'real supported edge shoe '+p)
    railSamples++
   }
  }
  for(const p of chain){
   const ray=new THREE.Raycaster(new THREE.Vector3(p[0],ROOF_HEIGHT+p[1]+1.4,p[2]),new THREE.Vector3(0,-1,0),0,.6)
   assert(ray.intersectObject(caps).length,'continuous rounded intersection '+p);cornerSamples++
  }
 }
}
function walk(points){
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.10)
  for(let k=1;k<=n;k++){
   const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n
   assert(t.walkable(x,z),'real controller walkable '+x+','+z)
   const y=t.onFootHeight(x,z);assert(Math.abs(y-player.y)<.15,'continuous deck');player.set(x,y,z);t.afterWalk();walkSteps++
  }
 }
}
const route=[[-27.8,9],[-27.8,22],[-35.5,22],[-35.5,32.9],[-37.1,32.9],[-37.1,34.2],[-37.1,40],[-35.5,40],[-35.5,60.35],[-45.85,60.35],[-45.85,46],[-46.4,46],[-46.4,DRIVER_BOARD_POINT.z],[DRIVER_BOARD_POINT.x,DRIVER_BOARD_POINT.z]]
walk(route);walk(route.slice().reverse())
assert(walkSteps>1000);assert(triangles<75000)
t.release()
console.log('PASS roof & driver bridge continuous joined tubes/caps, matching rail collision and physical access both ways',{railSamples,cornerSamples,walkSteps,draws,triangles})
