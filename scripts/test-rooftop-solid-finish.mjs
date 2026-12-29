import assert from 'node:assert/strict'
import * as THREE from 'three'
import {footSimulationDelta,sweepFootMovement,WALK_SPEED} from '../src/three-world/mobileMovement.js'
import {makeRoofDeck} from '../src/three-world/roofGeometry.js'
import {ROOF_RECTS,canWalkRoof} from '../src/three-world/roofLayout.js'
import {ROOF_HEIGHT} from '../src/three-world/towerJourney.js'
import {makeDriverBay,DRIVER_BOARD_POINT,driverBayBoardNearby} from '../src/three-world/metroDriverBay.js'
import {makeMetro,metroCoachY} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS,stationPoint} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:640,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),roof=makeRoofDeck(scene),metro=makeMetro(scene)
scene.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),roofFloors=roof.root.children.filter(o=>['Solid rooftop structural slab','Continuous rooftop stone finish'].includes(o.name))
assert.equal(roofFloors.length,ROOF_RECTS.length*2)
for(const r of ROOF_RECTS)for(const u of [.15,.5,.85])for(const v of [.15,.5,.85]){
 const x=r.x0+(r.x1-r.x0)*u,z=r.z0+(r.z1-r.z0)*v
 assert(canWalkRoof(x,z))
 ray.set(new THREE.Vector3(x,ROOF_HEIGHT+1,z),new THREE.Vector3(0,-1,0));ray.far=2
 const hits=ray.intersectObjects(roofFloors)
 assert(hits.length>=2);assert(Math.abs(hits[0].point.y-ROOF_HEIGHT)<1e-6);assert.equal(hits[0].object.name,'Continuous rooftop stone finish')
 // The structural slab is below the actual walking finish, not coplanar.
 assert(hits.filter(h=>Math.abs(h.point.y-ROOF_HEIGHT)<1e-6).every(h=>h.object.name==='Continuous rooftop stone finish'))
}
for(const st of METRO_STATIONS){
 const station=metro.stations[st.index],floors=[]
 station.group.traverse(o=>{if(o.isMesh&&/Solid honed stone walking surface|Solid station platform/.test(o.name))floors.push(o)})
 for(const along of [-28,-13,3,14,27])for(const lateral of [2.5,4.5,6.5]){
  const p=stationPoint(st,lateral,along)
  ray.set(new THREE.Vector3(p.x,st.y+.5,p.z),new THREE.Vector3(0,-1,0));ray.far=2
  const hit=ray.intersectObjects(floors)[0];assert(hit&&Math.abs(hit.point.y-st.y)<.001,'level platform: '+st.id)
 }
}
const bay=metro.driverBay.root
for(const z of [-13,-2,5.6,23,35,46]){
 const posts=bay.children.filter(o=>o.name==='Anchored driver bay stainless column'&&Math.abs(o.position.z-z)<1e-6)
 assert.equal(posts.length,2)
 for(const post of posts){assert(Math.abs(post.position.y-post.scale.y/2-ROOF_HEIGHT)<1e-6);assert.equal(bay.children.filter(o=>o.name==='Connected driver bay column head'&&o.position.x===post.position.x&&o.position.z===z).length,1)}
}
assert(driverBayBoardNearby({...DRIVER_BOARD_POINT,z:DRIVER_BOARD_POINT.z+13}));assert(!driverBayBoardNearby({...DRIVER_BOARD_POINT,y:ROOF_HEIGHT+5}));assert(!driverBayBoardNearby({...DRIVER_BOARD_POINT,x:-40}))
const body=metro.train.cars[2].body,frame=body.getObjectByName('Connected cockpit window frame')
assert(frame)
for(const side of [-1,1]){
 const vertices=[[side*1.16,1.48,6.53],[side*1.29,2.46,6.14],[side*1.45,2.45,5.02],[side*1.45,1.63,5.02]]
 for(let i=0;i<4;i++)for(const f of [0,.5,1]){
  const a=vertices[i],b=vertices[(i+1)%4],x=a[0]+(b[0]-a[0])*f,y=metroCoachY(a[1]+(b[1]-a[1])*f),z=a[2]+(b[2]-a[2])*f
  const from=body.localToWorld(new THREE.Vector3(x-side*.22,y,z)),to=body.localToWorld(new THREE.Vector3(x+side*.10,y,z))
  ray.set(from,to.clone().sub(from).normalize());ray.far=from.distanceTo(to)
  assert(ray.intersectObject(frame,true).length,'closed frame member at '+[side,i,f])
 }
}
assert(roof.root.children.some(o=>o.isInstancedMesh&&o.name==='Batched flush rooftop tile joints'))
// Under 12/15/30/60 FPS, level deck motion is real-time, not slowed
// by the old 50ms clamp; swept collision remains bounded.
for(const hz of [12,15,30,60]){
 const position={x:0,z:0}
 for(let i=0;i<hz;i++)sweepFootMovement(position,WALK_SPEED*footSimulationDelta(1/hz,true),0,()=>true)
 assert(Math.abs(position.x-WALK_SPEED)<1e-8)
}
assert.equal(footSimulationDelta(100,true),.10)
assert.equal(footSimulationDelta(1/12,false),.05)
metro.train.release()
console.log('72 rooftop surface checks, 120 platform surface checks, solid bay posts and cockpit joints PASS')
