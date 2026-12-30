import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildBbsDoubleDecker} from '../src/three-world/regional/bbsDoubleDeckerGeometry.js'
import {BBS_BUS_FLOOR,BBS_BUS_UPPER,BBS_BUS_SEATS} from '../src/three-world/regional/bbsCityTransit.js'
const scene=new THREE.Group(),options={floor:BBS_BUS_FLOOR,upper:BBS_BUS_UPPER,seats:BBS_BUS_SEATS,stairBegin:-6.8,stairEnd:-3.8}
const full=buildBbsDoubleDecker(scene,options),ambient=buildBbsDoubleDecker(scene,{...options,traffic:true})
function counts(bus){let meshes=0,triangles=0;bus.root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return {meshes,triangles}}
const f=counts(full),a=counts(ambient)
assert.deepEqual(f,{meshes:68,triangles:97884},'player-boardable coach includes one bounded 20-grip batch; ambient remains unchanged')
assert.equal(a.meshes,43,'20 fewer geometry submissions per ambient bus')
assert(a.triangles<=21500&&a.triangles<51312*.45,'ambient bevel triangle budget')
const wheels=b=>b.root.children.filter(o=>o.name==='Rolling wheel'),fw=wheels(full),aw=wheels(ambient)
assert.equal(fw.length,4);assert.equal(aw.length,4)
const m=new THREE.Matrix4(),tol=1e-6
for(let i=0;i<4;i++){
 assert.deepEqual(fw[i].position.toArray(),aw[i].position.toArray())
 const old=fw[i].children.filter(o=>o.name==='Wheel lug recess'),batch=aw[i].getObjectByName('Batched wheel lug recess')
 assert.equal(old.length,6);assert(batch?.isInstancedMesh&&batch.count===6)
 for(let k=0;k<6;k++){old[k].updateMatrix();batch.getMatrixAt(k,m);assert(m.elements.every((v,j)=>Math.abs(v-old[k].matrix.elements[j])<tol),'all six machined lug transforms exactly preserved')}
 const fullTire=fw[i].getObjectByName('Tire'),trafficTire=aw[i].getObjectByName('Tire');assert.deepEqual(fullTire.geometry.attributes.position.array,trafficTire.geometry.attributes.position.array,'identical contact-relevant tyre vertices')
}
for(const b of [full,ambient]){b.setRoll(15.4);b.setWheelSupport([.01,.02,-.04,.08]);b.setDoors(1);b.root.updateMatrixWorld(true)}
for(let i=0;i<4;i++){assert.deepEqual(fw[i].position.toArray(),aw[i].position.toArray());assert.deepEqual(fw[i].rotation.toArray(),aw[i].rotation.toArray())}
const doors=b=>b.root.children.filter(o=>o.name==='Sliding glazed passenger entry door');assert.deepEqual(doors(full).map(o=>o.position.toArray()),doors(ambient).map(o=>o.position.toArray()))
full.release();ambient.release();assert.equal(scene.children.length,0)
console.log('PASS ambient-only bus LOD, unchanged 4 tyre contacts, all 24 lug transforms, doors, full passenger coach and disposal',{before:{meshes:63,triangles:51312},after:a,full:f})
