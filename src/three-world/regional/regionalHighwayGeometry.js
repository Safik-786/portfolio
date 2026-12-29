import {medianOpenings} from './medianLayout.js'
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {HIGHWAY_LENGTH,HIGHWAY_CROSS_SECTION,highwayAt,highwayTileRange,floatingOrigin,desiredHighwayTiles} from './regionalRoute.js'

const section=HIGHWAY_CROSS_SECTION
const seed=(n)=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
const material=(color,roughness=.95)=>new THREE.MeshStandardMaterial({color,roughness})
export function createRegionalMaterials(){
 return {road:material(0x41444a),shoulder:material(0x55565a),white:material(0xf5f2df),median:material(0x769957),curb:material(0xb9b5a7),grass:material(0x809b58),fieldA:material(0x9bad5d),fieldB:material(0x6e9651),fieldC:material(0xbabc76),soil:material(0x9e8962),trunk:material(0x7b5d41),leaf:material(0x4f7c45),flower:material(0xe6b35f)}
}
const trackPoint=(distance,offset,y,origin)=>{const p=highwayAt(distance,offset);return [p.x-origin.x,y,p.z-origin.z]}
function stripeGeometry(ranges,left,right,y,origin,step=10){
 const vertices=[],indices=[],uv=[]
 for(const [start,end] of ranges){
  const n=Math.max(1,Math.ceil((end-start)/step)),base=vertices.length/3
  for(let i=0;i<=n;i++){const d=start+(end-start)*i/n
   vertices.push(...trackPoint(d,left,y,origin),...trackPoint(d,right,y,origin));uv.push(0,d/16,1,d/16)
   if(i<n){const k=base+2*i;indices.push(k,k+1,k+2,k+1,k+3,k+2)}
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();return geo
}
const dashed=(start,end,period=9,length=3)=>{
 const result=[];for(let d=Math.floor(start/period)*period;d<end;d+=period){const a=Math.max(start,d),b=Math.min(end,d+length);if(b>a)result.push([a,b])}return result
}
export function makeHighwayTile(index,materials,signs=[]){
 const {start,end}=highwayTileRange(index),origin=highwayAt(start),root=new THREE.Group()
 root.name='NH316 tile '+index;root.userData={index,origin:{x:origin.x,z:origin.z},start,end}
 const batches=new Map(),crossovers=medianOpenings(signs).map(([a,b])=>[Math.max(start,a),Math.min(end,b)]).filter(([a,b])=>b>a)
 const planted=[];let cursor=start;for(const [a,b] of crossovers){if(a>cursor)planted.push([cursor,a]);cursor=Math.max(cursor,b)}if(cursor<end)planted.push([cursor,end])
 function strip(l,r,y,mat,ranges=[[start,end]],step=10){
  const g=stripeGeometry(ranges,l,r,y,origin,step)
  if(!batches.has(mat))batches.set(mat,[])
  batches.get(mat).push(g)
 }
 // Continuous 4-lane carriageways: left-hand traffic, real-sized lane widths.
 for(const side of [-1,1]){
  const bounds=(a,b)=>side<0?[-b,-a]:[a,b],draw=(a,b,y,name,ranges,step)=>strip(...bounds(a,b),y,name,ranges,step)
  draw(section.medianHalf,8.2,.045,'road');draw(8.2,10.2,.035,'shoulder')
  if(planted.length)draw(1.28,1.43,.062,'white',planted);draw(8.04,8.18,.062,'white')
  draw(4.63,4.77,.062,'white',dashed(start,end),6)
  draw(10.2,12,-.02,'soil')
  draw(12,38,-.09,'grass')
  // Side-field strips with deterministic alternating rice fields, not imported
  // imagery. Terrain is intentionally flat until elevation data is added.
  for(let off=38;off<230;off+=32){
   const rangesBy={fieldA:[],fieldB:[],fieldC:[]}
   for(let d=start;d<end;d+=64){const k=Math.floor(d/64)+off*193+side*17,n=seed(k),mat=n<.33?'fieldA':n<.66?'fieldB':'fieldC';rangesBy[mat].push([d,Math.min(end,d+64)])}
   for(const [name,ranges] of Object.entries(rangesBy))if(ranges.length)draw(off,Math.min(off+32,230),-.11,name,ranges,28)
  }
 }
 if(planted.length){strip(-1.2,1.2,.08,'median',planted);strip(-1.25,-1.03,.10,'curb',planted);strip(1.03,1.25,.10,'curb',planted)}
 if(crossovers.length)strip(-1.25,1.25,.046,'road',crossovers)
 for(const [name,geos] of batches){const merged=mergeGeometries(geos);const m=new THREE.Mesh(merged,materials[name]);m.name=name;m.receiveShadow=true;root.add(m);geos.forEach(g=>g.dispose())}
 // Lightweight, repeated roadside greenery on the verges, away from lanes.
 const shrubs=[]
 for(const [a,b] of planted)for(let d=a+3;d<b-3;d+=4.5)shrubs.push(highwayAt(d))
 const trees=[]
 for(let d=start+16;d<end;d+=27)for(const side of [-1,1])if(seed(Math.floor(d)*17+side)>.25){
  const off=side*(16+seed(Math.floor(d)*29+side)*13),p=highwayAt(d,off),s=.75+seed(Math.floor(d)*97)*.6
  trees.push({x:p.x-origin.x,z:p.z-origin.z,s})
 }
 if(trees.length||shrubs.length){
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.19,3.2,6),materials.trunk,trees.length)
  const leaf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),materials.leaf,trees.length+shrubs.length)
  const dummy=new THREE.Object3D()
  trees.forEach((t,i)=>{dummy.position.set(t.x,1.5*t.s,t.z);dummy.scale.set(t.s,t.s,t.s);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix)
   dummy.position.set(t.x,3.6*t.s,t.z);dummy.scale.set(1.55*t.s,1.3*t.s,1.55*t.s);dummy.updateMatrix();leaf.setMatrixAt(i,dummy.matrix)})
  shrubs.forEach((p,i)=>{dummy.position.set(p.x-origin.x,.53,p.z-origin.z);dummy.scale.set(.68,.48,.77);dummy.updateMatrix();leaf.setMatrixAt(trees.length+i,dummy.matrix)});leaf.name='Roadside trees and planted median shrubs';trunk.computeBoundingSphere();leaf.computeBoundingSphere();root.add(trunk,leaf)
 }
 // Roadside advance direction boards, each attached to two solid poles.
 for(const sign of signs){
  const distance=Math.max(0,sign.exit-85)
  if(distance<start||distance>=end)continue
  const p=highwayAt(distance,-13),g=new THREE.Group();g.name='NH316 approach · '+sign.name;g.position.set(p.x-origin.x,0,p.z-origin.z);g.rotation.y=p.heading+Math.PI;root.add(g)
  for(const x of [-1.75,1.75]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.10,.13,3.2,8),materials.curb);pole.position.set(x,1.6,0);g.add(pole)}
  const boardMat=new THREE.MeshStandardMaterial({color:0x174b39,roughness:.75}),board=new THREE.Mesh(new THREE.BoxGeometry(4.4,1.7,.13),boardMat);board.position.set(0,3.45,0);g.add(board);board.userData.ownedMaterial=true
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=1024;c.height=384;const ctx=c.getContext('2d')
   ctx.fillStyle='#174b39';ctx.fillRect(0,0,1024,384);ctx.strokeStyle='#f4f5e4';ctx.lineWidth=12;ctx.strokeRect(12,12,1000,360);ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 65px sans-serif';ctx.fillText(sign.name,512,140,950);ctx.font='44px sans-serif';ctx.fillText('Visitor turnoff · 85 m',512,255,940)
   const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace
   const face=new THREE.Mesh(new THREE.PlaneGeometry(4.25,1.59),new THREE.MeshBasicMaterial({map:tex}));face.position.set(0,3.45,.071);face.userData.ownedMaterial=true;g.add(face)
  }
 }
 return root
}
// Streaming is by distance along the corridor, not a single 61km mesh.
// Rebase on tile boundaries and dispose GPU geometry only after removal.
export function createHighwayStreamer(scene,{behind=2,ahead=4,signs=[]}={}){
 const materials=createRegionalMaterials(),tiles=new Map()
 let origin={x:0,z:0},released=false
 return {get origin(){return origin},get activeTiles(){return [...tiles.keys()].sort((a,b)=>a-b)},
  update(distance,direction=1,worldPosition=null){
   if(released)throw Error('Highway streamer released')
   if(!Number.isFinite(distance))throw TypeError('Invalid highway chainage')
   const d=Math.max(0,Math.min(HIGHWAY_LENGTH,distance)),next=worldPosition?{x:Math.round(worldPosition.x/512)*512,z:Math.round(worldPosition.z/512)*512}:floatingOrigin(d),wanted=new Set(desiredHighwayTiles(d,{behind,ahead,direction}))
   for(const [id,mesh] of tiles)if(!wanted.has(id)){mesh.removeFromParent();mesh.traverse(o=>{o.geometry?.dispose();if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}});tiles.delete(id)}
   for(const id of wanted)if(!tiles.has(id)){const mesh=makeHighwayTile(id,materials,signs);tiles.set(id,mesh);scene.add(mesh)}
   origin=next
   for(const mesh of tiles.values()){const p=mesh.userData.origin;mesh.position.set(p.x-next.x,0,p.z-next.z)}
   return {origin:{...origin},activeTiles:[...wanted]}
  },
  release(){if(released)return;released=true;for(const mesh of tiles.values()){mesh.removeFromParent();mesh.traverse(o=>{o.geometry?.dispose();if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}})}tiles.clear();for(const m of Object.values(materials))m.dispose()}
 }
}
