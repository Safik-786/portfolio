import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {collectSoleContacts,footGroundCorrection} from '../src/three-world/riderPose.js'
import {approachVelocity,movementInput,WALK_SPEED,SPRINT_SPEED} from '../src/three-world/mobileMovement.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url));assert(asset.length<4*1024*1024,'mobile asset budget')
const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')
assert.deepEqual(model.animations.map(x=>x.name),['Idle','Walk','Run','Sit idle (chair)']);let joints=0,triangles=0,skinned=0,morphs=0
model.scene.traverse(o=>{if(o.isBone)joints++;if(o.isSkinnedMesh){skinned++;triangles+=o.geometry.index.count/3;morphs=Math.max(morphs,Object.keys(o.morphTargetDictionary??{}).length)}})
const materials=new Map();model.scene.traverse(o=>{if(o.isMesh&&o.material)materials.set(o.material.name,o.material)});
for(const name of ['Relaxed white formal shirt','Formal button placket','Black silk necktie','Regular fit blue denim','Matte black eyeglass frames','Clear eyeglass lenses','Hair'])assert(materials.has(name),'Expected developer styling: '+name);
assert(materials.get('Clear eyeglass lenses').transparent&&materials.get('Clear eyeglass lenses').opacity<.15,'Glasses have clear lenses');assert(materials.get('Formal button placket').map,'Button placket is textured');assert(materials.get('Hair').normalMap,'Hair has strand texture');
assert.equal(joints,69);assert(triangles>65000&&triangles<100000);assert(morphs>=20);assert(skinned>=15)
const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(model)}
try{
 const avatar=makePlayer();avatar.root.updateMatrixWorld(true);const contacts=collectSoleContacts(model.scene,avatar.root);assert(contacts.length>=8&&contacts.length<=72)
 for(const speed of [0,WALK_SPEED,2.4,SPRINT_SPEED,WALK_SPEED,0])for(let f=0;f<60;f++){avatar.root.position.y=0;avatar.update(1/60,speed,false,false,null,()=>0);assert(Number.isFinite(avatar.root.position.y));assert(avatar.root.position.y<.15)}
 // Real skinned joint motion on a flat surface: steady-state jog must not
 // revert to the old high-bouncing sprint. Sample multiple complete cycles.
 for(const fps of [30,60]){
  avatar.resetLocomotion();const hips=[],ankles=[],soleClearances=[]
  for(let f=0;f<fps*4;f++){
   avatar.root.position.set(0,0,(f/fps)*SPRINT_SPEED);avatar.update(1/fps,SPRINT_SPEED,false,false,null,()=>0)
   if(f<fps)continue
   hips.push(model.scene.getObjectByName('Hips').getWorldPosition(new THREE.Vector3()).y)
   ankles.push(...['LeftFoot','RightFoot'].map(n=>model.scene.getObjectByName(n).getWorldPosition(new THREE.Vector3()).y))
   const soleY=contacts.map(({mesh,index})=>{const v=new THREE.Vector3();mesh.getVertexPosition(index,v);mesh.localToWorld(v);return v.y});soleClearances.push(Math.min(...soleY))
  }
  assert(Math.max(...hips)-Math.min(...hips)<.072,'Steady jog pelvis movement is bounded')
  assert(Math.max(...ankles)<.50,'No exaggerated heel kick')
  assert(Math.min(...soleClearances)>-.008,'No visible sole-floor penetration in steady jogging')
  assert(Math.max(...soleClearances)<.095,'Only a short airborne running phase')
  assert(Math.max(...hips.slice(1).map((y,i)=>Math.abs(y-hips[i])))<.033,'No abrupt pelvis jumps')
 }
 avatar.root.position.set(0,-.05,0);avatar.root.updateMatrixWorld(true);assert(footGroundCorrection(model.scene,()=>0,contacts)>.01);avatar.release()
}finally{GLTFLoader.prototype.load=original}
for(const target of [WALK_SPEED,SPRINT_SPEED]){let v=0;for(let i=0;i<120;i++)v=approachVelocity(v,target,1/60);assert.equal(v,target);for(let i=0;i<120;i++)v=approachVelocity(v,0,1/60);assert.equal(v,0)}
assert.equal(movementInput(new Set(['w']),{x:0,y:0},false,false).speed,WALK_SPEED)
assert.equal(movementInput(new Set(['w','shift']),{x:0,y:0},false,false).speed,SPRINT_SPEED)
console.log(`PASS: ${joints} joints, ${triangles} triangles, ${morphs} facial shapes, 4 clips, real shoe contacts, acceleration/braking, ${(asset.length/1024/1024).toFixed(2)} MiB`)
