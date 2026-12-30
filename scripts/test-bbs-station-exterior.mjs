import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_EXTERIOR as F,BBS_FACADE_COLUMNS,bbsStationExteriorBlocks,bbsCanopyPoint,makeBbsStationExterior,isBbsStationExterior} from '../src/three-world/intercity/bbsStationExterior.js'
import {intercityYardWalkable,intercityYardSurface,INTERCITY_TERMINAL_FORECOURT} from '../src/three-world/intercity/intercityStationLayout.js'
import {withinCivicFootprint,TERMINAL_CIVIC} from '../src/three-world/intercity/railwayCivicLayout.js'
const stage=Number(process.argv[2]??6)
assert(isBbsStationExterior('Bhubaneswar Railway Station'));assert(!isBbsStationExterior('Grand Central Railway'));assert(!isBbsStationExterior('NANDANKANAN PARK ACCESS · VIRTUAL STATION'))
const ex=makeBbsStationExterior();ex.root.updateMatrixWorld(true)
const center=new THREE.Box3().setFromObject(ex.root),size=center.getSize(new THREE.Vector3())
assert(size.x>=59.9&&size.x<=61,'existing game terminal width maintained');assert(size.y>=17.5&&size.y<19.8,'high civic hall')
assert(center.min.z>=-32.6&&center.max.z<=18.1,'footprint stays within reserved station envelope')
for(const x of [-6.25,0,6.25]){
 for(let z=16;z>=-31.2;z-=.16){assert(intercityYardWalkable(x,z,.24,true),'preserved public entry and hall vestibule '+[x,z]);assert(intercityYardSurface(x,z,.24,.24,true)!==null)}
 const ray=new THREE.Raycaster(new THREE.Vector3(x,1.95,14),new THREE.Vector3(0,0,-1));assert(!ray.intersectObject(ex.root,true).some(h=>h.distance<23),'actual entrance clear of new facade')
}
const names=keyword=>ex.root.children.filter(o=>o.name.includes(keyword))
if(stage>=2){
 assert.equal(BBS_FACADE_COLUMNS.length,4)
 for(const p of BBS_FACADE_COLUMNS){
  assert(p.z>F.front);assert(Math.abs(p.x)>F.atriumHalf+p.halfW)
  assert(!withinCivicFootprint(TERMINAL_CIVIC,p.x,p.z,.5))
  assert(bbsStationExteriorBlocks(p.x,p.z,.24),'real new support blocked');assert(!bbsStationExteriorBlocks(0,p.z,.24),'central gate unchanged')
 }
 assert(names('Massive sandstone-clad canopy column pier').length&&names('connected main stem').length&&names('continuous steel branch').length)
 const pier=ex.root.getObjectByName('Massive sandstone-clad canopy column pier');assert.equal(pier.count,4)
}
if(stage>=3){
 assert(bbsCanopyPoint(0,1)[2]>10&&bbsCanopyPoint(0,1)[1]>17)
 const skin=ex.root.getObjectByName('Flowing projecting canopy skin');assert(skin?.geometry.index.count>3000)
 assert(ex.root.getObjectByName('Continuous sheltered canopy soffit'))
 assert(names('lattice').length>=3)
 // All lattice and branch tops remain above the same safe sealed skin.
 for(let u=-1;u<=1;u+=.125){const p=bbsCanopyPoint(u,1);assert(p[1]>13);assert(p[2]>=5.8);assert(Math.abs(p[0])<=30.25)}
}
if(stage>=4){
 const glass=ex.root.getObjectByName('Blue glass curtain wall panel')
 assert(glass?.material.transparent&&glass.material.opacity<.75&&glass.count>=30)
 assert(names('mullion').length>=3)
}
if(stage>=5){
 assert(names('Tall recessed heritage relief panel').length&&names('Tall warm terracotta heritage panel inset').length)
 const curves=ex.root.getObjectByName('Large curved temple-shaped heritage relief'),tiers=ex.root.getObjectByName('Large tiered temple-shaped heritage relief');assert(curves?.isInstancedMesh&&tiers?.isInstancedMesh);assert.equal(curves.count+tiers.count,10);assert(curves.geometry.attributes.position.count>60&&tiers.geometry.attributes.position.count>60)
 assert(names('Temple relief deep arched doorway niche').length&&names('Temple tower relief tapered carved central ribs').length)
 assert(names('Station sign solid architectural fascia').length)
}
if(stage>=6){
 assert(names('Side forecourt terraced base face').length)
 assert.equal(INTERCITY_TERMINAL_FORECOURT.height,.24)
}
let triangles=0,draws=0
ex.root.traverseVisible(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
assert(triangles<65000&&draws<82,'mobile geometry budget')
ex.release();assert(!ex.root.parent)
console.log('BBS exterior microstage',stage,'PASS',JSON.stringify({width:size.x.toFixed(2),height:size.y.toFixed(2),depth:size.z.toFixed(2),triangles,draws}))
