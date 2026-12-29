import {highwayElevation,FLYOVER_JUNCTIONS,SERVICE_HALF,serviceOffset,SERVICE_OFFSET} from './highwayFlyovers.js'
import {medianOpenings} from './medianLayout.js'
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {HIGHWAY_LENGTH,HIGHWAY_CROSS_SECTION,highwayAt,highwayTileRange,floatingOrigin,desiredHighwayTiles} from './regionalRoute.js'

const section=HIGHWAY_CROSS_SECTION
const seed=(n)=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
const material=(color,roughness=.95)=>new THREE.MeshStandardMaterial({color,roughness})
export function createRegionalMaterials(){
 return {road:material(0x41444a),shoulder:material(0x55565a),white:material(0xf5f2df),median:material(0x769957),curb:material(0xb9b5a7),grass:material(0x809b58),fieldA:material(0x9bad5d),fieldB:material(0x6e9651),fieldC:material(0xbabc76),soil:material(0x9e8962),concrete:material(0x9ea4a5),metal:material(0x7e8991,.58),lamp:material(0xe6e7d8),curbDark:material(0x333a3c),trunk:material(0x7b5d41),leaf:material(0x4f7c45),flower:material(0xe6b35f)}
}
const trackPoint=(distance,offset,y,origin,raised)=>{const p=highwayAt(distance,typeof offset==='function'?offset(distance):offset);return [p.x-origin.x,y+(raised?highwayElevation(distance):0),p.z-origin.z]}
function stripeGeometry(ranges,left,right,y,origin,step=10,raised=false){
 const vertices=[],indices=[],uv=[]
 for(const [start,end] of ranges){
  const n=Math.max(1,Math.ceil((end-start)/step)),base=vertices.length/3
  for(let i=0;i<=n;i++){const d=start+(end-start)*i/n
   vertices.push(...trackPoint(d,left,y,origin,raised),...trackPoint(d,right,y,origin,raised));uv.push(0,d/16,1,d/16)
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
 function strip(l,r,y,mat,ranges=[[start,end]],step=6,raised=false){
  const g=stripeGeometry(ranges,l,r,y,origin,step,raised)
  if(!batches.has(mat))batches.set(mat,[])
  batches.get(mat).push(g)
 }
 const edge=section.medianHalf+section.laneWidth*section.lanesPerSide
 // Six lanes, narrow median and modest shoulders; true metres, not scaled up.
 for(const side of [-1,1]){
  const bounds=(a,b)=>side<0?[-b,-a]:[a,b],draw=(a,b,y,name,ranges,step,raised=false)=>strip(...bounds(a,b),y,name,ranges,step,raised)
  draw(section.medianHalf,edge,.045,'road',undefined,4,true);draw(edge,section.halfWidth,.035,'shoulder',undefined,4,true)
  if(planted.length)draw(section.medianHalf+.04,section.medianHalf+.16,.062,'white',planted,4,true)
  draw(edge-.15,edge-.025,.062,'white',undefined,4,true)
  for(let lane=1;lane<section.lanesPerSide;lane++){const offset=section.medianHalf+lane*section.laneWidth;draw(offset-.065,offset+.065,.062,'white',dashed(start,end),4,true)}
  draw(section.halfWidth,section.halfWidth+2.4,.025,'shoulder')
  draw(section.halfWidth+2.4,section.halfWidth+5,-.02,'soil')
  draw(section.halfWidth+5,38,-.09,'grass')
  // Side-field strips with deterministic alternating rice fields, not imported
  // imagery. Terrain is intentionally flat until elevation data is added.
  for(let off=38;off<230;off+=32){
   const rangesBy={fieldA:[],fieldB:[],fieldC:[]}
   for(let d=start;d<end;d+=64){const k=Math.floor(d/64)+off*193+side*17,n=seed(k),mat=n<.33?'fieldA':n<.66?'fieldB':'fieldC';rangesBy[mat].push([d,Math.min(end,d+64)])}
   for(const [name,ranges] of Object.entries(rangesBy))if(ranges.length)draw(off+.45,Math.min(off+31.5,230),-.11,name,ranges,20)
   draw(off,off+.42,-.075,'soil',undefined,20)
   for(let row=off+3;row<off+30;row+=4)draw(row,row+.32,-.097,'grass',undefined,20)
  }
 }
 if(planted.length){const m=section.medianHalf;strip(-m,m,.08,'median',planted,4,true);strip(-m,-m+.15,.10,'curb',planted,4,true);strip(m-.15,m,.10,'curb',planted,4,true);const bands=planted.flatMap(([a,b])=>dashed(a,b,3,1.5));strip(-m,-m+.15,.104,'curbDark',bands,3,true);strip(m-.15,m,.104,'curbDark',bands,3,true)}
 if(crossovers.length)strip(-section.medianHalf,section.medianHalf,.046,'road',crossovers,4,true)
 // Actual deck slab, ground-level service lanes and the crossing below it.
 const boxes=[]
 function bar(a,b,h,w,mat,name){const dx=b.x-a.x,dz=b.z-a.z,dy=(b.y??0)-(a.y??0),length=Math.hypot(dx,dz,dy);if(length<.001)return
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,length),materials[mat]);o.name=name;o.position.set((a.x+b.x)/2-origin.x,(a.y+b.y)/2,(a.z+b.z)/2-origin.z);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(dx,dy,dz).normalize());root.add(o);boxes.push(o)}
 for(const f of FLYOVER_JUNCTIONS){
  const lo=Math.max(start,f.start),hi=Math.min(end,f.end)
  if(hi>lo){
   // One continuous surface with solid side parapets and supported deck.
   for(let d=lo;d<hi;d+=12){const e=Math.min(d+12,hi),a=highwayAt(d),b=highwayAt(e);a.y=highwayElevation(d)-.30;b.y=highwayElevation(e)-.30;bar(a,b,.68,section.halfWidth*2,'concrete','Flyover solid concrete deck')
    for(const side of [-1,1]){const q=highwayAt(d,side*(section.halfWidth-.17)),r=highwayAt(e,side*(section.halfWidth-.17));q.y=highwayElevation(d)+.48;r.y=highwayElevation(e)+.48;bar(q,r,.87,.28,'concrete','Flyover connected parapet')}
   }
   for(let d=f.start+28;d<f.end-15;d+=28)if(d>=start&&d<end&&Math.abs(d-f.center)>12){
    const p=highwayAt(d),h=highwayElevation(d)-.42;if(h>.6)bar({...p,y:0},{...p,y:h},2.0,2.1,'concrete','Flyover structural pier')
   }
  }
  const a=Math.max(start,f.serviceStart),b=Math.min(end,f.serviceEnd)
  if(b>a)for(const side of [-1,1]){
   strip(d=>serviceOffset(f,d,side)-SERVICE_HALF,d=>serviceOffset(f,d,side)+SERVICE_HALF,.055,'road',[[a,b]],3)
   for(const q of [-1,1])strip(d=>serviceOffset(f,d,side)+q*(SERVICE_HALF-.10)-.045,d=>serviceOffset(f,d,side)+q*(SERVICE_HALF-.10)+.045,.071,'white',[[a,b]],3)
  }
  if(f.center>=start&&f.center<end){const a=highwayAt(f.center,-SERVICE_OFFSET),b=highwayAt(f.center,SERVICE_OFFSET);a.y=b.y=.026;bar(a,b,.056,SERVICE_HALF*2,'road','Local crossroad underneath flyover')}
 }
 // Batched double-arm lighting, anchored along the median rather than in lanes.
 for(const [a,b] of planted)for(let d=Math.ceil((a+2)/38)*38;d<b-2;d+=38){
  const p=highwayAt(d),y=highwayElevation(d);bar({...p,y},{...p,y:y+7.7},.14,.14,'metal','Twin-arm highway light pole')
  for(const side of [-1,1]){const q=highwayAt(d,side*2.4);bar({...p,y:y+7.45},{...q,y:y+8.0},.10,.10,'metal','Twin-arm light bracket');bar({...q,y:y+8.0},{...q,y:y+8.12},.50,.32,'lamp','LED luminaire')}
 }
 // Merge repeating structural meshes by material so even a bridge tile
 // remains a small number of draw calls.
 const structural=new Map()
 for(const o of boxes){o.updateMatrix();const g=o.geometry.clone();g.applyMatrix4(o.matrix);const list=structural.get(o.material)??[];list.push(g);structural.set(o.material,list);o.geometry.dispose();o.removeFromParent()}
 for(const [m,parts] of structural){const out=new THREE.Mesh(mergeGeometries(parts),m);out.name=m===materials.concrete?'Supported NH316 flyover and parapets':m===materials.road?'Local crossroad underneath flyover':'Batched twin-arm highway lighting';root.add(out);parts.forEach(g=>g.dispose())}
 for(const [name,geos] of batches){const merged=mergeGeometries(geos);const m=new THREE.Mesh(merged,materials[name]);m.name=name;m.receiveShadow=true;root.add(m);geos.forEach(g=>g.dispose())}
 // Lightweight, repeated roadside greenery on the verges, away from lanes.
 const shrubs=[]
 for(const [a,b] of planted)for(let d=a+3;d<b-3;d+=4.5)shrubs.push(highwayAt(d))
 const trees=[]
 for(let d=start+16;d<end;d+=27)for(const side of [-1,1])if(seed(Math.floor(d)*17+side)>.25){
  const off=side*(25+seed(Math.floor(d)*29+side)*12),p=highwayAt(d,off),s=.75+seed(Math.floor(d)*97)*.6
  trees.push({x:p.x-origin.x,z:p.z-origin.z,s})
 }
 if(trees.length||shrubs.length){
  const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.11,.19,3.2,6),materials.trunk,trees.length)
  const leaf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),materials.leaf,trees.length+shrubs.length)
  const dummy=new THREE.Object3D()
  trees.forEach((t,i)=>{dummy.position.set(t.x,1.5*t.s,t.z);dummy.scale.set(t.s,t.s,t.s);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix)
   dummy.position.set(t.x,3.6*t.s,t.z);dummy.scale.set(1.55*t.s,1.3*t.s,1.55*t.s);dummy.updateMatrix();leaf.setMatrixAt(i,dummy.matrix)})
  shrubs.forEach((p,i)=>{dummy.position.set(p.x-origin.x,.39+highwayElevation(p.distance),p.z-origin.z);dummy.scale.set(.48,.34,.58);dummy.updateMatrix();leaf.setMatrixAt(trees.length+i,dummy.matrix)});leaf.name='Roadside trees and planted median shrubs';trunk.computeBoundingSphere();leaf.computeBoundingSphere();root.add(trunk,leaf)
 }
 // Roadside advance direction boards, each attached to two solid poles.
 for(const sign of signs){
  const distance=Math.max(0,sign.exit-85)
  if(distance<start||distance>=end)continue
  const p=highwayAt(distance,-17),g=new THREE.Group();g.name='NH316 approach · '+sign.name;g.position.set(p.x-origin.x,0,p.z-origin.z);g.rotation.y=p.heading+Math.PI;root.add(g)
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
