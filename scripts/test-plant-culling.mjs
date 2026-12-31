import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPlantCulling} from '../src/three-world/plantCulling.js'

const camera=new THREE.PerspectiveCamera(60,16/9,.1,120)
const geometry=new THREE.BoxGeometry(),parent=new THREE.Group()
const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(),100)
const all=Array.from({length:mesh.count},(_,i)=>new THREE.Matrix4().makeTranslation(i%10*10-45,0,Math.floor(i/10)*10-45))
all.forEach((m,i)=>mesh.setMatrixAt(i,m))
mesh.computeBoundingSphere()
parent.add(mesh)
parent.position.set(3,0,8)
parent.rotation.y=.74
parent.updateMatrixWorld(true)
const culling=createPlantCulling()
culling.add(mesh)
const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4()
for(let i=0;i<=72;i++){
  camera.rotation.y=i*Math.PI/36
  camera.updateMatrixWorld()
  culling.update(camera)
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const visible=all.filter(m=>frustum.intersectsSphere(geometry.boundingSphere.clone().applyMatrix4(matrix.multiplyMatrices(mesh.matrixWorld,m))))
  assert.equal(mesh.count,visible.length)
  assert(mesh.count>0&&mesh.count<all.length)
  visible.forEach((m,j)=>{
    mesh.getMatrixAt(j,matrix)
    assert.deepEqual(matrix.elements,m.elements)
  })
  const version=mesh.instanceMatrix.version
  culling.update(camera)
  assert.equal(mesh.instanceMatrix.version,version)
}
camera.position.y=1000
camera.updateMatrixWorld()
culling.update(camera)
assert.equal(mesh.count,0)
camera.position.y=0
camera.updateMatrixWorld()
culling.update(camera)
assert(mesh.count>0)
console.log('PASS: 73 views, original transforms and order, stationary reuse, empty-view recovery')
