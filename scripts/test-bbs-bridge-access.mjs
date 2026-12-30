import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createPrivateTerminalVisit,privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS as P,intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from '../src/three-world/intercity/intercityFareAccess.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false})
yard.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
function floor(x,z,y){
 ray.set(new THREE.Vector3(x,y+.055,z),down);ray.far=.11
 assert(ray.intersectObject(yard.root,true).some(h=>Math.abs(h.point.y-y)<.012),'rendered floor '+[x,z,y])
}
for(const p of P){
 for(let i=0;i<34;i++){
  const x=B.stairStart+(i+.5)*(B.stairEnd-B.stairStart)/34,y=intercityYardHeight(x,p.z)
  floor(x,p.z,y)
  for(const sign of [-1,1]){const z=p.z+sign*B.stairHalf;if(i===16){
   const guardX=B.stairStart+19/38*(B.stairEnd-B.stairStart),guardY=intercityYardHeight(guardX,p.z)
   ray.set(new THREE.Vector3(guardX,guardY+.65,p.z),new THREE.Vector3(0,0,sign));ray.far=1.4
   assert(ray.intersectObject(yard.root,true).some(h=>Math.abs(h.point.z-z)<.1),'physically present stair side guard')
   assert.equal(privateTerminalSurface(x,z+sign*.15,y,.24,'BBS'),null)
  }}
 }
 for(const side of [-1,1]){
  const z=p.z+side*2.5;floor(B.x,z,p.height);floor(B.x,z,B.height)
  assert.equal(privateTerminalSurface(B.x,z,p.height,.24,'BBS'),p.height)
  assert.equal(privateTerminalSurface(B.x,z,B.height,.24,'BBS'),B.height)
 }
}
for(const side of [-1,1]){
 assert.equal(privateTerminalSurface(B.x+side*(B.halfWidth+.4),-45,B.height,.24,'BBS'),null)
 ray.set(new THREE.Vector3(B.x,B.height+.52,-45),new THREE.Vector3(side,0,0));ray.far=1.55
 assert(ray.intersectObject(yard.root,true).some(h=>Math.abs(h.point.x-(B.x+side*B.halfWidth))<.15),'solid deck guard')
}
let batches=0,triangles=0
yard.root.traverse(m=>{if(m.isMesh&&m.name.startsWith('BBS bridge ·')){batches++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.count??1)}})
assert(batches<14&&triangles<45000,'bounded instanced bridge detail')
const v=createPrivateTerminalVisit({x:0,z:RAIL_GATE_INNER_Z})
const tick=(n=100)=>{for(let i=0;i<n;i++)v.update(.05)}
assert(v.scan());tick();assert(!v.access.paid)
let maxStep=0,steps=0
function walk(x,z){
 for(let i=0;i<1800;i++){
  const f=v.foot,dx=x-f.x,dz=z-f.z,d=Math.hypot(dx,dz),old=f.y
  if(d<.06)return
  v.update(.05,{forward:dz/d,side:dx/d,pace:2});maxStep=Math.max(maxStep,Math.abs(f.y-old));steps++
 }throw new Error('stuck '+JSON.stringify(v.foot)+' → '+[x,z])
}
walk(0,-23.4);walk(-19,-23.4);assert(v.buyPlatformTicket());walk(0,-23.4);walk(0,RAIL_GATE_OUTER_Z);assert(v.scan());tick();assert(v.access.paid)
walk(0,-36.45);walk(30.7,-36.45);walk(30.7,-39);walk(B.x,-39)
for(const p of P){
 walk(B.x,p.z);assert(Math.abs(v.foot.y-B.height)<.001)
 walk(30.7,p.z);assert.equal(v.foot.y,p.height)
 walk(30.7,p.z+2.5);walk(B.x,p.z+2.5);assert.equal(v.foot.y,p.height,'physical lower walkway separate from bridge')
 walk(30.7,p.z+2.5);walk(30.7,p.z);walk(B.x,p.z)
}
walk(30.7,P.at(-1).z)
assert(v.guideToExit())
for(let i=0;i<1500&&!v.status().intercityTerminalGateNearby;i++)tick(1)
assert(v.status().intercityTerminalGateNearby,'actual guidance returns from platform four');assert(v.scan());tick();assert(!v.access.paid)
assert(maxStep<.16,'smooth incremental actual stair support')
const legacy=makeIntercityRailYard({name:'Nandankanan Park Access',terminal:true,parked:false})
assert(!legacy.root.getObjectByName('BBS bridge · deck baluster infill'));yard.release();legacy.release()
console.log('PASS all four platforms: actual scanned access, '+steps+' manual steps, distinct ground and deck, every tread and guard tested, max stair delta '+maxStep.toFixed(4)+'m, return via actual private-terminal guidance and exit scan; '+batches+' instanced batches / '+triangles+' triangles; NAND unchanged.')
