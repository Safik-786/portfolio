import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createReceptionVisibility,warmStartupViews} from '../src/three-world/startupVisibility.js'
import {createReceptionCulling} from '../src/three-world/receptionCulling.js'
import {EXIT_Z,EXIT_HALF} from '../src/three-world/beachNavigation.js'
import {GROUND_HEIGHT} from '../src/three-world/towerJourney.js'

const {portals}=createReceptionVisibility({groundHeight:GROUND_HEIGHT,exitZ:EXIT_Z,exitHalf:EXIT_HALF})
const clip=createReceptionCulling(portals,GROUND_HEIGHT)
const camera=new THREE.PerspectiveCamera(62,16/9,.06,1450)
const root=new THREE.Group(),wall=new THREE.Mesh(new THREE.BoxGeometry())
wall.position.set(-45,3,-50)
root.add(wall)
root.updateMatrixWorld()
const point=new THREE.Vector3(),sphere=new THREE.Sphere(new THREE.Vector3(),.001)
let checked=0
for(const x of [-4,0,4.8])for(const z of [24.4,28,34.6]){
  camera.position.set(x,GROUND_HEIGHT+2,z)
  for(const box of portals){
    for(const u of [.01,.25,.5,.75,.99])for(const v of [.02,.5,.98]){
      point.lerpVectors(box.min,box.max,u)
      point.y=THREE.MathUtils.lerp(box.min.y,box.max.y,v)
      if(box===portals[0])point.x=6
      else point.z=36
      camera.lookAt(point)
      camera.updateMatrixWorld()
      clip.prepare(camera,true,[root])
      for(const distance of [1,2,30,100]){
        sphere.center.copy(point).sub(camera.position).multiplyScalar(distance).add(camera.position)
        assert(clip.accepts(sphere),JSON.stringify({x,z,u,v,point,distance}))
        checked++
      }
      assert(!wall.visible)
      clip.restore()
      assert(wall.visible)
    }
  }
}
wall.castShadow=true
clip.prepare(camera,true,[root])
assert(wall.visible)
clip.restore()
camera.position.x=6
clip.prepare(camera,true,[root])
assert(clip.accepts(new THREE.Sphere(wall.position,1)))
const angles=[]
let time=0
await warmStartupViews({draw:yaw=>{time+=6000;angles.push(yaw)},now:()=>time,active:()=>true,nextFrame:async()=>{},angles:[-.52,.52,Math.PI],required:2})
assert.deepEqual(angles,[-.52,.52])
console.log('PASS:',checked,'portal sightlines, shadow retention, restore and both first-turn angles')
const behind=new THREE.Group(),train=new THREE.Group()
behind.position.set(-350,50,-850)
train.position.copy(behind.position)
behind.add(new THREE.Mesh(new THREE.BoxGeometry(90,60,80)))
const metro={root:new THREE.Group(),driverBay:{root:behind},stations:[],train:{root:train},forwardExteriors:[],reverseExteriors:[]}
camera.position.set(0,GROUND_HEIGHT+2,25)
camera.lookAt(0,GROUND_HEIGHT+2,40)
clip.prepare(camera,true,null,metro)
assert(!behind.visible&&!train.visible)
clip.restore()
assert(behind.visible&&train.visible)
train.position.set(0,GROUND_HEIGHT,100)
clip.prepare(camera,true,null,metro)
assert(train.visible)
clip.restore()
console.log('PASS: hidden metro groups restored and moving train retained through lift')
