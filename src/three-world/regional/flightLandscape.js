import * as THREE from 'three'
import {PURI_MAP_OFFSET} from '../odishaMapCoordinates.js'
import {AIRPORT_CAMPUS} from '../airportLayout.js'
import {BBI_GAME_AIRFIELD,BBI_RUNWAYS,BBI_RUNWAY_TURNS,bbiFlightWalkSurface} from './regionalFlight.js'
import {bbsTerminalWorld} from '../intercity/bbsStationRoad.js'
import {HIGHWAY_LENGTH,highwayMapSegment} from './regionalRoute.js'
import {REGIONAL_RAIL_CENTERLINE} from './regionalRailwayRoute.js'
import {bbsMappedRoadSegments} from './bbsRoadCorridors.js'
import {DHAULI_RIVER} from './dhauliRoute.js'
import {OLD_TOWN_BINDU_SAGAR} from './oldTownRoute.js'
import {NAND_LAKE} from './nandankananRoute.js'
import {BBI_AIRPORT_POINTS,BBI_AIRPORT_RETURN_POINTS} from './bbiAirportRoute.js'
import frontageSnapshot from './data/flight-frontages.json' with {type:'json'}

// Opaque aerial terrain for the compressed fictional game world. The actual
// road/rail vectors below are supplied by the existing ODbL map datasets;
// agricultural parcels, streams, ponds, building massing and vegetation are
// original authored scenery, not a transcription of actual land parcels.
export const FLIGHT_LAND_TILE=512,FLIGHT_LAND_TEXTURE=64,FLIGHT_LAND_Y=-.23
const T=FLIGHT_LAND_TILE,N=FLIGHT_LAND_TEXTURE,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),key=(x,z)=>x+':'+z
function hash(x,z,k=0){let n=Math.imul(x,0x1f123bb5)^Math.imul(z,0x5f356495)^Math.imul(k,0x9e3779b1);n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}
const palettes=[[103,137,74],[115,147,74],[136,156,86],[151,155,92],[176,163,109],[163,139,96],[183,169,121],[86,121,70],[107,143,90],[124,151,106],[139,144,92]]
const pondWater=[65,115,126],seaWater=[55,113,143],shade=[56,78,45],bank=[151,149,111]
const urbanCenter={x:-2450,z:-13200}
const districtPoints=[...BBI_AIRPORT_POINTS,...BBI_AIRPORT_RETURN_POINTS],district={minX:Math.min(...districtPoints.map(p=>p.x))-165,maxX:Math.max(...districtPoints.map(p=>p.x))+165,minZ:Math.min(...districtPoints.map(p=>p.z))-165,maxZ:Math.max(...districtPoints.map(p=>p.z))+165}
const railTerminal=bbsTerminalWorld(0,0)
// Explicitly reserve the exact public airside walk corridor and rail yard
// after the continuous ground patch; aerial trees/roof proxies must never
// occupy their physical pedestrian surfaces.
export const aerialDetailReserved=(x,z)=>(x>district.minX&&x<district.maxX&&z>district.minZ&&z<district.maxZ)||Math.hypot(x-railTerminal.x,z-railTerminal.z)<140||bbiFlightWalkSurface(x,z,-15)!==null
const inDetailedDistrict=aerialDetailReserved
const regionalIndex=new Map(),frontageIndex=new Map();let indexed=false
const mappedLakes=[{outer:OLD_TOWN_BINDU_SAGAR.outer,holes:OLD_TOWN_BINDU_SAGAR.innerIslands},{outer:NAND_LAKE,holes:[]}].map(p=>({...p,minX:Math.min(...p.outer.map(v=>v.x)),maxX:Math.max(...p.outer.map(v=>v.x)),minZ:Math.min(...p.outer.map(v=>v.z)),maxZ:Math.max(...p.outer.map(v=>v.z))}))
function inside(x,z,ring){let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)yes=!yes}return yes}
const inLake=(x,z)=>mappedLakes.some(p=>x>=p.minX&&x<=p.maxX&&z>=p.minZ&&z<=p.maxZ&&inside(x,z,p.outer)&&!p.holes.some(h=>inside(x,z,h)))
function insertLine(a,b,half,kind){
 if(Math.hypot(a.x-b.x,a.z-b.z)<.1)return
 const line={a,b,half,kind};for(let i=Math.floor((Math.min(a.x,b.x)-half-24)/T);i<=Math.floor((Math.max(a.x,b.x)+half+24)/T);i++)for(let j=Math.floor((Math.min(a.z,b.z)-half-24)/T);j<=Math.floor((Math.max(a.z,b.z)+half+24)/T);j++){const k=key(i,j);if(!regionalIndex.has(k))regionalIndex.set(k,[]);regionalIndex.get(k).push(line)}
}
// Smooth display-only corners of the existing mapped Daya centreline. A
// small quadratic fillet stays inside the existing interpreted river width;
// no new river course or additional surveyed coordinates are implied.
function smoothRiver(points){const res=[points[0]];for(let i=1;i<points.length-1;i++){const a=points[i-1],p=points[i],b=points[i+1],l=Math.hypot(a.x-p.x,a.z-p.z),r=Math.hypot(b.x-p.x,b.z-p.z),d=Math.min(24,l*.20,r*.20);if(d<.5){res.push(p);continue}const u={x:p.x+(a.x-p.x)*d/l,z:p.z+(a.z-p.z)*d/l},v={x:p.x+(b.x-p.x)*d/r,z:p.z+(b.z-p.z)*d/r};res.push(u);for(let k=1;k<=5;k++){const t=k/5,f=1-t;res.push({x:f*f*u.x+2*f*t*p.x+t*t*v.x,z:f*f*u.z+2*f*t*p.z+t*t*v.z})}}res.push(points.at(-1));return res}
const riverDisplay=smoothRiver(DHAULI_RIVER)
function index(){if(indexed)return;indexed=true
 for(const [points,half,kind] of [[highwayMapSegment(0,HIGHWAY_LENGTH),11.3,'highway'],[REGIONAL_RAIL_CENTERLINE,5.1,'rail']])for(let i=1;i<points.length;i++)insertLine(points[i-1],points[i],half,kind)
 for(const s of bbsMappedRoadSegments())insertLine(s.a,s.b,s.half,'city')
 // Same interpreted ~47m half-width used by the existing Dhauli scene.
 for(let i=1;i<riverDisplay.length;i++)insertLine(riverDisplay[i-1],riverDisplay[i],47,'water')
 for(const row of frontageSnapshot.buildings){const k=key(Math.floor(row[0]/T),Math.floor(row[1]/T));if(!frontageIndex.has(k))frontageIndex.set(k,[]);frontageIndex.get(k).push(row)}
}
const lineDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
function inAirfield(x,z){const p={x:x-PURI_MAP_OFFSET.x,z:z-PURI_MAP_OFFSET.z};if(AIRPORT_CAMPUS.some(b=>p.x>b.minX-8&&p.x<b.maxX+8&&p.z>b.minZ-8&&p.z<b.maxZ+8))return true
 const a=BBI_GAME_AIRFIELD;return BBI_RUNWAYS.some(r=>Math.abs(x-r.x)<r.halfWidth+22&&z>r.minZ-20&&z<r.maxZ+20)||BBI_RUNWAY_TURNS.some(t=>x>t.minX-t.halfWidth-12&&x<t.maxX+t.halfWidth+12&&z>t.minZ-t.halfWidth-12&&z<t.maxZ+t.halfWidth+12)||(x>a.runwayX-100&&x<a.runwayX+270&&z>a.minZ-110&&z<a.maxZ+110)||Math.hypot(x-a.publicAccess.x,z-a.publicAccess.z)<120
}
function coast(x){return PURI_MAP_OFFSET.z+113+8*Math.sin((x-PURI_MAP_OFFSET.x)*.022)+2.5*Math.sin((x-PURI_MAP_OFFSET.x)*.067)+1.3*Math.sin((x-PURI_MAP_OFFSET.x)*.16)}
function urbanity(x,z){return clamp(1-Math.hypot((x-urbanCenter.x)*.83,z-urbanCenter.z)/4300,0,1)}
function waterAt(x,z,shore=z-coast(x)){
 if(shore>=0)return {kind:'sea',depth:shore}
 // Elliptical village tanks, irregular shorelines, not a repeating square grid.
 const cell=410,i=Math.floor(x/cell),j=Math.floor(z/cell),seed=hash(i,j,33)
 if(seed>.61&&z<coast(x)-95&&urbanity(x,z)<.40){const px=i*cell+110+hash(i,j,34)*190,pz=j*cell+100+hash(i,j,35)*200,rx=19+hash(i,j,36)*36,rz=17+hash(i,j,37)*34,angle=hash(i,j,38)*Math.PI,dx=x-px,dz=z-pz,u=dx*Math.cos(angle)+dz*Math.sin(angle),v=dz*Math.cos(angle)-dx*Math.sin(angle),r=Math.hypot(u/rx,v/rz)+.055*Math.sin(dx*.20+dz*.24);if(r<1.06)return {kind:r<.9?'pond':'bank',depth:(1-r)*20}}
 return null
}
function terrainColor(x,z,shore=coast(x)-z){
 const urban=urbanity(x,z),air=inAirfield(x,z),water=air?null:waterAt(x,z,-shore)
 if(water?.kind==='sea'){const d=clamp(water.depth/200,0,1),ripple=Math.sin(x*.10+z*.038)*3+Math.sin(x*.015-z*.13)*2;return [seaWater[0]-22*d+ripple,seaWater[1]-27*d+ripple,seaWater[2]-19*d+ripple]}
 if(shore<28&&shore>=0&&!air){const v=hash(Math.floor(x/5),Math.floor(z/5),7)*11;return [200+v,185+v,149+v]}
 if(water){if(water.kind==='bank')return bank;const v=Math.sin(x*.04+z*.09)*3;return [pondWater[0]+v,pondWater[1]+v,pondWater[2]+v]}
 // Two smoothly warped cadastral axes create irregular connected field
 // edges instead of the old uniform 8×8 checkerboard of identical cubes.
 const u=x*.014+z*.0035+.66*Math.sin(z*.006)+.31*Math.sin((x-z)*.011),v=z*.018-x*.003+.68*Math.sin(x*.004)+.44*Math.sin((x+z)*.009)
 const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,h=hash(i,j,12),base=palettes[Math.floor(h*palettes.length)],edge=Math.min(f,1-f,g,1-g)
 const row=Math.sin((h>.5?u:v)*Math.PI*19)*2.8,grain=(hash(Math.floor(x/3),Math.floor(z/3),4)-.5)*13,mottle=Math.sin(x*.08+z*.11)*2.4+Math.sin(z*.028-x*.019)*3.4
 let rgb=base.map((c,k)=>c+grain+mottle+row*(k===1?1.4:.65))
 if(edge<.025)rgb=rgb.map((c,k)=>c*.56+shade[k]*.44)
 if(edge<.019&&hash(i,j,51)>.88)rgb=[155+grain,142+grain,108+grain]
 if(urban>.08){const t=clamp((urban-.10)*1.25,0,.42),town=[153+grain,147+grain,125+grain];rgb=rgb.map((c,k)=>c*(1-t)+town[k]*t)}
 if(air)rgb=[118+grain*.5,137+grain*.5,93+grain*.5]
 return rgb
}
function textureFor(i,j,lines,N){const data=new Uint8Array(N*N*4),x0=i*T,z0=j*T,step=T/(N-2),shores=Array.from({length:N},(_,x)=>coast(x0+(x-.5)*step)),lakes=mappedLakes.filter(p=>p.minX<x0+T&&p.maxX>x0&&p.minZ<z0+T&&p.maxZ>z0)
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){const wx=x0+(x-.5)*step,wz=z0+(z-.5)*step,rgb=lakes.some(p=>inside(wx,wz,p.outer)&&!p.holes.some(h=>inside(wx,wz,h)))?pondWater:terrainColor(wx,wz,shores[x]-wz),k=(z*N+x)*4;data[k]=clamp(rgb[0],0,255);data[k+1]=clamp(rgb[1],0,255);data[k+2]=clamp(rgb[2],0,255);data[k+3]=255}
 // Ground the exact previously authored frontage blocks in continuous
 // developed plots. Preserve planting gaps and roads instead of painting
 // an invented urban carpet over the whole mapped city.
 for(let ix=i-1;ix<=i+1;ix++)for(let iz=j-1;iz<=j+1;iz++)for(const row of frontageIndex.get(key(ix,iz))??[]){const [wx,wz,w,d,,a]=row,rad=Math.hypot(w,d)*.5+7,loX=clamp(Math.floor((wx-rad-x0)/step+1),0,N-1),hiX=clamp(Math.ceil((wx+rad-x0)/step+1),0,N-1),loZ=clamp(Math.floor((wz-rad-z0)/step+1),0,N-1),hiZ=clamp(Math.ceil((wz+rad-z0)/step+1),0,N-1);if(wx+rad<x0||wx-rad>x0+T||wz+rad<z0||wz-rad>z0+T)continue
  const cos=Math.cos(a),sin=Math.sin(a);for(let z=loZ;z<=hiZ;z++)for(let x=loX;x<=hiX;x++){const dx=x0+(x-.5)*step-wx,dz=z0+(z-.5)*step-wz,u=Math.abs(dx*cos-dz*sin)-w*.5,v=Math.abs(dx*sin+dz*cos)-d*.5,mix=clamp((6-Math.max(u,v))/8,0,.78);if(!mix)continue;const k=(z*N+x)*4;for(let c=0;c<3;c++)data[k+c]=Math.round(data[k+c]*(1-mix)+[153,149,137][c]*mix)}}
 // Rasterize existing vector roads into the underlay; the true streamed 3D
 // surfaces sit above it. This provides continued alignment beyond their
 // short vehicle-view streaming radius without overlapping coplanar meshes.
 const stroke=(l,half,rgb)=>{const loX=clamp(Math.floor((Math.min(l.a.x,l.b.x)-half-x0)/step+1),0,N-1),hiX=clamp(Math.ceil((Math.max(l.a.x,l.b.x)+half-x0)/step+1),0,N-1),loZ=clamp(Math.floor((Math.min(l.a.z,l.b.z)-half-z0)/step+1),0,N-1),hiZ=clamp(Math.ceil((Math.max(l.a.z,l.b.z)+half-z0)/step+1),0,N-1);for(let z=loZ;z<=hiZ;z++)for(let x=loX;x<=hiX;x++){const d=lineDistance(x0+(x-.5)*step,z0+(z-.5)*step,l.a,l.b),a=clamp((half+step*.55-d)/step,0,1);if(a<=0)continue;let k=(z*N+x)*4;for(let c=0;c<3;c++)data[k+c]=Math.round(data[k+c]*(1-a)+rgb[c]*a)}}
 for(const l of lines)if(l.kind==='water'){stroke(l,l.half+3,[142,147,112]);stroke(l,l.half,pondWater)}
 for(const l of lines)if(l.kind!=='water')stroke(l,l.half+2.6,l.kind==='rail'?[134,119,98]:[174,164,139])
 for(const l of lines)if(l.kind!=='water')stroke(l,l.half,l.kind==='rail'?[84,75,64]:l.kind==='highway'?[82,87,85]:[105,106,99])
 const tex=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.anisotropy=2;tex.offset.set(1/N,1/N);tex.repeat.set(1-2/N,1-2/N);tex.needsUpdate=true;return tex}
