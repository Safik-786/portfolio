import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {BBI_AIRPORT_T1 as T1,BBI_AIRPORT_T2 as T2,BBI_AIRPORT_LINK_BUILDING as LINK,BBI_AIRPORT_SQUARE as SQUARE,BBI_AIRPORT_PARKING as PARKING,BBI_AIRPORT_POINTS,BBI_AIRPORT_LENGTH,BBI_AIRPORT_STOPS,BBI_AIRPORT_RETURN_POINTS,BBI_AIRPORT_RETURN_LENGTH,BBI_AIRPORT_ROAD_NETWORK,bbiAirportAt,bbiAirportReturnAt} from './bbiAirportRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {OLD_TOWN_BBS,OLD_TOWN_EXIT} from './oldTownRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
import {makeCounterStaff} from '../counterStaff.js'
import {makeBaramundaLobbyStone,BARAMUNDA_LOBBY_TILE_METERS} from './baramundaLobbyStone.js'
import {BBI_GRAND_HALL_EAVE,bbiGrandRoofHeight,makeBbiGrandHallRoofGeometry} from './bbiGrandHallRoof.js'
import pavement from './bbiPublicPavement.json' with {type:'json'}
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
 let width=id==='biju-patnaik-airport'?64:38,depth=id==='biju-patnaik-airport'?56:46
 const fits=()=>[1,depth/2,depth].every(z=>[-width/2+.45,0,width/2-.45].every(x=>{const q=world(x,z);return pointInRing(q.x,q.z,ring)}))
 while(!fits()&&depth>7.5){depth-=.5}
 while(!fits()&&width>6.2){width=Math.max(6.2,width-.5)}
 const inside=world(0,depth/2),path=[p,door,inside],front=ring.map(q=>local(q.x,q.z)).filter(q=>Math.abs(q.z)<.4),
 promenade=id==='biju-patnaik-airport'?{minX:Math.min(...front.map(q=>q.x))+2.8,maxX:Math.max(...front.map(q=>q.x))-2.8,minZ:-4,maxZ:-.35}:null
 // Furniture follows paired peripheral bands, keeping the original central
 // public route unobstructed. The same local footprint controls collision.
 const amenities=[]
 for(const side of [-1,1]){
  for(const z of [depth*.35,depth*.56,depth*.75])amenities.push({type:'seating',x:side*width*.32,z,w:5.4,d:1.35})
  for(let i=0;i<(id==='biju-patnaik-airport'?4:3);i++)amenities.push({type:'counter',x:side*(4+i*3.25),z:depth-4.4,w:2.6,d:1.8,label:'SERVICE '+(side<0?'A':'B')+(i+1)})
  for(const z of [depth*.16,depth*.84])amenities.push({type:'planter',x:side*(width/2-2.5),z,w:1.6,d:1.6})
 }
 const staff=amenities.filter(a=>a.type==='counter').map(a=>({x:a.x,z:a.z+1.45,w:.75,d:.75}))
 const walkable=(x,z,r=.28)=>{const l=local(x,z),within=pointInRing(x,z,ring)
  // Public facade is solid except the actual 5.4m opening. Door approach
  // widens outside the jambs, not through the glass wall.
  if(Math.abs(l.z)<.18+r&&Math.abs(l.x)>2.7-r)return false
  if(promenade&&l.z>=promenade.minZ+r&&l.z<=promenade.maxZ-r&&l.x>=promenade.minX+r&&l.x<=promenade.maxX-r)return true
  if(l.z>=0&&within)return Math.abs(l.x)<width/2-r&&l.z<depth-r&&![...amenities,...staff].some(q=>Math.abs(l.x-q.x)<q.w/2+r&&Math.abs(l.z-q.z)<q.d/2+r)
  return pathDistance(x,z,path)<PUBLIC_APPROACH_HALF-r||dist({x,z},p)<PUBLIC_FORECOURT_RADIUS-r
 }
 return {id,name,terminal:t,ring,e,u,door,f,n,depth,width,inside,path,world,local,promenade,amenities,staff,walkable,walkHeight:()=>.08,insidePublic:(x,z)=>{const l=local(x,z);return l.z>0&&l.z<depth&&Math.abs(l.x)<width/2}}
}
export const BBI_PUBLIC_LOBBIES=[lobby(T1,'biju-patnaik-airport','Biju Patnaik Airport · Terminal 1'),lobby(T2,'airport-t2','International Terminal 2')]
// Proximity to a real desk frontage in the main playable T1 concourse.
export function bbiDepartureCounterAt(point){
 if(!point)return null
 const l=BBI_PUBLIC_LOBBIES[0],p=l.local(point.x,point.z)
 if(!l.walkable(point.x,point.z,.25))return null
 const counter=l.amenities.find(q=>q.type==='counter'&&Math.abs(p.x-q.x)<q.w/2+.7&&p.z<q.z-q.d/2-.24&&p.z>q.z-q.d/2-2.25)
 return counter?{terminal:l.id,label:counter.label,approach:l.world(counter.x,counter.z-counter.d/2-1.2)}:null
}
export function bbiPublicInteriorConstraint(x,z,r=.25){const l=BBI_PUBLIC_LOBBIES.find(l=>pointInRing(x,z,l.ring));return l?l.walkable(x,z,r):null}
export function bbiPublicSurface(x,z,r=.25){return BBI_PUBLIC_LOBBIES.some(l=>l.walkable(x,z,r))?BBI_VISITOR_PAVEMENT_Y:null}
export const BBI_VISIT_STOPS=BBI_AIRPORT_STOPS.map(s=>{
 const l=BBI_PUBLIC_LOBBIES.find(l=>l.id===s.id)
 return {...s,name:l?.name??'Airport Square',walkable:l?.walkable??((x,z,r=.28)=>dist({x,z},s.park)<10-r&&roadDistance(x,z)<12),walkHeight:()=>.08,inside:()=>false,publicLobby:l?.inside}
})
// Continuous, closed rectangular rib with separate side normals, preserving the
// authored sweep and fitting all cap corners into the actual triangulated roof.
export function bbiCanopyRibSpec(l){
 const domestic=l.id==='biju-patnaik-airport',front=l.ring.map(p=>l.local(p.x,p.z)).filter(p=>Math.abs(p.z)<.4),
 minX=domestic?Math.min(...front.map(p=>p.x))+1.8:-Math.min(36,Math.max(12,l.e.l-1))/2,
 maxX=domestic?Math.max(...front.map(p=>p.x))-1.8:-minX,span=maxX-minX,rise=domestic?20.65:13.6,thickness=domestic?.58:.22,nx=Math.ceil(span/2),nz=8
 const height=(x,z)=>domestic?rise+1.70*Math.cos((x-minX)/span*Math.PI*4)+1.70*Math.cos((z+2.4)/6.6*Math.PI/2):rise+1.65*Math.cos(x/span*Math.PI*2)+1.7*Math.cos((z+2.4)/6.6*Math.PI/2)
 const top=(x,z)=>{const X=(x-minX)*nx/span,Z=(z+9)*nz/9,i=Math.min(nx-1,Math.max(0,Math.floor(X))),j=Math.min(nz-1,Math.max(0,Math.floor(Z))),a=X-i,b=Z-j,x0=minX+i*span/nx,x1=x0+span/nx,z0=-9+j*9/nz,z1=z0+9/nz
  const h00=height(x0,z0),h10=height(x1,z0),h01=height(x0,z1),h11=height(x1,z1)
  return a+b<=1?h00+a*(h10-h00)+b*(h01-h00):h11+(1-a)*(h01-h11)+(1-b)*(h10-h11)
 }
 const zAt=t=>domestic?-6.3-2.35*t-2.65*Math.sin(t*Math.PI):-6.3-2.4*Math.sin(t*Math.PI*.7),seat=(x,z)=>top(x,z)-thickness+.045,ground=-.045,half=domestic?.145:.115
 const offsets=[[-half,-half],[-half,half],[half,half],[half,-half]]
 if(l.f.x*l.n.z-l.f.z*l.n.x<0)offsets.reverse()
 const pairs=[]
 for(let k=minX+2;k<maxX-1;k+=domestic?8.8:7.2){if(Math.abs(k)<3.2)continue
  if(domestic&&[-.46,.46].some(dx=>{const q=l.world(k+dx,zAt(0));return l.walkable(q.x,q.z,.4)||roadDistance(q.x,q.z)<2.9}))continue
  const ribs=(domestic?[k-.46,k+.46]:[k-.4,k+.4]).map(x=>{
   const rings=Array.from({length:29},(_,i)=>{const t=i/28,z=zAt(t);return offsets.map(([dx,dz])=>{const p=l.world(x+dx,z+dz);return {x:p.x-origin.x,z:p.z-origin.z,y:ground+(seat(x+dx,zAt(1)+dz)-ground)*t}})})
   const expanded=.195,clear=[-expanded,0,expanded].every(dx=>[-expanded,0,expanded].every(dz=>{const p=l.world(x+dx,zAt(0)+dz);return !l.walkable(p.x,p.z,0)}))
   // One original T2 foot borders the unbuffered walking envelope; never widen it.
   return {x,rings,plateWidth:clear?.39:.23,yAt:t=>ground+(seat(x,zAt(1))-ground)*t}
  })
  pairs.push({k,ribs,rungs:Array.from({length:6},(_,i)=>{const t=(i+1)/7;return {a:l.world(ribs[0].x,zAt(t)),b:l.world(ribs[1].x,zAt(t)),ay:ribs[0].yAt(t),by:ribs[1].yAt(t)}})})
 }
 return {span,minX,maxX,nx,nz,height,top,zAt,ground,thickness,pairs}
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
 const mat=(c,p={})=>new THREE.MeshStandardMaterial({color:c,roughness:.75,...p}),white=mat(0xe9e8df),glass=mat(0x9bb7c1,{metalness:.12,roughness:.24,transparent:true,opacity:.58,depthWrite:false}),steel=mat(0xbac5c9,{metalness:.65,roughness:.28}),roof=mat(0x9ca8ae,{metalness:.5}),tile=mat(0xdedbd0,{roughness:.4}),asphalt=mat(0x525b5f),leaf=mat(0x6b885d),gold=mat(0xd5b770),wood=mat(0xa58259),dark=mat(0x163e38),light=new THREE.MeshBasicMaterial({color:0xffedcf})
 const stone=makeBaramundaLobbyStone(),floorStone=stone.material,navy=mat(0x29404b,{roughness:.5}),panel=mat(0xabb7bb,{metalness:.25,roughness:.38}),screen=mat(0x192e3a,{roughness:.38}),lightTrim=mat(0xc7a779,{metalness:.45,roughness:.35})
 floorStone.roughness=.78;floorStone.color.setHex(0xe6e3db)
 // Baked-looking local indirect fill: brighter game-hall materials, not
 // global HDR or extra realtime lights. Preserve zero extra light passes.
 floorStone.emissive.setHex(0xb4c4cf);floorStone.emissiveIntensity=.14
 const hallWhite=mat(0xe8e6de,{roughness:.72,emissive:0xbdc9cd,emissiveIntensity:.17}),hallSteel=mat(0xd2d9df,{metalness:.26,roughness:.43,emissive:0xa3bdc8,emissiveIntensity:.09}),canopySilver=mat(0xc2c8cb,{metalness:.42,roughness:.44}),daylight=mat(0xc6e7f2,{roughness:.28,metalness:.03,emissive:0x8cb8cf,emissiveIntensity:1.15,side:THREE.DoubleSide}),foliage=mat(0x446e40,{roughness:.92}),foliageLight=mat(0x71935a,{roughness:.92})
 const materials=[white,glass,steel,roof,tile,asphalt,leaf,gold,wood,dark,light,floorStone,navy,panel,screen,lightTrim,hallWhite,hallSteel,canopySilver,daylight,foliage,foliageLight],cube=new THREE.BoxGeometry(),batches=new Map(),textures=[...stone.textures],staffPos=[]
 function box(m,x,y,z,w,h,d,angle=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x-origin.x,y,z-origin.z);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
 function plant(x,z,y,scale=1){const n=9
  for(let i=0;i<n;i++){const a=i*2.3999632297,rad=(.24+.20*(i%3))*scale,dy=(.75+.16*(i%4))*scale,g=new THREE.SphereGeometry(1,8,5)
   g.scale(.18*scale,.68*scale,.39*scale);g.rotateZ(.48*Math.sin(a));g.rotateX(.36*Math.cos(a));g.rotateY(a);g.translate(x-origin.x+Math.sin(a)*rad,y+dy,z-origin.z+Math.cos(a)*rad)
   const m=i%2?foliage:foliageLight;const list=batches.get(m)??[];list.push(g);batches.set(m,list)}
 }
 function segment(m,a,b,y,h,d){const dx=b.x-a.x,dz=b.z-a.z;box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.025,h,d,Math.atan2(-dz,dx))}
 function surface(r,y,m,name,thickness=0){const shape=new THREE.Shape(r.map(q=>new THREE.Vector2(q.x-origin.x,-(q.z-origin.z)))),g=thickness?new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:1}):new THREE.ShapeGeometry(shape);if(thickness)g.translate(0,0,-thickness);const o=new THREE.Mesh(g,m);o.name=name;o.rotation.x=-Math.PI/2;o.position.y=y;root.add(o);return o}
 function sign(text,p,y,w,h,angle,style={}){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=style.bg??'#173e39';ctx.fillRect(0,0,1024,128);ctx.fillStyle=style.fg??'#f8e7c9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 42px Arial';ctx.fillText(text,512,64,980);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const signMat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});materials.push(signMat);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),signMat);o.position.set(p.x-origin.x,y,p.z-origin.z);o.rotation.y=angle;o.name=text;root.add(o)}
 const all=[...BBI_AIRPORT_POINTS,...BBI_AIRPORT_RETURN_POINTS],x0=Math.min(...all.map(p=>p.x))-150,x1=Math.max(...all.map(p=>p.x))+150,z0=Math.min(...all.map(p=>p.z))-150,z1=Math.max(...all.map(p=>p.z))+150
 const districtGround=surface([{x:x0,z:z0},{x:x1,z:z0},{x:x1,z:z1},{x:x0,z:z1}],-.04,leaf,'City district ground')
 for(const p of PARKING)surface(p.footprint,-.008,asphalt,'Mapped surface parking')
 for(const l of BBI_PUBLIC_LOBBIES){
  const {ring,e,u,f,n,door,world,terminal:t,depth,width}=l,dom=l.id==='biju-patnaik-airport',h=dom?BBI_GRAND_HALL_EAVE:18,angle=Math.atan2(-f.z,f.x),face=Math.atan2(-n.x,-n.z)
  // One watertight, triangulated boundary per terminal. Full footprint and
  // rounded arrival walkway share the same floor datum with no coplanar parts.
  const floorRing=pavement[l.id].map(([x,z])=>({x:x+origin.x,z:z+origin.z}))
  surface(floorRing,BBI_VISITOR_PAVEMENT_Y,floorStone,l.name+' floor',.30)
  const floor=root.children.at(-1),uv=floor.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/BARAMUNDA_LOBBY_TILE_METERS,uv.getY(i)/BARAMUNDA_LOBBY_TILE_METERS)
  floor.geometry.setAttribute('uv1',uv.clone())
  // Two apron slabs meet the existing 10.4m wide central approach at the
  // door. A 6mm cap offset prevents overlap shimmer without a walking step.
  if(l.promenade)for(const [lo,hi] of [[l.promenade.minX,-5.19],[5.19,l.promenade.maxX]]){
   const z0=l.promenade.minZ,z1=l.promenade.maxZ,r=[world(lo,z0),world(hi,z0),world(hi,z1),world(lo,z1)]
   const slab=surface(r,BBI_VISITOR_PAVEMENT_Y+.006,floorStone,'Solid departure frontage pedestrian promenade',.22),u=slab.geometry.attributes.uv
   for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/BARAMUNDA_LOBBY_TILE_METERS,u.getY(i)/BARAMUNDA_LOBBY_TILE_METERS)
   slab.geometry.setAttribute('uv1',u.clone())
  }
  if(dom){
   const vault=makeBbiGrandHallRoofGeometry(l,origin),shell=new THREE.Mesh(vault.geometry,roof),fasciaMaterial=white.clone();fasciaMaterial.side=THREE.DoubleSide;materials.push(fasciaMaterial)
   shell.name=l.name+' airport roof';root.add(shell)
   const fascia=new THREE.Mesh(vault.fasciaGeometry,fasciaMaterial);fascia.name='Continuous raised silver wave roof fascia';root.add(fascia)
  }else surface(ring,h,roof,l.name+' airport roof',.28)
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z,ll=Math.hypot(dx,dz),ang=Math.atan2(-dz,dx)
   const wall=(p,q,m,y,hh,thickness=.23)=>{if(q<=p)return;box(m,a.x+dx*(p+q)/2,y,a.z+dz*(p+q)/2,ll*(q-p),hh,thickness,ang)}
   if(i===e.i){wall(0,u-2.7/ll,glass,2.8,5.6);wall(u+2.7/ll,1,glass,2.8,5.6)}else wall(0,1,glass,2.8,5.6)
   wall(0,1,glass,h/2+2.8,h-5.6)
   wall(0,1,white,h-1.15,2.3)
   // Architectural curtain-wall transoms break the oversized flat glass.
   // Ground-level sill and toe trim never bridge the actual walk-through.
   const lowerBands=i===e.i?[[0,u-2.7/ll],[u+2.7/ll,1]]:[[0,1]]
   for(const [p,q] of lowerBands){
    if(q<=p)continue
    wall(p,q,panel,.24,.32,.30);wall(p,q,steel,.48,.09,.30);wall(p,q,steel,2.82,.11,.30)
   }
   for(const y of [5.63,9.12,12.62,16.12])if(y<h-2.35)wall(0,1,steel,y,.14,.30)
   for(let d=1.4;d<ll;d+=2.8){if(i===e.i&&Math.abs(d-u*ll)<2.8)continue;const k=d/ll;box(steel,a.x+dx*k,h/2,a.z+dz*k,.14,h-.6,.32,ang)}
   // Continuous, properly connected entrance jambs and overhead header,
   // entirely outside the 5.4m clear opening (no new walking obstacle).
   if(i===e.i){
    for(const side of [-1,1]){
     const p=world(side*2.81,0);box(panel,p.x,2.88,p.z,.22,5.60,.38,angle)
    }
    const p=world(0,0);box(panel,p.x,5.79,p.z,5.84,.32,.38,angle)
   }
  }
  // Actual frontage-inspired modular glass and white steel canopy. The
  // cultural display, seating and visitor foyer are entirely game-authored.
  const support=bbiCanopyRibSpec(l),frontSpan=support.span
  // Original game architecture inspired by the reference's long rolling canopy.
  const canopyY=support.height,v=[],ix=[],nx=support.nx,nz=support.nz
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=support.minX+i*frontSpan/nx,z=-9+j*9/nz,q=world(x,z);v.push(q.x-origin.x,canopyY(x,z),q.z-origin.z);if(i<nx&&j<nz){const k=i*(nz+1)+j;ix.push(k,k+nz+1,k+1,k+1,k+nz+1,k+nz+2)}}
  // Preserve the exact authored wave top, add an underside and closed edge fascia.
  const count=v.length/3,base=v.slice(),shell=[],edges=new Map(),a0=ix[0]*3,b0=ix[1]*3,c0=ix[2]*3;
  const upward=(base[b0+2]-base[a0+2])*(base[c0]-base[a0])-(base[b0]-base[a0])*(base[c0+2]-base[a0+2])>0
  for(let i=0;i<count;i++)v.push(base[i*3],base[i*3+1]-support.thickness,base[i*3+2])
  for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+(upward?1:2)],c=ix[i+(upward?2:1)];shell.push(a,b,c,c+count,b+count,a+count);for(const [u,w] of [[a,b],[b,c],[c,a]]){const key=Math.min(u,w)+':'+Math.max(u,w);if(edges.has(key))edges.delete(key);else edges.set(key,[u,w])}}
  for(const [u,w] of edges.values())shell.push(w,u,u+count,w,u+count,w+count)
  const canopy=new THREE.BufferGeometry();canopy.setAttribute('position',new THREE.Float32BufferAttribute(v,3));canopy.setIndex(shell);canopy.computeVertexNormals();const canopyMesh=new THREE.Mesh(canopy,canopySilver);canopyMesh.name='Departure terminal sweeping silver canopy';root.add(canopyMesh)
  function rib(m,a,ay,b,by,t,overlap=0){const A=new THREE.Vector3(a.x-origin.x,ay,a.z-origin.z),B=new THREE.Vector3(b.x-origin.x,by,b.z-origin.z),g=cube.clone(),d=B.clone().sub(A);g.scale(t,d.length()+overlap,t);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
  for(const pair of support.pairs){
   for(const column of pair.ribs){
    if(!batches.has(white))batches.set(white,[]);batches.get(white).push(bbiContinuousRibGeometry(column.rings))
    const p=world(column.x,support.zAt(0));box(steel,p.x,.005,p.z,column.plateWidth,.10,column.plateWidth,angle)
   }
   for(const rung of pair.rungs)rib(steel,rung.a,rung.ay,rung.b,rung.by,.12,.18)
   if(dom&&Math.abs(pair.k)>14&&Math.round((pair.k-support.minX)/8.8)%3===0){
    const p=world(pair.k+2.25,-5.15)
    if(!l.walkable(p.x,p.z,1.1)&&roadDistance(p.x,p.z)>4.5){box(panel,p.x,.18,p.z,1.9,.36,1.9,angle);box(wood,p.x,.38,p.z,1.8,.075,1.8,angle);plant(p.x,p.z,.38,1.35)}
   }
  }
  // Place the sign in front of the outer ribs, not behind them. Real
  // suspension rods meet the canopy underside and the sign's upper edge.
  const signWidth=Math.min(frontSpan-1,30),signY=dom?15.1:10.0
  for(const side of [-1,1]){const x=side*signWidth*.37;rib(steel,world(x,-8.60),canopyY(x,-8.60)-support.thickness-.02,world(x,dom?-10.55:-9.18),signY+(dom?1:.75),.10)}
  if(dom){
   sign('ପ୍ରସ୍ଥାନ   |   प्रस्थान   |   DEPARTURE',world(0,-10.6),signY,signWidth,2.0,face,{bg:'#24548c',fg:'#ffffff'})
   const identityWidth=Math.min(30,width*.55),identity=world(0,-.18);box(panel,identity.x,6.9,identity.z,identityWidth+.16,1.38,.14,angle)
   sign('BIJU PATNAIK INTERNATIONAL AIRPORT · T1',world(0,-.26),6.9,identityWidth,1.3,face)
  }else sign('INTERNATIONAL TERMINAL · T2',world(0,-9.22),signY,signWidth,1.55,face)
  // Interior public concourse: finished 15–19m high hall, open aisle and
  // believable structural ceiling, subdued white stone / silver with warm trim.
  const L=(m,x,y,z,w,h,d)=>{const p=world(x,z);box(m,p.x,y,p.z,w,h,d,angle)}
  const rearA=world(-width/2,depth),rearB=world(width/2,depth)
  segment(dom?hallWhite:white,rearA,rearB,(h-.28)/2,h-.28,.24)
  for(const x of [-width/2,width/2])segment(dom?hallWhite:white,world(x,0),world(x,depth),(h-.28)/2,h-.28,.22)
  // A high-finish vertical wall rhythm and attached silver ceiling framing.
  for(let x=-width/2+2;x<width/2-1;x+=4){L(wood,x,5.6,depth-.17,1.8,11,.13);L(lightTrim,x,5.6,depth-.25,.09,11,.07)}
  // Continuous flush, recessed skirting: no raw wall-floor seams or
  // expensive repeated floor geometry. Existing public wall footprint.
  for(const side of [-1,1])L(panel,side*(width/2-.055),.235,depth/2,.11,.31,depth)
  L(panel,0,.235,depth-.06,width,.31,.12)
  const underside=h-.28,beamY=underside-.38
  if(dom){
   // Deep steel truss arches follow the same 19–24m vaulted surface.
   // No dynamic objects, separate light sources or pillars in the central aisle.
   const segments=16,chord=x=>bbiGrandRoofHeight(x)-.85,lower=x=>chord(x)-1.06
   const rows=[]
   for(let z=4;z<depth-1;z+=7){rows.push(z)
    for(let k=0;k<segments;k++){
     const x=-width/2+.38+(width-.76)*k/segments,x2=-width/2+.38+(width-.76)*(k+1)/segments,a=world(x,z),b=world(x2,z)
     rib(hallWhite,a,chord(x),b,chord(x2),.22,.035);rib(hallSteel,a,lower(x),b,lower(x2),.19,.035)
     rib(hallSteel,a,k%2?chord(x):lower(x),b,k%2?lower(x2):chord(x2),.115,.09)
     rib(hallSteel,a,lower(x),a,chord(x),.105,.04)
    }
    for(const x of [-width/2+.34,width/2-.34]){const y=lower(x);L(panel,x,(y+.08)/2,z,.32,y-.08,.38)}
   }
   for(let x=-width/2+3;x<=width/2-3;x+=5.8)L(steel,x,lower(x)-.12,depth/2,.12,.15,depth-.7)
   // Regular curved daylight strips. Soft emissive glazing conveys skylight
   // highlights without many dynamic lights or global lighting changes.
   const skyParts=[]
   for(const z of rows.slice(0,-1).map(v=>v+3.5)){
    const positions=[],indices=[]
    for(let k=0;k<=32;k++){
     const x=-width/2+1+(width-2)*k/32,y=bbiGrandRoofHeight(x)-.62
     for(const dz of [-1.12,1.12]){const q=world(x,z+dz);positions.push(q.x-origin.x,y,q.z-origin.z)}
     if(k<32){const a=k*2;indices.push(a,a+1,a+2,a+2,a+1,a+3)}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();skyParts.push(g)
    for(let k=0;k<16;k++){
     const x=-width/2+1+(width-2)*k/16,x2=-width/2+1+(width-2)*(k+1)/16
     for(const dz of [-1.17,1.17])rib(panel,world(x,z+dz),bbiGrandRoofHeight(x)-.66,world(x2,z+dz),bbiGrandRoofHeight(x2)-.66,.105,.025)
    }
   }
   if(skyParts.length){const g=mergeGeometries(skyParts),m=new THREE.Mesh(g,daylight);m.name='Batched vaulted daylight skylight strips';root.add(m);skyParts.forEach(g=>g.dispose())}
   // Low-glare suspended lighting, high above the circulation surface.
   for(const z of rows)for(const x of [-width*.24,0,width*.24]){
    const y=lower(x)-.12,targetY=12.2;L(steel,x,(y+targetY)/2,z,.055,y-targetY,.055);L(panel,x,targetY-.08,z,4.4,.12,.47);L(light,x,targetY-.155,z,4.25,.045,.36)
   }
  }else{
   for(let z=4;z<depth;z+=7.5){L(panel,0,beamY,z,width,.76,.38);L(white,0,beamY-.47,z,width-.40,.22,.64)
    for(const x of [-width/2+.20,width/2-.20])L(panel,x,(beamY-.18+.08)/2,z,.40,beamY-.26,.43)
   }
   for(let x=-width/2+3;x<width/2-1;x+=6){L(steel,x,beamY-.86,depth/2,.18,.56,depth);L(light,x,beamY-1.16,depth/2,.34,.065,depth-.75)}
   for(const z of [depth*.26,depth*.52,depth*.78])for(const x of [-width*.22,0,width*.22]){L(steel,x,(beamY-1.10+9.9)/2,z,.045,beamY-1.10-9.9,.045);L(panel,x,9.88,z,3.8,.14,.52);L(light,x,9.785,z,3.65,.05,.36)}
  }
  // The two large direction boards are wall-mounted, with real backing
  // plates and brackets. A consistent architectural dividing band finishes
  // the oversized rear wall without changing its collision envelope.
  L(hallSteel,0,11.16,depth-.10,width,.23,.17)
  for(const [y,z,w,hh] of [[6.3,depth-1.25,Math.min(width*.7,32),1.5],[4.6,depth-1.1,Math.min(width*.62,25),.85]]){
   L(navy,0,y,z+.095,w+.16,hh+.10,.16)
   for(const x of [-w*.38,w*.38])L(panel,x,y,z+(depth-z)/2,.13,.17,depth-z)
  }
  sign(dom?'DOMESTIC DEPARTURES  /  ARRIVALS':'INTERNATIONAL DEPARTURES / ARRIVALS',world(0,depth-1.25),6.3,Math.min(width*.7,32),1.5,face,dom?{bg:'#24548c',fg:'#ffffff'}:{})
  sign('PUBLIC SERVICE  •  INFORMATION  •  WAITING',world(0,depth-1.1),4.6,Math.min(width*.62,25),.85,face)
  for(const q of l.amenities){
   if(q.type==='seating'){
    // Five individually upholstered seats on continuous steel crossbars.
    L(steel,q.x,.31,q.z,q.w-.18,.11,.15)
    for(const x of [q.x-q.w*.37,q.x+q.w*.37]){L(steel,x,.22,q.z,.12,.28,.96);L(steel,x,.112,q.z,.28,.064,1.06)}
    for(let i=-2;i<=2;i++){const x=q.x+i*1.04;L(navy,x,.495,q.z,.97,.18,1.00);L(navy,x,.85,q.z+.49,.97,.62,.15);L(steel,x+.49,.70,q.z,.055,.09,.76)}
   }else if(q.type==='counter'){
    L(white,q.x,.57,q.z,q.w-.10,.98,q.d-.12);L(wood,q.x,.61,q.z-.85,q.w-.18,.84,.10);L(panel,q.x,1.1,q.z,q.w,.14,q.d);L(lightTrim,q.x,.22,q.z-.92,q.w-.10,.09,.025)
    L(screen,q.x-.46,1.40,q.z+.13,.60,.40,.085);L(steel,q.x-.46,1.2,q.z+.28,.055,.24,.055)
    L(screen,q.x+.52,1.2,q.z-.25,.43,.025,.22)
    // A sign on an integrated double-post desk frame, not a floating label.
    // All feet remain inside the desk collision rectangle.
    for(const dx of [-q.w*.42,q.w*.42])L(panel,q.x+dx,1.99,q.z+.70,.07,1.66,.08)
    L(panel,q.x,3.0,q.z+.75,q.w-.04,.62,.10)
    sign(q.label,world(q.x,q.z+.69),3,2.5,.55,face)
   }else{
    L(white,q.x,.44,q.z,q.w,.72,q.d);L(wood,q.x,.82,q.z,q.w-.07,.08,q.d-.07)
    if(dom){const p=world(q.x,q.z);plant(p.x,p.z,.82,1.30)}else{L(leaf,q.x,1.36,q.z,1.25,1.08,1.25);L(leaf,q.x-.23,1.75,q.z+.2,.70,.65,.76);L(leaf,q.x+.25,1.62,q.z-.2,.77,.68,.72)}
   }
  }
  for(const q of l.staff){const p=world(q.x,q.z);staffPos.push({x:p.x-origin.x,y:.08,z:p.z-origin.z,heading:face})}
  // Freestanding overhead wayfinding; public-side interaction sign only.
  if(dom){
   const z=11,y=5.45;L(panel,0,y+.36,z,5.5,.14,.28)
   for(const x of [-2.2,2.2]){const top=bbiGrandRoofHeight(x)-1.91;L(hallSteel,x,(top+y+.42)/2,z,.045,top-y-.42,.045)}
   sign('ARRIVALS  /  VISITOR CONCOURSE',world(0,z),y,5.5,.52,face,{bg:'#24548c',fg:'#ffffff'})
  }else{L(panel,0,4.22,5.2,5.5,.14,.28);for(const x of [-2.2,2.2])L(steel,x,(underside+4.29)/2,5.2,.05,underside-4.29,.05);sign('ARRIVALS  /  VISITOR CONCOURSE',world(0,5.2),3.9,5.5,.52,face)}
  sign('EXIT  /  CITY ROAD',world(0,1.0),3.9,4.8,.70,face+Math.PI)
 }
 surface(LINK.footprint,12,roof,'Mapped link building roof',.28)
 for(let i=1;i<LINK.footprint.length;i++)segment(glass,LINK.footprint[i-1],LINK.footprint[i],6,12,.26)
 const q=SQUARE.center;box(leaf,q.x,.18,q.z,12,.36,12);box(steel,q.x,1.4,q.z,4.5,2.7,4.5);sign('AIRPORT SQUARE',q,3.2,6.5,.8,0)
 const blocked=(x,z,r)=>[T1.footprint,T2.footprint,LINK.footprint,...PARKING.map(p=>p.footprint)].some(p=>pointInRing(x,z,p)||ringDistance(x,z,p)<r+10)||dist({x,z},OLD_TOWN_BBS.center)<80+r||dist({x,z},SQUARE.center)<30+r
 const urban=createOldTownUrban(root,{origin,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,stops:BBI_VISIT_STOPS,pointBlocked:blocked,nearRoad:roadDistance,network:BBI_AIRPORT_ROAD_NETWORK})
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);station.root.position.set(p.x-origin.x+Math.sin(heading)*4,0,p.z-origin.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)
 for(const [m,gs] of batches){const o=new THREE.Mesh(mergeGeometries(gs),m);o.name='Batched airport facade and public foyer';root.add(o);gs.forEach(g=>g.dispose())}
 const airportStaff=makeCounterStaff(root,staffPos,{uniform:'airport',name:'BBI public service counter staff'});
 return {root,get aerialView(){return !districtGround.visible},setAerialView(active){districtGround.visible=!active},setOrigin(p){root.position.set(origin.x-p.x,0,origin.z-p.z)},release(){airportStaff.release();station.release();urban.release();const gs=new Set([cube]);root.traverse(o=>{if(o.geometry)gs.add(o.geometry)});gs.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
export const BBI_AIRPORT_DESTINATION={id:'bbi-airport-district',name:'Bhubaneswar Airport',road:'Airport Square · Biju Patnaik Airport T1 & T2',connectedOnly:true,exit:OLD_TOWN_EXIT,length:BBI_AIRPORT_LENGTH,at:bbiAirportAt,points:BBI_AIRPORT_POINTS,center:T1.center,park:T1.publicApproach,stops:BBI_VISIT_STOPS,returnAt:bbiAirportReturnAt,returnLength:BBI_AIRPORT_RETURN_LENGTH,returnPoints:BBI_AIRPORT_RETURN_POINTS,returnTarget:'old-town',returnLabel:'Return to railway station',walkable:BBI_VISIT_STOPS[1].walkable,inside:()=>false,makeScene:makeBbiAirportScene}
