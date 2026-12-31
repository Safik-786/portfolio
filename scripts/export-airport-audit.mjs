/** Exact scene asset export for offline visual inspection. Optional canvas
 * dependency is external audit tooling, not a runtime game dependency.
 * Set AUDIT_CANVAS_MODULE to the installed @napi-rs/canvas module path. */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { makeAirport } from '../src/three-world/airportGeometry.js'
import {makeBbiGameAirfield,makeFlightTerrain} from '../src/three-world/regional/regionalFlightScenery.js'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_GAME_AIRFIELD} from '../src/three-world/regional/regionalFlight.js'
import {PURI_MAP_OFFSET,puriToOdisha} from '../src/three-world/odishaMapCoordinates.js'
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

const parent=new THREE.Group(),bbs=process.argv[3]==='bbs'
let offset,views
if(!bbs){
 const airport=makeAirport(parent,{})
 airport.updateCampusVisibility({x:-1700,z:-1500,y:160},1500);airport.update(0)
 const terrain=makeFlightTerrain(parent),at=puriToOdisha({x:-1700,z:-1500,y:300});for(let i=0;i<26;i++)terrain.update(at,PURI_MAP_OFFSET,{airborne:true})
 offset=new THREE.Matrix4().makeTranslation(796,-2.25,575)
 views={ 'airport-top':{eye:[-875,1025,3800],target:[-875,1025,0],scale:4100},'terminal-eye':{eye:[41,-43,2],target:[1,2,9]},'terminal-aerial':{eye:[86,-95,72],target:[0,0,7],scale:174},'apron-runway':{eye:[-80,-12,4],target:[-54,104,1.5]},'terminal-floor':{eye:[12,-8,1.6],target:[4,-5,.2]},'paving-close':{eye:[-27,29,1.7],target:[-30,32,-.12]} }
}else{
 const a=BBI_GAME_AIRFIELD,origin={x:a.home.x,z:a.home.z},field=makeBbiGameAirfield(parent),publicScene=makeBbiAirportScene(parent)
 field.setOrigin(origin);publicScene.setOrigin(origin);if(process.argv[4]==='air')publicScene.setAerialView(true)
 const terrain=makeFlightTerrain(parent),at={x:-4470,z:-13250,y:300}
 for(let i=0;i<26;i++)terrain.update(at,origin,{airborne:true})
 offset=new THREE.Matrix4()
 const lobby=BBI_PUBLIC_LOBBIES[0],pt=(x,z,y)=>{const p=lobby.world(x,z);return [p.x-origin.x,-(p.z-origin.z),y]},p=(x,y,z)=>[x-origin.x,-(z-origin.z),y]
 views={'airport-top':{eye:p(-4465,3000,-13280),target:p(-4465,0,-13280),scale:4000},'terminal-eye':{eye:pt(12,-30,3),target:pt(0,1,10)},'terminal-wide':{eye:pt(38,-70,5),target:pt(-55,0,12),lens:24},'terminal-floor':{eye:pt(0,12,1.8),target:pt(0,lobby.depth*.69,10),lens:20},'apron-runway':{eye:p(-3830,6,-12587),target:p(-3790,3,-12540)}}
}
parent.updateMatrixWorld(true)
const scene=new THREE.Scene(),matrix=new THREE.Matrix4()
const effectiveVisible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
const colors=new Map()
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
   const m=new THREE.Mesh(o.geometry,material);m.name=o.name+' '+i;m.applyMatrix4(offset.clone().multiply(o.matrixWorld).multiply(matrix));scene.add(m);count++
  }
 }else{
  const m=new THREE.Mesh(o.geometry,auditMaterial(o.material));m.name=o.name;m.applyMatrix4(offset.clone().multiply(o.matrixWorld));scene.add(m);count++
 }
})
const result=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,maxTextureSize:1024,trs:false})
fs.writeFileSync(path.join(out,'airport-scene.glb'),Buffer.from(result));fs.writeFileSync(path.join(out,'views.json'),JSON.stringify(views,null,2));console.log('Airport actual runtime meshes exported:',count,'airport:',bbs?'BBS':'Puri')
