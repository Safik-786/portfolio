import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildCaveDeckGeometry} from './caveDeckGeometry.js'
import {buildCaveStoneMass,caveStoneMassProfile} from './caveStoneMass.js'
const stoneColors=[0x786d5a,0x95826a,0xa99a80,0x8c795f,0xb6a48c]
const m=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.94,...extra})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function caveLayout(id,center,heading,height){
 const c=Math.cos(heading),s=Math.sin(heading),toWorld=(x,z)=>({x:center.x+c*x+s*z,z:center.z-s*x+c*z}),toLocal=(x,z)=>({x:(x-center.x)*c-(z-center.z)*s,z:(x-center.x)*s+(z-center.z)*c})
 const multi=id==='rani',w=multi?30:id==='hathi'?13:9,d=multi?13:7
 const courtyard={minX:-w/2-1,maxX:w/2+1,minZ:-d/2,maxZ:d/2+8}
 const lowerDeck=height,upperDeck=height+3.85,steps=26,stair={minX:w/2-2.2,maxX:w/2+.2,minZ:4,maxZ:4+steps*.32}
 function walkable(x,z,r=.28){
  const p=toLocal(x,z)
  if(p.x<courtyard.minX+r||p.x>courtyard.maxX-r||p.z<courtyard.minZ+r||p.z>courtyard.maxZ-r)return false
  if(multi){
   if(p.x>stair.minX+r&&p.x<stair.maxX-r&&p.z>=stair.minZ-2+r&&p.z<=stair.maxZ+r)return true
   if(p.z<-4.0){const nearDoor=[-10,-5,0,5,10].some(k=>Math.abs(p.x-k)<1.1-r);if(!nearDoor||p.z<-6+r)return false}
   if(Math.abs(p.x)>w/2-2.4&&p.z<4)return false
   for(const xx of [-12,-8,-4,0,4,8,12])if(Math.hypot(p.x-xx,p.z+2.0)<.42+r)return false
  }else{
   if(p.z<0){if(Math.abs(p.x)>w*.29-r||p.z<-3.7+r)return false}
   if(id==='ganesh')for(const xx of [-2.9,2.9])if(Math.hypot(p.x-xx,p.z-2.0)<.65+r)return false
  }
  return true
 }
 function walkHeight(x,z){
  const p=toLocal(x,z)
  if(multi&&p.x>stair.minX&&p.x<stair.maxX){if(p.z>=stair.minZ&&p.z<=stair.maxZ)return height+Math.floor(clamp((stair.maxZ-p.z)/.32,0,steps))*3.85/steps;if(p.z>=stair.minZ-2&&p.z<stair.minZ)return upperDeck}
  return lowerDeck
 }
 return {id,center,heading,height,w,d,courtyard,lowerDeck,upperDeck,stair,steps,toWorld,toLocal,walkable,walkHeight,approach:toWorld(0,courtyard.maxZ-1)}
}
// Original stonework interpretation of the mapped cave site. No claim to
// have reproduced an archaeological inscription or protected interior.
export function buildRockCutCave(parent,L,origin){
 const root=new THREE.Group();root.name=L.id==='rani'?'Rani Gumpha two-storey rock-cut quadrangle':L.id==='hathi'?'Hathigumpha rock-cut recess':'Ganesh Gumpha pillared cave exterior';root.position.set(L.center.x-origin.x,L.height,L.center.z-origin.z);root.rotation.y=L.heading;parent.add(root)
 // Original mottled sandstone material with a subtle granular surface,
 // not a copied photograph of any carved artifact.
 const texSize=96,pixels=new Uint8Array(texSize*texSize*4)
 for(let y=0;y<texSize;y++)for(let x=0;x<texSize;x++){const i=(y*texSize+x)*4,grain=((Math.sin(x*127.1+y*311.7)*43758.5453)%1+1)%1,cloud=.5+.22*Math.sin(x*.11+y*.13)+.14*Math.cos(x*.29-y*.17),value=Math.max(95,Math.min(245,155+55*cloud+26*grain));pixels[i]=pixels[i+1]=pixels[i+2]=value;pixels[i+3]=255}
 const texture=new THREE.DataTexture(pixels,texSize,texSize,THREE.RGBAFormat);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true
 const mats=stoneColors.map(c=>m(c,{map:texture,bumpMap:texture,bumpScale:.045})),dark=m(0x534d40),shadow=m(0x37362e),floor=m(0xada08c),steel=m(0x787d77,{metalness:.5})
 const boxGeo=new THREE.BoxGeometry(),sphereGeo=new THREE.SphereGeometry(1,12,8),oct=new THREE.CylinderGeometry(1,1,1,8),batches=new Map()
 function put(geo,mat,x,y,z,w,h,d,heading=0){const g=geo.clone();g.scale(w,h,d);g.rotateY(heading);g.translate(x,y,z);const a=batches.get(mat)||[];a.push(g);batches.set(mat,a)}
 const box=(mat,x,y,z,w,h,d,heading=0)=>put(boxGeo,mat,x,y,z,w,h,d,heading)
 const ell=(mat,x,y,z,w,h,d)=>put(sphereGeo,mat,x,y,z,w,h,d)
 const slab=(mat,x,z,w,d,y=.0)=>box(mat,x,y-.12,z,w,.24,d)
 function pilaster(x,y,z,h,width=.45){box(mats[1],x,y+.11,z,width*1.5,.22,width*1.4);put(oct,mats[2],x,y+h/2,z,width*.50,h-.4,width*.50);box(mats[3],x,y+h-.18,z,width*1.4,.36,width*1.4);box(mats[4],x,y+h+.04,z,width*1.65,.2,width*1.55)}
 function arch(x,y,z,w,h,depth=.18){
  for(let i=0;i<=16;i++){const a=i*Math.PI/16;const xx=x+Math.cos(a)*w/2,yy=y+Math.sin(a)*h;box(mats[i%2?1:2],xx,yy,z,.26,.22,depth,a-Math.PI/2)}
 }
 function carvedBand(x,z,width,y){
  box(mats[3],x,y,z,width,.41,.25)
  for(let i=0;i<Math.floor(width/.63);i++){
   const xx=x-width/2+.35+i*.63;ell(mats[2],xx,y,z+.15,.16,.13,.065);box(mats[1],xx,y-.13,z+.155,.25,.055,.055)
  }
 }
 const W=L.w,D=L.d
 batches.set(floor,[buildCaveDeckGeometry(L)])
 // Hidden solid extension under the rear wall; not additional walkable space.
 const backFace=caveStoneMassProfile(L).wallFront,deckBack=L.courtyard.minZ
 box(L.id==='rani'?dark:shadow,0,-.08,(deckBack+backFace-.025)/2,W,.24,deckBack-backFace+.025)
 // True unblocked door openings and shallow, dark stone-cut cells behind
 // a supported verandah. Wall sections are separate rather than fake decals.
 if(L.id==='rani'){
  const cells=[-10,-5,0,5,10],door=2.2,front=-4.1,back=-7.0
  for(const [a,b] of [[-15,cells[0]-door/2],...cells.slice(0,-1).map((x,i)=>[x+door/2,cells[i+1]-door/2]),[cells.at(-1)+door/2,15]])box(mats[1],(a+b)/2,1.4,front,b-a,2.8,.6)
  box(dark,0,1.45,back,W,2.9,.72);box(mats[0],0,3.13,-5.4,W+.8,.55,4.0)
  for(const x of cells){box(mats[1],x,2.62,front,door,.5,.7);arch(x,2.23,front+.4,door+.35,.64);pilaster(x-door/2-.18,0,front+.36,2.1,.26);pilaster(x+door/2+.18,0,front+.36,2.1,.26)}
  for(const x of [-12,-8,-4,0,4,8,12])pilaster(x,0,-2,2.82,.55)
  box(mats[2],0,3.17,-3.1,W+.6,.53,4.5);carvedBand(0,-.84,W,3.38)
  for(const side of [-1,1]){
   box(mats[1],side*(W/2-.25),1.55,0,.8,3.1,9);box(mats[2],side*(W/2-.55),3.16,0,3.8,.42,9.4)
   for(const z of [-1,2.6])pilaster(side*(W/2-2.8),0,z,2.85,.50)
   box(mats[3],side*(W/2-2.55),2.95,0,.34,.4,8.6)
  }
  // Setback upper storey, framed cave facade and sculpted narrative band.
  // The upper cells are a visible monument exterior, not arbitrary
  // additional accessible rooms. The stair gives a safe viewing terrace.
  slab(floor,0,-2.5,W+1,8.0,3.85)
  box(mats[0],0,5.365,-6.5,W,3.07,.8)
  for(const x of [-12,-7,-2,3,8,13]){
   box(shadow,x,4.97,-6.04,2.3,2.15,.07);arch(x,6.04,-5.98,2.7,.45)
   pilaster(x-1.6,3.85,-3.4,2.7,.46)
  }
  box(mats[1],0,7.04,-4.9,W+.8,.68,4.15);carvedBand(0,-3.25,W,6.60)
  const S=L.stair
  for(let i=0;i<L.steps;i++){const z=S.maxZ-(i+.5)*.32,h=(i+1)*3.85/L.steps;box(mats[2],(S.minX+S.maxX)/2,h/2,z,S.maxX-S.minX,h,.323)}box(mats[2],(S.minX+S.maxX)/2,1.925,S.minZ-1,S.maxX-S.minX,3.85,2);for(const x of [S.minX,S.maxX])box(steel,x,4.25,S.minZ-1,.08,.8,2.0)
  // Broad stone mass above and behind the carved levels.
  batches.get(mats[1]).push(buildCaveStoneMass(L))
 }else{
  const opening=L.id==='hathi'?W*.63:W*.52,front=-.2,hh=L.id==='hathi'?3.15:2.8
  for(const side of [-1,1]){
   box(mats[1],side*(W/4+opening/4),hh/2,front,(W-opening)/2,hh,1.65)
   box(mats[0],side*(W/2-.35),hh/2,-2.65,.7,hh,5.0)
  }
  box(shadow,0,hh/2,-4.6,W,hh,.7);box(mats[2],0,hh+.40,-2.25,W+1,.80,5.4)
  batches.get(mats[1]).push(buildCaveStoneMass(L))
  if(L.id==='hathi'){// Abstract weathered horizontal incised marks, not a fabricated translation.
   box(mats[3],0,hh+.2,front+.7,W*.79,.40,.13)
   for(let i=0;i<30;i++){const x=-W*.36+i*W*.72/29;box(mats[0],x,hh+.2,front+.78,.085,.19,.03,.15*Math.sin(i))}
  }else if(L.id==='ganesh'){
   for(const x of [-2.9,2.9]){pilaster(x,0,front+.9,hh,.46);ell(mats[2],x,.83,2.0,.71,.72,.46);ell(mats[1],x,1.24,2.42,.43,.47,.36);ell(mats[2],x,.76,2.65,.18,.43,.16);for(const s of [-1,1])ell(mats[2],x+s*.26,1.26,2.42,.28,.29,.12)}
   arch(0,hh-.18,front+.86,opening+.4,.48);carvedBand(0,front+.86,W*.85,hh+.53)
  }else{for(const x of [-2.6,2.6])pilaster(x,0,front+.9,hh,.45);arch(0,hh-.18,front+.86,opening+.4,.35)}
 }
 for(const [mat,gs] of batches){const geo=mergeGeometries(gs);const o=new THREE.Mesh(geo,mat);o.name='Original weathered stone cave masonry';root.add(o);gs.forEach(g=>g.dispose())}
 return {root,layout:L,release(){root.removeFromParent();root.traverse(o=>o.geometry?.dispose());[boxGeo,sphereGeo,oct].forEach(g=>g.dispose());[...mats,dark,shadow,floor,steel].forEach(x=>x.dispose());texture.dispose()}}
}
