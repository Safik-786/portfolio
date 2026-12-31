import assert from 'node:assert/strict'
import * as THREE from 'three'
import {CAVE_LAYOUTS,caveWalkable,caveWalkHeight} from '../src/three-world/regional/caveHills.js'
import {buildRockCutCave} from '../src/three-world/regional/caveArchitecture.js'
import {raniRailPosts,raniRailY,buildRaniStairGeometry} from '../src/three-world/regional/raniStairFinish.js'
const audit=process.argv.includes('--audit'),L=CAVE_LAYOUTS.find(l=>l.id==='rani'),S=L.stair
const local={...L,center:{x:0,z:0},heading:0,height:0},site=buildRockCutCave(new THREE.Group(),local,{x:0,z:0});site.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let treadProbes=0,treadMismatch=0,maxError=0,walkProbes=0,landingProbes=0,landingMismatch=0
for(let i=0;i<L.steps;i++)for(const f of [.16,.39,.62,.81]){
 const z=S.maxZ-(i+.5)*.32,x=S.minX+(S.maxX-S.minX)*f,p=L.toWorld(x,z)
 if(caveWalkable(p.x,p.z,.28))walkProbes++
 const desired=caveWalkHeight(p.x,p.z)-L.height
 ray.set(new THREE.Vector3(x,desired+.25,z),down);ray.far=.6
 const hit=ray.intersectObject(site.root,true)[0],err=hit?Math.abs(hit.point.y-desired):99
 maxError=Math.max(maxError,err);treadProbes++;if(err>.005)treadMismatch++
}
for(const z of [S.minZ-.3,S.minZ-.7,S.minZ-1.1,S.minZ-1.6])for(const f of [.2,.5,.8]){
 const x=S.minX+(S.maxX-S.minX)*f,p=L.toWorld(x,z),desired=caveWalkHeight(p.x,p.z)-L.height
 ray.set(new THREE.Vector3(x,desired+.25,z),down);ray.far=.6
 const hit=ray.intersectObject(site.root,true)[0];landingProbes++;if(!hit||Math.abs(hit.point.y-desired)>.005)landingMismatch++
}
let railProbes=0,postSeats=0,landingBarrier=0
if(!audit){
 const steel=site.root.children.filter(o=>o.isMesh&&o.material.color?.getHex()===0x787d77);assert.equal(steel.length,1)
 for(const [x,side] of [[S.minX+.045,-1],[S.maxX-.045,1]]){
  for(let i=0;i<34;i++)for(const offset of [0,-.49]){
   const z=S.maxZ-.16-(S.maxZ-.16-(S.minZ-1.90))*(i+.31)/34,y=raniRailY(L,z)+offset
   ray.set(new THREE.Vector3(x+side*.24,y,z),new THREE.Vector3(-side,0,0));ray.far=.48
   const hit=ray.intersectObjects(steel)[0];assert(hit,'connected rail span '+JSON.stringify({x,y,z}));assert(Math.abs(hit.point.x-x)<.055);railProbes++
  }
 }
 for(const p of raniRailPosts(L)){
  const nearEdge=p.x<(S.minX+S.maxX)/2?S.minX+.14:S.maxX-.14
  ray.set(new THREE.Vector3(nearEdge,p.base+.1,p.z),down);ray.far=.15
  const foot=ray.intersectObject(site.root,true)[0];assert(foot&&Math.abs(foot.point.y-p.base)<.04,'actual stair surface beneath rail');
  ray.set(new THREE.Vector3(p.x,p.base-.04,p.z),new THREE.Vector3(0,1,0));ray.far=.10
  const seat=ray.intersectObjects(steel)[0];assert(seat&&Math.abs(seat.point.y-p.base)<.014,'seated post base');postSeats++
 }
 for(let i=0;i<13;i++)for(const off of [0,-.49]){
  const x=S.minX+.10+(S.maxX-S.minX-.2)*(i+.23)/13,z=S.minZ-1.90,y=raniRailY(L,z)+off
  ray.set(new THREE.Vector3(x,y,z-.2),new THREE.Vector3(0,0,1));ray.far=.4
  assert(ray.intersectObjects(steel).length,'closed rear landing barrier');landingBarrier++
 }
 const stair=buildRaniStairGeometry(L),bounds=new THREE.Box3().setFromBufferAttribute(stair.attributes.position)
 assert(Math.abs(bounds.min.x-S.minX)<.0001&&Math.abs(bounds.max.x-S.maxX)<.0001);assert(Math.abs(bounds.min.z-(S.minZ-2))<.0001);stair.dispose()
}
console.log({treadProbes,treadMismatch,maxError,walkProbes,landingProbes,landingMismatch,railProbes,postSeats,landingBarrier})
site.release()
if(!audit){assert.equal(treadMismatch,0);assert.equal(landingMismatch,0);assert.equal(walkProbes,treadProbes);assert.equal(railProbes,136);assert.equal(postSeats,18);assert.equal(landingBarrier,26);console.log('Rani stair foot-support alignment PASS')}
