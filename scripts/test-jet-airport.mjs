import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {AIRPORT_HOME,AIRPORT_Y,AIRPORT_STATION,RUNWAY,airportReserved,onRunway,taxiSurface} from '../src/three-world/airportLayout.js'
import {newJet,stepJet,parkJet,canExitJet,jetApproach,jetContains,jetAltitude} from '../src/three-world/jetFlight.js'
import {makePlayer} from '../src/three-world/player.js'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}

const a=makeAirport(new THREE.Group()),jet=a.jet,h=jet.flight
assert.equal(RUNWAY.length,2030)
assert.equal(RUNWAY.maxZ-RUNWAY.minZ,RUNWAY.length)
assert.equal(RUNWAY.width,36)
assert.ok(airportReserved(...AIRPORT_STATION.spawn),'airport metro street exit protected')
assert.ok(a.canWalk(...a.stationSpawn),'metro exit reachable')
assert.ok(a.canWalk(...jetApproach(h))&&!jetContains(h,...jetApproach(h)),'jet boarding marker accessible')
for(const [x,z] of [[-760.5,-520],[-780,-520],[-796,-520],[-835,-520],[-842,-528],[-842,-541.9],jetApproach(h)])assert.ok(a.canWalk(x,z),`walkable route ${x},${z}`)
a.root.updateMatrixWorld(true)
assert.ok(a.root.getObjectByName('Semicircular blue glass departure atrium roof'),'open curved terminal atrium model exists')
assert.ok(a.root.getObjectByName('Executive airport observation and operations tower'),'tapered glazed operations tower exists')
for(const name of ['Airport passenger shuttle bus','Airport baggage and service tug','Parked aircraft boarding stair vehicle']){
 const service=a.root.getObjectByName(name);assert.ok(service,name)
 assert.equal(taxiSurface(service.position.x,service.position.z,1.5),false,'service vehicle outside taxi surfaces')
 assert.equal(a.canWalk(service.position.x,service.position.z),false,'service vehicle collision footprint')
}
const horizon=new THREE.Raycaster()
const eye=jet.camera.getWorldPosition(new THREE.Vector3()),direction=new THREE.Vector3(0,0,1).applyQuaternion(jet.body.getWorldQuaternion(new THREE.Quaternion()))
horizon.set(eye,direction)
assert.equal(horizon.intersectObjects([jet.parts.body,jet.parts.glass],false)[0]?.object,jet.parts.glass,'actual cockpit eye sees outside through windshield')
const aisle=jet.cabinCamera.getWorldPosition(new THREE.Vector3()),aisleDirection=new THREE.Vector3(0,-.12,1).normalize().applyQuaternion(jet.body.getWorldQuaternion(new THREE.Quaternion()))
horizon.set(aisle,aisleDirection)
const firstAisle=horizon.intersectObject(jet.body,true).find(hit=>hit.object.visible)
assert.ok(firstAisle&&firstAisle.distance>3,'clear passenger aisle without native hidden pylon/wing clipping')
assert.ok(jet.parts.body.geometry.index&&jet.parts.glass.material.transparent,'licensed fuselage and transparent windows')
assert.equal(jet.gears.length,3)
for(const g of jet.gears){
 const bounds=new THREE.Box3().setFromObject(g.spin)
 assert.ok(Math.abs(bounds.min.y-AIRPORT_Y)<.013,'actual wheel grounded')
}
assert.equal(jetAltitude(h),0)
assert.ok(canExitJet(h))
const spawn={x:h.x,z:h.z,heading:h.heading}
for(let i=0;i<180;i++)stepJet(h,1,0,0,1/60)
assert.ok(h.speed>0&&h.landed&&h.z<spawn.z,'physical taxi / acceleration')
for(let i=0;i<360;i++)stepJet(h,1,0,1,1/60)
assert.ok(!h.landed&&h.y>AIRPORT_Y+25,'takeoff gains flight altitude only on runway')
assert.ok(!canExitJet(h),'cannot exit while airborne')
const before={x:h.x,z:h.z,y:h.y}
parkJet(h)
let ended=false
for(let i=0;i<18000;i++){
 const old={x:h.x,z:h.z,y:h.y};stepJet(h,0,0,0,1/60)
 assert.ok(Math.hypot(h.x-old.x,h.z-old.z)<=1.25,'no teleport during return')
 assert.ok(Math.abs(h.y-old.y)<.4,'continuous return altitude')
 if(h.landed&&!onRunway(h.x,h.z,3.5))assert.ok(Math.abs(h.x-RUNWAY.x)<=30,'landed only in runway/taxi area')
 if(!h.parking&&canExitJet(h)){ended=true;break}
}
assert.ok(ended,'aircraft autonomously flies back, lands, taxis to stop')
assert.ok(Math.hypot(h.x-AIRPORT_HOME.x,h.z-AIRPORT_HOME.z)<3.5)
assert.ok(Math.hypot(h.x-before.x,h.z-before.z)>45)
for(const [x,z,y,heading] of [[0,-200,181,0],[500,-300,220,1],[-850,-1210,278,3],[-1200,-1280,250,-2]]){
 const j=newJet();Object.assign(j,{x,z,y,heading,speed:50,landed:false,stage:'flight'})
 parkJet(j);let complete=false
 for(let i=0;i<18000;i++){stepJet(j,0,0,0,1/60);if(canExitJet(j)&&!j.parking){complete=true;break}}
 assert.ok(complete,'return works from each region of the virtual airspace')
}
// Verify actual skinned seated pilot and control markers inside real shell.
Object.assign(jet.flight,newJet());jet.update();jet.rig.updateMatrixWorld(true)
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
const load=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
const world=o=>o.getWorldPosition(new THREE.Vector3())
try{
 const p=makePlayer();p.root.position.copy(world(jet.anchor));jet.body.getWorldQuaternion(p.root.quaternion)
 for(let i=0;i<25;i++)p.update(1/60,0,false,true,{car:true,grips:jet.grips.map(world),feet:jet.feet.map(world)})
 p.root.updateMatrixWorld(true)
 const pelvis=jet.body.worldToLocal(world(p.root.getObjectByName('Hips')))
 const seat=jet.body.getObjectByName('Pilot seat cushion')
 assert.ok(Math.abs(pelvis.x-seat.position.x)<.12&&Math.abs(pelvis.z-seat.position.z)<.15,'seated pilot pelvis centered on cushion')
 let maxY=-Infinity,count=0,minClear=Infinity
 const pt=new THREE.Vector3(),r=new THREE.Raycaster()
 p.root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  for(let i=0;i<o.geometry.attributes.position.count;i+=11){
   o.getVertexPosition(i,pt);o.localToWorld(pt);jet.body.worldToLocal(pt)
   maxY=Math.max(maxY,pt.y)
   if(pt.y<2.35)continue
   const origin=jet.body.localToWorld(new THREE.Vector3(pt.x,4.5,pt.z)),end=jet.body.localToWorld(new THREE.Vector3(pt.x,pt.y,pt.z))
   r.set(origin,new THREE.Vector3(0,-1,0))
   const hit=r.intersectObjects([jet.parts.body,jet.parts.glass],false)[0]
   assert.ok(hit&&hit.point.y>end.y+.012,`pilot inside actual opening: local y=${pt.y.toFixed(3)} z=${pt.z.toFixed(2)} x=${pt.x.toFixed(2)}`)
   minClear=Math.min(minClear,hit.point.y-end.y);count++
  }
 })
 assert.ok(count>10);console.log('Actual seated pilot roof clearance',minClear.toFixed(3),'m; head top',maxY.toFixed(3))
}finally{GLTFLoader.prototype.load=load}
console.log('Airport precinct/metro, licensed private jet, grounded wheels, manual flight, integrated autopark routes PASS')
