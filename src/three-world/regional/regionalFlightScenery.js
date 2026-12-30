import {bbsTerminalWorld} from '../intercity/bbsStationRoad.js'
import * as THREE from 'three'
import {BBI_GAME_AIRFIELD,PURI_GAME_AIRFIELD,BBI_ARRIVAL_HALL,BBI_ARRIVAL_SEATING,bbiFlightPathHeight,bbiFlightWalkSurface} from './regionalFlight.js'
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
    const rail=bbsTerminalWorld(0,0),publicSite=Math.hypot(wx-BBI_GAME_AIRFIELD.publicAccess.x,wz-BBI_GAME_AIRFIELD.publicAccess.z)<180||bbiFlightWalkSurface(wx,wz,-15)!==null||Math.hypot(wx-rail.x,wz-rail.z)<140
    if(!nearRunway&&!publicSite&&hash(ix,iz,k+72)>.40)locations.push({x,z,k})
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
 // A real continuous grade-matched ribbon with rounded landing corners.
 // Its footprint equals the capsule union used by the walking predicate.
 const pathV=[],pathI=[],addQuad=(p,q)=>{const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,nx=dz/l,nz=-dx/l,k=pathV.length/3;for(const v of [p,q])for(const s of [-1,1]){const x=v.x+s*nx*3.5,z=v.z+s*nz*3.5;pathV.push(x-origin.x,bbiFlightPathHeight(x,z),z-origin.z)}pathI.push(k,k+2,k+1,k+1,k+2,k+3)}
 for(let j=1;j<a.walkPath.length;j++){const p=a.walkPath[j-1],q=a.walkPath[j],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/2));for(let i=0;i<n;i++)addQuad({x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n},{x:p.x+(q.x-p.x)*(i+1)/n,z:p.z+(q.z-p.z)*(i+1)/n})}
 // Filled circular corners and last-mile forecourt seam instead of gaps
 // between rectangular pieces. Stable polygon offset avoids coplanar flicker.
 for(const p of a.walkPath){const k=pathV.length/3;pathV.push(p.x-origin.x,bbiFlightPathHeight(p.x,p.z)+.003,p.z-origin.z);for(let j=0;j<=32;j++){const theta=j*Math.PI/16,x=p.x+Math.cos(theta)*3.5,z=p.z+Math.sin(theta)*3.5;pathV.push(x-origin.x,bbiFlightPathHeight(x,z)+.003,z-origin.z);if(j>0)pathI.push(k,k+j+1,k+j)}}
 const walkwayGeo=new THREE.BufferGeometry();walkwayGeo.setAttribute('position',new THREE.Float32BufferAttribute(pathV,3));walkwayGeo.setIndex(pathI);walkwayGeo.computeVertexNormals();const walkwayMat=stone.clone();walkwayMat.side=THREE.DoubleSide;walkwayMat.polygonOffset=true;walkwayMat.polygonOffsetFactor=-2;walkwayMat.polygonOffsetUnits=-2;mats.push(walkwayMat);const walkway=new THREE.Mesh(walkwayGeo,walkwayMat);walkway.name='Solid continuous graded pedestrian terminal connection';root.add(walkway)
 box(stone,a.home.x+9,G-.035,a.home.z+4,34,.07,28,'Arrival walking apron')
 // A distinct game terminal entrance, not a recreation of restricted
 // real airport airside architecture. Open passage through to public T1.
 const hallStart=root.children.length
 const hall=BBI_ARRIVAL_HALL,hw=hall.w/2,hd=hall.d/2,H=17.5
 const whiteSteel=mat(0xe4e9ec,{metalness:.38,roughness:.38}),roofSilver=mat(0xc9d1d6,{metalness:.52,roughness:.41}),seat=mat(0x263c4a,{roughness:.65});mats.push(whiteSteel,roofSilver,seat)
 box(stone,hall.x,G-.025,hall.z,hall.w,.05,hall.d,'Grand arrivals hall solid polished floor')
 for(const x of [-11,0,11])box(steel,hall.x+x,G+.006,hall.z,.025,.012,hall.d-.6,'Polished floor expansion seam')
 for(let z=-20;z<=20;z+=5)box(steel,hall.x,G+.006,hall.z+z,hall.w-.6,.012,.025,'Polished floor expansion seam')
 // Continuous curved, wide silver roof with separate structural beams.
 const curve=x=>H+4.4*Math.sqrt(Math.max(0,1-(x/(hw+5))**2))
 const v=[],ix=[],n=32
 for(let k=0;k<=n;k++){const x=-hw-5+(2*hw+10)*k/n;v.push(hall.x+x-origin.x,G+curve(x),hall.z-hd-5-origin.z,hall.x+x-origin.x,G+curve(x),hall.z+hd+5-origin.z);if(k<n){const j=k*2;ix.push(j,j+2,j+1,j+1,j+2,j+3)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const shell=new THREE.Mesh(g,roofSilver);shell.name='Sweeping silver arrivals roof';root.add(shell);roofSilver.side=THREE.DoubleSide
 const beam=(m,p,q,t,name)=>{const A=new THREE.Vector3(p[0]-origin.x,p[1],p[2]-origin.z),B=new THREE.Vector3(q[0]-origin.x,q[1],q[2]-origin.z),d=B.clone().sub(A),o=new THREE.Mesh(geo,m);o.name=name;o.position.copy(A).addScaledVector(d,.5);o.scale.set(t,d.length(),t);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());root.add(o)}
 for(let z=-hd-5;z<=hd+5;z+=8.8){
  for(let i=0;i<n;i++){const x=-hw-5+(2*hw+10)*i/n,x2=x+(2*hw+10)/n;beam(whiteSteel,[hall.x+x,G+curve(x)-.24,hall.z+z],[hall.x+x2,G+curve(x2)-.24,hall.z+z],.23,'Swept structural roof rib')}
  for(const sx of [-1,1]){if(sx<0&&Math.abs(hall.z+z-hall.doorWestZ)<5.1)continue;const px=hall.x+sx*hw;beam(whiteSteel,[px,G, hall.z+z],[px+sx*2.5,G+H*.6,hall.z+z],.40,'Curved exterior support lower');beam(whiteSteel,[px+sx*2.5,G+H*.6,hall.z+z],[px+sx*5,G+H,hall.z+z],.40,'Curved exterior support upper')}
 }
 for(const x of [-18,-9,0,9,18])beam(steel,[hall.x+x,G+curve(x)-.2,hall.z-hd-5],[hall.x+x,G+curve(x)-.2,hall.z+hd+5],.15,'Long roof purlin')
 const panel=(side,center,half)=>{const fixed=side==='west'?hall.x-hw:side==='east'?hall.x+hw:side==='north'?hall.z-hd:hall.z+hd,alongZ=side==='west'||side==='east',lo=alongZ?hall.z-hd:hall.x-hw,hi=alongZ?hall.z+hd:hall.x+hw
  const spans=center===null?[[lo,hi]]:[[lo,center-half],[center+half,hi]]
  for(const [a0,b0] of spans)for(let a1=a0;a1<b0-.02;a1+=4){const b1=Math.min(a1+4,b0),m=(a1+b1)/2,w=b1-a1
   box(glass,alongZ?fixed:m,G+H/2,alongZ?m:fixed,alongZ?.12:w-.06,H-.1,alongZ?w-.06:.12,'Full-height curtain wall glazing')
   box(whiteSteel,alongZ?fixed:a1,G+H/2,alongZ?a1:fixed,alongZ?.18:.12,H,alongZ?.12:.18,'Tall glazing mullion')
  }
  if(center!==null){box(glass,alongZ?fixed:center,G+(H+5.2)/2,alongZ?center:fixed,alongZ?.12:half*2,H-5.2,alongZ?half*2:.12,'Open portal overhead glazing')
    for(const p of [center-half,center+half])box(whiteSteel,alongZ?fixed:p,G+H/2,alongZ?p:fixed,.22,H,.22,'Open portal jamb')}
 }
 panel('west',hall.doorWestZ,4.2);panel('north',hall.doorNorthX,4.2);panel('east',null,0);panel('south',null,0)
 for(const s of BBI_ARRIVAL_SEATING){
  box(steel,s.x,G+.24,s.z,s.w,.38,s.d,'Airport bench support')
  box(seat,s.x,G+.57,s.z,s.w,.23,s.d,'Airport bench cushion')
  box(seat,s.x,G+1.0,s.z-.60,s.w,.58,.20,'Airport bench backrest')
 }
 for(const x of [-12,0,12])for(const z of [-16,0,16]){const y=G+curve(x)-.5;beam(steel,[hall.x+x,y,hall.z+z],[hall.x+x,G+9,hall.z+z],.05,'Suspended lighting cable');box(ivory,hall.x+x,G+9,hall.z+z,5.5,.13,.36,'Suspended terminal ceiling luminaire')}
 // All repeating opaque hall ribs, pillars and furniture share a compact
 // material-specific instanced layer, not hundreds of individual draw calls.
 const batches=new Map()
 for(const o of root.children.slice(hallStart)){if(o.isMesh&&o.geometry===geo&&!o.material.transparent){o.updateMatrix();const q=batches.get(o.material)??[];q.push(o);batches.set(o.material,q)}}
 for(const [m,list] of batches)if(list.length>3){const inst=new THREE.InstancedMesh(geo,m,list.length);inst.name='Batched arrivals hall structure and furniture';list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrix);o.removeFromParent()});inst.computeBoundingSphere();root.add(inst)}
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const ctx=cv.getContext('2d')
  if(ctx){ctx.fillStyle='#153e39';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#fff0cf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px Arial';ctx.fillText('BHUBANESWAR · ARRIVALS / T1 →',512,65);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});mats.push(m);const sign=new THREE.Mesh(new THREE.PlaneGeometry(20,1.6),m);sign.position.set(hall.x-origin.x,G+6.25,hall.z-origin.z-hd-.1);root.add(sign)}
 }
 return {root,setOrigin(o){root.position.set(origin.x-o.x,0,origin.z-o.z)},release(){root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry!==geo)o.geometry?.dispose()});geo.dispose();mats.forEach(m=>m.dispose());lights.material.dispose();textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
