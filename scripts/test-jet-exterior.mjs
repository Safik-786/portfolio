import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makePrivateJet} from '../src/three-world/jetGeometry.js'
import {NEW_CABIN_WINDOWS,ORIGINAL_CABIN_WINDOWS} from '../src/three-world/jetCabinGlazing.js'
import {attachPrivateJetBoarding} from '../src/three-world/privateJetBoarding.js'
const jet=makePrivateJet(new THREE.Group())
Object.assign(jet.flight,{x:0,z:0,y:0,heading:0})
jet.update();jet.rig.updateMatrixWorld(true)
const ray=new THREE.Raycaster()
for(const side of [-1,1])for(const z of [...NEW_CABIN_WINDOWS,...ORIGINAL_CABIN_WINDOWS]){
 ray.set(new THREE.Vector3(side*4,2.60,z),new THREE.Vector3(-side,0,0))
 assert.equal(ray.intersectObjects([jet.parts.body,jet.parts.glass])[0]?.object,jet.parts.glass,'additional rear cabin opening is physical glass, not painted over skin')
 ray.set(new THREE.Vector3(side*4,2.20,z),new THREE.Vector3(-side,0,0))
 assert.equal(ray.intersectObjects([jet.parts.body,jet.parts.glass])[0]?.object,jet.parts.body,'window sill remains solid')
}
const gp=jet.parts.glass.geometry.attributes.position,gc=jet.parts.glass.geometry.attributes.color
assert.equal(gc.itemSize,4,'individual pane tint and transmission without extra draw')
for(let i=0;i<gp.count;i++){const opacity=gc.getW(i)*jet.parts.glass.material.opacity;assert(Math.abs(opacity-(gp.getZ(i)<6.3?.88:.36))<1e-6,'smoked passenger cabin; unchanged transparent cockpit')}
assert(jet.parts.body.material.color.equals(new THREE.Color(0x11161c)))
assert(jet.parts.body.material.clearcoat>.95)
assert(jet.parts.engines.material.color.equals(new THREE.Color(0x10151c)))
assert.equal(jet.body.children.filter(o=>o.name==='Surface-following executive livery').length,4)
const blades=jet.body.getObjectByName('Twenty-four swept machined turbofan blades');assert.equal(blades?.count,24)
const door=attachPrivateJetBoarding(jet)
assert(door.door.children.some(o=>o.material.color?.equals(new THREE.Color(0xe7b964))),'gold paint continues seamlessly on opening door')
assert(door.door.children.some(o=>o.material.color?.equals(new THREE.Color(0x11161c))),'black shell installed on opening door')
let draws=0,tri=0;jet.body.traverse(o=>{if(!o.isMesh)return;draws++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)})
assert(draws<230&&tri<135000,'complete jet including actual stairs remains within rendering budget')
console.log('PASS gloss-black fuselage, physical additional oval cabin cutouts, gold belt and door integration, batched turbines; whole staged jet',draws,'draw submissions,',tri,'triangles')
