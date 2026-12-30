import {addRailSet,makeSleeperGeometry,makeRailFastenerGeometry,RAIL_SLEEPER_SPACING,RAIL_SLEEPER_Y} from './railTrackProfile.js'
import * as THREE from 'three'
import {BBS_NAND_RAIL_START,bbsNandRailAt,bbsNandRailTileRange,desiredBbsNandRailTiles,BBS_NAND_RAIL_END,NAND_RAIL_FRAME,NAND_RAIL_PARK_APPROACH,nandRailWorldToLocal} from '../regional/nandankananRailRoute.js'
import {makeIntercityRailYard} from './intercityStationGeometry.js'
import {intercityYardSurface} from './intercityStationLayout.js'

const colors={ground:0x9eaa80,ballast:0x998e80,rail:0x919ba0,tie:0xaaa8a0,pole:0x637377,wire:0x677576,lawn:0x79905d,field:0xa9ad75,soil:0xb0a183,tree:0x587744,trunk:0x785d48,house:0xe0d1b9,roof:0x747876,shine:0xc2c8c9,fastener:0x525554,insulator:0xdfd4bd}
const materials=()=>Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:k==='shine'?.27:k==='rail'?.38:.85,metalness:['rail','shine','pole','wire'].includes(k)?.55:0})]))
function strip(root,material,samples){
 const vertices=[],indices=[]
 for(const [i,p] of samples.entries()){vertices.push(...p[0],...p[1]);if(i<samples.length-1){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}}
 if(!indices.length)return
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geom.setIndex(indices);geom.computeVertexNormals()
 root.add(new THREE.Mesh(geom,material))
}
export function makeNandRailTile(index,shared=null){
 const own=!shared,m=shared??materials(),root=new THREE.Group(),range=bbsNandRailTileRange(index),origin=bbsNandRailAt(range.start)
 root.name='Nandankanan extension · track tile '+index;root.userData.origin={x:origin.x,z:origin.z}
 const vec=(d,tr,off,y)=>{const p=bbsNandRailAt(d,tr);return [p.x+p.nx*off-origin.x,y,p.z+p.nz*off-origin.z]}
 const stripRange=(mat,track,left,right,y,a,b,step=6)=>{
  if(b<=a)return
  const n=Math.ceil((b-a)/step)
  strip(root,m[mat],Array.from({length:n+1},(_,i)=>[vec(a+(b-a)*i/n,track,left,y),vec(a+(b-a)*i/n,track,right,y)]))
 }
 const batches=new Map(),geo=new THREE.BoxGeometry(),sleeper=makeSleeperGeometry(),fastener=makeRailFastenerGeometry(),treeGeo=new THREE.IcosahedronGeometry(1,0),obj=new THREE.Object3D()
 const inst=(mat,position,scale,heading,quaternion=null)=>{
  obj.position.fromArray(position);obj.scale.fromArray(scale);if(quaternion)obj.quaternion.copy(quaternion);else obj.rotation.set(0,heading,0);obj.updateMatrix()
  if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(obj.matrix.clone())
 }
 const {start,end}=range,sections=[[start,Math.min(end,BBS_NAND_RAIL_END-60)],[Math.max(start,BBS_NAND_RAIL_END+60),end]].filter(([a,b])=>a<b)
 stripRange('ground',1,-20,20,-.12,start,end,12)
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const a=20+i*58,b=a+58
  const mat=['lawn','field','soil','field'][(index+i+(side>0?1:0))%4]
  stripRange(mat,1,Math.min(side*a,side*b),Math.max(side*a,side*b),-.14,start,end,16)
 }
 const rnd=n=>{const x=Math.sin(n*19.953+index*78.263)*14582.478;return x-Math.floor(x)}
 // Keep the terminal and crossing areas open; inexpensive instancing only.
 for(let d=Math.ceil(start/40)*40;d<end;d+=40){
  if(d-start<0||d<BBS_NAND_RAIL_START+450||Math.abs(d-BBS_NAND_RAIL_END)<650)continue
  const p=bbsNandRailAt(d,1),n=Math.floor(d/40)
  for(const side of [-1,1]){
   const off=side*(41+rnd(n+side)*75),h=3+rnd(n*3+side)*5
   inst('trunk',vec(d,1,off,h*.36),[.28,h*.72,.28],p.heading)
   inst('tree',vec(d,1,off,h*.82),[h*.34,h*.42,h*.34],p.heading)
  }
 }
 for(const [a,b] of sections){
  addRailSet(root,bbsNandRailAt,[0,1,2],a,b,origin,m.rail,m.shine)
  for(let tr=0;tr<3;tr++){
   stripRange('ballast',tr,-1.79,1.79,.195,a,b)
   for(let d=Math.ceil(a/RAIL_SLEEPER_SPACING)*RAIL_SLEEPER_SPACING;d<b;d+=RAIL_SLEEPER_SPACING){const p=bbsNandRailAt(d,tr);inst('tie',vec(d,tr,0,RAIL_SLEEPER_Y),[1,1,1],p.heading);inst('fastener',vec(d,tr,0,0),[1,1,1],p.heading)}
  }
  for(let d=Math.ceil(a/48)*48;d<b;d+=48){
   const p=bbsNandRailAt(d,1)
   for(const o of [-16,16]){inst('pole',vec(d,1,o,3.8),[.22,7.6,.22],p.heading);inst('insulator',vec(d,1,o,.14),[.54,.28,.54],p.heading)}
   inst('pole',vec(d,1,0,7.05),[32.3,.16,.16],p.heading);for(const tr of [0,1,2])inst('insulator',vec(d,tr,0,6.85),[.16,.20,.16],p.heading)
  }
  for(let tr=0;tr<3;tr++){
   const sag=d=>6.18+.82*Math.pow(2*((d%48+48)%48)/48-1,2),stagger=d=>.12*(1-2*((Math.floor(d/48)%2+2)%2))*(1-2*((d%48+48)%48)/48)
   for(let d=a;d<b;d+=8){
    const e=Math.min(b,d+8),n=bbsNandRailAt(d,tr)
    for(const [h1,h2,w] of [[5.55,5.55,.035],[sag(d),sag(e),.024]]){
     const p=new THREE.Vector3(...vec(d,tr,stagger(d),h1)),q=new THREE.Vector3(...vec(e,tr,stagger(e),h2)),delta=q.clone().sub(p),mid=p.clone().addScaledVector(delta,.5)
     inst('wire',mid.toArray(),[w,w,delta.length()+.008],n.heading,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),delta.normalize()))
    }
    inst('wire',vec(d,tr,stagger(d),5.55+(sag(d)-5.55)/2),[.025,sag(d)-5.55,.025],n.heading)
   }
  }
 }
 for(const [mat,list] of batches){const mesh=new THREE.InstancedMesh(mat==='tree'?treeGeo:mat==='tie'?sleeper:mat==='fastener'?fastener:geo,m[mat],list.length);list.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.computeBoundingSphere();if(mat==='fastener')mesh.userData.nearRailDetail=true;root.add(mesh)}
 root.position.set(origin.x,0,origin.z)
 return {root,release(){root.removeFromParent();root.traverse(o=>{if(o.isMesh&&o.geometry!==geo&&o.geometry!==treeGeo&&o.geometry!==sleeper&&o.geometry!==fastener)o.geometry.dispose()});geo.dispose();treeGeo.dispose();sleeper.dispose();fastener.dispose();if(own)Object.values(m).forEach(v=>v.dispose())}}
}
// Independent bounded streaming; caller supplies a floating origin shared
// with the current train and existing regional-world streamer.
export function createNandRailStreamer(parent){
 const loaded=new Map(),m=materials()
 const place=(root,origin={x:0,z:0})=>root.position.set(root.userData.origin.x-origin.x,0,root.userData.origin.z-origin.z)
 return {update(distance,origin={x:0,z:0},radius=2){
  const desired=desiredBbsNandRailTiles(distance,radius)
  for(const [index,t] of loaded)if(!desired.includes(index)){t.release();loaded.delete(index)}
  for(const index of desired){if(!loaded.has(index)){const t=makeNandRailTile(index,m);loaded.set(index,t);parent.add(t.root)}const tile=loaded.get(index).root;place(tile,origin);for(const o of tile.children)if(o.userData.nearRailDetail)o.visible=Math.abs(distance-(bbsNandRailTileRange(index).start+bbsNandRailTileRange(index).end)/2)<350}
 },get loaded(){return [...loaded.keys()]},release(){for(const t of loaded.values())t.release();loaded.clear();Object.values(m).forEach(v=>v.dispose())}}
}
const path=NAND_RAIL_PARK_APPROACH
function nearestPath(x,z){
 let best={distance:Infinity,t:0,index:0}
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
  const distance=Math.hypot(x-a.x-t*dx,z-a.z-t*dz)
  if(distance<best.distance)best={distance,t,index:i-1}
 }
 return best
}
export function nandRailTerminalSurface(x,z,y,r=.25){
 const local=nandRailWorldToLocal(x,z),yard=intercityYardSurface(local.x,local.z,y,r)
 if(yard!==null)return yard
 const n=nearestPath(x,z)
 if(n.distance>3.2-r)return null
 const h=n.index===0?.24-.16*n.t:.08
 return Math.abs(h-y)<=.245?h:null
}
export function makeNandRailTerminal(parent,origin={x:0,z:0}){
 const yard=makeIntercityRailYard({name:'NANDANKANAN PARK ACCESS · VIRTUAL STATION',parked:false,terminal:true,platformLabels:['Bhubaneswar shuttle','Park access','Private Blue Sleeper']})
 const root=new THREE.Group(),walkway=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xc5bca4,side:THREE.DoubleSide})
 root.name='Nandankanan virtual terminal and public approach'
 yard.root.position.set(0,0,0);yard.root.rotation.y=NAND_RAIL_FRAME.yaw;root.add(yard.root,walkway)
 const samples=path.map((p,i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz),h=i===0?.24:.08
  return [-3.2,3.2].map(s=>[p.x-dz/n*s-NAND_RAIL_FRAME.x,h,p.z+dx/n*s-NAND_RAIL_FRAME.z])
 })
 strip(walkway,mat,samples)
 function setOrigin(o){root.position.set(NAND_RAIL_FRAME.x-o.x,0,NAND_RAIL_FRAME.z-o.z)}
 setOrigin(origin);parent.add(root)
 return {root,yard,setOrigin,release(){yard.release();walkway.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose();root.removeFromParent()}}
}
