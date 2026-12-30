import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import asset from './assets/counter-staff.json' with {type:'json'}
// Single static, grounded, actual licensed human pose. No skinned mesh,
// animation mixer, network dependency, per-NPC materials or per-frame work.
export const COUNTER_STAFF_HEIGHT=1.76
export const COUNTER_STAFF_RADIUS=.32
export const COUNTER_UNIFORMS=Object.freeze({
 rail:[0xb47e57,0x9e5b4e,0xe8e2d9,0x27211d,0x25374a,0x252a31,0x91b4d9,0x203a59,0xe9e5dd],
 airport:[0xa97655,0x92534a,0xe8e2d9,0x251f1d,0x2a3442,0x242a30,0xf0ebe2,0x1f4c50,0xe9e5dd],
 metro:[0xb47e57,0x99544b,0xe8e2d9,0x27211d,0x25374a,0x252a31,0x5b9c96,0x234c4d,0xe9e5dd]
})
// Typed data cached once. Each station owns just one instanced mesh, with
// its own small material and geometry allocations that are released safely.
let base=null
function baseGeometry(){
 if(base)return base
 base=new THREE.BufferGeometry();base.setAttribute('position',new THREE.Float32BufferAttribute(asset.positions,3));base.setAttribute('normal',new THREE.Float32BufferAttribute(asset.normals,3));base.setIndex(asset.indices)
 return base
}
function badgePart(w,h,d,x,y,z,color){const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);g.deleteAttribute('uv');const c=new THREE.Color(color),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)c.toArray(a,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
export function makeCounterStaff(parent,placements,{uniform='rail',name='Staffed counter employees'}={}){
 const palette=COUNTER_UNIFORMS[uniform]??COUNTER_UNIFORMS.rail,root=new THREE.Group();root.name=name;root.userData.counterStaff=true
 root.userData.placements=placements.map(p=>({...p}));parent?.add(root)
 if(!placements.length)return {root,release:()=>root.removeFromParent()}
 const body=baseGeometry().clone(),colors=new Float32Array(asset.roles.length*3),c=new THREE.Color()
 for(let i=0;i<asset.roles.length;i++){c.setHex(palette[asset.roles[i]]??palette[0]);c.toArray(colors,i*3)}
 for(const [i,rgb] of asset.eyeColors??[]){c.setHex(rgb);c.toArray(colors,i*3)}
 body.setAttribute('color',new THREE.BufferAttribute(colors,3))
 // A small chest name badge and metal clip follow the original shirt's
 // measured front surface. No invented railway or airline personal ID.
 const badge=badgePart(.070,.038,.012,-.115,1.365,.079,0xf3e9cf),clip=badgePart(.028,.012,.013,-.115,1.390,.079,0xb6a06c)
 const geometry=mergeGeometries([body,badge,clip]);body.dispose();badge.dispose();clip.dispose();geometry.computeBoundingBox();geometry.computeBoundingSphere()
 const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0}),mesh=new THREE.InstancedMesh(geometry,material,placements.length)
 mesh.name='Uniformed ticket and service staff · batched static human models';mesh.userData.counterStaff=true;mesh.castShadow=false;mesh.receiveShadow=true
 const pose=new THREE.Object3D()
 placements.forEach((p,i)=>{pose.position.set(p.x,p.y??0,p.z);pose.rotation.y=p.heading??0;pose.scale.setScalar((p.height??COUNTER_STAFF_HEIGHT)/COUNTER_STAFF_HEIGHT);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,new THREE.Color([0xffffff,0xece2d7,0xf2f6ff][i%3]))})
 mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh)
 let done=false;return {root,mesh,placements:root.userData.placements,release(){if(done)return;done=true;root.removeFromParent();mesh.dispose();geometry.dispose();material.dispose()}}
}
export function counterStaffBlocks(placements,x,z,r=.25,floorY=null){return placements.some(p=>(floorY===null||Math.abs(floorY-(p.y??0))<.25)&&Math.hypot(x-p.x,z-p.z)<COUNTER_STAFF_RADIUS*(p.height??COUNTER_STAFF_HEIGHT)/COUNTER_STAFF_HEIGHT+r)}
