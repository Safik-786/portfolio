import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {toRegionalMeters,toLatLon} from './regionalRoute.js'
import {KHANDAGIRI_CAVES as K,UDAYAGIRI_CAVES as U,CAVE_PUBLIC_ACCESS as A} from './baramundaRoute.js'
import elevation from './data/cave-hill-elevation.json' with {type:'json'}
import {caveLayout,buildRockCutCave} from './caveArchitecture.js'
import {clipTrailAtCaveDecks} from './caveDeckGeometry.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {createVegetation} from '../vegetation.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function dem(x,z){
 const {lat,lon}=toLatLon(x,z),n=elevation.size,u=clamp((lon-elevation.origin[1])/elevation.step[1],0,n-1),v=clamp((lat-elevation.origin[0])/elevation.step[0],0,n-1),i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v)),a=u-i,b=v-j
 const e=elevation.elevation;return (1-a)*(1-b)*e[j*n+i]+a*(1-b)*e[j*n+i+1]+(1-a)*b*e[(j+1)*n+i]+a*b*e[(j+1)*n+i+1]
}
const baseline=dem(A.southApproach.x,A.southApproach.z),h=(p)=>Math.max(0,dem(p.x,p.z)-baseline)
const trailSegments=[];let trailGrid=null
function addLine(pts,kind='path',stepCount=null,width=2.6,firstHeight=null,lastHeight=null){
 if(pts.length<2)return
 const lengths=[0];for(let i=1;i<pts.length;i++)lengths.push(lengths.at(-1)+dist(pts[i-1],pts[i]));const total=lengths.at(-1)
 if(total<.02)return
 const heights=pts.map((p,i)=>i===0&&firstHeight!=null?firstHeight:i===pts.length-1&&lastHeight!=null?lastHeight:h(p))
 const start=heights[0],end=heights.at(-1)
 // Smooth measured relief and enforce safe playable stair rises. A
 // surveyed step count is retained when enough for the modeled rise.
 
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],len=dist(a,b);if(len<.02)continue
  const steps=kind==='steps'?Math.max(1,Math.ceil(Math.abs(heights[i]-heights[i-1])/.158),Math.round((stepCount??Math.ceil(total/.34))*len/total)):0
  trailSegments.push({a,b,length:len,h0:heights[i-1],h1:heights[i],steps,width:width+.65,kind})
 }
}
for(const line of A.roadAlignment)addLine(line,'public pedestrian lane',null,4.8)
addLine([A.southApproach,A.southBarrier],'public pedestrian access',null,4.8,0,h(A.southBarrier))
for(const site of [K,U]){
 addLine([site.publicRoadGate,site.gate],'public gate connection',null,3)
 for(const t of site.trails)addLine(t.points,t.kind,t.stepCount,2.8)
}
// Connect each published gate to the nearest mapped walking trail if the
// source lines leave a small unsurveyed gap. These short links are authored.
function nearestTrail(p,filter=()=>true){
 let best=null
 const rows=trailGrid?(()=>{const i=Math.floor(p.x/12),j=Math.floor(p.z/12),a=[];for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++)a.push(...(trailGrid.get(x+':'+z)??[]));return a})():trailSegments
 for(const s of rows){if(!filter(s))continue;const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((p.x-s.a.x)*dx+(p.z-s.a.z)*dz)/(s.length*s.length),0,1),x=s.a.x+dx*t,z=s.a.z+dz*t,distance=Math.hypot(p.x-x,p.z-z);if(!best||distance<best.distance)best={s,t,x,z,distance,height:segmentHeight(s,t)}}
 return best
}
function segmentHeight(s,t){if(s.steps){const q=Math.floor(clamp(t,0,1)*s.steps+1e-7)/s.steps;return s.h0+(s.h1-s.h0)*q}return s.h0+(s.h1-s.h0)*t}
for(const site of [K,U]){
 const p=site.gate,q=nearestTrail(p,s=>s.kind!=='public gate connection'&&s.kind!=='public pedestrian lane'&&s.kind!=='public pedestrian access')
 if(q&&q.distance>.2&&q.distance<28)addLine([p,q],'connector',null,3,h(p),q.height)
}
// Clear continuous trail connectors where mapped near-adjacent footways end.
const initial=trailSegments.slice()
for(const s of initial.filter(s=>s.kind==='path'||s.kind==='footway'||s.kind==='steps')){
 for(const a of [s.a,s.b]){const q=nearestTrail(a,t=>t!==s&&!([t.a,t.b].some(b=>dist(a,b)<.04)));if(q&&q.distance>.15&&q.distance<4.8)addLine([a,q],'connector',null,2.6,a===s.a?s.h0:s.h1,q.height)}
}
export const CAVE_LAYOUTS=[]
for(const [id,poi] of [['rani',U.caves[0]],['hathi',U.caves[1]],['ganesh',U.caves[2]]]){
 const p=poi.center,q=nearestTrail(p,s=>!s.kind.startsWith('public'))??nearestTrail(p)
 const direction=Math.atan2(q.s.b.x-q.s.a.x,q.s.b.z-q.s.a.z),normalA=direction+Math.PI/2,normalB=direction-Math.PI/2,baseHeading=Math.atan2(q.x-p.x,q.z-p.z),heading=id==='hathi'?(Math.cos(normalA-baseHeading)>Math.cos(normalB-baseHeading)?normalA:normalB):baseHeading,approachOffset=id==='rani'?13.5:10.5
 // Keep the public mouth aligned with its mapped footway. The cave
 // facade is authored massing recessed behind the POI entrance marker.
 const center={x:q.x-Math.sin(heading)*approachOffset,z:q.z-Math.cos(heading)*approachOffset},layout=caveLayout(id,center,heading,q.height)
 CAVE_LAYOUTS.push(layout);if(dist(q,layout.approach)>.03)addLine([q,layout.approach],'cave viewing access',null,3.8,q.height,layout.height)
}
const kMain=K.trails.find(t=>t.wayId==='459229621')
for(const p of [kMain.points[1],kMain.points.at(-2)]){
 const q=nearestTrail(p),heading=0,center={x:p.x-Math.sin(heading)*10.5,z:p.z-Math.cos(heading)*10.5},l=caveLayout('khandagiri-small',center,heading,q.height)
 CAVE_LAYOUTS.push(l);if(dist(p,l.approach)>.03)addLine([p,l.approach],'representative cave viewing access',null,3.8,q.height,l.height)
}
// Link the mapped 66-step trail to the nearby public entry road via
// a clearly game-authored short pedestrian connector.
const kLower=K.trails.find(t=>t.wayId==='1327450801')?.points[0]
if(kLower){const q=nearestTrail(kLower,s=>s.kind==='public pedestrian lane');if(q&&q.distance<48)addLine([q,kLower],'hill pedestrian connector',null,3.25,q.height,h(kLower))}
const temple=K.temple?.slice(0,-1),templeCenter=temple?{x:temple.reduce((a,p)=>a+p.x,0)/temple.length,z:temple.reduce((a,p)=>a+p.z,0)/temple.length}:null
const templeH=templeCenter?h(templeCenter):0
if(templeCenter){const q=nearestTrail(templeCenter,s=>!s.kind.startsWith('public')),t={x:templeCenter.x+16,z:templeCenter.z};addLine([q,t],'hilltop public temple exterior approach',null,3,q.height,templeH)}
// Regrade the complete trail network against one continuous measured
// surface, so OSM junctions share the same height. Flatten the public
// cave forecourts and smoothly blend the edges into the hill.
function levelSurface(x,z){
 let y=h({x,z}),best=Infinity,selected=null
 for(const l of CAVE_LAYOUTS){const p=l.toLocal(x,z),dx=Math.max(l.courtyard.minX-p.x,p.x-l.courtyard.maxX,0),dz=Math.max(l.courtyard.minZ-p.z,p.z-l.courtyard.maxZ,0),d=Math.hypot(dx,dz);if(d<best){best=d;selected=l}}
 if(selected&&best<15){let t=clamp(best/15,0,1);t=t*t*(3-2*t);y=selected.height*(1-t)+y*t}
 const d=dist({x,z},A.southApproach);if(d<12)y*=clamp((d-3)/9,0,1)
 return y
}
const originalSegments=trailSegments.splice(0)
for(const s of originalSegments){
 const n=Math.max(1,Math.ceil(s.length/1.5))
 for(let i=0;i<n;i++){const u=i/n,v=(i+1)/n,a={x:s.a.x+(s.b.x-s.a.x)*u,z:s.a.z+(s.b.z-s.a.z)*u},b={x:s.a.x+(s.b.x-s.a.x)*v,z:s.a.z+(s.b.z-s.a.z)*v},h0=levelSurface(a.x,a.z),h1=levelSurface(b.x,b.z),steps=s.steps?Math.max(1,Math.ceil(Math.abs(h1-h0)/.155),Math.floor((i+1)*s.steps/n)-Math.floor(i*s.steps/n)):0
  trailSegments.push({...s,a,b,length:dist(a,b),h0,h1,steps})
 }
}
trailGrid=new Map();for(const s of trailSegments){const k=Math.floor((s.a.x+s.b.x)/24)+':'+Math.floor((s.a.z+s.b.z)/24);const a=trailGrid.get(k)??[];a.push(s);trailGrid.set(k,a)}
export const CAVE_TRAILS=trailSegments
export function caveWalkable(x,z,r=.28){
 for(const l of CAVE_LAYOUTS){const p=l.toLocal(x,z);if(p.z>=l.courtyard.maxZ-2&&p.z<=l.courtyard.maxZ+4&&Math.abs(p.x)<=l.w/2+2.5-r)return true}
 if(temple&&pointInRing(x,z,temple)||Math.hypot(x-A.southBarrier.x,z-A.southBarrier.z)<.65+r)return false
 const cave=CAVE_LAYOUTS.find(l=>{const p=l.toLocal(x,z);return p.x>=l.courtyard.minX-.4&&p.x<=l.courtyard.maxX+.4&&p.z>=l.courtyard.minZ-.4&&p.z<=l.courtyard.maxZ+.4})
 if(cave)return cave.walkable(x,z,r)||nearestTrail({x,z},s=>s.kind.includes('viewing access'))?.distance<.8
 const q=nearestTrail({x,z},s=>{const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(s.length*s.length),0,1);return Math.hypot(x-s.a.x-dx*t,z-s.a.z-dz*t)<s.width/2-r+.15});return !!q
}
export function caveWalkHeight(x,z){
 const cave=CAVE_LAYOUTS.find(l=>{const p=l.toLocal(x,z);return p.x>=l.courtyard.minX&&p.x<=l.courtyard.maxX&&p.z>=l.courtyard.minZ&&p.z<=l.courtyard.maxZ})
 if(cave)return cave.walkHeight(x,z)+.04
 for(const l of CAVE_LAYOUTS){const p=l.toLocal(x,z);if(p.z>=l.courtyard.maxZ&&p.z<=l.courtyard.maxZ+4&&Math.abs(p.x)<=l.w/2+2.5)return l.height+.04}
 const q=nearestTrail({x,z});return ((q?.s.steps&&Math.abs(q.height-levelSurface(x,z))<.18)?q.height:levelSurface(x,z))+.04
}
export function caveTerrainHeight(x,z){
 let y=h({x,z})
 for(const l of CAVE_LAYOUTS){const p=l.toLocal(x,z),dx=Math.max(l.courtyard.minX-p.x,p.x-l.courtyard.maxX,0),dz=Math.max(l.courtyard.minZ-p.z,p.z-l.courtyard.maxZ,0),d=Math.hypot(dx,dz);if(d<8)y=(l.height-.18)+(y-l.height+.18)*clamp(d/8,0,1)}
 for(const l of CAVE_LAYOUTS){const p=l.toLocal(x,z);if(p.z>=l.courtyard.maxZ-1&&p.z<=l.courtyard.maxZ+4&&Math.abs(p.x)<=l.w/2+2.5)y=l.height-.18}
 const q=nearestTrail({x,z});if(q&&q.distance<10)y=(q.height-.18)+(y-q.height+.18)*clamp((q.distance-q.s.width/2)/7.5,0,1)
 return Math.max(-.2,y)
}
export function buildCaveHills(parent,origin){
 const root=new THREE.Group();root.name='Mapped Udayagiri and Khandagiri twin hill visitor trails';parent.add(root)
 const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.9,...opts}),rock=mat(0xffffff,{vertexColors:true}),pathMat=mat(0xaf9d80,{side:THREE.DoubleSide}),grass=new THREE.Color(0x78844f),sand=new THREE.Color(0xa59378),light=mat(0xe4dfd1),trim=mat(0xa9a094)
 const minX=Math.min(K.bounds.minX,U.bounds.minX,A.southApproach.x)-45,maxX=Math.max(K.bounds.maxX,U.bounds.maxX,A.southApproach.x)+45,minZ=Math.min(K.bounds.minZ,U.bounds.minZ,A.southApproach.z)-45,maxZ=Math.max(K.bounds.maxZ,U.bounds.maxZ,A.southApproach.z)+45
 const Nx=Math.ceil((maxX-minX)/4),Nz=Math.ceil((maxZ-minZ)/4),vertices=[],colors=[],idx=[]
 for(let j=0;j<=Nz;j++)for(let i=0;i<=Nx;i++){const x=minX+(maxX-minX)*i/Nx,z=minZ+(maxZ-minZ)*j/Nz,y=caveTerrainHeight(x,z),dx=caveTerrainHeight(x+2,z)-y,dz=caveTerrainHeight(x,z+2)-y,c=grass.clone().lerp(sand,clamp(Math.hypot(dx,dz)*1.3+.15*Math.sin(x*.14+z*.15),0,1));vertices.push(x-origin.x,y,z-origin.z);colors.push(c.r,c.g,c.b);if(i<Nx&&j<Nz){const k=j*(Nx+1)+i;idx.push(k,k+Nx+1,k+1,k+1,k+Nx+1,k+Nx+2)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();const hills=new THREE.Mesh(g,rock);hills.name='Copernicus DEM hill relief with playable trail cuts';root.add(hills)
 // Each actual trail segment has a rendered paved or carved stone walkway.
 const trailVertices=[],trailIndices=[]
 function appendTrail(poly){
  for(const polygon of clipTrailAtCaveDecks(poly,CAVE_LAYOUTS)){
   const start=trailVertices.length/3
   for(const p of polygon)trailVertices.push(p.x-origin.x,p.y,p.z-origin.z)
   const a=polygon[0]
   for(let i=1;i+1<polygon.length;i++){
    const b=polygon[i],c=polygon[i+1],ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z
    if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>1e-8)trailIndices.push(start,start+i,start+i+1)
   }
  }
 }
 for(const s of trailSegments){const dx=(s.b.x-s.a.x)/s.length,dz=(s.b.z-s.a.z)/s.length,w=s.width/2,n=s.steps||Math.ceil(s.length/2)
  for(let i=0;i<n;i++){
   const u=i/n,v=(i+1)/n,ha=segmentHeight(s,u+1e-7)+.04,hb=s.steps?ha:segmentHeight(s,v)+.04
   const a={x:s.a.x+dx*s.length*u,z:s.a.z+dz*s.length*u},b={x:s.a.x+dx*s.length*v,z:s.a.z+dz*s.length*v}
   const left=(p,y)=>({x:p.x-dz*w,y,z:p.z+dx*w}),right=(p,y)=>({x:p.x+dz*w,y,z:p.z-dx*w})
   appendTrail([left(a,ha),right(a,ha),right(b,hb),left(b,hb)])
   if(s.steps){const next=segmentHeight(s,v+1e-7)+.04;if(Math.abs(next-hb)>.004)appendTrail([left(b,hb),right(b,hb),right(b,next),left(b,next)])}
  }
 }
 const trailGeo=new THREE.BufferGeometry();trailGeo.setAttribute('position',new THREE.Float32BufferAttribute(trailVertices,3));trailGeo.setIndex(trailIndices);trailGeo.computeVertexNormals()
 const mesh=new THREE.Mesh(trailGeo,pathMat);mesh.name='Continuous actual hill trails and individual stair treads';root.add(mesh)
 const models=CAVE_LAYOUTS.map(l=>buildRockCutCave(root,l,origin))
 if(templeCenter){const boxGeo=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,36),box=(mat,x,y,z,w,h,d)=>{const o=new THREE.Mesh(boxGeo,mat);o.position.set(x-origin.x,y,z-origin.z);o.scale.set(w,h,d);root.add(o)}
  box(light,templeCenter.x,templeH+.4,templeCenter.z,22,.8,17)
  box(light,templeCenter.x,templeH+2.8,templeCenter.z,14,4.8,12)
  for(let i=0;i<19;i++)box(i%4===0?trim:light,templeCenter.x,templeH+5.4+i*.35,templeCenter.z,14-i*.57,.36,12-i*.48)
  const crown=new THREE.Mesh(cyl,light);crown.position.set(templeCenter.x-origin.x,templeH+12.1,templeCenter.z-origin.z);crown.scale.set(1.9,.4,1.9);root.add(crown)
 }
 // Public visitor entrances and modest stone boundary markers. Gate
 // openings match the mapped anchors and preserve the pedestrian route.
 const boundaryGeo=[],cube=new THREE.BoxGeometry(),gateMat=mat(0x807765),roofMat=mat(0xa99b81),signTex=[]
 const masonry=(material,x,y,z,w,h,d,heading=0)=>{const geo=cube.clone();geo.scale(w,h,d);geo.rotateY(heading);geo.translate(x-origin.x,y,z-origin.z);boundaryGeo.push({geo,material})}
 const label=(name,p,y,heading)=>{if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#423b30';ctx.fillRect(0,0,768,128);ctx.fillStyle='#f8e7c9';ctx.font='600 43px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,384,64,740);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;signTex.push(t);const o=new THREE.Mesh(new THREE.PlaneGeometry(4.4,.72),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));o.position.set(p.x-origin.x,y,p.z-origin.z);o.rotation.y=heading;root.add(o)}
 for(const site of [K,U]){
  const gate=site.gate,y=caveWalkHeight(gate.x,gate.z),h=Math.atan2(site.publicRoadGate.x-gate.x,site.publicRoadGate.z-gate.z)
  for(const s of [-1,1])masonry(gateMat,gate.x+Math.cos(h)*s*2.0,y+1.5,gate.z-Math.sin(h)*s*2.0,.48,3.0,.52,h)
  masonry(roofMat,gate.x,y+3.15,gate.z,4.7,.32,.75,h)
  label(site===K?'KHANDAGIRI CAVES':'UDAYAGIRI CAVES',gate,y+3.02,h)
  // Low boundary parapets sit on terrain outside the visitor paths;
  // omit every opening where the mapped pedestrian network crosses.
  for(let i=1;i<site.precinct.length;i++){
   const a=site.precinct[i-1],b=site.precinct[i],dx=b.x-a.x,dz=b.z-a.z,l=dist(a,b),n=Math.ceil(l/4)
   for(let j=0;j<n;j++){const t=(j+.5)/n,x=a.x+dx*t,z=a.z+dz*t,q=nearestTrail({x,z});if(dist({x,z},gate)<6||q&&q.distance<q.s.width/2+1)continue;const y=caveTerrainHeight(x,z);masonry(gateMat,x,y+.28,z,l/n+.02,.56,.34,Math.atan2(-dz,dx))}
  }

 }
 const b=A.southBarrier,bh=caveWalkHeight(b.x,b.z);masonry(gateMat,b.x,bh+.28,b.z,1.25,.56,1.1);label('PEDESTRIANS ONLY',b,bh+1.2,0)
 for(const l of CAVE_LAYOUTS){const p=l.toWorld(-l.w/2+1,l.courtyard.maxZ+1.0);masonry(gateMat,p.x,l.height+.65,p.z,.10,1.3,.10);label(l.id==='rani'?'RANI GUMPHA':l.id==='hathi'?'HATHIGUMPHA':l.id==='ganesh'?'GANESH GUMPHA':'ROCK-CUT CAVE',p,l.height+1.25,l.heading)}
 for(const material of [gateMat,roofMat]){const gs=boundaryGeo.filter(o=>o.material===material).map(o=>o.geo);if(gs.length){root.add(new THREE.Mesh(mergeGeometries(gs),material));gs.forEach(g=>g.dispose())}}
 cube.dispose()
 const veg=typeof window!=='undefined'?createVegetation():{add(){},release(){}}
 for(let i=0;i<110;i++){const x=minX+((i*83.17)%(maxX-minX)),z=minZ+((i*47.27)%(maxZ-minZ));if(nearestTrail({x,z})?.distance<5||CAVE_LAYOUTS.some(l=>dist(l.center,{x,z})<22)||temple&&pointInRing(x,z,temple))continue;veg.add(root,'street',x-origin.x,caveTerrainHeight(x,z),z,3.6+(i%5)*.5,i,true)}
 return {root,hills,trails:mesh,release(){models.forEach(m=>m.release());veg.release();root.removeFromParent();const ge=new Set();root.traverse(o=>{if(o.geometry)ge.add(o.geometry)});ge.forEach(g=>g.dispose());[rock,pathMat,light,trim,gateMat,roofMat].forEach(m=>m.dispose());signTex.forEach(m=>m.dispose())}}
}
