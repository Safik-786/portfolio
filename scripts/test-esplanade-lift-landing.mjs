import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildEsplanadeArchitecture,MALL_LEVEL_HEIGHT as F} from '../src/three-world/regional/esplanadeArchitecture.js'
import {ESPLANADE_LAYOUT as L} from '../src/three-world/regional/rasulgarhVisit.js'
const audit=process.argv.includes('--audit'),site=buildEsplanadeArchitecture(new THREE.Group(),L,L.center),root=site.root
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),floor=site.cabin.getObjectByName('Cabin floor')
const point=(x,z,y)=>{const p=L.toWorld(L.lift.x+x,L.lift.z+z);return new THREE.Vector3(p.x-L.center.x,y,p.z-L.center.z)}
const stationary=[];root.traverse(o=>{if(o.isMesh&&(/^Walkable polished public mall floor /.test(o.name)||o.name==='Level 2 retail balcony beside open metro corridor'||o.name==='Batched Esplanade architecture'&&[0xe2d4bc,0xb2b6b7].includes(o.material?.color?.getHex())))stationary.push(o)})
let centerProbes=0,duplicate=0,centerMissing=0,shaftProbes=0,shaftBlocked=0,thresholdProbes=0,thresholdMissing=0,thresholdMismatch=0,clearanceProbes=0,clearanceSpill=0
for(let level=0;level<4;level++){
 const y=level*F+.08;site.setLiftPose(level*F,1);root.updateMatrixWorld(true)
 for(const x of [-1.78,-1.2,-.4,.3,1.05,1.78])for(const z of [-1.73,-1.0,-.35,.42,1.13,1.73]){
  ray.set(point(x,z,y+.2),down);ray.far=.36
  const hits=ray.intersectObjects([...stationary,floor]).filter(h=>Math.abs(h.point.y-y)<.001)
  centerProbes++;if(!hits.length)centerMissing++;if(new Set(hits.map(h=>h.object.uuid)).size>1)duplicate++
 }
 for(const x of [-2.19,-2.13,-2.065,-2.015,-1.994,-1.974,-1.925,-1.87])for(const z of [-1.5,-.7,.15,1.25]){
  ray.set(point(x,z,y+.25),down);ray.far=.35;const h=ray.intersectObjects([...stationary,floor])[0]
  thresholdProbes++;if(!h)thresholdMissing++;else if(Math.abs(h.point.y-y)>.004)thresholdMismatch++
 }
 // The intentional 5mm doorway running clearance is far smaller than
 // the avatar radius and is not filled with a moving or overlapping slab.
 for(const z of [-1.4,-.4,.6,1.4]){
  ray.set(point(-1.9825,z,y+.14),down);ray.far=.22;clearanceProbes++;if(ray.intersectObjects([...stationary,floor]).length)clearanceSpill++
 }
 // With the moving cabin removed from the current landing, every
 // static deck must have a true shaft hole, including ground level.
 site.setLiftPose(F*3+2.8,0);root.updateMatrixWorld(true)
 for(const x of [-1.6,-.5,.5,1.6])for(const z of [-1.6,-.5,.5,1.6]){
  ray.set(point(x,z,y+.16),down);ray.far=.30;shaftProbes++;if(ray.intersectObjects(stationary).length)shaftBlocked++
 }
}
console.log({centerProbes,duplicate,centerMissing,shaftProbes,shaftBlocked,thresholdProbes,thresholdMissing,thresholdMismatch,clearanceProbes,clearanceSpill})
site.release()
if(!audit){assert.equal(duplicate,0);assert.equal(centerMissing,0);assert.equal(shaftBlocked,0);assert.equal(thresholdMissing,0);assert.equal(thresholdMismatch,0);assert.equal(clearanceSpill,0);console.log('All four lift landings seat flush with a free moving shaft PASS')}
