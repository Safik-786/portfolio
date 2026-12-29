import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {BARAMUNDA_TERMINAL as T} from './baramundaRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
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
export function terminalWalkable(x,z,r=.28){
 const inHall=pointInRing(x,z,p),l=local(x,z)
 if(bays.some(b=>Math.abs(x-b.x)<2.5+r&&Math.abs(z-b.z)<7.3+r))return false
 if(amenities.some(q=>Math.abs(x-q.x)<1.8+r&&Math.abs(z-q.z)<1.0+r))return false
 if(inHall){if(ringDistance(x,z,p)<.45+r&&!(Math.abs(l.along)<4.2-r&&Math.abs(l.depth)<2))return false;return true}
 return pathDistance(x,z,BARAMUNDA_PUBLIC_PATH)<4.2-r||Math.hypot(x-T.publicApproach.x,z-T.publicApproach.z)<9
}
export function buildBaramundaTerminal(parent,base){
 const root=new THREE.Group();root.name='Baramunda Babasaheb Bhimrao Ambedkar ISBT';root.position.set(origin.x-base.x,0,origin.z-base.z);parent.add(root)
 const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...opts}),tile=mat(0xe1dacd,{roughness:.35}),road=mat(0x565a5b),white=mat(0xe8e6df),grey=mat(0x9fa4a6,{metalness:.2}),glass=mat(0x72949e,{metalness:.25,roughness:.29}),steel=mat(0xa0afb5,{metalness:.55}),dark=mat(0x203e37),green=mat(0x819565),gold=mat(0xe0bf83),wood=mat(0xa27e59),light=new THREE.MeshBasicMaterial({color:0xffefd5})
 const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,16),batches=new Map(),textures=[],materials=[tile,road,white,grey,glass,steel,dark,green,gold,wood,light],loader=new GLTFLoader()
 let released=false,asset=null
 const pos=q=>new THREE.Vector2(q.x-origin.x,-(q.z-origin.z))
 function surface(ring,y,mat,name){const g=new THREE.ShapeGeometry(new THREE.Shape(ring.map(pos))),o=new THREE.Mesh(g,mat);o.rotation.x=-Math.PI/2;o.position.y=y;o.name=name;root.add(o);return o}
 function box(mat,x,y,z,w,h,d,heading=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(heading);g.translate(x-origin.x,y,z-origin.z);const gs=batches.get(mat)||[];gs.push(g);batches.set(mat,gs)}
 function pole(mat,x,y,z,r,h){const g=round.clone();g.scale(r,h,r);g.translate(x-origin.x,y,z-origin.z);const gs=batches.get(mat)||[];gs.push(g);batches.set(mat,gs)}
 function segment(mat,a,b,y,w,h){const dx=b.x-a.x,dz=b.z-a.z;box(mat,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.04,h,w,Math.atan2(-dz,dx))}
 function sign(text,x,y,z,w,h,heading=0){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=120;const ctx=c.getContext('2d');ctx.fillStyle='#143f35';ctx.fillRect(0,0,1024,120);ctx.fillStyle='#f8e7c9';ctx.font='600 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,60,995);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));o.position.set(x-origin.x,y,z-origin.z);o.rotation.y=heading;o.name=text;root.add(o)}
 surface(precinct,-.015,road,'Mapped terminal grounds')
 surface(p,.08,tile,'Actual building footprint walkable terminal lobby')
 const h=13.8;surface(p,h,white,'Terminal roof')
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),heading=Math.atan2(-dz,dx)
  const wall=(u,v,mat,y,hh)=>{const c=(u+v)/2;if(v>u)box(mat,a.x+dx*c,y,a.z+dz*c,l*(v-u),hh,.28,heading)}
  if(i===nearest.i){wall(0,t-4.6/l,glass,2.35,4.7);wall(t+4.6/l,1,glass,2.35,4.7)}else wall(0,1,glass,2.35,4.7)
  wall(0,1,white,8.7,8.0);wall(0,1,grey,13.65,.75)
  for(let d=2;d<l-1;d+=3.5){const u=d/l;if(i===nearest.i&&Math.abs(u-t)*l<4.6)continue;box(steel,a.x+dx*u,2.35,a.z+dz*u,.14,4.7,.40,heading);box(grey,a.x+dx*u,9.1,a.z+dz*u,.52,7.4,.55,heading)}
 }
 const head=Math.atan2(-f.z,f.x)
 for(const s of [-1,1])pole(steel,door.x+f.x*s*4.8-inward.x*3.4,2.6,door.z+f.z*s*4.8-inward.z*3.4,.38,5.2)
 box(grey,door.x-inward.x*2.1,5.15,door.z-inward.z*2.1,12.5,.45,6,head)
 sign('BABA SAHEB BHIMRAO AMBEDKAR BUS TERMINAL',door.x-inward.x*1.0,6.3,door.z-inward.z*1.0,29,1.2,Math.atan2(-inward.x,-inward.z))
 for(let i=1;i<BARAMUNDA_PUBLIC_PATH.length;i++)segment(tile,BARAMUNDA_PUBLIC_PATH[i-1],BARAMUNDA_PUBLIC_PATH[i],.015,8.1,.11)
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
 for(let d=14;d<70;d+=9){const x=door.x+inward.x*d,z=door.z+inward.z*d;if(pointInRing(x,z,p)){box(light,x,4.4,z,6.5,.06,.12,head);box(grey,x,4.55,z,6.7,.18,.18,head)}}
 for(const [mat,gs] of batches){const g=mergeGeometries(gs),o=new THREE.Mesh(g,mat);o.name='Batched terminal structure';root.add(o);gs.forEach(x=>x.dispose())}
 return {root,bays,release(){released=true;root.removeFromParent();const ge=new Set([cube,round]),ma=new Set(materials),tx=new Set(textures);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){ma.add(m);if(m.map)tx.add(m.map)}});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());tx.forEach(t=>t.dispose())}}
}
