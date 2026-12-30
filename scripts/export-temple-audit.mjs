/** Exact scene asset export for offline visual inspection. Optional canvas
 * dependency is external audit tooling, not a runtime game dependency.
 * Set AUDIT_CANVAS_MODULE to the installed @napi-rs/canvas module path. */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
const req=createRequire(import.meta.url),canvas=req(process.env.AUDIT_CANVAS_MODULE||'@napi-rs/canvas')
globalThis.HTMLCanvasElement=canvas.Canvas
globalThis.ImageData=canvas.ImageData
globalThis.document={createElement:()=>{const c=canvas.createCanvas(1,1);c.data=undefined;c.toBlob=(done,mime)=>done(new Blob([c.toBuffer(mime==='image/jpeg'?'image/jpeg':'image/png')],{type:mime||'image/png'}));return c}}
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(r=>{this.result=r;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(r=>{this.result='data:'+b.type+';base64,'+Buffer.from(r).toString('base64');this.onloadend?.()})}}
const out=process.argv[2]||'evidence/airport-render';fs.mkdirSync(out,{recursive:true})
const textureCache=new Map(),materials=new Map()
function auditMaterial(material){
 if(Array.isArray(material))return material.map(auditMaterial)
 if(materials.has(material))return materials.get(material)
 const m=material.clone()
 for(const key of Object.keys(m)){
  const t=m[key];if(!t?.isDataTexture)continue
  if(!textureCache.has(t)){
   const c=canvas.createCanvas(t.image.width,t.image.height);c.data=undefined
   c.getContext('2d').putImageData(new canvas.ImageData(new Uint8ClampedArray(t.image.data),t.image.width,t.image.height),0,0)
   const converted=new THREE.CanvasTexture(c);converted.copy(t);converted.source=new THREE.TextureSource(c);converted.needsUpdate=true
   textureCache.set(t,converted)
  }
  m[key]=textureCache.get(t)
 }
 if(m.roughnessMap&&m.roughnessMap===m.aoMap&&m.metalness===0)m.metalnessMap=m.roughnessMap
 materials.set(material,m);return m
}

const parent=new THREE.Group(),model=makeDistrictGeometry(parent,METRO_STATIONS.filter(s=>s.id==='heritage')),site=model.districts[0]
parent.updateMatrixWorld(true)
const scene=new THREE.Scene(),matrix=new THREE.Matrix4(),offset=new THREE.Matrix4().makeTranslation(-site.x,-site.y,-site.z)
const effectiveVisible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
const colors=new Map()
function bakeMetric(o,matrix){const key=o.material?.customProgramCacheKey?.()??'';if(!key.startsWith('templeMetricUV:'))return o.geometry;const [,u,v]=key.split(':').map(Number),g=o.geometry.clone(),uv=g.attributes.uv,n=g.attributes.normal,scale=new THREE.Vector3().setFromMatrixScale(matrix);for(let i=0;i<uv.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i));const sx=x>.8?scale.z:scale.x,sy=x>.8?scale.y:y>.8?scale.z:scale.y;uv.setXY(i,uv.getX(i)*Math.max(.08,sx/u)+.17,uv.getY(i)*Math.max(.08,sy/v)+.11)}return g}

let count=0
parent.traverse(o=>{
 if(!o.isMesh||!effectiveVisible(o))return
 if(o.isInstancedMesh){
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix)
   let material=auditMaterial(o.material)
   if(o.instanceColor&&!Array.isArray(material)){
    const c=new THREE.Color();o.getColorAt(i,c)
    const key=material.uuid+':'+[c.r,c.g,c.b].map(a=>Math.round(a*40)).join(',')
    if(!colors.has(key)){const shaded=material.clone();shaded.color.multiply(c);colors.set(key,shaded)}
    material=colors.get(key)
   }
   const m=new THREE.Mesh(bakeMetric(o,matrix),material);m.name=o.name+' '+i;m.applyMatrix4(offset.clone().multiply(o.matrixWorld).multiply(matrix));scene.add(m);count++
  }
 }else{
  const m=new THREE.Mesh(o.geometry,auditMaterial(o.material));m.name=o.name;m.applyMatrix4(offset.clone().multiply(o.matrixWorld));scene.add(m);count++
 }
})
const result=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,maxTextureSize:1024,trs:false})
fs.writeFileSync(path.join(out,'temple-scene.glb'),Buffer.from(result));console.log('Temple actual architecture meshes exported:',count,'site origin',site,'vegetation uses actual configured fallback only; glTF audit omits bump shader, material metric UV baked')
