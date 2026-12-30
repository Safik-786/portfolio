/** Numeric audit of the game's real makePlayer rig and input speeds. Not a
 * visual FPS benchmark: measures world-space shoe contact and joint motion. */
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makePlayer } from '../../src/three-world/player.js';
import { collectSoleContacts } from '../../src/three-world/riderPose.js';
import { approachVelocity, WALK_SPEED, SPRINT_SPEED, BOOST_SPEED } from '../../src/three-world/mobileMovement.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const f=fs.readFileSync(process.argv[2]||'src/three-world/assets/realistic-man.glb')
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'')
const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
const avatar=makePlayer();GLTFLoader.prototype.load=original
avatar.root.updateMatrixWorld(true)
const samples=collectSoleContacts(gltf.scene,avatar.root)
const percentile=(values,p)=>values.length?values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))]:null
const rounded=n=>n===null?null:Math.round(n*1000)/1000
const position=({mesh,index})=>mesh.getVertexPosition(index,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld)
const bone=n=>gltf.scene.getObjectByName(n).getWorldPosition(new THREE.Vector3())
const result=[]
for(const hz of [30,60])for(const [label,speed] of [['idle',0],['walk',WALK_SPEED],['jog',SPRINT_SPEED],['boost',BOOST_SPEED]]){
 avatar.resetLocomotion();avatar.root.position.set(0,0,0);const dt=1/hz
 let prior=null,previousHip=null;const hips=[],heads=[],clearances=[],slide=[],jumps=[],width=[];let contactFrames=0
 for(let i=0;i<hz*5;i++){
  avatar.root.position.set(0,0,i*dt*speed);avatar.update(dt,speed,false,false,null,()=>0);avatar.root.updateMatrixWorld(true)
  const points=samples.map(position),hip=bone('Hips'),head=bone('Head'),feet=[bone('LeftFoot'),bone('RightFoot')]
  if(i>=hz){
   hips.push(hip.y);heads.push(head.y);clearances.push(Math.min(...points.map(p=>p.y)));width.push(Math.abs(feet[0].x-feet[1].x))
   if(previousHip)jumps.push(Math.abs(hip.y-previousHip.y))
   if(prior){
    // Sustained near-floor sample points, as opposed to heel/toe rolling
    // into or out of contact, give a conservative slide proxy.
    const velocities=points.map((p,k)=>p.y<=.023&&prior[k].y<=.023?Math.hypot(p.x-prior[k].x,p.z-prior[k].z)/dt:null).filter(v=>v!==null)
    if(velocities.length){contactFrames++;slide.push(percentile(velocities,.5))}
   }
  }
  prior=points;previousHip=hip
 }
 result.push({fps:hz,mode:label,speedMps:speed,pelvisRangeM:rounded(Math.max(...hips)-Math.min(...hips)),headRangeM:rounded(Math.max(...heads)-Math.min(...heads)),minSoleClearanceM:rounded(Math.min(...clearances)),maxAirborneM:rounded(Math.max(...clearances)),medianSustainedContactSlideMps:rounded(percentile(slide,.5)),p95ContactSlideMps:rounded(percentile(slide,.95)),contactFrameShare:rounded(contactFrames/(hz*4)),p95StepHipChangeM:rounded(percentile(jumps,.95)),footWidthRangeM:[rounded(Math.min(...width)),rounded(Math.max(...width))]})
}
const transitions=[]
for(const speed of [WALK_SPEED,SPRINT_SPEED,BOOST_SPEED]){
 let v=0,frames=0,distance=0;while(v<speed&&frames<600){v=approachVelocity(v,speed,1/60,speed===BOOST_SPEED?15:5.2,8.8);distance+=v/60;frames++}const accel={seconds:frames/60,metres:distance};frames=0;distance=0;while(v>0&&frames<600){v=approachVelocity(v,0,1/60,5.2,8.8);distance+=v/60;frames++}transitions.push({modeSpeedMps:speed,accelerationSeconds:rounded(accel.seconds),accelerationMetres:rounded(accel.metres),stopSeconds:rounded(frames/60),stopMetres:rounded(distance)})
}
console.log(JSON.stringify({model:'actual runtime skinned game character',scope:'flat-ground simulated input at fixed 30/60 Hz, shoe-contact velocity proxy, not device FPS or live screenshot',samples:samples.length,steady:result,transition:transitions},null,2))
avatar.release()
