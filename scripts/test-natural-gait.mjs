import fs from 'node:fs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {collectSoleContacts} from '../src/three-world/riderPose.js'
import {WALK_SPEED,SPRINT_SPEED} from '../src/three-world/mobileMovement.js'

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')

test('actual skinned standing, walking and running foot placement is narrow, balanced and forward-facing',async()=>{
 const original=GLTFLoader.prototype.load,model=await gltf()
 GLTFLoader.prototype.load=(_path,done)=>done(model)
 try{
  const p=makePlayer(),local=n=>p.root.worldToLocal(model.scene.getObjectByName(n).getWorldPosition(new THREE.Vector3()))
  const contacts=collectSoleContacts(model.scene,p.root)
  const all=[]
  // Heading and nonzero location exercise world/root transforms, not just origin.
  for(const fps of [30,60])for(const [state,speed,min,max,kneeMax,strideMin] of [
   ['Idle',0,.19,.24,.24,0],['Walk',WALK_SPEED,.13,.20,.23,.5],['Run',SPRINT_SPEED,.12,.19,.225,.55]
  ]){
   p.root.rotation.y=1.27;p.resetLocomotion(state);const widths=[],kneeWidths=[],stride=[]
   for(let frame=0;frame<fps*4;frame++){
    p.root.position.set(35,0,18+speed*frame/fps)
    p.update(1/fps,speed,false,false,null,()=>0)
    if(frame<fps)continue
    const l=local('LeftFoot'),r=local('RightFoot'),lk=local('LeftLeg'),rk=local('RightLeg')
    const width=l.x-r.x,knees=lk.x-rk.x
    widths.push(width);kneeWidths.push(knees);stride.push(l.z-r.z)
    assert(width>=min&&width<=max,`${state} feet separation ${width.toFixed(3)}m`)
    assert(l.x>0&&r.x<0,'Opposite feet never cross the root midline')
    assert(knees>.13&&knees<kneeMax,`${state} knees must not splay (${knees.toFixed(3)}m)`)
    const ground=Math.min(...contacts.map(({mesh,index})=>{const v=new THREE.Vector3();mesh.getVertexPosition(index,v);mesh.localToWorld(v);return v.y}))
    assert(ground>-.009&&ground<.10,'Shoe contact/short running flight remains physical')
   }
   if(speed>0)assert(Math.max(...stride)-Math.min(...stride)>strideMin,'Original alternating fore-aft stride remains')
   all.push(`${fps}FPS ${state} ankle ${Math.min(...widths).toFixed(3)}–${Math.max(...widths).toFixed(3)}m knees ${Math.min(...kneeWidths).toFixed(3)}–${Math.max(...kneeWidths).toFixed(3)}m`)
  }
  p.root.rotation.y=0;p.resetLocomotion();let previous=null
  for(const speed of [0,WALK_SPEED,SPRINT_SPEED,WALK_SPEED,0])for(let i=0;i<35;i++){
   p.root.position.y=0;p.update(1/60,speed,false)
   const width=local('LeftFoot').x-local('RightFoot').x
   if(previous!==null)assert(Math.abs(width-previous)<.055,'No sudden lateral jump during blend')
   previous=width
  }
  for(const line of all)console.log(line)
  p.release()
 }finally{GLTFLoader.prototype.load=original}
})
