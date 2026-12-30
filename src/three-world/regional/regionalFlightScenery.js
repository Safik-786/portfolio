import * as THREE from 'three'
import {BBI_GAME_AIRFIELD,PURI_GAME_AIRFIELD} from './regionalFlight.js'
import {PURI_MAP_OFFSET} from '../odishaMapCoordinates.js'
const SIZE=512,hash=(x,z,k=0)=>((Math.sin(x*127.1+z*311.7+k*73.37)*43758.5453123)%1+1)%1
const color=(x,z)=>hash(x,z)>.70?0xc0b17d:hash(x,z)>.36?0x829c6d:0x94a87c
// Low-cost continuous countryside tiles beneath a flying camera. Hexagonal
// fields, hedges, streams and scattered low settlements are authored game
// terrain, while actual road/rail corridors are supplied by their streamers.
export function makeFlightTerrain(parent){
 const group=new THREE.Group();group.name='Streamed virtual Odisha aerial terrain';parent.add(group)
 const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.96}),green=mat(0x98a989),water=mat(0x4d8eaa),plots=mat(0xffffff),houses=mat(0xe0d4b9),tree=mat(0x496942)
 const plane=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),c=new THREE.Color(),tiles=new Map()
 const set=(mesh,i,x,y,z,w,h,d,clr)=>{matrix.compose(p.set(x,y,z),q.identity(),s.set(w,h,d));mesh.setMatrixAt(i,matrix);if(clr!==undefined)mesh.setColorAt(i,c.setHex(clr))}
 function tile(ix,iz){
  const o=new THREE.Group(),x0=ix*SIZE,z0=iz*SIZE
  const sea=z0>PURI_MAP_OFFSET.z+135
  const base=new THREE.Mesh(plane,sea?water:green);base.position.set(SIZE/2,-.18,SIZE/2);base.scale.set(SIZE,.18,SIZE);o.add(base)
  if(!sea){
   const n=8,field=new THREE.InstancedMesh(plane,plots,n*n);field.name='Aerial geometric fields'
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const dx=i*SIZE/n+SIZE/n/2,dz=j*SIZE/n+SIZE/n/2;set(field,j*n+i,dx,-.065,dz,SIZE/n-1.6,.045,SIZE/n-1.6,color(ix*8+i,iz*8+j))}
   field.computeBoundingSphere();o.add(field)
   const locations=[]
   for(let k=0;k<24;k++){
    const x=hash(ix,iz,k+11)*SIZE,z=hash(ix,iz,k+48)*SIZE,wx=x+x0,wz=z+z0
    const nearRunway=[PURI_GAME_AIRFIELD,BBI_GAME_AIRFIELD].some(a=>Math.abs(wx-a.runwayX)<340&&wz>a.minZ-250&&wz<a.maxZ+250)
    if(!nearRunway&&hash(ix,iz,k+72)>.40)locations.push({x,z,k})
   }
   if(locations.length){const b=new THREE.InstancedMesh(plane,houses,locations.length),t=new THREE.InstancedMesh(plane,tree,locations.length)
    locations.forEach(({x,z,k},i)=>{const h=3+hash(ix,iz,k)*5;set(b,i,x,h/2-.01,z,5+hash(ix,iz,k+2)*10,h,7+hash(ix,iz,k+3)*10);set(t,i,x+8,2.8,z+8,4,5.6,4)});b.computeBoundingSphere();t.computeBoundingSphere();o.add(b,t)}
  }
  group.add(o);return {o,x:x0,z:z0}
 }
 function update(world,origin){
  const ix=Math.floor(world.x/SIZE),iz=Math.floor(world.z/SIZE),r=world.y>100?3:2,wanted=new Set()
  for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const k=(ix+dx)+':'+(iz+dz);wanted.add(k);if(!tiles.has(k))tiles.set(k,tile(ix+dx,iz+dz))}
  for(const [key,t] of tiles){if(!wanted.has(key)){t.o.traverse(o=>{if(o.isInstancedMesh)o.dispose()});t.o.removeFromParent();tiles.delete(key)}else t.o.position.set(t.x-origin.x,0,t.z-origin.z)}
 }
 return {group,update,get activeTiles(){return tiles.size},release(){group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});group.removeFromParent();plane.dispose();for(const m of [green,water,plots,houses,tree])m.dispose();tiles.clear()}}
}

