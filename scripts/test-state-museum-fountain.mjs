import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildStateMuseum} from '../src/three-world/regional/oldTownMuseum.js'
const parent=new THREE.Group()
const result=buildStateMuseum(parent,{center:{x:0,z:0},origin:{x:0,z:0}})
const {root}=result;root.updateMatrixWorld(true)
const basin=root.getObjectByName('Circular entry fountain basin'),water=root.getObjectByName('Fountain water'),centre=root.getObjectByName('Fountain centre'),court=root.getObjectByName('Landscaped museum public forecourt')
const bounds=new THREE.Box3().setFromObject(basin), close=(a,b)=>assert(Math.abs(a-b)<.002,`${a} != ${b}`)
close(bounds.min.x,-4);close(bounds.max.x,4);close(bounds.min.z,40);close(bounds.max.z,48)
close(bounds.min.y,.08);close(bounds.max.y,.68)
close(new THREE.Box3().setFromObject(court).max.y,.085)
close(new THREE.Box3().setFromObject(centre).min.y,.22)
close(new THREE.Box3().setFromObject(centre).max.y,1.135)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
function height(o,r,a){ray.set(new THREE.Vector3(Math.cos(a)*r,2,44+Math.sin(a)*r),down);return ray.intersectObject(o)[0]?.point.y}
let count=0
for(let i=0;i<96;i++){
 const a=i*Math.PI/48
 close(height(basin,3.75,a),.68)
 close(height(basin,3.25,a),.22)
 close(height(water,3.25,a),.48)
 assert.equal(height(water,3.65,a),undefined)
 count+=4
}
assert(basin.geometry.index.count/3<1300)
let disposals=0;basin.geometry.addEventListener('dispose',()=>disposals++)
water.geometry.addEventListener('dispose',()=>disposals++)
result.release();assert.equal(parent.children.length,0);assert.equal(disposals,2)
console.log(`${count} exact radial rim, floor, water and exclusion probes; radius retained and continuous grounded coping, water .20m recessed; disposal verified`)
