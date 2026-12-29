import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {insideTempleCompound,templeAttireAt,DISTRICT_PLACEMENTS,TEMPLE_COMPOUND} from '../src/three-world/districtLayout.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const [cx,cz]=DISTRICT_PLACEMENTS.temple
const W=TEMPLE_COMPOUND.halfWidth,D=TEMPLE_COMPOUND.halfDepth
for(const [dx,dz] of [[0,0],[0,D],[0,-D],[W,0],[-W,0]])assert(insideTempleCompound(cx+dx,cz+dz))
for(const [dx,dz] of [[0,D+.3],[0,-D-.3],[W+.3,0],[-W-.3,0]])assert(!insideTempleCompound(cx+dx,cz+dz,true))
assert(insideTempleCompound(cx,cz+TEMPLE_COMPOUND.halfDepth+.10,true),'no flicker at threshold')
assert(!insideTempleCompound(cx,cz+TEMPLE_COMPOUND.halfDepth+.10,false),'outside never changes until entering')
assert(templeAttireAt(cx,cz,{onFoot:true,street:true}))
assert(!templeAttireAt(cx,cz,{onFoot:false,street:true,wasInside:true}),'vehicle does not trigger dress swap')
assert(!templeAttireAt(cx,cz,{onFoot:true,street:false}),'elevated platform does not trigger dress swap')
assert(!templeAttireAt(cx,cz+D+1,{onFoot:true,street:true,wasInside:true}),'leaving through a gate restores original')
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength),'')
const originalLoad=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
try{
 const avatar=makePlayer(),model=gltf.scene
 const initial=[];model.traverse(o=>{if(o.isSkinnedMesh&&!/Kurta|Barefoot/.test(o.name))initial.push({o,material:o.material,visible:o.visible})})
 const originalSkin=model.getObjectByName('mesh_0').geometry
 const shoes=initial.filter(({o})=>o.material.name.includes('Sneaker')),tie=initial.find(({o})=>o.material.name==='Black silk necktie'),jeans=initial.find(({o})=>o.material.name==='Regular fit blue denim')
 assert(shoes.length>=4)
 assert(avatar.setTempleAttire(true));assert(avatar.templeAttire);assert(!avatar.setTempleAttire(true))
 assert.notEqual(model.getObjectByName('mesh_0').geometry,originalSkin,'bare ankle geometry is installed');assert(shoes.every(({o})=>!o.visible));assert(!tie.o.visible);assert.equal(jeans.o.material.name,'Temple white trousers');assert.equal(jeans.o.material.color.getHex(),0xf6f2e8)
 const panels=['Kurta front long panel','Kurta rear long panel'].map(x=>model.getObjectByName(x));assert(panels.every(o=>o.isSkinnedMesh&&o.visible&&o.skeleton===jeans.o.skeleton))
 const feet=['Barefoot left','Barefoot right'].map(x=>model.getObjectByName(x));assert(feet.every(o=>o.isSkinnedMesh&&o.visible&&o.skeleton===jeans.o.skeleton))
 const local=new THREE.Vector3()
 for(const speed of [0,1.65,3.6,1.65,0]){
  for(let i=0;i<45;i++){
   avatar.root.position.y=0;avatar.update(1/60,speed,false,false,null,()=>0);avatar.root.updateMatrixWorld(true)
   let min=Infinity
   for(const mesh of feet){let count=mesh.geometry.attributes.position.count;for(let j=0;j<count;j+=6){mesh.getVertexPosition(j,local);mesh.localToWorld(local);min=Math.min(min,local.y)}}
   assert(Number.isFinite(min));assert(min>-.028,'visible bare feet should not sink through floor: '+min)
  }
 }
 assert(avatar.setTempleAttire(false));assert(!avatar.templeAttire)
 assert(initial.every(({o,material,visible})=>o.material===material&&o.visible===visible),'exact original wardrobe restored');assert.equal(model.getObjectByName('mesh_0').geometry,originalSkin,'exact original skin geometry restored')
 assert(panels.every(o=>!o.visible)&&feet.every(o=>!o.visible))
 assert(avatar.setReligiousAttire('mosque'));assert.equal(avatar.religiousAttire,'mosque');assert(!avatar.templeAttire)
 const cap=model.getObjectByName('Mosque rounded prayer cap'),shirt=initial.find(({o})=>o.material.name==='Mosque white kurta')
 assert(cap?.isSkinnedMesh&&cap.visible);assert(shirt);assert.equal(shirt.o.material.color.getHex(),0xfcfcf8)
 // Measure actual posed vertices, not guessed cap placement. At rest
 // the cap must remain above the brows and eyeglasses with a visible margin.
 avatar.resetLocomotion();avatar.root.updateMatrixWorld(true)
 function limits(mesh){let lo=Infinity,hi=-Infinity;const point=new THREE.Vector3()
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){mesh.getVertexPosition(i,point);mesh.localToWorld(point);lo=Math.min(lo,point.y);hi=Math.max(hi,point.y)}
  return [lo,hi]}
 const brows=initial.find(({o})=>o.material.name==='Eyebrows').o
 const glasses=initial.find(({o})=>o.material.name==='Matte black eyeglass frames').o
 assert(limits(cap)[0]>Math.max(limits(brows)[1],limits(glasses)[1])+.022,'prayer cap sits entirely above brows and glasses')
 assert.equal(jeans.o.material.color.getHex(),0xfcfcf8);assert(shoes.every(({o})=>!o.visible));assert(feet.every(o=>o.visible))
 assert(avatar.setReligiousAttire('temple'));assert(!cap.visible);assert.equal(jeans.o.material.color.getHex(),0xf6f2e8)
 assert(avatar.setReligiousAttire(null));assert(!cap.visible);assert(initial.every(({o,material,visible})=>o.material===material&&o.visible===visible))
 avatar.setTempleAttire(true);avatar.resetLocomotion();assert(feet.every(o=>o.visible));avatar.release()
}finally{GLTFLoader.prototype.load=originalLoad}
console.log('Temple wardrobe: four gate boundaries, hysteresis, skinned orange kurta and white cloth, bare feet, gait, original exact outfit restoration PASS.')
