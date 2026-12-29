import fs from 'node:fs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {makeRelaxedHands} from '../src/three-world/relaxedHands.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const buffer=asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength)
const load=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
const v=()=>new THREE.Vector3()
const world=b=>b.getWorldPosition(v())
const local=(root,b)=>root.worldToLocal(world(b))
const fingerNames=['Left','Right'].flatMap(side=>['Arm','ForeArm','Hand',...['Index','Middle','Ring','Pinky','Thumb'].flatMap(finger=>[1,2,3].map(n=>'Hand'+finger+n))].map(b=>side+b))
function pose(root){return fingerNames.map(name=>root.getObjectByName(name).quaternion.toArray())}
function equivalent(a,b){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)for(let j=0;j<4;j++)assert.ok(Math.abs(a[i][j]-b[i][j])<1e-9,`pose differs at ${fingerNames[i]} quaternion[${j}]`)}
function distalSamples(model,side){
 const candidates=[]
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh)return
  const joints=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight
  if(!joints||!weights)return
  const distal=new Set(mesh.skeleton.bones.map((bone,i)=>bone.name.startsWith(side+'Hand')&&!bone.name.includes('Thumb')&&/[234]$/.test(bone.name)?i:-1))
  for(let i=0;i<joints.count;i++){
   let weight=0
   for(let j=0;j<4;j++)if(distal.has(joints.getComponent(i,j)))weight+=weights.getComponent(i,j)
   if(weight>.65)candidates.push({mesh,index:i})
  }
 })
 assert.ok(candidates.length>100,'actual skinned distal finger mesh found')
 return candidates.filter((_,i)=>i%Math.max(1,Math.floor(candidates.length/60))===0)
}

test('realistic locomotion hands adduct, softly curl and retain the arm swing at 30/60fps',async()=>{
 const original=GLTFLoader.prototype.load,gltf=await load()
 GLTFLoader.prototype.load=function(_path,done){done(gltf)}
 const p=makePlayer(),samples=['Left','Right'].map(side=>distalSamples(gltf.scene,side))
 const get=name=>p.root.getObjectByName(name)
 let maxSpread=0,maxIdleWrist=0,maxWristDeviation=0,minIdleSkinX=Infinity,maxThumbGap=0
 try{
  for(const fps of [30,60])for(const [speed,name,yLimit] of [[0,'Idle',.181],[1.7,'Walk',.176],[3.6,'Run',.159]]){
   p.resetLocomotion()
   const zSwing=[[],[]]
   for(let frame=0;frame<fps*2;frame++){
    // Test actual player.update entry point, not the isolated hand helper.
    p.root.position.set(7,0,frame*.02);p.root.rotation.y=1.12
    p.update(1/fps,speed,false,false);p.root.updateMatrixWorld(true)
    if(frame<fps||frame%3!==0)continue
    for(const [i,side] of ['Left','Right'].entries()){
     const sign=i===0?1:-1,hand=get(side+'Hand'),wrist=local(p.root,hand),elbow=local(p.root,get(side+'ForeArm'))
     const tipSpread=world(get(side+'HandIndex4')).distanceTo(world(get(side+'HandPinky4')))
     maxSpread=Math.max(maxSpread,tipSpread)
     assert.ok(tipSpread<.080,`${name}: tips remain close rather than splayed (${tipSpread})`)
     const thumb=world(get(side+'HandThumb4')).distanceTo(world(get(side+'HandIndex2')))
     maxThumbGap=Math.max(maxThumbGap,thumb)
     assert.ok(thumb<.068,`${name}: thumb rests near index`)
     const middle=local(p.root,get(side+'HandMiddle1')),forearm=wrist.clone().sub(elbow).normalize(),axis=middle.clone().sub(wrist).normalize()
     const wristDeviation=forearm.angleTo(axis)
     maxWristDeviation=Math.max(maxWristDeviation,wristDeviation)
     assert.ok(wristDeviation<.105,`${name}: wrist aligned with forearm`)
     if(name==='Idle'){maxIdleWrist=Math.max(maxIdleWrist,Math.abs(wrist.x));assert.ok(Math.abs(wrist.x)<.265,'resting arms not held far away from torso')}
     zSwing[i].push(wrist.z)
     // Sample the real skinned surface, not only bone markers. Distal
     // vertices must remain folded back toward the palm and clear of thighs.
     for(const {mesh,index} of samples[i]){
      const pt=v();mesh.getVertexPosition(index,pt);mesh.localToWorld(pt);const rootPt=p.root.worldToLocal(pt.clone()),handPt=hand.worldToLocal(pt.clone())
      assert.ok(Number.isFinite(handPt.y)&&handPt.y<yLimit,`${name}: finger skin not fully extended`)
      assert.ok(rootPt.x*sign>-.012,`${name}: hand does not cross torso center`)
      if(name==='Idle'){
       minIdleSkinX=Math.min(minIdleSkinX,rootPt.x*sign)
       assert.ok(rootPt.x*sign>.151,'relaxed fingertip stays outside the thigh')
      }
     }
    }
   }
   if(name!=='Idle')for(const swing of zSwing)assert.ok(Math.max(...swing)-Math.min(...swing)>.19,`${name}: natural fore/aft arm swing retained`)
  }
  console.log('Largest finger spread:',(maxSpread*1000).toFixed(1),'mm; idle wrist offset:',(maxIdleWrist*1000).toFixed(1),'mm; idle skin clearance x:',(minIdleSkinX*1000).toFixed(1),'mm; largest thumb/index distance:',(maxThumbGap*1000).toFixed(1),'mm; max wrist bend:',(maxWristDeviation*180/Math.PI).toFixed(1),'°')
 }finally{p.release();GLTFLoader.prototype.load=original}
})

test('hand overlay is idempotent and restores exact pose without touching seated/vehicle hands',async()=>{
 const model=await load(),root=new THREE.Group();root.add(model.scene);root.updateMatrixWorld(true)
 const mixer=new THREE.AnimationMixer(model.scene);mixer.clipAction(model.animations.find(a=>a.name==='Idle')).play();mixer.update(.42);root.updateMatrixWorld(true)
 const overlay=makeRelaxedHands(model.scene,root)
 assert.ok(overlay)
 const raw=pose(root)
 overlay.apply('Idle',0,0,true);const first=pose(root)
 assert.notDeepEqual(first,raw,'arm and finger transforms change from source pose')
 overlay.apply('Idle',0,0,true);equivalent(pose(root),first)
 overlay.restore();equivalent(pose(root),raw)
 root.position.set(420,120,-180);root.rotation.y=-1.82;root.updateMatrixWorld(true)
 overlay.apply('Idle',0,0,true);equivalent(pose(root),first)
 overlay.restore();equivalent(pose(root),raw)
 overlay.apply('Sitting',0,1/60,true);equivalent(pose(root),raw)
 overlay.restore();equivalent(pose(root),raw)
 mixer.stopAllAction()
})
