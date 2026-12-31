import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {BBI_AIRPORT_T1 as T1,BBI_AIRPORT_T2 as T2,BBI_AIRPORT_LINK_BUILDING as LINK,BBI_AIRPORT_SQUARE as SQUARE,BBI_AIRPORT_PARKING as PARKING,BBI_AIRPORT_POINTS,BBI_AIRPORT_LENGTH,BBI_AIRPORT_STOPS,BBI_AIRPORT_RETURN_POINTS,BBI_AIRPORT_RETURN_LENGTH,BBI_AIRPORT_ROAD_NETWORK,bbiAirportAt,bbiAirportReturnAt} from './bbiAirportRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {OLD_TOWN_BBS,OLD_TOWN_EXIT} from './oldTownRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
export const BBI_VISITOR_PAVEMENT_Y=.08
const PUBLIC_APPROACH_HALF=5.2,PUBLIC_FORECOURT_RADIUS=6.4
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
 let width=id==='biju-patnaik-airport'?22:16,depth=id==='biju-patnaik-airport'?27:20
 const fits=()=>[1,depth/2,depth].every(z=>[-width/2+.45,0,width/2-.45].every(x=>{const q=world(x,z);return pointInRing(q.x,q.z,ring)}))
 while(!fits()&&depth>7.5){depth-=.5}
 while(!fits()&&width>6.2){width=Math.max(6.2,width-.5)}
 const inside=world(0,depth/2),path=[p,door,inside],amenities=[{x:-width*.32,z:depth*.55},{x:width*.32,z:depth*.55}]
 const walkable=(x,z,r=.28)=>{const l=local(x,z),within=pointInRing(x,z,ring)
  // Public facade is solid except the actual 5.4m opening. Door approach
  // widens outside the jambs, not through the glass wall.
  if(Math.abs(l.z)<.18+r&&Math.abs(l.x)>2.7-r)return false
  if(l.z>=0&&within)return Math.abs(l.x)<width/2-r&&l.z<depth-r&&!amenities.some(q=>Math.abs(l.x-q.x)<.45+r&&Math.abs(l.z-q.z)<.7+r)
  return pathDistance(x,z,path)<PUBLIC_APPROACH_HALF-r||dist({x,z},p)<PUBLIC_FORECOURT_RADIUS-r
 }
 return {id,name,terminal:t,ring,e,u,door,f,n,depth,width,inside,path,world,local,amenities,walkable,walkHeight:()=>.08,insidePublic:(x,z)=>{const l=local(x,z);return l.z>0&&l.z<depth&&Math.abs(l.x)<width/2}}
}
export const BBI_PUBLIC_LOBBIES=[lobby(T1,'biju-patnaik-airport','Biju Patnaik Airport · Terminal 1'),lobby(T2,'airport-t2','International Terminal 2')]
export function bbiPublicSurface(x,z,r=.25){return BBI_PUBLIC_LOBBIES.some(l=>l.walkable(x,z,r))?BBI_VISITOR_PAVEMENT_Y:null}
export const BBI_VISIT_STOPS=BBI_AIRPORT_STOPS.map(s=>{
 const l=BBI_PUBLIC_LOBBIES.find(l=>l.id===s.id)
 return {...s,name:l?.name??'Airport Square',walkable:l?.walkable??((x,z,r=.28)=>dist({x,z},s.park)<10-r&&roadDistance(x,z)<12),walkHeight:()=>.08,inside:()=>false,publicLobby:l?.inside}
})
// Continuous, closed rectangular rib with separate side normals, preserving the
// authored sweep and fitting all cap corners into the actual triangulated roof.
export function bbiCanopyRibSpec(l){
 const domestic=l.id==='biju-patnaik-airport',span=Math.min(domestic?64:36,Math.max(12,l.e.l-1)),rise=domestic?16.8:13.6,nx=Math.ceil(span/2),nz=8
 const height=(x,z)=>rise+1.65*Math.cos(x/span*Math.PI*2)+1.7*Math.cos((z+2.4)/6.6*Math.PI/2)
 const top=(x,z)=>{const X=(x+span/2)*nx/span,Z=(z+9)*nz/9,i=Math.min(nx-1,Math.max(0,Math.floor(X))),j=Math.min(nz-1,Math.max(0,Math.floor(Z))),a=X-i,b=Z-j,x0=-span/2+i*span/nx,x1=x0+span/nx,z0=-9+j*9/nz,z1=z0+9/nz
  const h00=height(x0,z0),h10=height(x1,z0),h01=height(x0,z1),h11=height(x1,z1)
  return a+b<=1?h00+a*(h10-h00)+b*(h01-h00):h11+(1-a)*(h01-h11)+(1-b)*(h10-h11)
 }
 const zAt=t=>-6.3-2.4*Math.sin(t*Math.PI*.7),seat=(x,z)=>top(x,z)-.22+.045,ground=-.045,half=.115
 const offsets=[[-half,-half],[-half,half],[half,half],[half,-half]]
 if(l.f.x*l.n.z-l.f.z*l.n.x<0)offsets.reverse()
 const pairs=[]
 for(let k=-span/2+2;k<span/2;k+=7.2){if(Math.abs(k)<3.2)continue
  const ribs=[k-.4,k+.4].map(x=>{
   const rings=Array.from({length:29},(_,i)=>{const t=i/28,z=zAt(t);return offsets.map(([dx,dz])=>{const p=l.world(x+dx,z+dz);return {x:p.x-origin.x,z:p.z-origin.z,y:ground+(seat(x+dx,zAt(1)+dz)-ground)*t}})})
   const expanded=.195,clear=[-expanded,0,expanded].every(dx=>[-expanded,0,expanded].every(dz=>{const p=l.world(x+dx,zAt(0)+dz);return !l.walkable(p.x,p.z,0)}))
   // One original T2 foot borders the unbuffered walking envelope; never widen it.
   return {x,rings,plateWidth:clear?.39:.23,yAt:t=>ground+(seat(x,zAt(1))-ground)*t}
  })
  pairs.push({k,ribs,rungs:Array.from({length:6},(_,i)=>{const t=(i+1)/7;return {a:l.world(ribs[0].x,zAt(t)),b:l.world(ribs[1].x,zAt(t)),ay:ribs[0].yAt(t),by:ribs[1].yAt(t)}})})
 }
 return {span,top,zAt,ground,pairs}
}
export function bbiContinuousRibGeometry(rings){
 const v=[],uv=[],ix=[]
 const point=p=>{v.push(p.x,p.y,p.z)}
 // Four independently smoothed faces, with coincident sharp vertical edges.
 for(let j=0;j<4;j++){const k=(j+1)%4,start=v.length/3
  for(let i=0;i<rings.length;i++){point(rings[i][j]);point(rings[i][k]);uv.push(0,i/(rings.length-1),1,i/(rings.length-1));if(i<rings.length-1){const a=start+2*i;ix.push(a,a+1,a+3,a,a+3,a+2)}}
 }
 for(const end of [0,rings.length-1]){const start=v.length/3;for(const p of rings[end])point(p);uv.push(0,0,0,1,1,1,1,0);if(end===0)ix.push(start,start+2,start+1,start,start+3,start+2);else ix.push(start,start+1,start+2,start,start+2,start+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g
}
export function makeBbiAirportScene(parent){
 const root=new THREE.Group();root.name='Bhubaneswar Airport public visitor district';parent.add(root)
 const mat=(c,p={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...p}),white=mat(0xe9e8df),glass=mat(0x6999aa,{metalness:.32,roughness:.22}),steel=mat(0xbac5c9,{metalness:.65,roughness:.28}),roof=mat(0x9ca8ae,{metalness:.5}),tile=mat(0xdedbd0,{roughness:.4}),asphalt=mat(0x525b5f),leaf=mat(0x6b885d),gold=mat(0xd5b770),wood=mat(0xa58259),dark=mat(0x163e38),light=new THREE.MeshBasicMaterial({color:0xffedcf})
 const materials=[white,glass,steel,roof,tile,asphalt,leaf,gold,wood,dark,light],cube=new THREE.BoxGeometry(),batches=new Map(),textures=[]
 function box(m,x,y,z,w,h,d,angle=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x-origin.x,y,z-origin.z);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
 function segment(m,a,b,y,h,d){const dx=b.x-a.x,dz=b.z-a.z;box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.025,h,d,Math.atan2(-dz,dx))}
 function surface(r,y,m,name,thickness=0){const shape=new THREE.Shape(r.map(q=>new THREE.Vector2(q.x-origin.x,-(q.z-origin.z)))),g=thickness?new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:1}):new THREE.ShapeGeometry(shape);if(thickness)g.translate(0,0,-thickness);const o=new THREE.Mesh(g,m);o.name=name;o.rotation.x=-Math.PI/2;o.position.y=y;root.add(o)}
 function sign(text,p,y,w,h,angle){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#173e39';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#f8e7c9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px Arial';ctx.fillText(text,512,64,980);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));o.position.set(p.x-origin.x,y,p.z-origin.z);o.rotation.y=angle;o.name=text;root.add(o)}
 const all=[...BBI_AIRPORT_POINTS,...BBI_AIRPORT_RETURN_POINTS],x0=Math.min(...all.map(p=>p.x))-150,x1=Math.max(...all.map(p=>p.x))+150,z0=Math.min(...all.map(p=>p.z))-150,z1=Math.max(...all.map(p=>p.z))+150
 surface([{x:x0,z:z0},{x:x1,z:z0},{x:x1,z:z1},{x:x0,z:z1}],-.04,leaf,'City district ground')
 for(const p of PARKING)surface(p.footprint,-.008,asphalt,'Mapped surface parking')
 for(const l of BBI_PUBLIC_LOBBIES){
  const {ring,e,u,f,n,door,world,terminal:t,depth,width}=l,dom=l.id==='biju-patnaik-airport',h=dom?23:18,angle=Math.atan2(-f.z,f.x),face=Math.atan2(-n.x,-n.z)
  surface(ring,.08,tile,l.name+' floor');surface(ring,h,roof,l.name+' airport roof',.28)
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z,ll=Math.hypot(dx,dz),ang=Math.atan2(-dz,dx)
   const wall=(p,q,m,y,hh)=>{if(q<=p)return;box(m,a.x+dx*(p+q)/2,y,a.z+dz*(p+q)/2,ll*(q-p),hh,.23,ang)}
   if(i===e.i){wall(0,u-2.7/ll,glass,2.8,5.6);wall(u+2.7/ll,1,glass,2.8,5.6)}else wall(0,1,glass,2.8,5.6)
   wall(0,1,glass,h/2+2.8,h-5.6)
   wall(0,1,white,h-1.15,2.3)
   for(let d=1.4;d<ll;d+=2.8){if(i===e.i&&Math.abs(d-u*ll)<2.8)continue;const k=d/ll;box(steel,a.x+dx*k,h/2,a.z+dz*k,.14,h-.6,.32,ang)}
  }
  // Actual frontage-inspired modular glass and white steel canopy. The
  // cultural display, seating and visitor foyer are entirely game-authored.
  const frontSpan=Math.min(dom?64:36,Math.max(12,e.l-1)),rise=dom?16.8:13.6
  // The real terminal outline is retained; this large wave canopy and
  // swept white paired ribs are original visual interpretations.
  const canopyY=(x,z)=>rise+1.65*Math.cos(x/frontSpan*Math.PI*2)+1.7*Math.cos((z+2.4)/6.6*Math.PI/2)
  const v=[],ix=[],nx=Math.ceil(frontSpan/2),nz=8
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=-frontSpan/2+i*frontSpan/nx,z=-9+j*9/nz,q=world(x,z);v.push(q.x-origin.x,canopyY(x,z),q.z-origin.z);if(i<nx&&j<nz){const k=i*(nz+1)+j;ix.push(k,k+nz+1,k+1,k+1,k+nz+1,k+nz+2)}}
  // Preserve the exact authored wave top, add an underside and closed edge fascia.
  const count=v.length/3,base=v.slice(),shell=[],edges=new Map(),a0=ix[0]*3,b0=ix[1]*3,c0=ix[2]*3;
  const upward=(base[b0+2]-base[a0+2])*(base[c0]-base[a0])-(base[b0]-base[a0])*(base[c0+2]-base[a0+2])>0
  for(let i=0;i<count;i++)v.push(base[i*3],base[i*3+1]-.22,base[i*3+2])
  for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+(upward?1:2)],c=ix[i+(upward?2:1)];shell.push(a,b,c,c+count,b+count,a+count);for(const [u,w] of [[a,b],[b,c],[c,a]]){const key=Math.min(u,w)+':'+Math.max(u,w);if(edges.has(key))edges.delete(key);else edges.set(key,[u,w])}}
  for(const [u,w] of edges.values())shell.push(w,u,u+count,w,u+count,w+count)
  const canopy=new THREE.BufferGeometry();canopy.setAttribute('position',new THREE.Float32BufferAttribute(v,3));canopy.setIndex(shell);canopy.computeVertexNormals();const canopyMesh=new THREE.Mesh(canopy,roof);canopyMesh.name='Departure terminal sweeping silver canopy';root.add(canopyMesh)
  function rib(m,a,ay,b,by,t){const A=new THREE.Vector3(a.x-origin.x,ay,a.z-origin.z),B=new THREE.Vector3(b.x-origin.x,by,b.z-origin.z),g=cube.clone(),d=B.clone().sub(A);g.scale(t,d.length(),t);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
  const support=bbiCanopyRibSpec(l);
  for(const pair of support.pairs){
   for(const column of pair.ribs){
    if(!batches.has(white))batches.set(white,[]);batches.get(white).push(bbiContinuousRibGeometry(column.rings))
    const p=world(column.x,support.zAt(0));box(steel,p.x,.005,p.z,column.plateWidth,.10,column.plateWidth,angle)
   }
   for(const rung of pair.rungs)rib(steel,rung.a,rung.ay,rung.b,rung.by,.12)
  }
  sign(dom?'BIJU PATNAIK INTERNATIONAL AIRPORT · T1':'INTERNATIONAL TERMINAL · T2',world(0,-.19),9.3,Math.min(frontSpan,30),1.55,face)
  const rearA=world(-width/2,depth),rearB=world(width/2,depth);segment(wood,rearA,rearB,(h-1)/2,h-1,.20)
  for(const x of [-width/2,width/2])segment(white,world(x,0),world(x,depth),(h-1)/2,h-1,.16)
  sign('EXPLORE ODISHA · Visitor gallery',world(0,depth-.12),3.3,5.8,.76,face)
  for(const q of l.amenities){const p=world(q.x,q.z);box(gold,p.x,.46,p.z,.87,.18,1.38,angle);box(steel,p.x,.2,p.z,.75,.4,1.24,angle)}
  // Match the actual sidewalk solver: broad solid public forecourt and
  // capsule-ended walkway on the approach to the real open entrance.
  for(let i=1;i<l.path.length;i++)segment(tile,l.path[i-1],l.path[i],.025,.11,PUBLIC_APPROACH_HALF*2)
  for(const q of l.path){const r=q===l.path[0]?PUBLIC_FORECOURT_RADIUS:PUBLIC_APPROACH_HALF,ring=Array.from({length:40},(_,i)=>({x:q.x+Math.cos(i*Math.PI/20)*r,z:q.z+Math.sin(i*Math.PI/20)*r}));surface(ring,BBI_VISITOR_PAVEMENT_Y+.003,tile,'Solid visitor arrival forecourt and approach corner')}
  for(let x=-width/2+.7;x<=width/2-.7;x+=1.4){const p=world(x,depth-.5);box(dark,p.x,1.55,p.z,.55,.95,.10,angle)} // simple Odisha-style geometric exhibition panels
  const p=world(0,depth*.50);box(light,p.x,h-2,p.z,width-.65,.12,.25,angle)
 }
 surface(LINK.footprint,12,roof,'Mapped link building roof',.28)
 for(let i=1;i<LINK.footprint.length;i++)segment(glass,LINK.footprint[i-1],LINK.footprint[i],6,12,.26)
 const q=SQUARE.center;box(leaf,q.x,.18,q.z,12,.36,12);box(steel,q.x,1.4,q.z,4.5,2.7,4.5);sign('AIRPORT SQUARE',q,3.2,6.5,.8,0)
 const blocked=(x,z,r)=>[T1.footprint,T2.footprint,LINK.footprint,...PARKING.map(p=>p.footprint)].some(p=>pointInRing(x,z,p)||ringDistance(x,z,p)<r+10)||dist({x,z},OLD_TOWN_BBS.center)<80+r||dist({x,z},SQUARE.center)<30+r
 const urban=createOldTownUrban(root,{origin,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,stops:BBI_VISIT_STOPS,pointBlocked:blocked,nearRoad:roadDistance,network:BBI_AIRPORT_ROAD_NETWORK})
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);station.root.position.set(p.x-origin.x+Math.sin(heading)*4,0,p.z-origin.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)
 for(const [m,gs] of batches){const o=new THREE.Mesh(mergeGeometries(gs),m);o.name='Batched airport facade and public foyer';root.add(o);gs.forEach(g=>g.dispose())}
 return {root,setOrigin(p){root.position.set(origin.x-p.x,0,origin.z-p.z)},release(){station.release();urban.release();const gs=new Set([cube]);root.traverse(o=>{if(o.geometry)gs.add(o.geometry)});gs.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
export const BBI_AIRPORT_DESTINATION={id:'bbi-airport-district',name:'Bhubaneswar Airport',road:'Airport Square · Biju Patnaik Airport T1 & T2',connectedOnly:true,exit:OLD_TOWN_EXIT,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,points:BBI_AIRPORT_POINTS,center:T1.center,park:T1.publicApproach,stops:BBI_VISIT_STOPS,returnAt:bbiAirportReturnAt,returnLength:BBI_AIRPORT_RETURN_LENGTH,returnPoints:BBI_AIRPORT_RETURN_POINTS,returnTarget:'old-town',returnLabel:'Return to railway station',walkable:BBI_VISIT_STOPS[1].walkable,inside:()=>false,makeScene:makeBbiAirportScene}
