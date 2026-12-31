import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {BARAMUNDA_TERMINAL as T} from './baramundaRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {pavedRect,pavedUnion,pavedPrism} from './oldTownPavedUnion.js'
import {makeBaramundaLobbyStone,BARAMUNDA_LOBBY_TILE_METERS} from './baramundaLobbyStone.js'
const p=T.building.slice(0,-1),precinct=T.precinct.slice(0,-1),origin=T.center
const edge=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return {x:a.x+dx*t,z:a.z+dz*t,t,distance:Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}}
const pathDistance=(x,z,pts)=>{let d=Infinity;for(let i=1;i<pts.length;i++)d=Math.min(d,edge(x,z,pts[i-1],pts[i]).distance);return d}
let nearest=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],q=edge(T.publicApproach.x,T.publicApproach.z,a,b);if(!nearest||q.distance<nearest.distance)nearest={...q,i,a,b}}
const a=nearest.a,b=nearest.b,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
const t=Math.max(5/len,Math.min(1-5/len,nearest.t)),door={x:a.x+dx*t,z:a.z+dz*t}
const f={x:dx/len,z:dz/len},nx=-f.z,nz=f.x,side=pointInRing(door.x+nx*3,door.z+nz*3,p)?1:-1
const inward={x:nx*side,z:nz*side}
export const BARAMUNDA_ENTRANCE=door
export const BARAMUNDA_FOYER={x:door.x+inward.x*7,z:door.z+inward.z*7}
export const BARAMUNDA_PUBLIC_PATH=[T.publicApproach,door,BARAMUNDA_FOYER]
const local=(x,z)=>({along:(x-door.x)*f.x+(z-door.z)*f.z,depth:(x-door.x)*inward.x+(z-door.z)*inward.z})
const bays=[]
for(let j=0;j<22&&bays.length<50;j++)for(let i=0;i<65&&bays.length<50;i++){
 const x=T.bounds.minX+10+i*5.4,z=T.bounds.minZ+13+j*18
 if(x>T.bounds.maxX-6||z>T.bounds.maxZ-9)continue
 if(![-2.5,2.5].every(a=>[-7.3,7.3].every(b=>pointInRing(x+a,z+b,precinct)&&!pointInRing(x+a,z+b,p)&&ringDistance(x+a,z+b,p)>5)))continue
 if(pathDistance(x,z,T.busOnlyRoad)<7.2||pathDistance(x,z,T.frontageAccess)<6.6||pathDistance(x,z,BARAMUNDA_PUBLIC_PATH)<9)continue
 bays.push({id:bays.length+1,x,z,heading:j%2?Math.PI:0,occupied:bays.length%3!==1})
}
export const BARAMUNDA_BAYS=bays
const amenities=[]
for(const depth of [11,20,28,36])for(const along of [-10,10]){
 const x=door.x+f.x*along+inward.x*depth,z=door.z+f.z*along+inward.z*depth
 if(pointInRing(x,z,p)&&ringDistance(x,z,p)>3)amenities.push({x,z,kind:depth===11?'ticket':depth===36?'cafe':'seat',along,depth})
}
// Existing forecourt squares and public path had the same top height.
 // Preserve footprints and existing color priority while removing every
 // overlapping face; coordinates are relative to the mapped terminal center.