export function makeBbiGameAirfield(parent){
 const a=BBI_GAME_AIRFIELD,root=new THREE.Group();root.name='Bhubaneswar game runway, airside gates and terminal connection';parent.add(root)
 const origin={x:a.runwayX,z:a.home.z},geo=new THREE.BoxGeometry(),mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.83,...extra})
 const asphalt=mat(0x414b4e),apron=mat(0x707b7c),grass=mat(0x839a72),ivory=new THREE.MeshBasicMaterial({color:0xf7f4e5}),yellow=new THREE.MeshBasicMaterial({color:0xe6be58}),steel=mat(0xb1b9bd,{metalness:.52,roughness:.38}),glass=new THREE.MeshPhysicalMaterial({color:0x89b4c5,opacity:.32,transparent:true,depthWrite:false,roughness:.2}),stone=mat(0xe8e0d3),ink=mat(0x183b3a)
 const mats=[asphalt,apron,grass,ivory,yellow,steel,glass,stone,ink],textures=[],G=a.ground
 function box(m,x,y,z,w,h,d,name){const o=new THREE.Mesh(geo,m);o.name=name;o.position.set(x-origin.x,y,z-origin.z);o.scale.set(w,h,d);root.add(o);return o}
 function segment(m,p,q,width,y,name,height=.045){const dx=q.x-p.x,dz=q.z-p.z,o=box(m,(p.x+q.x)/2,y,(p.z+q.z)/2,width,height,Math.hypot(dx,dz)+.08,name);o.rotation.y=Math.atan2(dx,dz);return o}
 const length=a.maxZ-a.minZ,cz=(a.minZ+a.maxZ)/2
 box(grass,a.runwayX+78,G-.055,cz,320,.10,length+70,'Graded airfield with wide shoulders')
 box(asphalt,a.runwayX,G-.020,cz,a.halfWidth*2,.04,length,'Long north/south game runway')
 box(apron,(a.apron.minX+a.apron.maxX)/2,G-.021,(a.apron.minZ+a.apron.maxZ)/2,a.apron.maxX-a.apron.minX,.042,a.apron.maxZ-a.apron.minZ,'Connected taxiway and aircraft arrival stand')
 const count=Math.ceil(length/36),marks=new THREE.InstancedMesh(geo,ivory,count+18),matrix=new THREE.Matrix4()
 function mark(i,x,z,w,d){matrix.makeScale(w,.012,d);matrix.setPosition(x-origin.x,G+.012,z-origin.z);marks.setMatrixAt(i,matrix)}
 let i=0;for(let k=0;k<count;k++)mark(i++,a.runwayX,a.minZ+18+k*(length-36)/(count-1),.38,18)
 for(const z of [a.minZ+14,a.maxZ-14])for(let k=0;k<8;k++)mark(i++,a.runwayX+(k-3.5)*4.8,z,2.2,10)
 mark(i++,a.runwayX-a.halfWidth+1,cz,.22,length-5);mark(i++,a.runwayX+a.halfWidth-1,cz,.22,length-5)
 marks.computeBoundingSphere();root.add(marks)
 const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(.21,.19,.21),new THREE.MeshBasicMaterial({color:0xffe9b6}),Math.floor(length/35)*2)
 i=0;for(let k=0;k<Math.floor(length/35);k++)for(const side of [-1,1]){matrix.makeTranslation(a.runwayX-origin.x+side*(a.halfWidth+.7),G+.10,a.minZ-origin.z+12+k*35);lights.setMatrixAt(i++,matrix)}
 lights.computeBoundingSphere();root.add(lights)
 segment(yellow,{x:a.runwayX,z:a.home.z},{x:a.home.x,z:a.home.z},.20,G+.016,'Taxi center guidance',.011)
 for(let j=1;j<a.walkPath.length;j++)segment(stone,a.walkPath[j-1],a.walkPath[j],7,G-.025,'Continuous pedestrian terminal connection',.05)
 box(stone,a.home.x+9,G-.035,a.home.z+4,34,.07,28,'Arrival walking apron')
 // A distinct game terminal entrance, not a recreation of restricted
 // real airport airside architecture. Open passage through to public T1.
 const hall={x:a.home.x+47,z:a.home.z+3}
 box(stone,hall.x,G-.025,hall.z,34,.05,16,'Airside arrival hall floor')
 box(ink,hall.x,G+4.2,hall.z,34,.24,16,'Premium arrival hall roof')
 for(const x of [-16,16])for(const z of [-7,7])box(steel,hall.x+x,G+2.05,hall.z+z,.40,4.1,.40,'Arrival hall columns')
 for(const z of [-7.7,7.7]){
  // The northbound walkway crosses the actual open sliding-door portal
  // at x=home+42 rather than walking through a decorative glass wall.
  const doorOffset=-5,doorHalf=3.6
  for(const [lo,hi] of [[-16.75,doorOffset-doorHalf],[doorOffset+doorHalf,16.75]])box(glass,hall.x+(lo+hi)/2,G+2,hall.z+z,hi-lo,4,.13,'Glazed passenger hall')
  for(let x=-14;x<=14;x+=4)if(Math.abs(x-doorOffset)>doorHalf+.15)box(steel,hall.x+x,G+2,hall.z+z,.075,4,.15,'Glazing mullions')
  for(const x of [doorOffset-doorHalf,doorOffset+doorHalf])box(steel,hall.x+x,G+2.05,hall.z+z,.12,4.1,.22,'Open terminal passage jamb')
 }
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const ctx=cv.getContext('2d')
  if(ctx){ctx.fillStyle='#153e39';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#fff0cf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px Arial';ctx.fillText('BHUBANESWAR · ARRIVALS / T1 →',512,65);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});mats.push(m);const sign=new THREE.Mesh(new THREE.PlaneGeometry(20,1.6),m);sign.position.set(hall.x-origin.x,G+3.25,hall.z-origin.z-7.8);root.add(sign)}
 }
 return {root,setOrigin(o){root.position.set(origin.x-o.x,0,origin.z-o.z)},release(){root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry!==geo)o.geometry?.dispose()});geo.dispose();mats.forEach(m=>m.dispose());lights.material.dispose();textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
