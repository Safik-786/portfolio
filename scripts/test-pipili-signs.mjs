import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makePipiliScene} from '../src/three-world/regional/pipiliGeometry.js'
import {PIPILI_CENTER as C,PIPILI_SHOPS as shops,localPoint} from '../src/three-world/regional/pipiliRoute.js'
// Run the real browser sign branch with a small canvas recording surface;
// verify labels and material sharing, then inspect actual instanced geometry.
const labels=[]
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({fillText:(text)=>labels.push(text)},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const root=new THREE.Group(),scene=makePipiliScene(root)
root.updateMatrixWorld(true)
let faceCount=0,mountCount=0,draws=0,probes=0
const faces=[],mounts=[],meshes=[]
root.traverse(o=>{if(!o.isMesh)return;meshes.push(o);draws++;if(o.name.includes('Planar artisan shop sign')){faces.push(o);faceCount+=o.count??1}if(o.name.includes('Rigid artisan sign mount')){mounts.push(o);mountCount+=o.count??1}})
assert.equal(faceCount,36);assert.equal(mountCount,36)
assert.equal(faces.length,6,'six shared shop label materials')
assert.equal(mounts.length,1,'shared instanced rigid backing')
assert.equal(new Set(labels.filter(t=>t.length>3)).size,6)
assert(draws<200,'bounded draw calls')
const ray=new THREE.Raycaster(),signPos=3.265+.071
for(const s of shops){
 const i=s.index+(s.side===1?3:0),h=3.2+(i%3)*.18,y=h+.03
 for(const x of [-1.56,-.8,0,.8,1.56])for(const yy of [-.16,0,.16]){
  const p=localPoint(s,x,signPos+1.1),dir=new THREE.Vector3(-Math.sin(s.heading),0,-Math.cos(s.heading))
  ray.set(new THREE.Vector3(p.x-C.x,y+yy,p.z-C.z),dir);ray.far=1.15
  const hits=ray.intersectObjects(meshes,false)
  assert(hits.length&&hits[0].object.name.includes('Planar artisan shop sign'),s.id+' front sign obstructed at '+x+','+yy+' by '+hits[0]?.object.name)
  assert(Math.abs(hits[0].distance-1.1)<1e-4)
  probes++
 }
}
scene.release()
console.log('Pipili: all 36 solid framed signs, six actual label textures, '+probes+' unobstructed text-face probes, '+draws+' draws PASS')
