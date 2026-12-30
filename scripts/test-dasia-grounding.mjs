import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDasiaScene} from '../src/three-world/regional/dasiaGeometry.js'
import {DASIA_CENTER as C,dasiaFootWalkable} from '../src/three-world/regional/dasiaRoute.js'
const root=new THREE.Group(),site=makeDasiaScene(root)
root.updateMatrixWorld(true)
const parts=[]
// Resolve actual instanced members numerically using their world transforms.
const mat=new THREE.Matrix4()
site.group.traverse(o=>{
 if(!o.isMesh)return
 for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
  const m=new THREE.Mesh(o.geometry,o.material)
  if(o.isInstancedMesh){o.getMatrixAt(i,mat);m.applyMatrix4(o.matrixWorld.clone().multiply(mat))}
  else m.applyMatrix4(o.matrixWorld)
  m.updateMatrixWorld(true);m.name=o.name;parts.push(m)
 }
})
const named=n=>parts.filter(o=>o.name.includes(n)),bounds=o=>new THREE.Box3().setFromObject(o)
const near=(a,b)=>Math.abs(a-b)<1e-5
const footprint=(xmin,xmax,zmin,zmax,ymin,ymax)=>parts.filter(o=>{
 const b=bounds(o);return near(b.min.x,xmin)&&near(b.max.x,xmax)&&near(b.min.z,zmin)&&near(b.max.z,zmax)&&near(b.min.y,ymin)&&near(b.max.y,ymax)
})
const foundation=footprint(-12.25,8.25,-7.9,7.9,.08,.28),floor=footprint(-12.25,8.25,-7.9,7.9,.28,.43)
assert.equal(foundation.length,1);assert.equal(floor.length,1)
const f=bounds(foundation[0]),b=bounds(floor[0])
assert(near(f.min.y,.08)&&near(f.max.y,b.min.y)&&near(b.max.y,.43))
assert(near(f.min.x,b.min.x)&&near(f.max.x,b.max.x)&&near(f.min.z,b.min.z)&&near(f.max.z,b.max.z))
const ray=new THREE.Raycaster();let probes=0
for(const x of [-12,-8,-4,0,4,8])for(const z of [-7.7,7.7]){
 for(const y of [.10,.16,.24]){
  const s=Math.sign(z);ray.set(new THREE.Vector3(x,y,z+s*.9),new THREE.Vector3(0,0,-s));ray.far=1.5
  const hit=ray.intersectObjects(foundation)[0];assert(hit&&near(hit.point.z,s*7.9));probes++
 }
}
const water=named('Gotha Gadia inspired recessed lotus pond');assert.equal(water.length,1)
const w=bounds(water[0]);assert(near(w.max.y,.13)&&near(w.min.y,.11))
const pondSides=(y0,y1)=>[...footprint(-18,-4,10,10.7,y0,y1),...footprint(-18,-4,21.3,22,y0,y1),...footprint(-18,-17.3,10.7,21.3,y0,y1),...footprint(-4.7,-4,10.7,21.3,y0,y1)]
const rims=pondSides(.11,.32),caps=pondSides(.32,.39)
assert.equal(rims.length,4);assert.equal(caps.length,4)
for(const cap of caps){const cb=bounds(cap);assert(near(cb.min.y,.32)&&near(cb.max.y,.39))}
for(const wall of rims){const wb=bounds(wall);assert(near(wb.min.y,.11)&&near(wb.max.y,.32))}
for(const [x,z,dx,dz] of [[-11,8,0,1],[-11,24,0,-1],[-20,16,1,0],[-2,16,-1,0]]){
 for(const y of [.15,.23,.34]){
  ray.set(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,0,dz));ray.far=3
  assert(ray.intersectObjects([...rims,...caps])[0]);probes++
 }
}
assert(!dasiaFootWalkable(C.x-11,C.z+16,.25))
assert(!dasiaFootWalkable(C.x-2,C.z,.25))
site.release()
console.log('Dasia: connected pavilion and 4-sided pond masonry, recessed water, '+probes+' side support probes; existing restrictions retained PASS')
