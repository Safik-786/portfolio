import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeSakhigopalScene} from '../src/three-world/regional/sakhigopalGeometry.js'
import {SAKHIGOPAL_HEIGHT} from '../src/three-world/regional/sakhigopalRoute.js'
const root=new THREE.Group(),scene=makeSakhigopalScene(root)
scene.root.updateMatrixWorld(true)
const slab=scene.root.getObjectByName('Stone public courtyard')
assert(slab,'solid original courtyard')
const bounds=new THREE.Box3().setFromObject(slab)
assert(Math.abs(bounds.min.x+29.5)<1e-6&&Math.abs(bounds.max.x-29.5)<1e-6)
assert(Math.abs(bounds.min.z+29)<1e-6&&Math.abs(bounds.max.z-29)<1e-6)
assert(Math.abs(bounds.max.y-.08)<1e-6)
const path=scene.root.getObjectByName('East gate public approach walkway'),pb=new THREE.Box3().setFromObject(path)
assert(Math.abs(pb.min.x-bounds.max.x)<1e-6&&Math.abs(pb.max.x-46.5)<1e-6&&Math.abs(pb.max.y-bounds.max.y)<1e-6,'continuous courtyard-to-gate seam without overlap')
let intersections=0,priorJoints=0
scene.root.traverse(o=>{if(o.name.includes('Courtyard stone joint'))priorJoints+=o.count??1})
assert.equal(priorJoints,0,'no raised coplanar grid boxes')
const m=slab.material
assert(m.map&&m.normalMap&&m.roughnessMap&&m.roughnessMap===m.aoMap)
const uv=slab.geometry.attributes.uv,p=slab.geometry.attributes.position,n=slab.geometry.attributes.normal
for(let i=0;i<p.count;i++)if(n.getY(i)>.5){assert(Math.abs(uv.getX(i)-p.getX(i)/2)<1e-6);assert(Math.abs(uv.getY(i)+p.getZ(i)/2)<1e-6)}
const w=m.map.image.width,h=m.map.image.height,a=m.map.image.data
assert.equal(w,256);assert.equal(h,256)
const sample=(x,y)=>a[(y*w+x)*4]
assert(sample(0,128)<sample(128,128)-12,'visible seam at actual 2m tile boundary')
const ray=new THREE.Raycaster()
for(let x=-28;x<=28;x+=4)for(let z=-26;z<=26;z+=4){
 ray.set(new THREE.Vector3(x,.5,z),new THREE.Vector3(0,-1,0));ray.far=.7
 const hit=ray.intersectObject(slab)[0];assert(hit&&Math.abs(hit.point.y-.08)<1e-6);intersections++
}
assert.equal(SAKHIGOPAL_HEIGHT,60*.3048)
let released=0;for(const t of [m.map,m.normalMap,m.roughnessMap])t.addEventListener('dispose',()=>released++)
scene.release();assert.equal(released,3,'shared texture allocations disposed')
console.log('Exact courtyard footprint/2m UVs/no raised overlaps, material seams and solid ray support PASS',{intersections,textureBytes:3*w*h*4})
