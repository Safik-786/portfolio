import assert from 'node:assert/strict'
import * as THREE from 'three'
import {groundSections} from '../src/three-world/groundSections.js'

const source=new THREE.PlaneGeometry(100,100,50,60)
const mesh=new THREE.Mesh(source)
const sections=groundSections(mesh)
const p=new THREE.Vector3(),bounds=new THREE.Box3()
for(let step=0;step<48;step++){
  mesh.position.x=step%3?0:4
  mesh.rotation.y=step%3?0:.35
  mesh.updateMatrixWorld()
  const left=Math.sin(step*.75)*44
  const accepts=b=>b.max.x>=left&&b.min.x<=left+12
  sections.select(accepts)
  const expected=[]
  for(let i=0;i<source.index.count;i+=60){
    bounds.makeEmpty()
    for(let j=i;j<i+60;j++)bounds.expandByPoint(p.fromBufferAttribute(source.attributes.position,source.index.getX(j)))
    if(accepts(bounds.applyMatrix4(mesh.matrixWorld)))expected.push(...source.index.array.subarray(i,i+60))
  }
  assert.equal(mesh.geometry.drawRange.count,expected.length)
  assert.deepEqual(Array.from(mesh.geometry.index.array.subarray(0,expected.length)),expected)
  for(const key of Object.keys(source.attributes))assert.equal(mesh.geometry.attributes[key],source.attributes[key])
  sections.restore()
  assert.equal(mesh.geometry,source)
}
sections.dispose()
console.log('PASS: 48 changing terrain selections preserve original indices, positions, UVs, normals and full restoration')
