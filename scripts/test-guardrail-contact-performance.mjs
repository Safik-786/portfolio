import assert from 'node:assert/strict'
import * as THREE from 'three'
import {performance} from 'node:perf_hooks'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {stepCar,canDrive,driveContact,newCar,roadClearance,ROAD_HALF,SIDEWALK,BEACH_ROAD_Z} from '../src/three-world/roadLayout.js'
import {intersectContactMesh,warmContactRayMesh} from '../src/three-world/contactRayIndex.js'
import {bbsMappedRoadSegments,bbsMappedRoadCandidates,mappedSegmentRaised,mappedRoadClearance,mappedBridgeAt} from '../src/three-world/regional/bbsRoadCorridors.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
import {cloneFleetVehicle} from '../src/three-world/regional/regionalFleet.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),drive=makeCoastalDrive(scene),edge=BEACH_ROAD_Z+ROAD_HALF+SIDEWALK
const stats=a=>{const v=[...a].sort((x,y)=>x-y);return {mean:+(v.reduce((s,n)=>s+n,0)/v.length).toFixed(3),p95:+v[Math.floor(v.length*.95)].toFixed(3),max:+v.at(-1).toFixed(3)}}
for(const car of drive.cars){
 const f=car.roadFootprint,x=[100,140,180,220,400][car.index],z=edge-f.maxZ-.10
 assert(f&&Object.isFrozen(f)&&Number.isFinite(f.maxZ))
 assert(drive.guardrails.contains(x,edge,.25),'real visible rail at test point')
 assert(canDrive(x,z,0,[],car),'10cm from calibrated envelope does not halt prematurely')
 assert(!canDrive(x,edge-f.maxZ+.07,0,[],car),'no bumper pass-through')
 if(car.index===0||car.index===2)assert(!canDrive(x,z,0,[],{...car,roadFootprint:null}),'previous oversized proxy incorrectly blocked the rendered nose')
 const clone=cloneFleetVehicle(car,{x,z,heading:0});assert.deepEqual(clone.roadFootprint,f,'regional rental keeps visual envelope');clone.disposeFleetClone()
 Object.assign(car,{x,z:edge-f.maxZ-2.5,heading:0,speed:25,steer:0})
 let first=null,pre=0,fx=[],cost=[]
 for(let i=0;i<42;i++){
  const t=performance.now();stepCar(car,1,0,1/60,[]);cost.push(performance.now()-t)
  assert(canDrive(car.x,car.z,car.heading,[],car),'actual swept vehicle remains on road')
  if(!first&&car.contact.active){first=car.lastImpact;assert(first);assert(car.z+f.maxZ<edge+.03);assert(car.z+f.maxZ>edge-.18,'first impact occurs at the real edge, not a remote proxy')}
  else if(!first){pre++;assert(car.speed>=25,'does not brake before actual boundary')}
  const update=performance.now();drive.update(car.index+i/60);fx.push(performance.now()-update)
 }
 assert(first&&pre>0);console.log('PASS',car.label,'visible-front envelope',f.maxZ.toFixed(3),'physics ms',stats(cost),'pose/FX ms',stats(fx))
 // Exact triangle grid on the finished model agrees with the standard
 // Three raycaster at the same actual world-space hit, not a simplified shell.
 const candidates=[...new Set([car.coachwork.contactMesh,...(car.coachwork.contactMeshes??[]),...(Array.isArray(car.licensedExterior)?car.licensedExterior:[])])].filter(o=>o?.isMesh&&o.visible&&!o.material?.transparent)
 car.body.updateWorldMatrix(true,true);let hits=0
 for(const mesh of candidates){warmContactRayMesh(mesh)
  for(const side of ['front','rear','left','right'])for(let q=0;q<5;q++){
   const sign=side==='front'||side==='right'?1:-1,sideHit=side==='left'||side==='right',a=(q-2)*.19,y=.38+q*.055
   const start=sideHit?new THREE.Vector3(sign*2,y,a):new THREE.Vector3(a,y,sign*3.1),end=sideHit?new THREE.Vector3(0,y,a):new THREE.Vector3(a,y,0)
   car.body.localToWorld(start);car.body.localToWorld(end);const ray=new THREE.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end))
   const exact=ray.intersectObject(mesh,false)[0]??null,fast=intersectContactMesh(ray,mesh)
   assert.equal(!!fast,!!exact,'indexed scratch ray preserves hit/miss')
   if(exact){hits++;assert(fast.point.distanceTo(exact.point)<1e-5,'same actual coachwork triangle intersection')}
  }
 }
 assert(hits>0,'sampled real exterior intersections')
}
// Verify the allocation-free regional road query against the original full
// candidate projection at varied xz positions, levels, and walkway modes.
const segments=bbsMappedRoadSegments()
for(let i=0;i<segments.length;i+=53){
 const s=segments[i],mid={x:(s.a.x+s.b.x)/2,z:(s.a.z+s.b.z)/2}
 for(const offset of [-6,-2,0,3,8]){
  const x=mid.x+offset,z=mid.z-offset/2,ps=bbsMappedRoadCandidates(x,z)
  for(const height of [null,0,s.a.y])for(const foot of [false,true]){
   const expected=ps.reduce((best,p)=>height!=null&&Math.abs(p.y-height)>.85?best:Math.max(best,p.s.half+(foot&&!mappedSegmentRaised(p.s)?1.65:0)-p.distance),-100)
   assert(Math.abs(mappedRoadClearance(x,z,height,foot)-expected)<1e-8,'regional clearance exactly agrees')
  }
  const old=ps.filter(p=>p.s.bridge&&p.distance<1.2).sort((a,b)=>a.distance-b.distance)[0]??null,fast=mappedBridgeAt(x,z)
  assert.equal(!!old,!!fast);if(old)assert(Math.abs(old.y-fast.y)<1e-8)
 }
}
const raised=segments.filter(s=>mappedSegmentRaised(s)&&s.a.y>2&&Math.hypot(s.a.x-s.b.x,s.a.z-s.b.z)>4).sort((a,b)=>b.half-a.half)[0]
const p={x:(raised.a.x+raised.b.x)/2,z:(raised.a.z+raised.b.z)/2},theta=Math.atan2(raised.b.x-raised.a.x,raised.b.z-raised.a.z),level=(raised.a.y+raised.b.y)/2,regional=Object.assign(newCar({...p,heading:theta+Math.PI/2}),{halfWidth:1.30,halfLength:2.5,index:1,speed:25,roadClearance:(x,z)=>openRoadClearance(x,z,level)})
let collision=false,pre=[],contact=[]
for(let i=0;i<55;i++){
 const t=performance.now();stepCar(regional,1,0,1/60);(regional.contact.active?contact:pre).push(performance.now()-t)
 assert(canDrive(regional.x,regional.z,regional.heading,[],regional),'raised parapet never crossed')
 collision ||= regional.contact.active
}
assert(collision&&contact.length);console.log('PASS regional raised parapet pre/contact ms',stats(pre),stats(contact))
