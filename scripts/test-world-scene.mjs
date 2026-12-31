import assert from 'node:assert/strict'
import {Group,Mesh,PerspectiveCamera,Vector3} from 'three'
import {WorldScene} from '../src/three-world/WorldScene.js'
const scene=new WorldScene(),group=new Group(),mesh=new Mesh(),camera=new PerspectiveCamera()
scene.add(group,camera)
group.add(mesh)
scene.position.x=3
group.position.x=2
mesh.position.x=1
camera.position.z=5
const position=()=>new Vector3().setFromMatrixPosition(mesh.matrixWorld).x
scene.updateMatrixWorld()
assert.equal(position(),6)
assert.equal(camera.matrixWorldInverse.elements[14],-5)
group.visible=false
group.position.x=20
scene.updateMatrixWorld()
assert.equal(position(),6)
scene.updateMatrixWorld(true)
assert.equal(position(),24)
mesh.matrixAutoUpdate=false
group.position.x=4
group.visible=true
scene.updateMatrixWorld()
assert.equal(position(),8)
console.log('PASS: hidden group, explicit update, visibility restoration, camera and static transforms')
