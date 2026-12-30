import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
import {BBS_RAIL_LIFT as L,BBS_RAIL_LIFTS} from '../src/three-world/intercity/bbsRailLifts.js'
import {INTERCITY_BRIDGE as B} from '../src/three-world/intercity/intercityStationLayout.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false})
let draws=0,triangles=0;yard.railLifts.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});assert(draws<=52&&triangles<4000,'static batched shafts and dynamic door groups')
const v=createPrivateTerminalVisit({x:30.7,z:-39})
const ray=new THREE.Raycaster(),m=(L.west+L.east)/2
let maxDelta=0,rides=0,checkedFrames=0
function sync(){yard.railLifts.set(v.lifts.states);yard.root.updateMatrixWorld(true)}
function tick(n=1,input={}){
 for(let i=0;i<n;i++){const old=v.foot.y;v.update(.05,input);maxDelta=Math.max(maxDelta,Math.abs(v.foot.y-old))}
}
function walk(x,z){
 for(let i=0;i<1800;i++){
  const f=v.foot,dx=x-f.x,dz=z-f.z,d=Math.hypot(dx,dz)
  if(d<.055)return
  tick(1,{forward:dz/d,side:dx/d,pace:2})
 }throw Error('stuck at '+JSON.stringify(v.foot)+' → '+[x,z])
}
function call(i,level){
 const state=v.lifts.states[i],z=state.z
 const approach=level?B.x:L.east+.68
 walk(approach,z)
 const s=v.status().railLift;assert(s&&s.platform===i+1)
 if(s.action==='call')assert(v.railLiftAction())
 for(let j=0;j<250&&state.phase!=='open';j++)tick()
 assert.equal(state.phase,'open');assert.equal(state.level,level)
 sync()
 const x=level?L.west:L.east,dir=level?-1:1
 // Ray passes through the open doorway rather than an immovable dummy wall.
 ray.set(new THREE.Vector3(x+dir*.45,state.y+1.1,z),new THREE.Vector3(-dir,0,0));ray.far=1.2
 const shaft=yard.railLifts.root.children[i]
 assert(!ray.intersectObject(shaft,true).some(h=>h.object.name.includes('door panel')||h.object.name.includes('cabin telescopic door')),'rendered door clearance')
 walk(m,z);assert.equal(v.status().railLift.action,'travel')
}
function ride(i,target){
 const s=v.lifts.states[i],oldX=v.foot.x,oldZ=v.foot.z,from=v.foot.y
 assert(v.railLiftAction())
 assert(!v.railLiftAction(),'moving lift cannot retrigger')
 let last=v.foot.y
 for(let j=0;j<250&&s.phase!=='open';j++){
  tick(1,{forward:1,side:1})
  assert(Math.abs(v.foot.x-oldX)<1e-7&&Math.abs(v.foot.z-oldZ)<1e-7,'no walking off the moving deck')
  assert(Math.abs(v.foot.y-last)<=.0640001,'continuous 1.28 m/s lift motion')
  assert(target?v.foot.y>=last-1e-8:v.foot.y<=last+1e-8);last=v.foot.y
  if(j%12===0){
   sync();ray.set(new THREE.Vector3(oldX,v.foot.y+.03,oldZ),new THREE.Vector3(0,-1,0));ray.far=.07
   assert(ray.intersectObject(yard.railLifts.root.children[i],true).some(h=>h.object.name==='Lift physical cabin floor'&&Math.abs(h.point.y-v.foot.y)<.002),'actual moving platform matches player feet')
   checkedFrames++
  }
 }
 assert.equal(s.phase,'open');assert.equal(s.level,target);assert.equal(v.foot.y,target?L.high:L.low);assert(Math.abs(v.foot.y-from)>5)
 rides++
}
// Approach the first low landing by the real lower platform bypass.
walk(30.7,-36.5);walk(L.east+.68,-36.5);walk(L.east+.68,-39)
assert(!v.canWalk(m,-39,L.low),'closed shaft never walkable')
call(0,0);ride(0,1);walk(B.x,-39)
for(let i=1;i<BBS_RAIL_LIFTS.length;i++){
 const {z}=BBS_RAIL_LIFTS[i];walk(B.x,z)
 call(i,1);ride(i,0);walk(L.east+.68,z)
 call(i,0);ride(i,1);walk(B.x,z)
}
// Return to first lift, descend to platform and preserve paid exit guide.
walk(B.x,-39);call(0,1);ride(0,0);walk(L.east+.68,-39)
walk(L.east+.68,-36.5);walk(30.7,-36.5)
assert(v.guideToExit());for(let i=0;i<1800&&!v.status().intercityTerminalGateNearby;i++)tick()
assert(v.status().intercityTerminalGateNearby);assert(v.scan());tick(100);assert(!v.access.paid)
assert(!v.railLiftAction(),'unpaid visitors cannot activate elevators')
const nand=makeIntercityRailYard({name:'Nandankanan Park Access',terminal:true,parked:false});assert.equal(nand.railLifts,null)
yard.release();nand.release()
console.log('PASS all four actual BBS two-stop lifts, '+rides+' carried rides, '+checkedFrames+' moving cabin-floor raycasts; physical access, empty call, interlocked doors, no teleport, no fare bypass, actual platform exit; NAND unchanged. '+draws+' draw batches / '+triangles+' triangles.')
