import fs from 'node:fs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
// Node tests exercise real compressed geometry and skeleton/animation bindings.
// Texture pixels are checked in the browser; Node needs a stand-in decoder.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
import {makePlayer} from '../src/three-world/player.js'
import {movementInput} from '../src/three-world/mobileMovement.js'
import {CHASE_PITCH,CHASE_ZOOM} from '../src/three-world/cameraRig.js'

const source=fs.readFileSync(new URL('../src/three-world/ExperienceCanvas.jsx',import.meta.url),'utf8')
const start=source.indexOf('const restoreWalking='),end=source.indexOf('const mountSki=',start)
assert.ok(start>=0&&end>start,'shared dismount reset found')
const buildReset=new Function('avatar','player','CHASE_PITCH','CHASE_ZOOM',`
 let keys=new Set(['w','shift']),stick={x:.4,y:-1},autoRunning=true,touchSprint=true,blockedTime=4,drag={},rideOrbit=2,ridePitch=.8,pilotView=true,velocity={x:7,y:2},path=[1],yaw=4,pitch=.8,zoom=6,boom=6
 const clearInput=()=>{keys.clear();stick.x=stick.y=0;autoRunning=touchSprint=false}
 const stopPath=()=>{path=[];velocity.x=velocity.y=0}
 ${source.slice(start,end)}
 return {restoreWalking,state:()=>({keys,stick,autoRunning,touchSprint,blockedTime,drag,rideOrbit,ridePitch,pilotView,velocity,path,yaw,pitch,zoom,boom})}
`)
const vector=(x,y,z)=>new THREE.Vector3(x,y,z)
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const buffer=asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength)
const load=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
const bones=(p)=>{const out=new Map();p.root.traverse(b=>{if(b.isBone)out.set(b.name,[...b.position.toArray(),...b.quaternion.toArray(),...b.scale.toArray()])});return out}
function equal(a,b,label){assert.equal(a.size,b.size);for(const [name,v] of a){const expected=b.get(name);for(let i=0;i<v.length;i++)assert.ok(Math.abs(v[i]-expected[i])<1e-6,`${label} ${name} ${i} ${v[i]} != ${expected[i]}`)}}
function tick(p,speed,count=20){for(let i=0;i<count;i++)p.update(1/60,speed,false)}

test('all vehicle exits restore the realistic GLB locomotion animation and forward heading',async()=>{
 const original=GLTFLoader.prototype.load
 let gltf=null
 GLTFLoader.prototype.load=function(_path,done){done(gltf)}
 const create=async()=>{gltf=await load();return makePlayer()}
 try{
  const p=await create(),baseline=await create()
  assert.ok(bones(p).has('LeftHandIndex1'));assert.ok(bones(p).size>=65);const idle=bones(p);tick(p,1.7,12);assert.ok(bones(p).get('LeftLeg').some((v,i)=>Math.abs(v-idle.get('LeftLeg')[i])>.01),'real walk track moves leg');p.resetLocomotion()
  for(const [name,car,heading,tilt] of [['car',true,.25,.08],['jet ski',false,-1.4,.4],['helicopter',true,2.4,.2],['helicopter reverse yaw',true,-2.4,.2],['repeat car',true,5.8,.12]]){
   tick(p,5.5,17);p.root.rotation.set(tilt,heading,tilt)
   const targets={car,grips:[vector(.3,.9,.7),vector(-.3,.9,.7)],feet:[vector(.2,.2,.2),vector(-.2,.2,.2)]}
   for(let i=0;i<30;i++)p.update(1/60,0,false,true,targets)
   const destination=vector(34,80.7,16)
   const reset=buildReset(p,destination,CHASE_PITCH,CHASE_ZOOM)
   reset.restoreWalking(heading);baseline.resetLocomotion()
   const state=reset.state()
   assert.equal(p.root.rotation.x,0);assert.equal(p.root.rotation.z,0)
   assert.equal(p.root.rotation.y,heading);assert.ok(p.root.position.equals(destination))
   assert.equal(state.keys.size,0);assert.equal(state.autoRunning,false);assert.equal(state.touchSprint,false);assert.equal(state.pilotView,false);assert.equal(state.drag,null);assert.deepEqual(state.stick,{x:0,y:0});assert.deepEqual(state.velocity,{x:0,y:0});assert.equal(state.blockedTime,0);assert.equal(state.boom,CHASE_ZOOM)
   for(const speed of [0,1.7,5.5,1.7,0]){tick(p,speed);tick(baseline,speed);equal(bones(p),bones(baseline),name+' '+speed)}
   const input=movementInput(new Set(['w']),{x:0,y:0},false,false)
   const movement=vector(-Math.sin(state.yaw)*input.forward,0,-Math.cos(state.yaw)*input.forward)
   const facing=vector(0,0,1).applyQuaternion(p.root.quaternion)
   assert.ok(movement.dot(facing)>.99999,name+' forward direction not reversed')
   const sprint=movementInput(new Set(['w','shift']),{x:0,y:0},false,false)
   assert.equal(sprint.speed,3.6)
   console.log('PASS',name,': normal idle, walk and sprint bones; upright heading; camera and controls reset')
  }
  p.release();baseline.release()
 }finally{GLTFLoader.prototype.load=original}
})
