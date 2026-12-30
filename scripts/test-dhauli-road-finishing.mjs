import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDhauliScene} from '../src/three-world/regional/dhauliGeometry.js'
import {DHAULI_CENTER as C,DHAULI_LENGTH,dhauliAt} from '../src/three-world/regional/dhauliRoute.js'
const scene=new THREE.Group(),model=makeDhauliScene(scene),root=model.root;root.updateMatrixWorld(true)
const road=root.getObjectByName('Grounded graded Dhauli public road'),terrain=root.getObjectByName('Copernicus DEM hill with authored visitor path grading'),shoulders=root.children.filter(o=>o.isMesh&&o.name==='Dhauli road shoulders')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),errs=[];let samples=0
for(let d=8;d<DHAULI_LENGTH-8;d+=6)for(const off of [-2.5,0,2.5]){
 samples++;const p=dhauliAt(d,off);ray.set(new THREE.Vector3(p.x-C.x,p.y+25,p.z-C.z),down);ray.far=55
 const rr=ray.intersectObject(road)[0];if(!rr){errs.push({d,off,issue:'missing road'});continue}
 for(const o of [terrain,...shoulders]){
  const hit=ray.intersectObject(o)[0];if(hit&&hit.point.y-rr.point.y>.045)errs.push({d,off,cover:+(hit.point.y-rr.point.y).toFixed(4),name:o.name,color:o.material.color.getHexString()})
 }
}
const fill=shoulders.find(o=>o.material.color.getHexString()==='91a16b')
assert(fill,'one outside authored field fill batch')
const tris=fill.geometry.index.count/3
console.log(JSON.stringify({samples,fillTriangles:tris,errors:errs.length,worst:errs.sort((a,b)=>(b.cover??0)-(a.cover??0)).slice(0,25)},null,2))
assert.equal(errs.length,0,'no terrain or broad field occlusion along full road')
assert(tris<4000,'bounded sloped road support')
model.release()
