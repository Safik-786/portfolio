import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// One open-licensed tree rig, two mesh LODs and three alpha-tested foliage
// atlases. All trees are rooted at local origin, one metre high. Materials
// and geometry are shared across instanced batches, never cloned per tree.
export const MATURE_TREE_KINDS=Object.freeze(['mature','blossom','ornamental'])
export const MAX_NEARBY_PETALS=32
export const MATURE_TREE_ROOT_DIAMETER=.22
export const MATURE_TREE_ASSET=new URL('./assets/mature-broadleaf.glb',import.meta.url).href
const maps={blossom:new URL('./assets/mature-tree-pink.png',import.meta.url).href,ornamental:new URL('./assets/mature-tree-ornamental.png',import.meta.url).href}
const names=['trunk','branches','canopy']
const bands=['near','far']
export function matureTreeLod(distance,old=null,quality='auto'){
 const near=quality==='low'?30:quality==='high'?65:45
 if(distance>260)return null
 return distance<(old==='near'?near+7:old==='far'?near-7:near)?'near':'far'
}
const seen=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}
const seeded=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)}
export function createMatureVegetation({loader=new GLTFLoader(),textureLoader=new THREE.TextureLoader()}={}){
 const groups=new Map(),materials=new Map(),parts=new Map(),variantTextures=new Map()
 let model=null,released=false,loading=false,refreshAt=-Infinity,lastCamera=new THREE.Vector3(0,0,0),quality='auto'
 const dummy=new THREE.Object3D(),local=new THREE.Vector3()
 // Low-poly petal silhouette, one instanced mesh per active exterior parent.
 const petalGeo=new THREE.CircleGeometry(.055,6);const petalMat=new THREE.MeshBasicMaterial({color:0xeeb4cf,side:THREE.DoubleSide})
 function holder(parent){let g=groups.get(parent);if(g)return g
  const root=new THREE.Group();root.name='Instanced mature coastal and courtyard trees';root.userData.dynamicVegetation=true;parent.add(root)
  g={root,requests:[],batches:new Map(),petals:null,dirty:true};groups.set(parent,g);return g
 }
 function disposeBase(scene){const gs=new Set(),ms=new Set(),ts=new Set();scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
 function materialFor(kind,part,base){
  if(part!=='canopy'||kind==='mature')return base
  let m=materials.get(kind);if(m)return m
  m=base.clone();m.name=kind==='blossom'?'Original pink cherry-blossom sprays':'Original leafy pink-flower sprays';materials.set(kind,m)
  const t=textureLoader.load(maps[kind],tx=>{if(released){tx.dispose();return}tx.colorSpace=THREE.SRGBColorSpace;tx.flipY=false;tx.needsUpdate=true;m.map=tx;m.emissiveMap=tx;m.needsUpdate=true})
  // TextureLoader returns a placeholder immediately; never draw a green
  // duplicate blossom tree while the small alpha atlas is still loading.
  t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;m.map=t;m.emissiveMap=t;variantTextures.set(kind,t)
  return m
 }
 function ensure(){
  if(loading||released)return;loading=true
  loader.load(MATURE_TREE_ASSET,gltf=>{
   if(released){disposeBase(gltf.scene);return}
   model=gltf.scene;model.updateMatrixWorld(true)
   model.traverse(o=>{if(o.isMesh&&/^(trunk|branches|canopy)_(near|far)$/.test(o.name)){parts.set(o.name,o);o.material.roughness=.88;o.material.metalness=0;if(o.name.startsWith('canopy')){o.material.alphaTest=.38;o.material.transparent=false;o.material.depthWrite=true;o.material.side=THREE.DoubleSide;o.material.emissive.setRGB(.36,.36,.36);o.material.emissiveIntensity=1;o.material.emissiveMap=o.material.map}}})
   if(parts.size!==6){disposeBase(model);model=null;return}
   for(const g of groups.values())g.dirty=true
   refresh(lastCamera,quality)
  },undefined,()=>{loading=false})
 }
 function rebuild(g){if(!model||!g.dirty)return
  for(const a of g.batches.values())for(const m of a){m.removeFromParent();m.dispose()}
  g.batches.clear()
  for(const kind of MATURE_TREE_KINDS){
   const capacity=g.requests.filter(r=>r.kind===kind).length;if(!capacity)continue
   for(const lod of bands){
    const meshes=[]
    for(const part of names){
     const source=parts.get(part+'_'+lod),mesh=new THREE.InstancedMesh(source.geometry,materialFor(kind,part,source.material),capacity)
     mesh.name=`Mature ${kind} ${lod} ${part}`;mesh.count=0;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.root.add(mesh);meshes.push(mesh)
    }
    g.batches.set(kind+':'+lod,meshes)
   }
  }
  g.dirty=false
 }
 function refresh(camera,q){
  if(!model)return
  for(const g of groups.values()){
   rebuild(g);g.root.updateWorldMatrix(true,false)
   const buckets=new Map()
   for(const r of g.requests){
    r.world.copy(local.set(r.x,r.y,r.z).applyMatrix4(g.root.matrixWorld))
    r.distance=r.world.distanceTo(camera)
    r.lod=seen(g.root)?matureTreeLod(r.distance,r.lod,q):null
    if(r.lod){const key=r.kind+':'+r.lod,list=buckets.get(key)??[];list.push(r);buckets.set(key,list)}
   }
   for(const [key,meshes] of g.batches){
    const list=buckets.get(key)??[]
    const lod=key.split(':')[1]
    for(let j=0;j<meshes.length;j++){
     const m=meshes[j],source=parts.get(names[j]+'_'+lod)
     for(let i=0;i<list.length;i++){const r=list[i];dummy.position.set(r.x,r.y,r.z);dummy.rotation.set(0,r.angle,0);dummy.scale.setScalar(r.height);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix.clone().multiply(source.matrixWorld))}
     m.count=list.length;m.visible=list.length>0;if(list.length){m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere()}
    }
   }
  }
 }
 function update(camera,time,{quality:q='auto',reducedMotion=false}={}){
  if(released||!camera)return
  lastCamera.copy(camera);quality=q
  if(time-refreshAt>=220){refreshAt=time;refresh(camera,q)}
  // One global pool budget. Only the nearest flowering tree(s) to a
  // playable camera release petals, no per-tree foliage animation.
  let nearby=[]
  if(model&&!reducedMotion){for(const g of groups.values())if(seen(g.root))for(const r of g.requests)if(r.kind!=='mature'&&r.distance<24)nearby.push({g,r})}
  nearby.sort((a,b)=>a.r.distance-b.r.distance);nearby=nearby.slice(0,2)
  for(const g of groups.values())if(g.petals){g.petals.count=0;g.petals.visible=false}
  if(!nearby.length)return
  const per=Math.floor(MAX_NEARBY_PETALS/nearby.length),used=new Map()
  for(const {g,r} of nearby){
   if(!g.petals){g.petals=new THREE.InstancedMesh(petalGeo,petalMat,MAX_NEARBY_PETALS);g.petals.name='Nearby falling blossom petals';g.petals.frustumCulled=false;g.petals.castShadow=false;g.petals.receiveShadow=false;g.root.add(g.petals)}
   const start=used.get(g)??0
   for(let i=0;i<per;i++){
    const n=r.seed*97+i,phase=(time*.00011+seeded(n*7))%1,theta=seeded(n*11)*Math.PI*2+time*.00003,radial=r.height*(.12+.33*seeded(n*3))
    const y=r.y+r.height*(.78-.74*phase),x=r.x+Math.cos(theta)*radial+Math.sin(time*.0012+i)*.24,z=r.z+Math.sin(theta)*radial+Math.cos(time*.001+i)*.24
    dummy.position.set(x,Math.max(r.y+.03,y),z);dummy.rotation.set(Math.sin(theta)*1.9,theta*2,Math.cos(theta)*1.5);dummy.scale.setScalar(.65+.55*seeded(n));dummy.updateMatrix();g.petals.setMatrixAt(start+i,dummy.matrix)
   }
   used.set(g,start+per);g.petals.count=start+per;g.petals.visible=true;g.petals.instanceMatrix.needsUpdate=true
  }
 }
 return {add(parent,kind,x,y,z,height,angle=0){if(released||!MATURE_TREE_KINDS.includes(kind)||height<=0)return;const g=holder(parent);g.requests.push({kind,x,y,z,height,angle,lod:null,distance:Infinity,world:new THREE.Vector3(),seed:groups.size*31+g.requests.length});g.dirty=true;ensure();if(model)refreshAt=-Infinity},update,release(){
  released=true
  for(const g of groups.values()){g.root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});g.root.removeFromParent()}
  groups.clear();materials.forEach(m=>m.dispose());variantTextures.forEach(t=>t.dispose());if(model)disposeBase(model);petalGeo.dispose();petalMat.dispose();parts.clear();materials.clear();variantTextures.clear()
 }}
}
