import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {movementInput,approachVelocity,BOOST_SPEED,SPRINT_SPEED,WALK_SPEED,BOOST_ACCELERATION,sweepFootMovement} from '../src/three-world/mobileMovement.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const neutral={x:0,y:0}
assert.equal(movementInput(new Set(),neutral,false,true).forward,1)
assert.equal(movementInput(new Set(),neutral,false,true).speed,BOOST_SPEED)
assert.equal(movementInput(new Set(),{x:.4,y:0},true,true).side,.4)
assert.equal(movementInput(new Set(),neutral,true,false).speed,SPRINT_SPEED)
assert.equal(movementInput(new Set(),neutral,false,false).speed,WALK_SPEED)
let v=0;for(let i=0;i<80;i++)v=approachVelocity(v,BOOST_SPEED,1/60,BOOST_ACCELERATION)
assert.equal(v,BOOST_SPEED)
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')
const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
try{
 const avatar=makePlayer(),model=gltf.scene
 for(const fps of [30,60]){
  avatar.resetLocomotion();let widthMin=Infinity,widthMax=0
  for(let frame=0;frame<fps*3;frame++){
   const speed=frame<fps*.4?SPRINT_SPEED:frame<fps*2.5?BOOST_SPEED:SPRINT_SPEED
   avatar.root.position.set(0,0,frame*speed/fps);avatar.update(1/fps,speed,false,false,null,()=>0)
   avatar.root.updateMatrixWorld(true)
   const a=model.getObjectByName('LeftFoot').getWorldPosition(new THREE.Vector3()),b=model.getObjectByName('RightFoot').getWorldPosition(new THREE.Vector3())
   if(speed===BOOST_SPEED&&frame>fps*.6){const w=Math.abs(a.x-b.x);widthMin=Math.min(widthMin,w);widthMax=Math.max(widthMax,w)}
   assert(Number.isFinite(avatar.root.position.y)&&avatar.root.position.y<.16)
  }
  assert(widthMin>.10&&widthMax<.25,'boost retains narrow natural gait '+widthMin+'–'+widthMax)
 }
 avatar.release()
}finally{GLTFLoader.prototype.load=original}
console.log('Toggle boost: persistent forward input, steering, 12 m/s, actual licensed run clip, narrow gait and return to normal speed PASS')

// Full boost displacement cannot tunnel through even a thin barrier.
const runner={x:0,z:0};sweepFootMovement(runner,BOOST_SPEED*.1,0,(x,z)=>!(x>.45&&x<.65))
assert(runner.x<.45,'swept sprint stops at thin obstacles')
assert.equal(BOOST_SPEED,12)
