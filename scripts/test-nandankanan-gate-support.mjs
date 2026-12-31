import assert from 'node:assert/strict'
import * as THREE from 'three'
import {NAND_ENTRY as O} from '../src/three-world/regional/nandankananRoute.js'
import {NAND_FOREST_TRAIL,NAND_PUBLIC_PATH,makeNandankananScene,nandWalkable} from '../src/three-world/regional/nandankananVisit.js'
const site=makeNandankananScene(new THREE.Group(),'zoo-tour',{localOnly:true});site.root.updateMatrixWorld(true)
const byColor=c=>site.root.children.filter(o=>o.isMesh&&o.material.color?.getHex()===c)
const stone=byColor(0xbca280),white=byColor(0xe8e4d5),wood=byColor(0x805d39),jade=byColor(0x194d38),steel=byColor(0x5a645b)
const floor=site.root.children.filter(o=>o.name.startsWith('Nandankanan continuous')),ground=site.root.getObjectByName('City and forest terrain')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const near=(a,b)=>Math.abs(a-b)<1e-5
function vertical(x,z,y,d,meshes){ray.set(new THREE.Vector3(x,y,z),new THREE.Vector3(0,d,0));return ray.intersectObjects(meshes).map(h=>h.point.y)}
function hasSurface(x,z,y,d,ms,expected){assert(vertical(x,z,y,d,ms).some(v=>near(v,expected)),`missing actual surface ${x},${z} y${expected}`)}
function cross(x,z,y,meshes,max=1.3){
 ray.set(new THREE.Vector3(x,y,z+1.05),new THREE.Vector3(0,0,-1))
 return ray.intersectObjects(meshes).some(h=>h.distance<max)
}
let contactProbes=0,frameProbes=0
for(const s of [-1,1]){
 const z=s*4.6
 for(const dx of [-.12,.02,.12])for(const dz of [-.11,.03,.11]){
  const x=.1+dx
  hasSurface(x,z+dz,4.6,-1,white,4.47) // original capital and fitted collar
  hasSurface(x,z+dz,4.1,1,white,4.28)
  hasSurface(x,z+dz,4.34,1,jade,4.44)
  hasSurface(x,z+dz,-.1,1,stone,-.055) // footing sinks into terrain
  hasSurface(x,z+dz,.07,-1,[ground],-.045)
  hasSurface(7+dx*.8,z+dz*.8,4.8,-1,wood,4.75)
  hasSurface(7+dx*.8,z+dz*.8,4.5,1,jade,4.72)
  hasSurface(7+dx*.8,z+dz*.8,-.1,1,stone,-.055)
  contactProbes+=8
 }
 // Connected column through original gap instead of a disconnected header.
 for(let y=4.29;y<4.46;y+=.012){assert(cross(.1,z,y,[...white,...wood,...jade]));frameProbes++}
 for(let y=4.64;y<4.75;y+=.012){assert(cross(7,z,y,[...wood,...jade]));frameProbes++}
 for(let x=.15;x<7.41;x+=.28){
  hasSurface(x,z,5,-1,wood,4.75)
  hasSurface(x,z,4.5,1,jade,4.72)
  if(x>.71&&x<7.32){hasSurface(x,s*5.32,4.55,1,jade,4.64);frameProbes++}
  frameProbes+=2
 }
}
for(const side of [-1,1])for(const x of [1,3,5,7]){
 const sideHits=(y)=>{ray.set(new THREE.Vector3(x,y,side*6),new THREE.Vector3(0,0,-side));return ray.intersectObjects(jade).map(h=>h.point.z)}
 assert(sideHits(4.805).some(z=>near(z,side*5.4)),'original roof outer face retained')
 assert(sideHits(4.69).some(z=>near(z,side*5.385))&&!sideHits(4.69).some(z=>near(z,side*5.4)),'inset fascia avoids coplanar external roof edge')
 frameProbes+=2
}
// Rear crossbeam top overlaps canopy underside along its entire gate span.
for(let z=-4.5;z<=4.5;z+=.3){hasSurface(7,z,5,-1,wood,4.75);hasSurface(7,z,4.5,1,jade,4.72);frameProbes+=2}
let routeProbes=0
for(const path of [NAND_PUBLIC_PATH,NAND_FOREST_TRAIL])for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.4)
 for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(nandWalkable(x,z,.32),'original path retained');ray.set(new THREE.Vector3(x-O.x,.9,z-O.z),down);assert(ray.intersectObjects(floor).some(h=>near(h.point.y,.08)));routeProbes++}
}
site.release()
console.log({contactProbes,frameProbes,routeProbes,frontBearingOverlap:.03,roofBeamOverlap:.03,groundFootingOverlap:.01},'PASS')
