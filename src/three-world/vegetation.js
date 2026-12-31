import {isAppleMobile} from './deviceProfile.js'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createMatureVegetation,MATURE_TREE_KINDS} from './matureVegetation.js'

// Local, reviewed open-licensed assets. Every placement shares geometry,
// materials and textures. No live CDN or procedural tree fallback.
const iosAssets={
 hero:new URL('./assets/potted-polyhaven-ios.glb',import.meta.url).href,
 kentia:new URL('./assets/potted-kentia-ios.glb',import.meta.url).href,
 palm:new URL('./assets/palm-coastal-ios.glb',import.meta.url).href,
 hedge:new URL('./assets/hedge-ios.glb',import.meta.url).href,
 street:new URL('./assets/street-tree-ios.glb',import.meta.url).href
}
const assets={
 hero:new URL('./assets/potted-polyhaven.glb',import.meta.url).href,
 kentia:new URL('./assets/potted-kentia.glb',import.meta.url).href,
 small:new URL('./assets/tabletop-plant.glb',import.meta.url).href,
 palm:new URL('./assets/palm-coastal.glb',import.meta.url).href,
 hedge:new URL('./assets/hedge.glb',import.meta.url).href,
 street:new URL('./assets/street-tree.glb',import.meta.url).href,
}
function disposeModel(root){
 const geo=new Set(),mat=new Set(),tex=new Set()
 root.traverse(o=>{if(o.geometry)geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mat.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v)}})
 geo.forEach(g=>g.dispose());tex.forEach(t=>t.dispose());mat.forEach(m=>m.dispose())
}
export function normalizeVegetation(scene){
 const remove=[]
 scene.traverse(o=>{if(o.isLight||o.isCamera)remove.push(o)})
 remove.forEach(o=>o.removeFromParent());scene.updateMatrixWorld(true)
 const bounds=new THREE.Box3().setFromObject(scene),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3())
 if(!Number.isFinite(size.y)||size.y<.0001)throw Error('Invalid vegetation geometry')
 const centerGroup=new THREE.Group();centerGroup.position.set(-center.x,-bounds.min.y,-center.z);centerGroup.add(scene)
 const normalized=new THREE.Group();normalized.scale.setScalar(1/size.y);normalized.add(centerGroup);normalized.updateMatrixWorld(true)
 return normalized
}
export function createVegetation(){
 const loader=new GLTFLoader(),states=new Map(),mature=createMatureVegetation({loader});let released=false
 const transform=(r)=>new THREE.Matrix4().compose(new THREE.Vector3(r.x,r.y,r.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r.angle),new THREE.Vector3(r.height,r.height,r.height))
 function placeIndoor(model,r){
  const o=model.clone(true);o.position.set(r.x,r.y,r.z);o.rotation.y=r.angle;o.scale.multiplyScalar(r.height)
  o.traverse(node=>{if(node.isMesh){node.castShadow=!node.material?.transparent;node.receiveShadow=true}})
  r.parent.add(o)
 }
 function batchOutdoor(model,requests){
  const grouped=new Map()
  for(const r of requests){const a=grouped.get(r.parent)||[];a.push(r);grouped.set(r.parent,a)}
  model.updateMatrixWorld(true)
  for(const [parent,placements] of grouped)model.traverse(part=>{
   if(!part.isMesh)return
   const inst=new THREE.InstancedMesh(part.geometry,part.material,placements.length)
   inst.name='Open-source vegetation: '+placements[0].kind
   for(let i=0;i<placements.length;i++)inst.setMatrixAt(i,transform(placements[i]).multiply(part.matrixWorld))
   inst.computeBoundingBox();inst.computeBoundingSphere();inst.castShadow=false;inst.receiveShadow=false;parent.add(inst)
  })
 }
 function ensure(kind){
  if(states.has(kind))return states.get(kind)
  const state={model:null,pending:[],failed:false};states.set(kind,state)
  loader.load((isAppleMobile()&&iosAssets[kind])||assets[kind],gltf=>{
   if(released){disposeModel(gltf.scene);return}
   try{
    state.model=normalizeVegetation(gltf.scene)
    const outdoor=state.pending.filter(x=>x.outdoor),indoor=state.pending.filter(x=>!x.outdoor);indoor.forEach(r=>placeIndoor(state.model,r))
    if(outdoor.length)batchOutdoor(state.model,outdoor)
    state.pending=[]
   }catch{state.failed=true;disposeModel(gltf.scene);state.pending=[]}
  },undefined,()=>{state.failed=true;state.pending=[]})
  return state
 }
 return {add(parent,kind,x,y,z,height,angle=0,outdoor=false){
  if(released||height<=0)return
  if(MATURE_TREE_KINDS.includes(kind)){mature.add(parent,kind,x,y,z,height,angle);return}
  if(!assets[kind])return
  const r={parent,kind,x,y,z,height,angle,outdoor},state=ensure(kind)
  if(state.model){if(outdoor)batchOutdoor(state.model,[r]);else placeIndoor(state.model,r)}
  else if(!state.failed)state.pending.push(r)
 },update(camera,time,settings){mature.update(camera,time,settings)},release(){released=true;mature.release();for(const s of states.values()){s.pending=[];if(s.model)disposeModel(s.model)}states.clear()}}
}