export function baramundaPavingPolygons(){
 const toLocal=q=>({x:q.x-origin.x,z:q.z-origin.z}),paths=[],tiles=[],whites=[]
 for(let i=1;i<BARAMUNDA_PUBLIC_PATH.length;i++)paths.push(pavedRect(toLocal(BARAMUNDA_PUBLIC_PATH[i-1]),toLocal(BARAMUNDA_PUBLIC_PATH[i]),8.1,.04))
 for(let v=1;v<=17;v+=2.4)for(let u=-17;u<=17;u+=2.4){
  const q={x:door.x+f.x*u-inward.x*v,z:door.z+f.z*u-inward.z*v}
  if(!pointInRing(q.x,q.z,precinct))continue
  const c=toLocal(q),a={x:c.x-f.x*1.175,z:c.z-f.z*1.175},b={x:c.x+f.x*1.175,z:c.z+f.z*1.175}
  ;((Math.round(u/2.4)+Math.round(v/2.4))%2===0?tiles:whites).push(pavedRect(a,b,2.35))
 }
 const pathPieces=pavedUnion(paths),tilePieces=pavedUnion([...paths,...tiles]).slice(pathPieces.length)
 const whitePieces=pavedUnion([...paths,...tiles,...whites]).slice(pathPieces.length+tilePieces.length)
 return {paths,tiles,whites,pathPieces,tilePieces,whitePieces}
}
// A continuous inset wall band, joined with shared mitered corners. The
// original upper wall/fascia stay in place; this fills their measured
// vertical gap without layering coplanar exterior surfaces.
export function baramundaRoofBandPolygons(){
 const ring=p.map(q=>({x:q.x-origin.x,z:q.z-origin.z}))
 const area=pts=>pts.reduce((sum,a,i)=>{const b=pts[(i+1)%pts.length];return sum+a.x*b.z-b.x*a.z},0)
 const sign=Math.sign(area(ring)),normal=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return{x:-dz/l*sign,z:dx/l*sign}}
 const offset=r=>ring.map((q,i)=>{const a=normal(ring[(i+ring.length-1)%ring.length],q),b=normal(q,ring[(i+1)%ring.length]),k=r/(1+a.x*b.x+a.z*b.z);return{x:q.x+(a.x+b.x)*k,z:q.z+(a.z+b.z)*k}})
 const outer=offset(-.12),inner=offset(.12)
 return ring.map((q,i)=>{const j=(i+1)%ring.length,poly=[outer[i],outer[j],inner[j],inner[i]];return area(poly)>0?poly:poly.reverse()})
}
// Existing low pendant rows, clipped only where the mapped wall would
// otherwise intersect the housing. Retain the original centered width
// wherever the full fixture fits. Coordinates remain world-local to T.
export function baramundaLobbyFixtures(){
 const result=[]
 for(let d=14;d<70;d+=9){
  const x=door.x+inward.x*d,z=door.z+inward.z*d
  if(!pointInRing(x,z,p))continue
  const at=a=>({x:x+f.x*a,z:z+f.z*a})
  const fits=a=>[-.10,.10].every(b=>{const q=at(a),xx=q.x+inward.x*b,zz=q.z+inward.z*b;return pointInRing(xx,zz,p)&&ringDistance(xx,zz,p)>.22})
  const sideMax=side=>{
   let lo=0,hi=3.35
   for(let t=.05;t<=3.35;t+=.05){if(!fits(side*t)){hi=t;break}lo=t}
   if(hi===3.35&&fits(side*hi))return hi
   for(let i=0;i<18;i++){const m=(lo+hi)/2;if(fits(side*m))lo=m;else hi=m}
   return lo
  }
  if(!fits(0))continue
  const left=sideMax(-1),right=sideMax(1),length=left+right
  if(length<2)continue
  result.push({d,center:at((right-left)/2),length,hangers:[at(-left+.85),at(right-.85)]})
 }
 return result
}
export function terminalWalkable(x,z,r=.28){
 const inHall=pointInRing(x,z,p),l=local(x,z)
 if(bays.some(b=>Math.abs(x-b.x)<2.5+r&&Math.abs(z-b.z)<7.3+r))return false
 if(amenities.some(q=>Math.abs(x-q.x)<1.8+r&&Math.abs(z-q.z)<1.0+r))return false
 if(inHall){if(ringDistance(x,z,p)<.45+r&&!(Math.abs(l.along)<4.2-r&&Math.abs(l.depth)<2))return false;return true}
 return pathDistance(x,z,BARAMUNDA_PUBLIC_PATH)<4.2-r||Math.hypot(x-T.publicApproach.x,z-T.publicApproach.z)<9
}
export function buildBaramundaTerminal(parent,base){
 const root=new THREE.Group();root.name='Baramunda Babasaheb Bhimrao Ambedkar ISBT';root.userData={officialSiteAcres:15.5,officialAreaSource:'https://www.bda.gov.in/project-details/9',mapPrecinctSquareMeters:Math.abs(T.precinct.slice(1).reduce((sum,b,i)=>sum+T.precinct[i].x*b.z-b.x*T.precinct[i].z,0))/2,visualModel:'Reconstructed from user photo references, not surveyed building plans'};root.position.set(origin.x-base.x,0,origin.z-base.z);parent.add(root)
 const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...opts}),tile=mat(0xe1dacd,{roughness:.35}),road=mat(0x565a5b),white=mat(0xe8e6df),grey=mat(0x9fa4a6,{metalness:.2}),glass=mat(0x72949e,{metalness:.25,roughness:.29}),steel=mat(0xa0afb5,{metalness:.55}),dark=mat(0x203e37),green=mat(0x819565),gold=mat(0xe0bf83),wood=mat(0xa27e59),light=new THREE.MeshBasicMaterial({color:0xffefd5})
 const navy=mat(0x18354e),silver=mat(0xbcc3c5,{metalness:.45,roughness:.35}),truss=mat(0x42494f,{metalness:.45}),canopy=mat(0xe8efeb,{roughness:.4,transparent:true,opacity:.72,side:THREE.DoubleSide}),asphaltDark=mat(0x303638)
 const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,16),batches=new Map(),textures=[],materials=[tile,road,white,grey,glass,steel,dark,green,gold,wood,light,navy,silver,truss,canopy,asphaltDark],loader=new GLTFLoader()
 let released=false,asset=null
 const pos=q=>new THREE.Vector2(q.x-origin.x,-(q.z-origin.z))
 function surface(ring,y,mat,name){const g=new THREE.ShapeGeometry(new THREE.Shape(ring.map(pos))),o=new THREE.Mesh(g,mat);o.rotation.x=-Math.PI/2;o.position.y=y;o.name=name;root.add(o);return o}
 function box(mat,x,y,z,w,h,d,heading=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(heading);g.translate(x-origin.x,y,z-origin.z);const gs=batches.get(mat)||[];gs.push(g);batches.set(mat,gs)}
 function pole(mat,x,y,z,r,h){const g=round.clone();g.scale(r,h,r);g.translate(x-origin.x,y,z-origin.z);const gs=batches.get(mat)||[];gs.push(g);batches.set(mat,gs)}
 function segment(mat,a,b,y,w,h){const dx=b.x-a.x,dz=b.z-a.z;box(mat,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.04,h,w,Math.atan2(-dz,dx))}
 function sign(text,x,y,z,w,h,heading=0,background='#143f35',foreground='#f8e7c9'){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=120;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,1024,120);ctx.fillStyle=foreground;ctx.font='600 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,60,995);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));o.position.set(x-origin.x,y,z-origin.z);o.rotation.y=heading;o.name=text;root.add(o)}
 surface(precinct,-.015,road,'Mapped terminal grounds')
 const lobbySurface=makeBaramundaLobbyStone();materials.push(lobbySurface.material);textures.push(...lobbySurface.textures)
 const lobbyFloor=surface(p,.08,lobbySurface.material,'Actual building footprint walkable terminal lobby')
 // ShapeGeometry is in the local building X/-Z plane; align the metric
 // tile grid to the existing public entrance rather than world axes.
 const lp=lobbyFloor.geometry.attributes.position,luv=lobbyFloor.geometry.attributes.uv
 for(let i=0;i<lp.count;i++){
  const x=lp.getX(i)-(door.x-origin.x),z=-lp.getY(i)-(door.z-origin.z)
  luv.setXY(i,(x*f.x+z*f.z)/BARAMUNDA_LOBBY_TILE_METERS,(x*inward.x+z*inward.z)/BARAMUNDA_LOBBY_TILE_METERS)
 }
 luv.needsUpdate=true
 const h=13.8
 // Close the formerly single-sided roof with a real, shallow slab.
 const roofSlab=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(pos)),{depth:.22,steps:1,bevelEnabled:false}),white)
 roofSlab.name='Terminal roof';roofSlab.rotation.x=-Math.PI/2;roofSlab.position.y=h-.22;root.add(roofSlab)
 const roofBands=baramundaRoofBandPolygons()
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),heading=Math.atan2(-dz,dx)
  const wall=(u,v,mat,y,hh)=>{const c=(u+v)/2;if(v>u)box(mat,a.x+dx*c,y,a.z+dz*c,l*(v-u),hh,.28,heading)}
  if(i===nearest.i){wall(0,t-4.6/l,glass,2.35,4.7);wall(t+4.6/l,1,glass,2.35,4.7)}else wall(0,1,glass,2.35,4.7)
  const wallMaterial=i===nearest.i?navy:white
  wall(0,1,wallMaterial,8.7,8.0);wall(0,1,silver,13.65,.75)
  const band=pavedPrism(roofBands[i],13.31,12.69),gs=batches.get(wallMaterial)||[];gs.push(band);batches.set(wallMaterial,gs)
  if(i===nearest.i)for(let k=0;k<Math.floor(l/3.3);k++){const u=(k+.5)*3.3/l;if(Math.abs(u-t)*l<9)continue;for(let row=0;row<2;row++)box((row+k)%3===0?navy:(row+k)%3===1?white:glass,a.x+dx*u-inward.x*.21,5.5+row*2,a.z+dz*u-inward.z*.21,3.15,1.85,.08,heading)}
  for(let d=2;d<l-1;d+=3.5){const u=d/l;if(i===nearest.i&&Math.abs(u-t)*l<4.6)continue;box(steel,a.x+dx*u,2.35,a.z+dz*u,.14,4.7,.40,heading);box(grey,a.x+dx*u,9.1,a.z+dz*u,.52,7.4,.55,heading)}
 }
 const head=Math.atan2(-f.z,f.x)
 for(const s of [-1,1])pole(steel,door.x+f.x*s*4.8-inward.x*3.4,2.6,door.z+f.z*s*4.8-inward.z*3.4,.38,5.2)
 // Curved silver canopy and oversized sculptural portal, reconstructed from
 // the supplied terminal references. Continuous steel members support the
 // translucent roof without blocking the mapped foyer/road alignment.
 const frame=(u,v,y)=>new THREE.Vector3(door.x+f.x*u-inward.x*v,y,door.z+f.z*u-inward.z*v)
 function bar3(material,a,b,w,h=w){const dir=b.clone().sub(a),n=dir.length();if(n<.001)return;const g=cube.clone(),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir.normalize());g.scale(w,h,n+.025);g.applyQuaternion(q);g.translate((a.x+b.x)/2-origin.x,(a.y+b.y)/2,(a.z+b.z)/2-origin.z);const gs=batches.get(material)||[];gs.push(g);batches.set(material,gs)}
 const arch=[]
 const arc=(cx,cy,r,a,b)=>{for(let i=0;i<=12;i++){const t=a+(b-a)*i/12;arch.push(frame(cx+Math.cos(t)*r,1.2,cy+Math.sin(t)*r))}}
 arch.push(frame(-29,1.2,.2),frame(-29,1.2,10.8));arc(-23.5,10.8,5.5,Math.PI,Math.PI/2);arch.push(frame(23.5,1.2,16.3));arc(23.5,10.8,5.5,Math.PI/2,0);arch.push(frame(29,1.2,.2))
 for(let i=1;i<arch.length;i++)bar3(silver,arch[i-1],arch[i],1.85,1.85)
 const roofVertices=[],roofIndices=[],N=52,R=8
 for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=j/R,u=Math.cos(a)*30*r,v=9+Math.sin(a)*10*r,y=7.4+2.20*(1-r*r),q=frame(u,v,y);roofVertices.push(q.x-origin.x,q.y,q.z-origin.z);if(j<R&&i<N){const k=j*(N+1)+i;roofIndices.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2)}}
 const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(roofVertices,3));roofGeo.setIndex(roofIndices);roofGeo.computeVertexNormals();const roof=new THREE.Mesh(roofGeo,canopy);roof.name='Broad curved translucent silver-white forecourt canopy';root.add(roof)
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2,b=(i+1)/N*Math.PI*2,A=frame(Math.cos(a)*30,9+Math.sin(a)*10,7.4),B=frame(Math.cos(b)*30,9+Math.sin(b)*10,7.4);bar3(silver,A,B,.64,.67)}
 for(let u=-26;u<=26;u+=4.0){
  const span=10*Math.sqrt(Math.max(0,1-(u/30)**2));let last=null
  for(let v=9-span;v<=9+span+.01;v+=2){const y=7.30+2.2*Math.max(0,1-(u/30)**2-((v-9)/10)**2),q=frame(u,v,y);if(last)bar3(truss,last,q,.13,.15);last=q}
 }
 for(let u=-24;u<=24;u+=6)for(let v=2;v<=14;v+=6){const r=(u/30)**2+((v-9)/10)**2;if(r>.85)continue;const a=frame(u,v,7.16+2.2*(1-r)),bu=u+6,bv=v+6,n=(bu/30)**2+((bv-9)/10)**2;if(n<.95)bar3(truss,a,frame(bu,bv,7.16+2.2*(1-n)),.12)}
 for(const u of [-24,24])for(const v of [6,14]){const a=frame(u,v,0),b=frame(u,v,7.9);bar3(truss,a,b,.76,.76)}
 const fascia=frame(0,1.6,13.25);box(navy,fascia.x,fascia.y,fascia.z,52,2.32,.60,head)
 const icon=frame(-19,2.0,13.25);box(gold,icon.x,icon.y,icon.z,5.5,1.35,.09,head);for(const side of [-1,1]){const w=frame(-19+side*1.75,2.07,12.65);pole(truss,w.x,w.y,w.z,.25,.38)}
 const signP=frame(3,2.0,13.34);sign('ବାବା ସାହେବ ଭୀମରାଓ ଆମ୍ବେଦକର ବସ୍ ଟର୍ମିନାଲ୍',signP.x,signP.y,signP.z,37,1.56,Math.atan2(-inward.x,-inward.z),'#18354e','#f9faf7')
 // Paved pedestrian forecourt and black/white curb rails beside the entry.
 const paved=baramundaPavingPolygons()
 for(const [m,pieces,bottom] of [[tile,paved.pathPieces,-.04],[tile,paved.tilePieces,0],[white,paved.whitePieces,0]]){
  const gs=batches.get(m)||[]
  for(const p of pieces){const g=pavedPrism(p,.07,bottom);if(g.index.count)gs.push(g);else g.dispose()}
  batches.set(m,gs)
 }
 for(const side of [-1,1])for(let i=0;i<11;i++){const q=frame(side*6.8,1+i*1.55,.14);box(i%2?white:asphaltDark,q.x,q.y,q.z,1.25,.24,.30,head)}
 // Mark actual mapped bus circulation lanes and keep boarding aprons broad.
 for(let i=1;i<T.busOnlyRoad.length;i++)segment(white,T.busOnlyRoad[i-1],T.busOnlyRoad[i],.021,.12,.025)
 // Long open-sided, white lattice bus court canopy over contiguous bay rows.
 const rows=new Map();for(const b of bays){const k=b.z.toFixed(3);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(b)}
 for(const row of rows.values()){row.sort((a,b)=>a.x-b.x);let run=[]
  function cover(){if(run.length<4){run=[];return}const x0=run[0].x-2.55,x1=run.at(-1).x+2.55,z=run[0].z
   for(const side of [-1,1]){const zz=z+side*7.7;bar3(white,new THREE.Vector3(x0,7.55,zz),new THREE.Vector3(x1,7.55,zz),.22,.37);bar3(white,new THREE.Vector3(x0,8.35,zz),new THREE.Vector3(x1,8.35,zz),.18,.25)}
   for(let x=x0;x<x1+.1;x+=5.4){bar3(white,new THREE.Vector3(x,7.55,z-7.7),new THREE.Vector3(x,8.55,z),.16,.22);bar3(white,new THREE.Vector3(x,8.55,z),new THREE.Vector3(x,7.55,z+7.7),.16,.22);if(x+5.4<=x1+.1)for(const side of [-1,1])bar3(white,new THREE.Vector3(x,7.55,z+side*7.7),new THREE.Vector3(x+5.4,8.35,z+side*7.7),.12)
    if(Math.round((x-x0)/5.4)%4===0)for(const side of [-1,1])pole(steel,x,3.78,z+side*7.8,.15,7.56)
   }box(canopy,(x0+x1)/2,8.57,z,x1-x0,.13,15.9);run=[]
  }
  for(const b of row){if(run.length&&b.x-run.at(-1).x>5.8)cover();run.push(b)}cover()
 }
 sign('BABA SAHEB BHIMRAO AMBEDKAR BUS TERMINAL',door.x-inward.x*1.0,6.3,door.z-inward.z*1.0,29,1.2,Math.atan2(-inward.x,-inward.z))

 // Numbered marked bays and intercity bus fleet placed off the public
 // walkable lobby. The exact bay positions are game-authored.
 for(const bay of bays){
  for(const x of [-2.4,2.4])box(white,bay.x+x,.025,bay.z,.09,.02,14.4)
  box(white,bay.x,.025,bay.z+7.1,4.8,.02,.10);pole(steel,bay.x-2.2,1.0,bay.z+7.3,.085,2.0)
  sign('BAY '+bay.id,bay.x-2.2,2.0,bay.z+7.3,1.7,.45)
 }
 if(typeof window!=='undefined')loader.loadAsync(new URL('../assets/city-bus.glb',import.meta.url).href).then(({scene})=>{
  if(released){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});return}asset=scene;scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(scene),v=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3())
  for(const bay of bays.filter(q=>q.occupied)){const g=new THREE.Group();g.name='CC0 visitor city bus · bay '+bay.id;g.position.set(bay.x-origin.x,.04,bay.z-origin.z);g.rotation.y=bay.heading;const cloned=scene.clone(true),pivot=new THREE.Group();pivot.position.set(-c.x,-b.min.y,-c.z);pivot.add(cloned);const scale=new THREE.Group();scale.scale.set(2.65/v.x,3.3/v.y,11.8/v.z);scale.add(pivot);g.add(scale);root.add(g)}
 }).catch(()=>{})
 for(const q of amenities){
  if(q.kind==='seat'){box(gold,q.x,.47,q.z,3.5,.18,.65,head);box(gold,q.x,.9,q.z+inward.z*.25,3.5,.58,.16,head);for(const s of [-1,1])box(steel,q.x+f.x*s*1.1,.22,q.z+f.z*s*1.1,.12,.44,.48,head)}
  else {box(wood,q.x,.65,q.z,3.4,1.28,1.8,head);box(tile,q.x,1.34,q.z,3.55,.13,1.9,head);sign(q.kind==='cafe'?'UTKAL AROMA':'TICKETS',q.x-inward.x,2.4,q.z-inward.z,3.7,.66,Math.atan2(-inward.x,-inward.z))}
 }
 // The visible diffuser remains at its original elevation. Its housing
 // is now seated, and each row ties into the solid ceiling with two
 // low-poly suspension rods and connection collars. No runtime lights.
 const fixtureRound=new THREE.CylinderGeometry(1,1,1,8)
 function fixturePole(mat,q,y,r,h){const g=fixtureRound.clone();g.scale(r,h,r);g.translate(q.x-origin.x,y,q.z-origin.z);const gs=batches.get(mat)||[];gs.push(g);batches.set(mat,gs)}
 for(const fixture of baramundaLobbyFixtures()){
  const {center,length,hangers}=fixture
  box(light,center.x,4.4,center.z,length-.2,.06,.12,head)
  box(grey,center.x,4.51,center.z,length,.18,.18,head)
  for(const q of hangers){
   fixturePole(steel,q,4.62,.07,.06)
   fixturePole(steel,q,(4.62+13.55)/2,.026,13.55-4.62)
   fixturePole(steel,q,13.55,.10,.08)
  }
 }
 fixtureRound.dispose()
 for(const [mat,gs] of batches){const g=mergeGeometries(gs),o=new THREE.Mesh(g,mat);o.name='Batched terminal structure';root.add(o);gs.forEach(x=>x.dispose())}
 return {root,bays,release(){released=true;root.removeFromParent();const ge=new Set([cube,round]),ma=new Set(materials),tx=new Set(textures);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ma.add(m);if(m.map)tx.add(m.map)}});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());tx.forEach(t=>t.dispose())}}
}
