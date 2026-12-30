import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDhauliScene} from '../src/three-world/regional/dhauliGeometry.js'
import {DHAULI_CENTER as C,DHAULI_STAIR_START,DHAULI_FOOT_LENGTH,DHAULI_LOWER_HEIGHT,dhauliFootAt,dhauliWalkable,dhauliWalkHeight} from '../src/three-world/regional/dhauliRoute.js'
const model=makeDhauliScene(new THREE.Group()),root=model.root;root.updateMatrixWorld(true)
const terrain=root.getObjectByName('Copernicus DEM hill with authored visitor path grading'),support=root.getObjectByName('Continuous grounded stair and plaza retaining masonry')
assert(support,'single grounded retaining masonry batch')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const terrainAt=(x,z)=>{ray.set(new THREE.Vector3(x-C.x,100,z-C.z),down);ray.far=120;return ray.intersectObject(terrain)[0]?.point.y}
let count=0,maxGap=0
for(let d=.25;d<DHAULI_FOOT_LENGTH-.3;d+=1.5)for(const sign of [-1,1]){
 const p=dhauliFootAt(d,sign*2.1),ground=terrainAt(p.x,p.z),gap=p.y+.08-ground
 if(gap>.45&&!(p.x>=DHAULI_STAIR_START.x-6.6&&p.x<=DHAULI_STAIR_START.x+.4&&Math.abs(p.z-C.z)<7)){
  const a=dhauliFootAt(d,sign*2.8),b=dhauliFootAt(d,0),y=ground+gap*.5
  ray.set(new THREE.Vector3(a.x-C.x,y,a.z-C.z),new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize());ray.far=1.6
  assert(ray.intersectObject(support).length,'retaining wall covers existing exposed tread edge '+d+' '+sign)
  count++;maxGap=Math.max(maxGap,gap)
 }
}
for(let x=DHAULI_STAIR_START.x-6.55;x<DHAULI_STAIR_START.x+.35;x+=.75)for(const sign of [-1,1]){
 const z=C.z+sign*6.9,ground=terrainAt(x,z),gap=dhauliWalkHeight(x,z)-.08-ground
 if(gap>.45){
  ray.set(new THREE.Vector3(x-C.x,ground+gap*.5,sign*7.8),new THREE.Vector3(0,0,-sign));ray.far=1.4
  assert(ray.intersectObject(support).length,'sealed plaza footing at '+x+' '+sign)
  count++;maxGap=Math.max(maxGap,gap)
 }
}
assert(count>=25,'existing exposed locations actually tested')
assert(support.geometry.index.count/3<5000,'one bounded support mesh')
const treads=root.getObjectByName('Continuous public hill staircase actual treads and risers'),plaza=root.getObjectByName('Graded lower viewing plaza with clear stair opening')
assert(plaza&&treads,'actual distinct walking surfaces')
const surfaces=[treads,plaza]
let walkSamples=0,maxError=0,maxTerrainCover=-Infinity,worstTerrain;const recordCover=(v,tag)=>{if(v>maxTerrainCover){maxTerrainCover=v;worstTerrain=tag}}
for(let d=DHAULI_FOOT_LENGTH-12;d<DHAULI_FOOT_LENGTH-.3;d+=.17)for(const off of [-.8,0,.8]){
 const p=dhauliFootAt(d,off),y=dhauliWalkHeight(p.x,p.z)
 ray.set(new THREE.Vector3(p.x-C.x,y+3,p.z-C.z),down);ray.far=4
 const h=ray.intersectObjects(surfaces)[0]
 assert(h&&Math.abs(h.point.y-y)<.19,'no overhead plaza above stair '+d+' '+off+' '+h?.point.y+' vs '+y)
 maxError=Math.max(maxError,Math.abs(h.point.y-y));recordCover((terrainAt(p.x,p.z)??-Infinity)-h.point.y,{type:'approach-last',d,off,x:p.x-C.x,z:p.z-C.z});walkSamples++
 const b=dhauliFootAt(d+.17,off)
 ray.set(new THREE.Vector3(p.x-C.x,y+.75,p.z-C.z),new THREE.Vector3(b.x-p.x,0,b.z-p.z).normalize());ray.far=.24
 assert(!ray.intersectObjects([support,plaza]).length,'no new support intrudes into visitor corridor '+d)
}
let plazaSamples=0
for(let x=DHAULI_STAIR_START.x-6.3;x<DHAULI_STAIR_START.x-.2;x+=.5)for(let z=C.z-6.6;z<C.z+6.6;z+=.5){
 if(!dhauliWalkable(x,z))continue
 const y=dhauliWalkHeight(x,z)
 ray.set(new THREE.Vector3(x-C.x,y+3,z-C.z),down);ray.far=4
 const h=ray.intersectObjects(surfaces)[0]
 assert(h&&Math.abs(h.point.y-y)<.19,'lower plaza geometry matches supported walkway '+(x-C.x)+' '+(z-C.z)+' '+h?.point.y+' vs '+y)
 maxError=Math.max(maxError,Math.abs(h.point.y-y));recordCover((terrainAt(x,z)??-Infinity)-h.point.y,{type:'plaza',x:x-C.x,z:z-C.z});plazaSamples++
}
assert(walkSamples>190&&plazaSamples>200)
let approachSamples=0
for(let d=.5;d<DHAULI_FOOT_LENGTH-.25;d+=.75)for(const off of [-1.4,0,1.4]){
 const p=dhauliFootAt(d,off),y=dhauliWalkHeight(p.x,p.z)
 ray.set(new THREE.Vector3(p.x-C.x,y+3,p.z-C.z),down);ray.far=4
 const h=ray.intersectObjects(surfaces)[0]
 assert(h,'walkway surface '+d)
 recordCover((terrainAt(p.x,p.z)??-Infinity)-h.point.y,{type:'approach',d,off,x:p.x-C.x,z:p.z-C.z});approachSamples++
}
console.log({walkSamples,plazaSamples,approachSamples,maxError,maxTerrainCover,worstTerrain,plazaTriangles:plaza.geometry.index.count/3})
assert(maxTerrainCover<.04,'visible hill terrain must not obscure walk surfaces')
assert(plaza.geometry.index.count/3<3500,'bounded graded plaza footprint')

console.log('Actual exposed stair/plaza edge support rays PASS',{count,maxGap,triangles:support.geometry.index.count/3})
model.release()
