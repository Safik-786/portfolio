/** Exact scene asset export for offline visual inspection. Optional canvas
 * dependency is external audit tooling, not a runtime game dependency.
 * Set AUDIT_CANVAS_MODULE to the installed @napi-rs/canvas module path. */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { makeMotorcycles, updateMotorcyclePose } from '../src/three-world/motorcycleGeometry.js'
const req=createRequire(import.meta.url),canvas=req(process.env.AUDIT_CANVAS_MODULE||'@napi-rs/canvas')
globalThis.HTMLCanvasElement=canvas.Canvas
globalThis.ImageData=canvas.ImageData
globalThis.document={createElement:()=>{const c=canvas.createCanvas(1,1);c.toBlob=(done,mime)=>done(new Blob([c.toBuffer(mime==='image/jpeg'?'image/jpeg':'image/png')],{type:mime||'image/png'}));return c}}
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:'+b.type+';base64,'+Buffer.from(r).toString('base64');this.onloadend?.()})}}
const out=process.argv[2]||'evidence/bike-render';fs.mkdirSync(out,{recursive:true})
const textureCache=new Map(),materials=new Map()
function auditMaterial(material){
 if(Array.isArray(material))return material.map(auditMaterial)
 if(materials.has(material))return materials.get(material)
 const m=material.clone()
 for(const key of Object.keys(m)){
  const t=m[key];if(!t?.isDataTexture)continue
  if(!textureCache.has(t)){
   const c=canvas.createCanvas(t.image.width,t.image.height)
   c.getContext('2d').putImageData(new canvas.ImageData(new Uint8ClampedArray(t.image.data),t.image.width,t.image.height),0,0)
   const converted=new THREE.CanvasTexture(c);converted.copy(t);converted.source=new THREE.TextureSource(c);converted.needsUpdate=true
   textureCache.set(t,converted)
  }
  m[key]=textureCache.get(t)
 }
 materials.set(material,m);return m
}
const root=new THREE.Group(),bikes=makeMotorcycles(root,[0,1,2].map(()=>({x:0,z:0,heading:0})))
for(const b of bikes){
 updateMotorcyclePose(b,0,0,0,0);if(process.env.AUDIT_BRAKING==='1'){b.speed=20;updateMotorcyclePose(b,0,0,0,0);for(let i=0;i<45;i++){b.speed-=.11;b.braking=true;updateMotorcyclePose(b,0,0,0,1/60)}}root.updateMatrixWorld(true)
 const scene=new THREE.Scene(),matrix=new THREE.Matrix4()
 b.rig.traverse(o=>{
  if(!o.isMesh||!o.visible)return
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);const m=new THREE.Mesh(o.geometry,auditMaterial(o.material));m.name=o.name+' '+i;m.applyMatrix4(o.matrixWorld.clone().multiply(matrix));scene.add(m)}
  }else{const m=new THREE.Mesh(o.geometry,auditMaterial(o.material));m.name=o.name;m.applyMatrix4(o.matrixWorld);scene.add(m)}
 })
 const result=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,maxTextureSize:512,trs:false})
 fs.writeFileSync(path.join(out,b.bikeStyle+'.glb'),Buffer.from(result));console.log(b.label,'exact runtime meshes exported for offline render',scene.children.length)
}
