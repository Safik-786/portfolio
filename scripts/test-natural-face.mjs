import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeNaturalFace} from '../src/three-world/naturalFace.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const skin=model.scene.getObjectsByProperty('isSkinnedMesh',true).find(o=>o.material.name==='Skin')
const i=skin.morphTargetDictionary.eyeBlinkLeft,j=skin.morphTargetDictionary.eyeBlinkRight
assert(i!==undefined&&j!==undefined)
for(const fps of [30,60]){
 const face=makeNaturalFace(model.scene);assert(face)
 const baseL=skin.morphTargetInfluences[i],baseR=skin.morphTargetInfluences[j],threshold=baseL+.06
 let starts=0,prior=baseL,max=0;const frames=[]
 for(let f=0;f<fps*16;f++){face.apply(1/fps);const v=skin.morphTargetInfluences[i];if(v>threshold&&prior<=threshold)starts++;max=Math.max(max,v);frames.push(v);prior=v}
 assert(starts>=3&&starts<=5,'irregular realistic blink count')
 assert(max>.94&&frames.filter(v=>v>threshold).length/fps<1.2,'short fully closing blinks, not constant eye motion')
 face.apply(1/fps,true);assert.equal(skin.morphTargetInfluences[i],baseL);assert.equal(skin.morphTargetInfluences[j],baseR)
 face.restore()
}
console.log('PASS actual GLB face shapes, natural timed blink at 30/60 fps, reduced motion restores the base morphs')
