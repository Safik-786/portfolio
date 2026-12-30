/** Export one actual runtime-skinned idle frame for a static renderer. This
 * does not modify the game asset, rig, clips, or the original texture data. */
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const [packedPath,decodedPath,outPath]=process.argv.slice(2)
const packed=fs.readFileSync(packedPath),f=fs.readFileSync(decodedPath),n=f.readUInt32LE(12)
const j=JSON.parse(f.subarray(20,20+n)),raw=f.subarray(28+n),buffers=[raw]
let size=raw.length
const add=(array,count,type,bounds)=>{
 const bytes=Buffer.from(array.buffer,array.byteOffset,array.byteLength),v=j.bufferViews.length
 j.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length,target:34962})
 buffers.push(bytes);size+=bytes.length
 const a={bufferView:v,componentType:5126,count,type}
 if(bounds){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<array.length;i++)min[i%3]=Math.min(min[i%3],array[i]),max[i%3]=Math.max(max[i%3],array[i]);Object.assign(a,{min,max})}
 const index=j.accessors.length;j.accessors.push(a);return index
}
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength),'')
const mixer=new THREE.AnimationMixer(gltf.scene);mixer.clipAction(gltf.animations.find(c=>c.name==='Idle')).play();mixer.setTime(.6);gltf.scene.updateMatrixWorld(true)
const a=new THREE.Vector3(),b=new THREE.Vector4(),sum=new THREE.Vector4(),bn=new THREE.Matrix4(),nm=new THREE.Matrix3()
for(const mesh of gltf.scene.getObjectsByProperty('isSkinnedMesh',true)){
 const {meshes,primitives}=gltf.parser.associations.get(mesh),p=j.meshes[meshes].primitives[primitives],g=mesh.geometry,count=g.attributes.position.count
 mesh.skeleton.update();nm.getNormalMatrix(mesh.matrixWorld)
 const poses=new Float32Array(count*3),normals=new Float32Array(count*3),sn=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight
 for(let i=0;i<count;i++){
  mesh.getVertexPosition(i,a).applyMatrix4(mesh.matrixWorld).toArray(poses,i*3)
  sum.set(0,0,0,0)
  for(let k=0;k<4;k++){
   const w=sw.getComponent(i,k);if(w===0)continue
   bn.fromArray(mesh.skeleton.boneMatrices,si.getComponent(i,k)*16)
   b.set(sn.getX(i),sn.getY(i),sn.getZ(i),0).applyMatrix4(mesh.bindMatrix).applyMatrix4(bn).multiplyScalar(w);sum.add(b)
  }
  sum.applyMatrix4(mesh.bindMatrixInverse);a.set(sum.x,sum.y,sum.z).applyMatrix3(nm).normalize().toArray(normals,i*3)
 }
 p.attributes.POSITION=add(poses,count,'VEC3',true);p.attributes.NORMAL=add(normals,count,'VEC3',false)
 delete p.attributes.JOINTS_0;delete p.attributes.WEIGHTS_0;delete p.attributes.TANGENT;delete p.targets
}
delete j.meshes[0].weights;delete j.meshes[0].extras;delete j.skins;delete j.animations;j.nodes=[{mesh:0,name:'Actual runtime idle portrait'}];j.scenes=[{nodes:[0]}];j.scene=0;j.buffers=[{byteLength:size}]
const h=Buffer.from(JSON.stringify(j)),hp=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]),binary=Buffer.concat(buffers),head=Buffer.alloc(20),bh=Buffer.alloc(8);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(20+hp.length+8+binary.length,8);head.writeUInt32LE(hp.length,12);head.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(binary.length,0);bh.writeUInt32LE(0x004e4942,4)
fs.writeFileSync(outPath,Buffer.concat([head,hp,bh,binary]));console.log('Rendered exact skinned Idle frame at 0.6 seconds; static preview only.')
