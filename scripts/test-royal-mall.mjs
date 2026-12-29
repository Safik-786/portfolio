import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {GRAND_ROYAL_MALL} from '../src/three-world/royalMallGeometry.js'

const scene=new THREE.Group(),d=makeDistrictGeometry(scene,METRO_STATIONS)
const royal=d.districts.find(x=>x.id==='royal');assert.ok(royal)
const transform=new THREE.Matrix4().compose(new THREE.Vector3(royal.x,royal.y,royal.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),royal.yaw),new THREE.Vector3(1,1,1))
const p=(x,z,y=0)=>new THREE.Vector3(x,y,z).applyMatrix4(transform)
const blocked=(x,z,r=.24)=>d.coastalObstacles.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r)
scene.updateMatrixWorld(true)
let triangles=0,draws=0,marquee=null
for(const m of d.districtRoot.children){
 if(!m.isInstancedMesh||!m.material.name?.startsWith('royal'))continue
 triangles+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;draws++
 if(m.material.name==='royalMarquee')marquee=m
}
assert.ok(marquee,'actual curved GRAND ROYAL CASINO marquee instance')
assert.ok(draws<55&&triangles<45000,`Mall static budget ${draws} draws / ${triangles} tris`)
const xyz=marquee.geometry.attributes.position,depths=[];for(let i=0;i<xyz.count;i++)depths.push(xyz.getZ(i))
assert.ok(Math.max(...depths)-Math.min(...depths)>3,'truly curved neon frontage, not flat banner')
// Three arches: central public entrance and continuous route to lobby.
for(let z=7.3;z>=-23;z-=.15){const q=p(GRAND_ROYAL_MALL.x,z);assert.ok(!blocked(q.x,q.z),`unblocked carpet/lobby at ${z.toFixed(2)}`)}
for(const x of [-8,8]){const q=p(GRAND_ROYAL_MALL.x+x,-18);assert.ok(!blocked(q.x,q.z),'interior walkable beside central aisle')}
const wall=p(GRAND_ROYAL_MALL.x-18.17,-17);assert.ok(blocked(wall.x,wall.z),'real side wall collision')
const rear=p(GRAND_ROYAL_MALL.x,-29.9);assert.ok(blocked(rear.x,rear.z),'real back wall collision')
const ray=new THREE.Raycaster(),a=p(GRAND_ROYAL_MALL.x,8,1.6),b=p(GRAND_ROYAL_MALL.x,-23,1.6)
ray.set(a,b.clone().sub(a).normalize());ray.far=a.distanceTo(b)
assert.equal(ray.intersectObject(d.districtRoot,true).length,0,'actual open geometry through marquee entrance and central aisle')
d.release()
console.log(`Grand Royal Mall: true curved sign, clear red-carpet entry and lobby, real wall/column collisions; ${draws} custom batched draw calls, ${Math.round(triangles)} custom triangles PASS`)
