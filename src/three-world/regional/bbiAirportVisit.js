import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {BBI_AIRPORT_T1 as T1,BBI_AIRPORT_T2 as T2,BBI_AIRPORT_LINK_BUILDING as LINK,BBI_AIRPORT_SQUARE as SQUARE,BBI_AIRPORT_PARKING as PARKING,BBI_AIRPORT_POINTS,BBI_AIRPORT_LENGTH,BBI_AIRPORT_STOPS,BBI_AIRPORT_RETURN_POINTS,BBI_AIRPORT_RETURN_LENGTH,BBI_AIRPORT_ROAD_NETWORK,bbiAirportAt,bbiAirportReturnAt} from './bbiAirportRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {OLD_TOWN_BBS,OLD_TOWN_EXIT} from './oldTownRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
const origin=T1.center,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function projection(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(l*l||1)));return {u,l,d:Math.hypot(x-a.x-dx*u,z-a.z-dz*u)}}
const pathDistance=(x,z,pts)=>Math.min(...pts.slice(1).map((b,i)=>projection(x,z,pts[i],b).d))
const roadDistance=(x,z)=>Math.min(...BBI_AIRPORT_ROAD_NETWORK.map(r=>pathDistance(x,z,r.points)))
function lobby(t,id,name){
 // Only the visitor entrance and invented public exhibition lobby are
 // walkable. This is a game interpretation, not an airport interior plan.
 const ring=t.footprint.slice(0,-1),p=t.publicApproach
 const edges=ring.map((a,i)=>({a,b:ring[(i+1)%ring.length],i,...projection(p.x,p.z,a,ring[(i+1)%ring.length])})).filter(e=>e.l>7).sort((a,b)=>a.d-b.d)
 const e=edges[0],f={x:(e.b.x-e.a.x)/e.l,z:(e.b.z-e.a.z)/e.l},u=Math.max(3.2/e.l,Math.min(1-3.2/e.l,e.u)),door={x:e.a.x+(e.b.x-e.a.x)*u,z:e.a.z+(e.b.z-e.a.z)*u},side=pointInRing(door.x-f.z*2,door.z+f.x*2,ring)?1:-1,n={x:-f.z*side,z:f.x*side}
 const world=(x,z)=>({x:door.x+f.x*x+n.x*z,z:door.z+f.z*x+n.z*z}),local=(x,z)=>({x:(x-door.x)*f.x+(z-door.z)*f.z,z:(x-door.x)*n.x+(z-door.z)*n.z})
 let depth=9;while(depth>3&&![-2.4,2.4].every(x=>pointInRing(world(x,depth).x,world(x,depth).z,ring)))depth-=.5
 const width=6.2;const inside=world(0,depth/2),path=[p,door,inside],amenities=[{x:-2,z:depth*.55},{x:2,z:depth*.55}]
 const walkable=(x,z,r=.28)=>{const l=local(x,z);if(l.z>=0&&pointInRing(x,z,ring))return Math.abs(l.x)<width/2-r&&l.z<depth-r&&!amenities.some(q=>Math.abs(l.x-q.x)<.45+r&&Math.abs(l.z-q.z)<.7+r);return pathDistance(x,z,path)<3.5-r||dist({x,z},p)<5-r}
 return {id,name,terminal:t,ring,e,u,door,f,n,depth,width,inside,path,world,local,amenities,walkable,walkHeight:()=>.08,insidePublic:(x,z)=>{const l=local(x,z);return l.z>0&&l.z<depth&&Math.abs(l.x)<width/2}}
}
export const BBI_PUBLIC_LOBBIES=[lobby(T1,'biju-patnaik-airport','Biju Patnaik Airport · Terminal 1'),lobby(T2,'airport-t2','International Terminal 2')]
export const BBI_VISIT_STOPS=BBI_AIRPORT_STOPS.map(s=>{
 const l=BBI_PUBLIC_LOBBIES.find(l=>l.id===s.id)
 return {...s,name:l?.name??'Airport Square',walkable:l?.walkable??((x,z,r=.28)=>dist({x,z},s.park)<10-r&&roadDistance(x,z)<12),walkHeight:()=>.08,inside:()=>false,publicLobby:l?.inside}
})
export function makeBbiAirportScene(parent){
 const root=new THREE.Group();root.name='Bhubaneswar Airport public visitor district';parent.add(root)
 const mat=(c,p={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...p}),white=mat(0xe9e8df),glass=mat(0x6999aa,{metalness:.32,roughness:.22}),steel=mat(0xbac5c9,{metalness:.65,roughness:.28}),roof=mat(0x9ca8ae,{metalness:.5}),tile=mat(0xdedbd0,{roughness:.4}),asphalt=mat(0x525b5f),leaf=mat(0x6b885d),gold=mat(0xd5b770),wood=mat(0xa58259),dark=mat(0x163e38),light=new THREE.MeshBasicMaterial({color:0xffedcf})
 const materials=[white,glass,steel,roof,tile,asphalt,leaf,gold,wood,dark,light],cube=new THREE.BoxGeometry(),batches=new Map(),textures=[]
 function box(m,x,y,z,w,h,d,angle=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x-origin.x,y,z-origin.z);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
 function segment(m,a,b,y,h,d){const dx=b.x-a.x,dz=b.z-a.z;box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.025,h,d,Math.atan2(-dz,dx))}
 function surface(r,y,m,name){const g=new THREE.ShapeGeometry(new THREE.Shape(r.map(q=>new THREE.Vector2(q.x-origin.x,-(q.z-origin.z))))),o=new THREE.Mesh(g,m);o.name=name;o.rotation.x=-Math.PI/2;o.position.y=y;root.add(o)}
 function sign(text,p,y,w,h,angle){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#173e39';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#f8e7c9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px Arial';ctx.fillText(text,512,64,980);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));o.position.set(p.x-origin.x,y,p.z-origin.z);o.rotation.y=angle;o.name=text;root.add(o)}
 const all=[...BBI_AIRPORT_POINTS,...BBI_AIRPORT_RETURN_POINTS],x0=Math.min(...all.map(p=>p.x))-150,x1=Math.max(...all.map(p=>p.x))+150,z0=Math.min(...all.map(p=>p.z))-150,z1=Math.max(...all.map(p=>p.z))+150
 surface([{x:x0,z:z0},{x:x1,z:z0},{x:x1,z:z1},{x:x0,z:z1}],-.04,leaf,'City district ground')
 for(const p of PARKING)surface(p.footprint,-.008,asphalt,'Mapped surface parking')
 for(const l of BBI_PUBLIC_LOBBIES){
  const {ring,e,u,f,n,door,world,terminal:t,depth,width}=l,dom=l.id==='biju-patnaik-airport',h=dom?14.5:10.5,angle=Math.atan2(-f.z,f.x),face=Math.atan2(-n.x,-n.z)
  surface(ring,.08,tile,l.name+' floor');surface(ring,h,roof,l.name+' airport roof')
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z,ll=Math.hypot(dx,dz),ang=Math.atan2(-dz,dx)
   const wall=(p,q,m,y,hh)=>{if(q<=p)return;box(m,a.x+dx*(p+q)/2,y,a.z+dz*(p+q)/2,ll*(q-p),hh,.23,ang)}
   if(i===e.i){wall(0,u-2.7/ll,glass,2.8,5.6);wall(u+2.7/ll,1,glass,2.8,5.6)}else wall(0,1,glass,2.8,5.6)
   wall(0,1,white,h/2+2.8,h-5.6)
   wall(0,1,steel,h-.17,.34)
   for(let d=1.4;d<ll;d+=2.8){if(i===e.i&&Math.abs(d-u*ll)<2.8)continue;const k=d/ll;box(steel,a.x+dx*k,2.8,a.z+dz*k,.14,5.6,.32,ang)}
  }
  // Actual frontage-inspired modular glass and white steel canopy. The
  // cultural display, seating and visitor foyer are entirely game-authored.
  const frontSpan=Math.min(26,Math.max(12,e.l-1))
  for(let k=-frontSpan/2;k<frontSpan/2;k+=.65){
   const q=world(k,-2.4),s=k/(frontSpan/2);box(roof,q.x,6.3+.48*(1-s*s),q.z,.68,.18,5.1,angle)
  }
  for(const k of [-frontSpan*.38,frontSpan*.38]){
   const a=world(k,-4.3),b=world(k-1.2,-2.2),c=world(k+1.2,-2.2);box(white,a.x,2.2,a.z,.38,4.4,.38)
   for(const p of [b,c]){const A=new THREE.Vector3(a.x-origin.x,4.4,a.z-origin.z),B=new THREE.Vector3(p.x-origin.x,6.45,p.z-origin.z),g=cube.clone(),v=B.clone().sub(A);g.scale(.32,v.length(),.32);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);if(!batches.has(white))batches.set(white,[]);batches.get(white).push(g)}
  }
  sign(dom?'BIJU PATNAIK INTERNATIONAL AIRPORT · T1':'INTERNATIONAL TERMINAL · T2',world(0,-.19),7.3,Math.min(frontSpan,23),1.25,face)
  const rearA=world(-width/2,depth),rearB=world(width/2,depth);segment(wood,rearA,rearB,2.55,5.1,.20)
  for(const x of [-width/2,width/2])segment(white,world(x,0),world(x,depth),2.55,5.1,.16)
  sign('EXPLORE ODISHA · Visitor gallery',world(0,depth-.12),3.3,5.8,.76,face)
  for(const q of l.amenities){const p=world(q.x,q.z);box(gold,p.x,.46,p.z,.87,.18,1.38,angle);box(steel,p.x,.2,p.z,.75,.4,1.24,angle)}
  for(let i=1;i<l.path.length;i++)segment(tile,l.path[i-1],l.path[i],.025,.11,6.8)
  for(let x=-2.2;x<=2.2;x+=.85){const p=world(x,depth-.5);box(dark,p.x,1.55,p.z,.55,.95,.10,angle)} // simple Odisha-style geometric exhibition panels
  const p=world(0,depth*.50);box(light,p.x,4.8,p.z,5.6,.065,.15,angle)
 }
 surface(LINK.footprint,12,roof,'Mapped link building roof')
 for(let i=1;i<LINK.footprint.length;i++)segment(glass,LINK.footprint[i-1],LINK.footprint[i],6,12,.26)
 const q=SQUARE.center;box(leaf,q.x,.18,q.z,12,.36,12);box(steel,q.x,1.4,q.z,4.5,2.7,4.5);sign('AIRPORT SQUARE',q,3.2,6.5,.8,0)
 const blocked=(x,z,r)=>[T1.footprint,T2.footprint,LINK.footprint,...PARKING.map(p=>p.footprint)].some(p=>pointInRing(x,z,p)||ringDistance(x,z,p)<r+10)||dist({x,z},OLD_TOWN_BBS.center)<80+r||dist({x,z},SQUARE.center)<30+r
 const urban=createOldTownUrban(root,{origin,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,stops:BBI_VISIT_STOPS,pointBlocked:blocked,nearRoad:roadDistance,network:BBI_AIRPORT_ROAD_NETWORK})
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);station.root.position.set(p.x-origin.x+Math.sin(heading)*4,0,p.z-origin.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)
 for(const [m,gs] of batches){const o=new THREE.Mesh(mergeGeometries(gs),m);o.name='Batched airport facade and public foyer';root.add(o);gs.forEach(g=>g.dispose())}
 return {root,setOrigin(p){root.position.set(origin.x-p.x,0,origin.z-p.z)},release(){station.release();urban.release();const gs=new Set([cube]);root.traverse(o=>{if(o.geometry)gs.add(o.geometry)});gs.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
export const BBI_AIRPORT_DESTINATION={id:'bbi-airport-district',name:'Bhubaneswar Airport',road:'Airport Square · Biju Patnaik Airport T1 & T2',connectedOnly:true,exit:OLD_TOWN_EXIT,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,points:BBI_AIRPORT_POINTS,center:T1.center,park:T1.publicApproach,stops:BBI_VISIT_STOPS,returnAt:bbiAirportReturnAt,returnLength:BBI_AIRPORT_RETURN_LENGTH,returnPoints:BBI_AIRPORT_RETURN_POINTS,returnTarget:'old-town',returnLabel:'Return to railway station',walkable:BBI_VISIT_STOPS[1].walkable,inside:()=>false,makeScene:makeBbiAirportScene}
