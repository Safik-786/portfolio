import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildBbsDoubleDecker} from '../src/three-world/regional/bbsDoubleDeckerGeometry.js'
import {BBS_BUS_FLOOR,BBS_BUS_UPPER,BBS_BUS_SEATS} from '../src/three-world/regional/bbsCityTransit.js'
const parent=new THREE.Group(),opts={floor:BBS_BUS_FLOOR,upper:BBS_BUS_UPPER,seats:BBS_BUS_SEATS,stairBegin:-6.8,stairEnd:-3.8}
const full=buildBbsDoubleDecker(parent,opts),ambient=buildBbsDoubleDecker(parent,{...opts,traffic:true})
const meshes=full.root.children.filter(o=>o.isInstancedMesh),grab=meshes.find(o=>o.name.includes('Closed overhead passenger grip')),straps=meshes.find(o=>o.name.includes('Attached overhead hand strap')),rails=meshes.find(o=>o.name.includes('Continuous overhead grab rail'))
assert(grab&&grab.count===20&&straps&&rails)
const matrix=new THREE.Matrix4(),near=(a,b)=>Math.abs(a-b)<1e-4
function pieces(o){
 o.geometry.computeBoundingBox()
 return Array.from({length:o.count},(_,i)=>{
  o.getMatrixAt(i,matrix)
  const pos=new THREE.Vector3().setFromMatrixPosition(matrix),scale=new THREE.Vector3().setFromMatrixScale(matrix)
  return {pos,scale,bounds:o.geometry.boundingBox.clone().applyMatrix4(matrix)}
 })
}
const actualLoops=pieces(grab),actualStraps=pieces(straps).filter(x=>near(x.scale.x,.045)&&near(x.scale.y,.19)&&near(x.scale.z,.045)),actualRails=pieces(rails).filter(x=>near(x.scale.x,.066)&&near(x.scale.y,.065)&&near(x.scale.z,8))
assert.equal(actualStraps.length,20);assert.equal(actualRails.length,4)
for(const base of [BBS_BUS_FLOOR,BBS_BUS_UPPER])for(const side of [-1,1])for(const z of [-2,-.55,.9,2.35,3.8]){
 const loop=actualLoops.find(x=>near(x.pos.x,side*.9)&&near(x.pos.y,base+1.945)&&near(x.pos.z,z))
 const strap=actualStraps.find(x=>near(x.pos.x,side*.9)&&near(x.pos.y,base+2.145)&&near(x.pos.z,z))
 const rail=actualRails.find(x=>near(x.pos.x,side*.9)&&near(x.pos.y,base+2.24))
 assert(loop&&strap&&rail)
 assert(loop.bounds.intersectsBox(strap.bounds)&&strap.bounds.intersectsBox(rail.bounds),'both physical joins overlap')
 assert(loop.bounds.min.y>base+1.8&&loop.bounds.max.y<base+2.19)
 assert(side===1?loop.bounds.min.x>.82:loop.bounds.max.x<-.82,'center aisle remains unobstructed')
 // Vertical centreline ray sees the open loop and its actual top and bottom.
 const ray=new THREE.Raycaster(new THREE.Vector3(side*.9,base+2.19,z),new THREE.Vector3(0,-1,0))
 const hits=ray.intersectObject(grab).filter(h=>h.point.y>base+1.75&&h.point.y<base+2.18)
 assert(hits.some(h=>h.point.y>base+2.03)&&hits.some(h=>h.point.y<base+1.86),'closed physical ring')
}
assert(!ambient.root.children.some(o=>o.name.includes('Closed overhead passenger grip')||o.name.includes('Attached overhead hand strap')))
assert.equal(grab.geometry.index.count/3*grab.count,2400)
full.release();ambient.release();assert.equal(parent.children.length,0)
console.log('20 closed physical grips, 20 joined straps and 4 overhead rails, 40 overlap checks and 40 ring-hit checks; one added instanced draw, unchanged ambient PASS')
