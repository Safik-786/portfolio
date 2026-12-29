import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createVegetation} from '../vegetation.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const m=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.86,...opts})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function createOldTownUrban(parent,{origin,at,length,stops,pointBlocked,nearRoad}){
 const root=new THREE.Group();root.name='Bhubaneswar Old Town mapped street corridor';parent.add(root)
 const road=m(0x53575b),side=m(0xbbac92),line=m(0xebeadf),field=m(0x9ba68a),wall=m(0xd7d0bb),wall2=m(0xbbab91),wall3=m(0xdddcd0),window=m(0x7a9b9f,{roughness:.4}),roof=m(0x8e7963),brick=m(0xa56b4b),dark=m(0x585849),leaf=m(0x617d50),gold=m(0xe1a543),orange=m(0xd67a39),white=m(0xf0e9dd),steel=m(0xa0a9a8,{metalness:.5,roughness:.45})
 const cube=new THREE.BoxGeometry(),batches=new Map(),geos=new Map(),vegetation=typeof document!=='undefined'?createVegetation():{add(){},release(){}},loader=new GLTFLoader()
 let released=false
 function box(mat,x,y,z,w,h,d,name,angle=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x-origin.x,y,z-origin.z);let a=geos.get(mat);if(!a)geos.set(mat,a=[]);a.push(g)}
 function ribbon(l,r,y,mat,from=0,to=length,step=3){
  if(to<=from)return;const n=Math.ceil((to-from)/step),pos=[],idx=[]
  for(let i=0;i<=n;i++){const d=from+(to-from)*i/n;for(const off of [l,r]){const p=at(d,off);pos.push(p.x-origin.x,y,p.z-origin.z)}if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();let a=batches.get(mat);if(!a)batches.set(mat,a=[]);a.push(g)
 }
 ribbon(-23,23,-.13,field,0,length,8)
 ribbon(-5.7,5.7,.015,side,0,length,2)
 ribbon(-3.8,3.8,.035,road,0,length,2)
 for(let s of [-1,1])ribbon(s*3.4-.04,s*3.4+.04,.047,line,0,length,3)
 for(let d=15;d<length-10;d+=14)ribbon(-.045,.045,.05,line,d,d+4,3)
 // Small street frontage buildings, outside the mapped visitor precincts
 // and carriageway. They are generic urban infill, not surveyed facades.
 const buildings=[]
 for(let d=30;d<length-25;d+=37){
  for(let s of [-1,1]){
   const p=at(d,s*16.5),w=7.4+4.6*Math.abs(Math.sin(d*.2)),dep=6.4+1.1*Math.sin(d*.23),h=6+7*Math.abs(Math.cos(d*.046+s)),angle=p.heading??0
   if(stops.some(q=>distance(p,q.center)<45)||pointBlocked(p.x,p.z,9)||nearRoad(p.x,p.z)<9||buildings.some(q=>distance(p,q)<17))continue
   buildings.push(p)
   const a=[wall,wall2,wall3][Math.floor(Math.abs(Math.sin(d*.37+s))*3)%3]
   box(a,p.x,h/2,p.z,w,h,dep,'Generic Old Town streetside building',angle)
   box(roof,p.x,h+.14,p.z,w+.42,.28,dep+.42,'Grounded flat roof parapet',angle)
   const tx=Math.sin(angle),tz=Math.cos(angle),nx=Math.cos(angle),nz=-Math.sin(angle)
   for(let floor=1.8;floor<h-1;floor+=3.0)for(let j=-1;j<=1;j++){
    for(let side of [-1,1])box(window,p.x+nx*side*(w/2+.045)+tx*j*1.65,floor,p.z+nz*side*(w/2+.045)+tz*j*1.65,.12,1.32,1.23,'Rectangular street window',angle)
   }
   if(d%3<1.5)vegetation.add(root,'street',p.x-origin.x,.04,p.z-origin.z,4.4,d,true)
  }
 }
 // Distinct stop signs with small paved lay-by markings and real tree/
 // car asset reuse; no invented public parking claimed in source data.
 for(const stop of stops){
  const p=stop.park;if(!p)continue
  const hd=stop.heading??at(stop.distance).heading??0
  const cp=Math.cos(hd),sp=Math.sin(hd)
  const local=(x,z)=>({x:p.x+cp*x+sp*z,z:p.z-sp*x+cp*z})
  const lay=local(0,0);box(road,lay.x,.052,lay.z,5.3,.08,9.2,'Simulation stopping bay',hd)
  for(const x of [-2.2,2.2]){const a=local(x,0);box(line,a.x,.101,a.z,.09,.013,8.0,'Visitor stop marking',hd)}
  const q=local(3.9,3)
  const labelGroup=new THREE.Group();labelGroup.name='Public wayfinding '+stop.name;labelGroup.position.set(q.x-origin.x,0,q.z-origin.z);labelGroup.rotation.y=hd;root.add(labelGroup)
  for(const x of [-.9,.9]){const pole=new THREE.Mesh(cube,steel);pole.position.set(x,1.1,0);pole.scale.set(.085,2.2,.085);labelGroup.add(pole)}
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='#173b31';ctx.fillRect(0,0,768,120);ctx.fillStyle='#f8e7c9';ctx.font='600 42px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(stop.name,384,60,740)
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});const board=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.53),mat);board.position.y=2.05;labelGroup.add(board)
  }
  for(const [x,z] of [[7,7],[-7,8]]){const a=local(x,z);if(!pointBlocked(a.x,a.z,2)&&nearRoad(a.x,a.z)>5)vegetation.add(root,'street',a.x-origin.x,.05,a.z-origin.z,5.5,stop.distance*.15,true)}
 }
 const grounds=[...batches,...geos]
 for(const [mat,gs] of grounds){if(!gs.length)continue
  // Ribbon geometry has no UV, whereas boxes do. Merge within these
  // independent material batches, with the two sources kept separate.
  const model=new THREE.Mesh(mergeGeometries(gs),mat);model.name=mat===road?'Mapped Old Town road surface':'Old Town urban scenery';mat.side=THREE.DoubleSide;root.add(model);gs.forEach(g=>g.dispose())
 }
 return {root,buildings,release(){released=true;vegetation.release();root.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){ms.add(o.material);if(o.material.map)ts.add(o.material.map)}});gs.add(cube);gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}}
}
