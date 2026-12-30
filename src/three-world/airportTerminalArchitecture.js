import * as THREE from 'three'
import {AIRPORT_Y,AIRPORT_TERMINAL_ENVELOPE as E} from './airportLayout.js'
// Original, fictional aviation architecture inspired by a sweeping airport
// entrance canopy. All coordinates share the actual Puri floor and doors.
export const TERMINAL_COLUMN_Z=Object.freeze([-622,-610,-598,-586,-574,-562,-550,-534,-526])
export const TERMINAL_COLUMN_X=Object.freeze([E.minX+.68,E.maxX-.68])
export const TERMINAL_ENTRY_OPENINGS=Object.freeze({east:[[-544,-536],[-607,-599]],west:[[-544,-536],[-607,-599]],south:[[-802,-790]],north:[[-802,-790]]})
export const TERMINAL_ROOF_THICKNESS=.57
export function terminalRoofHeight(x,z){
 const u=Math.max(-1,Math.min(1,(x-E.centerX)/28)),wave=(1+Math.cos((z+524)*Math.PI/24))*.5
 return 16.6+2.15*wave+5.65*Math.pow(Math.max(0,Math.cos(u*Math.PI/2)),.84)
}
export const terminalCeilingHeight=(x,z)=>terminalRoofHeight(x,z)-TERMINAL_ROOF_THICKNESS
const r=(x,y,z)=>new THREE.Vector3(x,y,z),pos=(x,y,z)=>[x-E.centerX,y,z-E.centerZ]
const localRoof=(x,z)=>terminalRoofHeight(x+E.centerX,z+E.centerZ),localCeiling=(x,z)=>localRoof(x,z)-TERMINAL_ROOF_THICKNESS
const sample=(a,b,step)=>Array.from({length:Math.ceil((b-a)/step)+1},(_,i)=>a+(b-a)*i/Math.ceil((b-a)/step))
const xMin=E.roofMinX-E.centerX,xMax=E.roofMaxX-E.centerX,zMin=E.roofMinZ-E.centerZ,zMax=E.roofMaxZ-E.centerZ
const floorX0=E.minX-E.centerX,floorX1=E.maxX-E.centerX,floorZ0=E.minZ-E.centerZ,floorZ1=E.maxZ-E.centerZ
function geometry(verts,indices){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g}
// Swept box profile along a continuous curved path. At each point section
// axes are derived from its exact tangent, so ribs connect smoothly rather
// than a long chain of visibly detached primitives.
function sweep(points,depth,thickness,axis,out){
 const start=out.v.length/3
 for(let i=0;i<points.length;i++){
  const p=points[i],t=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize(),a=axis.clone(),b=new THREE.Vector3().crossVectors(a,t).normalize()
  for(const [s,d] of [[-1,-1],[1,-1],[1,1],[-1,1]])out.v.push(p.x+a.x*s*depth/2+b.x*d*thickness/2,p.y+a.y*s*depth/2+b.y*d*thickness/2,p.z+a.z*s*depth/2+b.z*d*thickness/2)
  if(i>0)for(let k=0;k<4;k++){const j=start+(i-1)*4+k,q=start+(i-1)*4+(k+1)%4;out.i.push(j,j+4,q,q,j+4,q+4)}
 }
 const end=start+(points.length-1)*4;out.i.push(start,start+1,start+2,start,start+2,start+3,end,end+2,end+1,end,end+3,end+2)
}
export function makeAirportTerminalArchitecture(parent,{obstacle=()=>{},surface=()=>{},sign=()=>{},vegetation=null}={}){
 const root=new THREE.Group();root.name='Puri · Continuous wave canopy terminal architecture';root.position.set(E.centerX,AIRPORT_Y,E.centerZ);parent.add(root)
 const mats=[],geos=[],batches=[]
 const mat=(color,opt={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.55,...opt});mats.push(m);return m}
 const metal=mat(0xe5ebee,{roughness:.32,metalness:.58,side:THREE.DoubleSide}),soffit=mat(0xf6f5ee,{roughness:.70,side:THREE.DoubleSide}),silver=mat(0xc0cdd1,{roughness:.28,metalness:.70}),white=mat(0xf0f4f4,{roughness:.45,metalness:.22}),trim=mat(0x8e9eaa,{roughness:.31,metalness:.55}),graphite=mat(0x2d4552,{roughness:.45,metalness:.26}),stone=mat(0xe0dfd7,{roughness:.47}),accent=mat(0xb69c70,{roughness:.40,metalness:.44}),jade=mat(0x355c61,{roughness:.71}),glass=mat(0x77b3cc,{transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,roughness:.19,metalness:.15}),skylight=mat(0x95cedc,{transparent:true,opacity:.27,depthWrite:false,side:THREE.DoubleSide,roughness:.16,metalness:.12}),lamp=mat(0xfff4dc,{roughness:.4,emissive:0xffe9c2,emissiveIntensity:.55})
 const cube=new THREE.BoxGeometry(),cylinder=new THREE.CylinderGeometry(.39,.48,1,14,1),plate=new THREE.CylinderGeometry(1,1,1,16);geos.push(cube,cylinder,plate)
 const meshes=[];const mesh=(name,v,i,m)=>{const g=geometry(v,i);geos.push(g);const o=new THREE.Mesh(g,m);o.name=name;root.add(o);meshes.push(o);return o}
 const list=(name,g,m)=>({name,g,m,items:[]})
 const frames=list('Batched silver curtain-wall mullions and transoms',cube,silver),shadow=list('Batched graphite entrance frames and fascia backing',cube,graphite),plinths=list('Grounded low stone plinths',cube,stone),columns=list('Paired tapered white roof-bearing columns',cylinder,white),bases=list('Bolted stainless column foot plates and structural caps',plate,silver),lights=list('Warm suspended linear airport lighting',cube,lamp),rods=list('Silvery physical light suspension rods',cube,trim),furnishing=list('Northern gallery waiting seat base frames',cube,graphite),seats=list('Northern gallery premium lounge cushions',cube,jade),galleryStone=list('Northern gallery polished floor and bronze inlay',cube,stone),inlay=list('Northern gallery floor bronze seams',cube,accent),planters=list('Northern gallery planted islands',cube,white)
 const item=(a,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>a.items.push({x,y,z,w,h,d,rx,ry,rz})
 const include=(a,x,z,w,d)=>obstacle(x+E.centerX,z+E.centerZ,w,d)
 // A real roof: top metal skin, open glazed crown, underside, sealed edge
 // fascia. No false flat ceiling underneath the curved volume.
 const metalTop={v:[],i:[]},underside={v:[],i:[]},glazed={v:[],i:[]},fascia={v:[],i:[]}
 function band(a,b,target,level,reverse=false){const xs=sample(a,b,1.6),zs=sample(zMin,zMax,2.7),off=target.v.length/3;for(const z of zs)for(const x of xs)target.v.push(x,localRoof(x,z)-level,z);for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){const a=off+j*xs.length+i,b=a+1,c=a+xs.length,d=c+1;target.i.push(...(reverse?[a,b,c,b,d,c]:[a,c,b,b,c,d]))}}
 for(const [a,b] of [[xMin,-3.0],[3.0,xMax]]){band(a,b,metalTop,0);band(a,b,underside,TERMINAL_ROOF_THICKNESS,true)}
 band(-3,3,glazed,.12)
 function edge(points,target){const off=target.v.length/3;for(const [x,z] of points)target.v.push(x,localRoof(x,z),z,x,localCeiling(x,z),z);for(let i=0;i<points.length-1;i++){const a=off+i*2;target.i.push(a,a+1,a+2,a+1,a+3,a+2)}}
 for(const x of [xMin,-3,3,xMax])edge(sample(zMin,zMax,2.4).map(z=>[x,z]),fascia)
 for(const z of [zMin,zMax])edge(sample(xMin,xMax,1.4).map(x=>[x,z]),fascia)
 mesh('Pearl silver continuous sculpted wave canopy skin',metalTop.v,metalTop.i,metal)
 mesh('Continuous 20–24m vaulted ivory ceiling',underside.v,underside.i,soffit)
 mesh('Continuous glazed crown skylight',glazed.v,glazed.i,skylight)
 mesh('Sealed curved deep overhang fascia',fascia.v,fascia.i,metal)
 const primary={v:[],i:[]},secondary={v:[],i:[]},seams={v:[],i:[]}
 const transverse=TERMINAL_COLUMN_Z.map(z=>z-E.centerZ),roofRibs=[zMin,...transverse,zMax]
 for(const z of roofRibs){const path=sample(xMin,xMax,1.3).map(x=>r(x,localCeiling(x,z)-.24,z));sweep(path,.39,.48,r(0,0,1),primary)}
 for(const x of [-26.7,-21.32,-13.8,-6.0,-3.15,3.15,6.0,13.8,21.32,26.7]){const path=sample(zMin,zMax,2.1).map(z=>r(x,localCeiling(x,z)-.13,z));sweep(path,.18,.23,r(1,0,0),secondary)}
 for(let z=zMin+.8;z<zMax-.5;z+=3.7)for(const [a,b] of [[xMin,-3.08],[3.08,xMax]])sweep(sample(a,b,1.8).map(x=>r(x,localRoof(x,z)+.045,z)),.065,.064,r(0,0,1),seams)
 for(const x of [-3.04,3.04,xMin+.18,xMax-.18])sweep(sample(zMin,zMax,2.5).map(z=>r(x,localRoof(x,z)+.07,z)),.12,.10,r(1,0,0),seams)
 mesh('Sweeping primary stainless steel arch ribs',primary.v,primary.i,silver)
 mesh('Connected longitudinal curved steel purlins',secondary.v,secondary.i,trim)
 mesh('Continuous roof standing seams and glazed crown flashing',seams.v,seams.i,silver)
 // Structural bearings align precisely underneath arch ribs and floor.
 for(const wz of TERMINAL_COLUMN_Z)for(const wx of TERMINAL_COLUMN_X){const x=wx-E.centerX,z=wz-E.centerZ,cap=localCeiling(x,z)-.48,h=cap-.22;item(columns,x,.17+h/2,z,1,h,1);item(bases,x,.085,z,.63,.17,.63);item(bases,x,cap-.05,z,.56,.29,.56);include(columns,x,z,1.30,1.30)}
 // Tall glazed facades contain real through-openings below structural
 // heads. Mullions, low plinths, glass and physical collision share bays.
 const glassQuads=[]
 function curtain(which){const side=which==='east'||which==='west',fixed=which==='east'?floorX1:which==='west'?floorX0:which==='south'?floorZ1:floorZ0,a=side?floorZ0:floorX0,b=side?floorZ1:floorX1,origin=side?E.centerZ:E.centerX,doors=TERMINAL_ENTRY_OPENINGS[which].map(([lo,hi])=>[lo-origin,hi-origin]),breaks=[a,...doors.flat(),b].sort((a,b)=>a-b),grid=[]
  for(let k=1;k<breaks.length;k++)grid.push(...sample(breaks[k-1],breaks[k],4.7).slice(0,-1));grid.push(b)
  const height=u=>side?localCeiling(fixed,u):localCeiling(u,fixed),V=(u,y)=>side?[fixed,y,u]:[u,y,fixed],v=[],i=[]
  function bar(u,y,w,h,d){const [x,,z]=V(u,y);item(frames,x,y,z,side?d:w,h,side?w:d)}
  function quad(u0,u1,y0,y1,h0,h1){const off=v.length/3;v.push(...V(u0,y0),...V(u1,y1),...V(u1,h1),...V(u0,h0));i.push(off,off+1,off+2,off,off+2,off+3)}
  for(const u of grid){const h=height(u),doorInside=doors.some(([lo,hi])=>u>lo+.02&&u<hi-.02),low=doorInside?4.55:.22;bar(u,(low+h)/2,.14,h-low,.23)}
  for(let k=1;k<grid.length;k++){const u0=grid[k-1],u1=grid[k],mid=(u0+u1)/2,w=u1-u0,h0=height(u0),h1=height(u1),door=doors.some(([a,b])=>mid>a&&mid<b),low=door?4.55:.27
   if(!door){const [x,,z]=V(mid,.135);item(plinths,x,.135,z,side?.26:w,.27,side?w:.26);include(plinths,x,z,side?.28:w,side?w:.28)}
   else{const [x,,z]=V(mid,4.53);item(shadow,x,4.53,z,side?.39:w,.34,side?w:.39)}
   let y=low
   for(const level of [4.75,9.50,14.25,19.0]){if(level<=y+.12||level>=Math.min(h0,h1)-.15)continue;quad(u0,u1,y,y,level,level);bar(mid,level,w,.115,.17);y=level}
   quad(u0,u1,y,y,h0,h1)
  }
  glassQuads.push({name:which,v,i})
 }
 for(const w of ['east','west','south','north'])curtain(w)
 for(const s of glassQuads)mesh('Tall '+s.name+' glazed curtain wall with clear entrances',s.v,s.i,glass)
 // Large signs physically mounted on the actual header, not a floating HUD.
 item(shadow,0,8.65,floorZ1+.11,28,2.02,.22);sign(root,'PURI  ·  SHREE JAGANNATH  AIRPORT',27.7,1.83,0,8.65,floorZ1+.25,0,'#152f42','#eef5f7')
 item(shadow,floorX1+.12,8.65,-540-E.centerZ,.22,2.02,30);sign(root,'SHREE JAGANNATH  INTERNATIONAL  AIRPORT',29.7,1.83,floorX1+.25,8.65,-540-E.centerZ,Math.PI/2,'#152f42','#eef5f7')
 item(shadow,floorX0-.12,8.65,-540-E.centerZ,.22,1.57,23);sign(root,'DEPARTURES  ·  ARRIVALS',22.7,1.40,floorX0-.25,8.65,-540-E.centerZ,-Math.PI/2,'#152f42','#eef5f7')
 // The north gallery is the actual third 44×44m wing, not an exterior box.
 const galleryCenterZ=(-624-580)/2-E.centerZ
 item(galleryStone,0,-.045,galleryCenterZ,44,.09,44);surface(E.centerX,E.centerZ+galleryCenterZ,44,44,AIRPORT_Y)
 for(let x=-20;x<=20;x+=4)item(inlay,x,.012,galleryCenterZ,.018,.009,43.8)
 for(let z=-622;z<=-582;z+=4)item(inlay,0,.012,z-E.centerZ,43.8,.009,.018)
 for(const s of [-1,1])item(inlay,s*6.2,.015,galleryCenterZ,.09,.009,42)
 // Broad lounges stay out of the central pedestrian spine, and their real
 // benches, tables and planters share obstacle footprints.
 for(const side of [-1,1])for(const wz of [-590,-606,-616]){const z=wz-E.centerZ,x=side*12.8
  for(const dz of [-1,1]){item(furnishing,x,.23,z+dz*1.15,5.6,.34,.82);item(seats,x,.50,z+dz*1.15,5.52,.23,.80);item(seats,x,.92,z+dz*1.50,5.52,.65,.16);include(seats,x,z+dz*1.15,5.71,.96)}
  item(furnishing,x,.24,z,2.65,.45,.54);item(galleryStone,x,.51,z,2.8,.10,.74);include(furnishing,x,z,2.9,.80)
 }
 for(const side of [-1,1])for(const wz of [-584,-600,-620]){const x=side*18.3,z=wz-E.centerZ;item(planters,x,.36,z,1.38,.72,1.38);item(inlay,x,.73,z,1.30,.08,1.30);include(planters,x,z,1.46,1.46);vegetation?.add(root,'small',x,.77,z,2.25,wz*.3+side,true)}
 // Suspended light arrays hang high in the real vault, giving depth and
 // scale without loading dozens of active lights onto a mobile GPU.
 for(const wz of [-618,-606,-594,-582,-570,-558,-546,-534])for(const x of [-13,13]){const z=wz-E.centerZ,y=8.7,top=localCeiling(x,z),h=top-y;for(const dx of [-2.7,2.7])item(rods,x+dx,y+h/2,z,.048,h,.048);item(shadow,x,y+.10,z,6.4,.20,.40);item(lights,x,y-.035,z,6.3,.095,.33)}
 for(const [txt,wz] of [['DEPARTURE  LOUNGE  ·  GALLERY',-588],['ARRIVALS  ·  CHECK-IN  ·  METRO',-614]]){const z=wz-E.centerZ,y=5.65;item(shadow,0,y,z,16,1.22,.22);sign(root,txt,15.8,1.04,0,y,z+.14,0,'#172f3e','#f4eee0');for(const x of [-6.5,6.5]){const h=localCeiling(x,z)-y-.6;item(rods,x,y+.6+h/2,z,.065,h,.065)}}
 // One instanced submission per architectural material/part category.
 const pose=new THREE.Object3D()
 for(const a of [frames,shadow,plinths,columns,bases,lights,rods,furnishing,seats,galleryStone,inlay,planters]){if(!a.items.length)continue;const o=new THREE.InstancedMesh(a.g,a.m,a.items.length);o.name=a.name;for(const [i,v] of a.items.entries()){pose.position.set(v.x,v.y,v.z);pose.rotation.set(v.rx,v.ry,v.rz);pose.scale.set(v.w,v.h,v.d);pose.updateMatrix();o.setMatrixAt(i,pose.matrix)}o.computeBoundingSphere();o.instanceMatrix.needsUpdate=true;root.add(o);batches.push(o)}
 let released=false
 return {root,meshes,batches,release(){if(released)return;released=true;root.traverse(o=>{if(o.isMesh&&o.material?.isMeshBasicMaterial&&o.material.map){o.material.map.dispose();o.material.dispose();o.geometry.dispose()}});root.removeFromParent();for(const b of batches)b.dispose();for(const g of geos)g.dispose();for(const m of mats)m.dispose()}}
}
