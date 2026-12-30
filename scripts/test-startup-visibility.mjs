import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createReceptionVisibility,warmStartupViews} from '../src/three-world/startupVisibility.js'
import {GROUND_HEIGHT,RECEPTION_START,newJourney,canWalkReception} from '../src/three-world/towerJourney.js'
import {EXIT_Z,EXIT_HALF} from '../src/three-world/beachNavigation.js'
import {CHASE_FOV,CHASE_ZOOM,CHASE_PITCH,chasePose,safeCameraDistance} from '../src/three-world/cameraRig.js'

const visibility=createReceptionVisibility({groundHeight:GROUND_HEIGHT,exitZ:EXIT_Z,exitHalf:EXIT_HALF})
const camera=new THREE.PerspectiveCamera(CHASE_FOV,16/9,.06,1450)
const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4()
const player=new THREE.Vector3(RECEPTION_START[0],GROUND_HEIGHT,RECEPTION_START[1])
function pose(yaw,pitch=CHASE_PITCH){
  const d=safeCameraDistance(player.x,player.z,yaw,CHASE_ZOOM,(x,z,r)=>canWalkReception(x,z,newJourney(),[],r))
  const view=chasePose(player,yaw,pitch,d,CHASE_ZOOM)
  camera.position.set(...view.position);camera.lookAt(...view.target)
  camera.updateMatrixWorld(true)
  return visibility.show(camera,{fullyInside:true})
}
let hidden=0,visible=0
for(const [x,z] of [RECEPTION_START,[0,30],[0,34],[-4,27],[4,32]]) {
  player.x=x;player.z=z
  for(const aspect of [16/9,2.5,.6]){
    camera.aspect=aspect;camera.updateProjectionMatrix()
    for(let n=0;n<72;n++)for(const pitch of [-.30,CHASE_PITCH,.50]){
      const shown=pose(n*Math.PI/36,pitch)
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      if(visibility.portals.some(b=>frustum.intersectsBox(b)))assert(shown,'transparent beach or lift portal must always retain the real exterior')
      if(shown)visible++;else hidden++
    }
  }
}
assert(hidden>0&&visible>0,'keep the exterior only where it contributes')
camera.position.set(8,GROUND_HEIGHT+1.8,EXIT_Z);camera.lookAt(9,GROUND_HEIGHT+1.8,EXIT_Z)
assert(visibility.show(camera,{fullyInside:true}),'never hide exterior when camera exits hall')
camera.position.set(5,GROUND_HEIGHT+1.8,EXIT_Z);camera.lookAt(0,GROUND_HEIGHT+1.8,EXIT_Z)
assert(visibility.show(camera,{fullyInside:true}),'keep exterior hot near exit even facing inward')
camera.position.set(0,GROUND_HEIGHT+1.8,30);camera.lookAt(-1,GROUND_HEIGHT+1.8,30)
assert(visibility.show(camera),'no culling outside a confirmed interior')
assert(!visibility.show(camera,{fullyInside:true}))
camera.position.set(0,GROUND_HEIGHT+1.8,30);camera.lookAt(0,GROUND_HEIGHT+1.8,36)
assert(visibility.show(camera,{fullyInside:true}),'panoramic lift glazing retains the real exterior')

let offsets=[],clock=0,waits=0
const warmed=await warmStartupViews({active:()=>true,now:()=>clock,nextFrame:async()=>{waits++;clock+=16},draw:o=>offsets.push(o)})
assert.equal(warmed,4);assert.equal(waits,4)
assert.deepEqual(offsets,[0,-Math.PI/2,Math.PI/2,Math.PI])
let live=true
offsets=[]
const cancelled=await warmStartupViews({active:()=>live,now:()=>clock,nextFrame:async()=>{live=false},draw:o=>offsets.push(o)})
assert.equal(cancelled,0);assert.deepEqual(offsets,[])
clock=0;offsets=[]
assert.equal(await warmStartupViews({active:()=>true,now:()=>clock,budgetMs:20,nextFrame:async()=>{clock+=16},draw:o=>offsets.push(o)}),1)
assert.deepEqual(offsets,[0])
clock=0;offsets=[]
assert.equal(await warmStartupViews({active:()=>false,now:()=>clock,nextFrame:async()=>assert.fail('cancelled startup scheduled another frame'),draw:o=>offsets.push(o)}),0)
console.log(`PASS: ${hidden} safely culled reception camera views; ${visible} retained exterior; portal/exit/near-door visibility and bounded, cancellable 360° startup render warmup.`)
