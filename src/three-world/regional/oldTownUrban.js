import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createVegetation} from '../vegetation.js'
import {fleetReserved} from './fleetHubLayout.js'
import {mappedBridgeAt,nearBbsMappedRoads} from './bbsRoadCorridors.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {pavedUnion,pavedRect,pavedDisk,pavedPrism} from './oldTownPavedUnion.js'
const m=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.86,...opts})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function createOldTownUrban(parent,{origin,at,length,stops,pointBlocked,nearRoad,network,amenities=[]}){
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
 // Draw each mapped road edge only once (the scenic route includes
 // legitimate U-turns and overlapping return segments).
 if(network?.length){
  const joints=new Map(),verges=[],asphalt=[],paint=[]
  const local=p=>({x:p.x-origin.x,z:p.z-origin.z})
  for(const e of network){
   for(let j=1;j<e.points.length;j++){
    const a=e.points[j-1],b=e.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.01)continue
    const bridge=mappedBridgeAt((a.x+b.x)/2,(a.z+b.z)/2);if(bridge?.y>.25)continue
    const nx=-dz/len,nz=dx/len
    verges.push(pavedRect(local(a),local(b),11.4,.05))
    asphalt.push(pavedRect(local(a),local(b),7.6,.08))
    for(const off of [-3.35,3.35])paint.push(pavedRect(local({x:a.x+nx*off,z:a.z+nz*off}),local({x:b.x+nx*off,z:b.z+nz*off}),.075))
    for(let d=3;d<len-4;d+=13){
     const w=Math.min(3,len-d),from=d-w/2,to=d+w/2
     paint.push(pavedRect(local({x:a.x+dx*from/len,z:a.z+dz*from/len}),local({x:a.x+dx*to/len,z:a.z+dz*to/len}),.09))
    }
    for(const p of [a,b])joints.set(p.x+':'+p.z,p)
   }
  }
  for(const p of joints.values())asphalt.push(pavedDisk(local(p),3.8))
  for(const [mat,footprints,top,bottom] of [[side,verges,.024,-.004],[road,asphalt,.045,.017],[line,paint,.050,.046]]){
   geos.set(mat,pavedUnion(footprints).map(p=>pavedPrism(p,top,bottom)).filter(g=>{if(g.index.count)return true;g.dispose();return false}))
  }
 }else{
  ribbon(-5.7,5.7,.015,side,0,length,2);ribbon(-3.8,3.8,.035,road,0,length,2)
  for(let s of [-1,1])ribbon(s*3.4-.04,s*3.4+.04,.047,line,0,length,3)
  for(let d=15;d<length-10;d+=14)ribbon(-.045,.045,.05,line,d,d+4,3)
 }
 // Small street frontage buildings, outside the mapped visitor precincts
 // and carriageway. The streamed city frontage replaces only the generic
 // props inside mapped city coverage; retain rural/outer district props.
 const buildings=[]
 for(let d=30;d<length-25;d+=37){
  for(let s of [-1,1]){
   const p=at(d,s*16.5),w=7.4+4.6*Math.abs(Math.sin(d*.2)),dep=6.4+1.1*Math.sin(d*.23),h=6+7*Math.abs(Math.cos(d*.046+s)),angle=p.heading??0
   if(nearBbsMappedRoads(p.x,p.z,0)||stops.some(q=>distance(p,q.center)<45)||fleetReserved(p.x,p.z,9)||pointBlocked(p.x,p.z,9)||nearRoad(p.x,p.z)<9||buildings.some(q=>distance(p,q)<17))continue
   buildings.push(p)
   const a=[wall,wall2,wall3][Math.floor(Math.abs(Math.sin(d*.37+s))*3)%3]
   box(a,p.x,h/2,p.z,w,h,dep,'Generic Old Town streetside building',angle)
   box(roof,p.x,h+.14,p.z,w+.42,.28,dep+.42,'Grounded flat roof parapet',angle)
   const tx=Math.sin(angle),tz=Math.cos(angle),nx=Math.cos(angle),nz=-Math.sin(angle)
   for(let floor=1.8;floor<h-1;floor+=3.0)for(let j=-1;j<=1;j++){
    for(let side of [-1,1])box(window,p.x+nx*side*(w/2+.045)+tx*j*1.65,floor,p.z+nz*side*(w/2+.045)+tz*j*1.65,.12,1.32,1.23,'Rectangular street window',angle)
   }
   if(d%3<1.5){const tree=at(d+4,s*8.5);if(!fleetReserved(tree.x,tree.z,2)&&!pointBlocked(tree.x,tree.z,2)&&nearRoad(tree.x,tree.z)>5.2)vegetation.add(root,'street',tree.x-origin.x,.04,tree.z-origin.z,4.4,d,true)}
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
  const q=local(5.9,3)
  const labelGroup=new THREE.Group();labelGroup.name='Public wayfinding '+stop.name;labelGroup.position.set(q.x-origin.x,0,q.z-origin.z);labelGroup.rotation.y=hd;root.add(labelGroup)
  for(const x of [-.9,.9]){const pole=new THREE.Mesh(cube,steel);pole.position.set(x,1.1,0);pole.scale.set(.085,2.2,.085);labelGroup.add(pole)}
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='#173b31';ctx.fillRect(0,0,768,120);ctx.fillStyle='#f8e7c9';ctx.font='600 42px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(stop.name,384,60,740)
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});const board=new THREE.Mesh(new THREE.PlaneGeometry(3.4,.53),mat);board.position.y=2.05;labelGroup.add(board)
  }
  for(const [x,z] of [[7,7],[-7,8]]){const a=local(x,z);if(!pointBlocked(a.x,a.z,2)&&nearRoad(a.x,a.z)>5)vegetation.add(root,'street',a.x-origin.x,.05,a.z-origin.z,5.5,stop.distance*.15,true)}
 }
 // Reuse licensed CC0 sedan/SUV, plus original roadside flower and
 // refreshment stands. All furnishings match the collision rectangles.
 for(const [i,a] of amenities.entries()){
  const g=new THREE.Group();g.name=a.kind==='car'?'Parked visitor car':a.kind==='flowers'?'Temple flower shop':'Roadside refreshments';g.position.set(a.x-origin.x,.065,a.z-origin.z);g.rotation.y=a.heading;root.add(g)
  if(a.kind==='car'){
   box(side,a.x,.039,a.z,5.2,.06,5.0,'Simulation parking apron')
   if(typeof window!=='undefined'){
    const url=i%2?new URL('../assets/suv.glb',import.meta.url).href:new URL('../assets/sedan.glb',import.meta.url).href
    loader.loadAsync(url).then(({scene})=>{if(released){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});return}
     scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(scene),v=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),p=new THREE.Group();p.position.set(-c.x,-b.min.y,-c.z);p.add(scene);const k=new THREE.Group();k.scale.set(1.85/v.x,(i%2?1.78:1.45)/v.y,4.4/v.z);k.add(p);g.add(k)
    }).catch(()=>{})
   }
  }else{
   // Axis-aligned shop footprints are deliberately kept off the road.
   g.rotation.y=0
   const add=(mat,x,y,z,w,h,d)=>{const o=new THREE.Mesh(cube,mat);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o)}
   for(const x of [-1.48,1.48])for(const z of [-1.13,1.13])add(steel,x,1.15,z,.12,2.3,.12)
   add(a.kind==='flowers'?orange:roof,0,2.35,0,3.35,.16,2.6);add(wall2,0,.72,.35,2.9,1.44,.84);add(white,0,1.47,.35,3.0,.12,.92)
   for(let k=0;k<10;k++)add(k%3===0?orange:k%3===1?gold:white,-1.22+k*.25,1.65,.33,.22,.22,.26)
  }
 }
 const grounds=[...batches,...geos]
 for(const [mat,gs] of grounds){if(!gs.length)continue
  // Spatial batches keep distant city blocks out of mobile draw calls.
  // Road and building surfaces are merged within 384m cells, never across
  // the entire 9km corridor.
  const cells=new Map(),v=new THREE.Vector3()
  for(const g of gs){g.computeBoundingBox();g.boundingBox.getCenter(v);const key=Math.floor(v.x/384)+':'+Math.floor(v.z/384);let a=cells.get(key);if(!a)cells.set(key,a=[]);a.push(g)}
  for(const cell of cells.values()){const model=new THREE.Mesh(mergeGeometries(cell),mat);model.name=mat===road?'Mapped Old Town road surface':'Old Town urban scenery';mat.side=THREE.DoubleSide;model.geometry.computeBoundingSphere();root.add(model);cell.forEach(g=>g.dispose())}
 }
 return {root,buildings,release(){released=true;vegetation.release();root.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){ms.add(o.material);if(o.material.map)ts.add(o.material.map)}});gs.add(cube);gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}}
}