// One batched opaque ribbon geometry for precise vector alignment beyond
// the detailed road streaming radius. Match existing road widths, and clip
// each tile to its exact shared boundary, so no duplicate coplanar strips.
function clipPolygon(poly,axis,limit,greater){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aIn=greater?a[axis]>=limit:a[axis]<=limit,bIn=greater?b[axis]>=limit:b[axis]<=limit;if(aIn)out.push(a);if(aIn!==bIn){const f=(limit-a[axis])/(b[axis]-a[axis]);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}return out}
function vectorGeometry(i,j,lines){const p=[],c=[],color=new THREE.Color(),x0=i*T,z0=j*T,caps=new Set()
 const emit=(poly,y,tint)=>{for(const [axis,value,greater] of [[0,0,true],[0,T,false],[1,0,true],[1,T,false]])poly=clipPolygon(poly,axis,value,greater);if(poly.length<3)return;color.setHex(tint);for(let k=1;k<poly.length-1;k++)for(const v of [poly[0],poly[k],poly[k+1]]){p.push(v[0],y,v[1]);c.push(color.r,color.g,color.b)}}
 const strip=(l,half,y,tint)=>{const dx=l.b.x-l.a.x,dz=l.b.z-l.a.z,d=Math.hypot(dx,dz),nx=-dz/d*half,nz=dx/d*half,ax=l.a.x-x0,az=l.a.z-z0,bx=l.b.x-x0,bz=l.b.z-z0;emit([[ax+nx,az+nz],[bx+nx,bz+nz],[bx-nx,bz-nz],[ax-nx,az-nz]],y,tint)
  // Close bent segment endpoints without visible gaps. One local cap per
  // unique mapped vertex/width; adjacent tile geometry is precisely clipped.
  for(const [x,z] of [[ax,az],[bx,bz]]){if(x<-half||x>T+half||z<-half||z>T+half)continue;const k=x.toFixed(2)+':'+z.toFixed(2)+':'+half.toFixed(1)+':'+tint;if(caps.has(k))continue;caps.add(k);emit(Array.from({length:8},(_,n)=>{const a=n*Math.PI/4;return [x+Math.cos(a)*half,z+Math.sin(a)*half]}),y,tint)}
 }
 for(const l of lines)if(l.kind==='water')strip(l,l.half,FLIGHT_LAND_Y+.038,0x41737e)
 // Only one geometric road layer; the baked casing remains in the texture.
 // This avoids fighting two almost-coplanar shoulder/deck meshes at altitude.
 for(const l of lines)if(l.kind!=='water')strip(l,l.half,FLIGHT_LAND_Y+.043,l.kind==='rail'?0x514d45:l.kind==='highway'?0x565d5b:0x6f716a)
 if(!p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
export function makeFlightTerrain(parent){
 index();const group=new THREE.Group();group.name='Streamed opaque Odisha aerial scenery';parent.add(group)
 const plane=new THREE.PlaneGeometry(T,T);plane.rotateX(-Math.PI/2);plane.translate(T/2,0,T/2)
 // Use row 0 of the DataTexture at local north (z=0), exactly matching the
 // existing world +z=south convention for road/rail vectors.
 const uv=plane.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
 const cube=new THREE.BoxGeometry(1,1,1),crown=new THREE.IcosahedronGeometry(1,0),roof=new THREE.CylinderGeometry(0.18,.72,1,4,1);roof.rotateY(Math.PI/4)
 const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95}),canopy=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1}),roofMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.98})
 const ribbons=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),farGeo=new THREE.PlaneGeometry(9000,9000,18,18);farGeo.rotateX(-Math.PI/2);farGeo.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(farGeo.attributes.position.count*3),3));const farMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:3,polygonOffsetUnits:6}),farMesh=new THREE.Mesh(farGeo,farMat);farMesh.position.y=FLIGHT_LAND_Y-.1;farMesh.name='Opaque horizon fallback below streamed tiles';group.add(farMesh)
 const tiles=new Map(),matrix=new THREE.Matrix4(),position=new THREE.Vector3(),quaternion=new THREE.Quaternion(),scale=new THREE.Vector3(),color=new THREE.Color(),axis=new THREE.Vector3(0,1,0)
 const set=(mesh,i,r)=>{quaternion.setFromAxisAngle(axis,r.angle??0);matrix.compose(position.set(r.x,r.y,r.z),quaternion,scale.set(r.w,r.h,r.d));mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(r.color))}
 const batch=(geometry,material,rows,name,parent)=>{if(!rows.length)return;const m=new THREE.InstancedMesh(geometry,material,rows.length);m.name=name;rows.forEach((r,i)=>set(m,i,r));m.computeBoundingSphere();parent.add(m)}
 function detail(i,j,lines,parent){const x0=i*T,z0=j*T,buildings=[],roofs=[],flatRoofs=[],trees=[],existing=frontageIndex.get(key(i,j))??[]
  const addBuilding=(x,z,a,k,w,d,h)=>{const wx=x+x0,wz=z+z0;if(inAirfield(wx,wz)||waterAt(wx,wz)||inLake(wx,wz)||coast(wx)-wz<25||inDetailedDistrict(wx,wz)||lines.some(l=>lineDistance(wx,wz,l.a,l.b)<l.half+Math.max(w,d)*.6+3)||buildings.some(b=>Math.hypot(b.x-x,b.z-z)<(b.w+w)*.52+3))return
   buildings.push({x,y:FLIGHT_LAND_Y+h/2,z,w,h,d,angle:a,color:[0xd9cfb5,0xe1dccc,0xc9b9a1,0xb9b7a8][Math.floor(k*4)]});roofs.push({x,y:FLIGHT_LAND_Y+h+.65,z,w:w*1.04,h:1.3,d:d*1.04,angle:a,color:[0x956b50,0xa99e87,0x788084,0xc2baa7][Math.floor(k*4)]})}
  // Exact existing ground-game building positions, heights, orientations and
  // wall colors. The aerial LOD shares authored street-frontage layout; it
  // does not invent actual building footprints, and never duplicates the
  // detailed airport/Old Town public scene within its reserved extent.
  for(const [wx,wz,w,d,h,a,tint,kind,roofColor,flags] of existing){if(inAirfield(wx,wz)||inLake(wx,wz)||inDetailedDistrict(wx,wz))continue;const x=wx-x0,z=wz-z0,top=h+.20,bh=top-FLIGHT_LAND_Y
   buildings.push({x,y:FLIGHT_LAND_Y+bh*.5,z,w,h:bh,d,angle:a,color:tint});flatRoofs.push({x,y:top+.12,z,w:w+.4,h:.24,d:d+.4,angle:a,color:roofColor})
   // Match the existing ground model's roof bulkhead/terrace silhouettes
   // using the same positions and original generation flags. Low-poly only.
   const part=(u,v,y,pw,ph,pd,col)=>flatRoofs.push({x:x+Math.cos(a)*u+Math.sin(a)*v,y:top+y,z:z-Math.sin(a)*u+Math.cos(a)*v,w:pw,h:ph,d:pd,angle:a,color:col})
   if(kind===0&&(flags&1)){part(-w*.24,-d*.25,.63,w*.33,.75,d*.32,roofColor);if(flags&2){part(0,-d*.08,.68,w*.71,.93,d*.62,tint);part(0,-d*.08,1.18,w*.75,.16,d*.65,roofColor)}}else if(kind>=2){part(w*.23,-d*.21,.56,w*.24,.9,d*.25,tint);part(w*.23,-d*.21,1.07,w*.26,.14,d*.27,roofColor)}
  }
  // More connected building groups beside the mapped streets, not random
  // tower blocks over paddies. This massing is original game scenery.
  let used=0;for(const l of lines){if(l.kind==='rail'||l.kind==='water'||l.kind==='city'||used>45)continue;const d=Math.hypot(l.b.x-l.a.x,l.b.z-l.a.z);if(d<9)continue;const nx=-(l.b.z-l.a.z)/d,nz=(l.b.x-l.a.x)/d,a=Math.atan2(l.b.x-l.a.x,l.b.z-l.a.z),wx=(l.a.x+l.b.x)*.5,wz=(l.a.z+l.b.z)*.5,u=Math.max(urbanity(wx,wz),clamp(lines.length/210,0,.75));if(u<.10&&hash(Math.floor(wx),Math.floor(wz),7)>.35)continue
   for(const side of [-1,1]){const k=hash(Math.floor(wx),Math.floor(wz),side+9),x=wx+nx*side*(l.half+12)-x0,z=wz+nz*side*(l.half+12)-z0;if(x>13&&x<T-13&&z>13&&z<T-13){addBuilding(x,z,a,k,7+6*k,8+5*k,3+u*7+k*3);used++}}}
  // Small hamlets around naturally recurring clusters, never on runway, water or rail.
  for(let k=0;k<5;k++){if(existing.length>3||hash(i,j,k+70)>.56)continue;const bx=35+hash(i,j,k+80)*410,bz=35+hash(i,j,k+90)*410;for(let l=0;l<3;l++){const t=hash(i,j,k*3+l+110),x=bx+l*11,z=bz+((l%2)*12);if(x<T-12&&z<T-12)addBuilding(x,z,.14,t,7+2*t,9+2*t,3+2*t)}}
  for(let k=0;k<85;k++){const x=hash(i,j,k+200)*T,z=hash(i,j,k+300)*T,wx=x+x0,wz=z+z0,h=hash(i,j,k+400),grove=Math.sin(wx*.018+wz*.012)*Math.cos(wz*.028),urban=urbanity(wx,wz);if((grove+h*.5<.24&&h<.85)||inAirfield(wx,wz)||waterAt(wx,wz)||inLake(wx,wz)||coast(wx)-wz<23||inDetailedDistrict(wx,wz)||lines.some(l=>lineDistance(wx,wz,l.a,l.b)<l.half+5)||buildings.some(b=>Math.hypot(b.x-x,b.z-z)<Math.max(b.w,b.d)*.8))continue;const r=2+2.7*h;trees.push({x,y:FLIGHT_LAND_Y+r*.91,z,w:r,h:r*1.25,d:r*.93,angle:h*Math.PI,color:[0x405d34,0x55743e,0x637e43,0x6c8b50][Math.floor(h*4)]})}
  batch(cube,white,buildings,'Grounded existing game frontage and rural building massing',parent);batch(roof,roofMat,roofs,'Varied pitched roofs',parent);batch(cube,roofMat,flatRoofs,'Existing ground-city roofs and simple rooftop forms',parent);batch(crown,canopy,trees,'Low-poly orchard and grove canopy',parent)
 }
 function tile(i,j){const o=new THREE.Group(),x0=i*T,z0=j*T,lines=regionalIndex.get(key(i,j))??[],tex=textureFor(i,j,lines,12),mat=new THREE.MeshStandardMaterial({map:tex,roughness:1,transparent:false,depthWrite:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}),surface=new THREE.Mesh(plane,mat);surface.position.y=FLIGHT_LAND_Y;surface.name='Continuous opaque aerial land/water surface';o.add(surface);group.add(o);return {o,x:x0,z:z0,i,j,lines,tex,mat,vectors:null,detail:null,refined:false}}
 const destroyDetail=t=>{if(!t.detail)return;t.detail.traverse(o=>{if(o.isInstancedMesh)o.dispose()});t.detail.removeFromParent();t.detail=null}
 const destroy=t=>{destroyDetail(t);t.o.removeFromParent();t.mat.dispose();t.tex.dispose();t.vectors?.dispose()}
 let prev=''
 function update(world,origin,{airborne=false}={}){const ix=Math.floor(world.x/T),iz=Math.floor(world.z/T),r=airborne||world.y>100?3:2,signature=key(ix,iz)+':'+r;if(signature!==prev){prev=signature;const a=farGeo.attributes.position,b=farGeo.attributes.color,cx=ix*T+T/2,cz=iz*T+T/2;for(let k=0;k<a.count;k++){const wx=cx+a.getX(k),wz=cz+a.getZ(k),rgb=wz>coast(wx)?seaWater:terrainColor(wx,wz);color.setRGB(clamp(rgb[0],0,255)/255,clamp(rgb[1],0,255)/255,clamp(rgb[2],0,255)/255,THREE.SRGBColorSpace);b.setXYZ(k,color.r,color.g,color.b)}b.needsUpdate=true;const wanted=new Set();for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const k=key(ix+dx,iz+dz);wanted.add(k);if(!tiles.has(k))tiles.set(k,tile(ix+dx,iz+dz))}for(const [k,t] of tiles){if(!wanted.has(k)){destroy(t);tiles.delete(k);continue}if(Math.max(Math.abs(t.i-ix),Math.abs(t.j-iz))>2)destroyDetail(t)}}
  // Fill every tile immediately at coarse resolution, then refine at most
  // ONE nearby tile per simulation frame, nearest first. This keeps a solid
  // surface throughout a tile crossing, without a high-res upload burst.
  farMesh.position.x=ix*T+T/2-origin.x;farMesh.position.z=iz*T+T/2-origin.z;const groundCity=world.y<6&&world.z<-10500;let next=null,best=Infinity;for(const t of tiles.values()){t.o.position.set(t.x-origin.x,0,t.z-origin.z);if(t.detail)t.detail.visible=!groundCity;if(Math.max(Math.abs(t.i-ix),Math.abs(t.j-iz))>2||t.refined&&t.detail)continue;const d=Math.hypot(t.x+T/2-world.x,t.z+T/2-world.z);if(d<best){best=d;next=t}}
  if(next){if(!next.refined){const old=next.tex;next.tex=textureFor(next.i,next.j,next.lines,N);next.mat.map=next.tex;next.mat.needsUpdate=true;old.dispose();next.vectors=vectorGeometry(next.i,next.j,next.lines);if(next.vectors){const mesh=new THREE.Mesh(next.vectors,ribbons);mesh.name='Batched mapped road and railway continuation';next.o.add(mesh)}next.refined=true}if(!next.detail){next.detail=new THREE.Group();next.detail.visible=!groundCity;next.o.add(next.detail);detail(next.i,next.j,next.lines,next.detail)}}
 }
 return {group,update,get activeTiles(){return tiles.size},release(){for(const t of tiles.values())destroy(t);tiles.clear();group.removeFromParent();for(const g of [plane,cube,crown,roof,farGeo])g.dispose();for(const m of [white,canopy,roofMat,ribbons,farMat])m.dispose()}}
}
