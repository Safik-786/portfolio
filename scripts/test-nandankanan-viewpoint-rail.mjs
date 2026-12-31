import assert from 'node:assert/strict'
import * as THREE from 'three'
import {NAND_ENTRY as O} from '../src/three-world/regional/nandankananRoute.js'
import {NAND_VIEWPOINT as V,NAND_FOREST_TRAIL,NAND_PUBLIC_PATH,nandViewpointRailPoints,makeNandankananScene,nandWalkable} from '../src/three-world/regional/nandankananVisit.js'
const pts=nandViewpointRailPoints(),v={x:V.x-O.x,z:V.z-O.z}
assert.equal(pts.length,14)
for(let i=0;i<pts.length;i++){
 const a=(i+18)*Math.PI/16
 assert(Math.abs(pts[i].x-(v.x+5.1*Math.cos(a)))<1e-9&&Math.abs(pts[i].z-(v.z+5.1*Math.sin(a)))<1e-9,'original rail run plus existing terminal endpoint')
}
const site=makeNandankananScene(new THREE.Group(),'zoo-tour',{localOnly:true});site.root.updateMatrixWorld(true)
const wood=site.root.children.filter(o=>o.isMesh&&o.material.color?.getHex()===0x805d39),steel=site.root.children.filter(o=>o.isMesh&&o.material.color?.getHex()===0x5a645b),floor=site.root.children.filter(o=>o.name.startsWith('Nandankanan continuous'))
assert.equal(wood.length,1);assert.equal(steel.length,1)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const castDown=(x,z,y,meshes)=>{ray.set(new THREE.Vector3(x,y,z),down);return ray.intersectObjects(meshes).map(h=>h.point.y)}
let soles=0,posts=0,rails=0,balusters=0
for(const p of pts){
 for(const dr of [-.082,.082])for(const dt of [-.082,.082]){
  const x=p.x+dr*Math.cos(p.angle)-dt*Math.sin(p.angle),z=p.z+dr*Math.sin(p.angle)+dt*Math.cos(p.angle)
  assert(castDown(x,z,.15,floor).some(y=>Math.abs(y-.08)<1e-5),'every shoe corner rests on actual patio')
  assert(castDown(x,z,.16,steel).some(y=>Math.abs(y-.13)<1e-5),'actual grounded steel shoe')
  soles++
 }
 assert(castDown(p.x,p.z,2,wood).some(y=>Math.abs(y-1.2425)<1e-5),'every post capped, including endpoint')
 // Cross every post side at shoulder and lower heights.
 for(const y of [.14,.68,1.18]){
  const n=new THREE.Vector3(Math.cos(p.angle),0,Math.sin(p.angle))
  ray.set(new THREE.Vector3(p.x+n.x*.18,y,p.z+n.z*.18),n.clone().negate())
  assert(ray.intersectObjects(wood).some(h=>h.distance<.25),'continuous solid timber post');posts++
 }
}
function horizontalHit(x,z,y,n,objects,max=.22){
 ray.set(new THREE.Vector3(x+n.x*.15,y,z+n.z*.15),n.clone().negate());return ray.intersectObjects(objects).some(h=>h.distance<max)
}
for(let i=1;i<pts.length;i++){
 const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,n=new THREE.Vector3(-dz,0,dx).normalize()
 for(const t of [.015,.23,.5,.77,.985])for(const y of [.27,1.14]){
  assert(horizontalHit(a.x+dx*t,a.z+dz*t,y,n,wood),'both rails extend to posts');rails++
 }
 for(let k=1;k<8;k++)for(const y of [.30,.705,1.10]){
  assert(horizontalHit(a.x+dx*k/8,a.z+dz*k/8,y,n,steel),'each baluster touches low and high rail');balusters++
 }
}
let routeProbes=0,min=Infinity
for(const path of [NAND_PUBLIC_PATH,NAND_FOREST_TRAIL])for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.15)
 for(let k=0;k<=steps;k++){
  const t=k/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
  assert(nandWalkable(x,z,.32),'original public path centerline kept')
  for(const p of pts)min=Math.min(min,Math.hypot(x-O.x-p.x,z-O.z-p.z))
  routeProbes++
 }
}
assert(min>.42,'no new post on original visitor centerline')
site.release()
console.log({posts:pts.length,railSegments:pts.length-1,balusters:7*(pts.length-1),soleProbes:soles,postProbes:posts,railProbes:rails,balusterProbes:balusters,routeProbes,minimumPostCenterClearance:min,materialBatches:[wood.length,steel.length]},'PASS')
