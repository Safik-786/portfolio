// Bake one real, relaxed standing pose from the existing licensed avatar,
// then meshopt-simplify each material island and pack plain static geometry.
// Run from repo: node scripts/avatar-assets/bake-counter-staff.mjs
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js'
import {makePlayer} from '../../src/three-world/player.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const src=new URL('../../src/three-world/assets/realistic-man.glb',import.meta.url),data=fs.readFileSync(src)
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const old=GLTFLoader.prototype.load;GLTFLoader.prototype.load=(_url,done)=>done(gltf);const player=makePlayer();GLTFLoader.prototype.load=old
player.resetLocomotion('Idle');player.update(.65,0,false);player.root.updateMatrixWorld(true)
await MeshoptSimplifier.ready
const roleMap={'Skin':0,'Mouth':1,'Skin details':0,'Eyes':8,'Eyebrows':3,'Eyelashes':3,'Teeth':-1,'Tongue':-1,'Regular fit blue denim':4,'Matte black eyeglass frames':-1,'Clear eyeglass lenses':-1,'Sneaker leather':5,'Sneaker midsole':5,'Sneaker outsole':5,'Sneaker laces':5,'Hair':3,'Relaxed white formal shirt':6,'Formal button placket':6,'Black silk necktie':7,'Hair crown underlayer':3,'Fitted rear collar stand':6}
const ratio=[.13,.22,.12,.04,.15,.055,.18,1,.65],parts=[],bounds=new THREE.Box3(),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),normal=new THREE.Vector3()
player.root.traverse(m=>{
 if(!m.isSkinnedMesh||!m.geometry.index)return
 const role=roleMap[m.material.name]??-1;if(role<0)return
 const p=new Float32Array(m.geometry.attributes.position.count*3),n=new Float32Array(p.length)
 for(let i=0;i<p.length/3;i++){
  m.getVertexPosition(i,v);m.localToWorld(v);v.toArray(p,i*3);bounds.expandByPoint(v)
  // Keep the original smooth shading through reduction; transform a local
  // vertex-normal offset through the same bone blend, cancel translation.
  a.fromBufferAttribute(m.geometry.attributes.position,i);normal.fromBufferAttribute(m.geometry.attributes.normal,i).normalize();b.copy(a).addScaledVector(normal,.02)
  m.applyBoneTransform(i,a);m.applyBoneTransform(i,b);m.localToWorld(a);m.localToWorld(b);b.sub(a).normalize().toArray(n,i*3)
 }
 const source=Uint32Array.from(m.geometry.index.array),target=Math.max(12,Math.floor(source.length*ratio[role]/3)*3)
 const [indices]=MeshoptSimplifier.simplify(source,p,3,target,.065,[])
 parts.push({role,p,n,indices,uv:m.geometry.attributes.uv,map:m.material.map})
 console.log(m.material.name,source.length/3,'→',indices.length/3)
})
const scale=1.76/(bounds.max.y-bounds.min.y),cx=(bounds.min.x+bounds.max.x)/2,cz=(bounds.min.z+bounds.max.z)/2
// Decode the original local CC0 eye texture only for vertex-color baking.
// No texture pixels or runtime decoder are shipped with the staff mesh.
const eyePixels=execFileSync('python',['-c',`import sys,json,struct,io
from PIL import Image
b=open(sys.argv[1],'rb').read();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);source=next(a for a in d['images'] if a.get('name')=='Natural dark brown iris');v=d['bufferViews'][source['bufferView']];start=28+n+v.get('byteOffset',0);im=Image.open(io.BytesIO(b[start:start+v['byteLength']])).convert('RGB').resize((256,256));sys.stdout.buffer.write(im.tobytes())`,fileURLToPath(src)],{maxBuffer:256*256*3+100})
const positions=[],normals=[],roles=[],indices=[],eyeColors=[],uv=new THREE.Vector2()
for(const part of parts){const remap=new Map();for(const old of part.indices){let id=remap.get(old);if(id===undefined){id=positions.length/3;remap.set(old,id);positions.push((part.p[old*3]-cx)*scale,(part.p[old*3+1]-bounds.min.y)*scale,(part.p[old*3+2]-cz)*scale);normals.push(...part.n.subarray(old*3,old*3+3));roles.push(part.role)
 if(part.role===8){uv.fromBufferAttribute(part.uv,old);part.map.updateMatrix();part.map.transformUv(uv);const off=(Math.max(0,Math.min(255,Math.round(uv.y*255)))*256+Math.max(0,Math.min(255,Math.round(uv.x*255))))*3;eyeColors.push([id,eyePixels[off]*65536+eyePixels[off+1]*256+eyePixels[off+2]])}
 }indices.push(id)}}
const round=v=>Math.round(v*1e5)/1e5
const asset={positions:positions.map(round),normals:normals.map(round),roles,indices,eyeColors}
fs.writeFileSync(new URL('../../src/three-world/assets/counter-staff.json',import.meta.url),JSON.stringify(asset))
console.log('Static staff:',positions.length/3,'vertices',indices.length/3,'triangles; source bounds',bounds.min.toArray(),bounds.max.toArray())
player.release()
