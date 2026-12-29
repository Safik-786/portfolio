import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
for(const species of ['deer','stag']){
 const bytes=fs.readFileSync(new URL('../src/three-world/assets/nandankanan-'+species+'.glb',import.meta.url)),g=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
 let tris=0,skins=0;g.scene.traverse(o=>{if(o.isMesh)tris+=o.geometry.index?.count/3||o.geometry.attributes.position.count/3;if(o.isSkinnedMesh)skins++})
 assert(tris>500&&tris<5000&&skins>0&&bytes.length<550000)
 const mix=new THREE.AnimationMixer(g.scene)
 for(const name of ['Idle','Eating','Walk']){const clip=g.animations.find(c=>c.name===name);assert(clip&&clip.duration>.1);mix.stopAllAction();mix.clipAction(clip).play();for(let f=0;f<60;f++)mix.update(1/60);assert(new THREE.Box3().setFromObject(g.scene).getSize(new THREE.Vector3()).toArray().every(Number.isFinite))}
 console.log(species,tris,'triangles; compressed skinned GLB, idle/eating/walk PASS')
}
