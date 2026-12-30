import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {ROOF_HEIGHT} from '../src/three-world/towerJourney.js'
import {ROOF_BRIDGE_RISE,roofBridgeHeight,roofBridgeGroundClearance} from '../src/three-world/metroRoofBridge.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(0,ROOF_HEIGHT,16),avatar={root:new THREE.Group()}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return true}})
t.goMetro()
const points=[[-27.8,9],[-27.8,22],[-35.5,22],[-35.5,32.9],[-37.1,32.9],[-37.1,34.2],[-37.1,40],[-34.6,40]]
let prev=0
for(let k=1;k<points.length;k++){const a=points[k-1],b=points[k],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1);for(let i=0;i<=n;i++){
 const f=i/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;assert(t.walkable(x,z),'continuous bridge walking route '+x+','+z);const h=t.onFootHeight(x,z)-ROOF_HEIGHT;assert(Math.abs(h-prev)<.15,'continuous ramp height');prev=h
}}
assert(roofBridgeGroundClearance(-34.06,23.54,.25),'under high island ramp including rail sweep');assert(!roofBridgeGroundClearance(-35.5,31,.25),'low ramp cannot be crossed underneath');assert(!t.walkable(-37.1,19),'unpaid route stops before actual fare gate');assert(roofBridgeHeight(-30.96,22)>5.6);assert(!t.walkable(-30.96,19),'no walking across moving rail at grade')
const bridge=scene.getObjectByName('Grade-separated rooftop pedestrian bridge');assert(bridge);scene.updateMatrixWorld(true)
const ray=new THREE.Raycaster(new THREE.Vector3(-30.96,ROOF_HEIGHT+7,22),new THREE.Vector3(0,-1,0),0,3)
const hit=ray.intersectObject(bridge,true)[0];assert(hit&&Math.abs(hit.point.y-ROOF_HEIGHT-ROOF_BRIDGE_RISE)<.15)
console.log('Tower roof: continuous ramp, bridge above Track 2, actual walking surface and no at-grade crossing PASS')
