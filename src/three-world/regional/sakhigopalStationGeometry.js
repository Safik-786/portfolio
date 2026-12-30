import * as THREE from 'three'
import {makeSakhigopalScene} from './sakhigopalGeometry.js'
import {makeRailwayCivicLandmark} from '../intercity/railwayCivicLandmark.js'
import {SAKHI_CIVIC} from '../intercity/railwayCivicLayout.js'
import {SAKHIGOPAL_CENTER} from './sakhigopalRoute.js'
import {SAKHI_STATION_FRAME as F,SAKHI_PLATFORM as P,SAKHI_PLATFORM_HEIGHT as H,SAKHI_BRIDGE as B,SAKHI_BRIDGE_HEIGHT as BH,SAKHI_STATION_SPURS,SAKHI_STATION_ROAD_HALF,SAKHI_ROAD_WALK_HALF,SAKHI_STATION_HOUSES,SAKHI_STATION_STALLS,SAKHI_TEMPLE_HOUSES,SAKHI_TEMPLE_STALLS,sakhiStationLocal} from './sakhigopalStationLayout.js'
const colors={tile:0xded7c8,stone:0xb1a697,road:0x54595b,shoulder:0xb6aa94,paint:0xfdf7e8,warning:0xc69431,brick:0x9b563d,cream:0xf0dfbc,rose:0xc78d80,blue:0x8da8b7,roof:0x8b493b,steel:0x6e7b81,metal:0xcbd2d0,glass:0x59777d,dark:0x294a3d,grass:0x809952,wood:0x8b633e,leaf:0x568549,flower:0xd97b25,magenta:0xb64c72,brass:0xb99544,white:0xf4ecd5,light:0xfff1d6,accent:0x365b4b}
export function makeSakhigopalStationScene(parent){
 const root=new THREE.Group();root.name='Sakhigopal Railway Station · Temple Road Interchange';root.rotation.y=F.heading;parent.add(root)
 const mats=Object.fromEntries(Object.entries(colors).map(([n,color])=>[n,new THREE.MeshStandardMaterial({color,roughness:n==='metal'?.38:.88,metalness:['steel','metal','brass'].includes(n)?.35:0,emissive:n==='light'?0xffdb9e:0,emissiveIntensity:n==='light'?.72:0,side:n==='road'||n==='shoulder'?THREE.DoubleSide:THREE.FrontSide})]))
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,9),cone=new THREE.ConeGeometry(1,1,4),ball=new THREE.IcosahedronGeometry(1,1),leaf=new THREE.ConeGeometry(1,1,4)
 const batches=new Map(),geometries=new Set([cube,cyl,cone,ball,leaf]),textures=[],signMats=[]
 const q=new THREE.Quaternion(),o=new THREE.Object3D()
 function add(n,g,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=n+g.uuid;let a=batches.get(key);if(!a)batches.set(key,a={n,g,matrices:[]})
  o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();a.matrices.push(o.matrix.clone())
 }
 const box=(n,x,y,z,w,h,d,ry=0)=>add(n,cube,x,y,z,w,h,d,0,ry)
 const pole=(n,x,y,z,r,h)=>add(n,cyl,x,y,z,r,h,r)
 function beam(n,a,b,w,h){
  const A=new THREE.Vector3(...a),D=new THREE.Vector3(...b).sub(A),l=D.length();if(l<.01)return
  const key=n+cube.uuid;let group=batches.get(key);if(!group)batches.set(key,group={n,g:cube,matrices:[]})
  q.setFromUnitVectors(new THREE.Vector3(0,0,1),D.clone().normalize());group.matrices.push(new THREE.Matrix4().compose(A.addScaledVector(D,.5),q,new THREE.Vector3(w,h,l+.017)))
 }
 function sign(text,x,y,z,w=7,h=1,ry=0){
  const g=new THREE.Group();g.name=text;g.position.set(x,y,z);g.rotation.y=ry;root.add(g)
  const backing=new THREE.Mesh(cube,mats.dark);backing.scale.set(w+.15,h+.1,.13);g.add(backing)
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):null
  if(canvas?.getContext){canvas.width=1024;canvas.height=180;const c=canvas.getContext('2d');if(c?.fillRect&&c?.fillText){c.fillStyle='#294a3d';c.fillRect(0,0,1024,180);c.textAlign='center';c.fillStyle='#fff6e0';c.font='bold 64px sans-serif';c.fillText(text,512,112,965);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});signMats.push(mat);const geo=new THREE.PlaneGeometry(w,h);geometries.add(geo);const label=new THREE.Mesh(geo,mat);label.position.z=.07;g.add(label)}}
 }
 function road(path,half,y,mat){
  const verts=[],idx=[]
  for(let i=0;i<path.length;i++){const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l
   for(const side of [-1,1])verts.push(path[i].x+side*nx*half,y,path[i].z+side*nz*half)
   if(i){const k=(i-1)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();geometries.add(geo);const mesh=new THREE.Mesh(geo,mats[mat]);mesh.name='Sakhigopal station road '+mat;root.add(mesh)
 }
 for(const p of SAKHI_STATION_SPURS){
  road(p.local,SAKHI_ROAD_WALK_HALF,.065,'shoulder');road(p.local,SAKHI_STATION_ROAD_HALF,.082,'road')
  for(let i=1;i<p.local.length;i++){const a=p.local[i-1],b=p.local[i],l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l
   for(let d=2;d<l-2;d+=9)beam('paint',[a.x+dx*d,.097,a.z+dz*d],[a.x+dx*Math.min(d+3.6,l-1),.097,a.z+dz*Math.min(d+3.6,l-1)],.085,.016)
   for(const s of [-1,1])beam('paint',[a.x+s*dz*4.54,.096,a.z-s*dx*4.54],[b.x+s*dz*4.54,.096,b.z-s*dx*4.54],.085,.012)
   for(let d=9;d<l-8;d+=19){const s=i%2?1:-1,x=a.x+dx*d+s*dz*6.4,z=a.z+dz*d-s*dx*6.4;pole('steel',x,2.6,z,.09,5.2);box('metal',x,5.24,z,.17,.18,.52)}
  }
 }
 // Grounded village setting outside the original temple compound and
 // around the new station forecourts. Keep courtyard and roads above it.
 box('grass',0,-.17,-37,165,.16,220)
 const tc=sakhiStationLocal(SAKHIGOPAL_CENTER.x,SAKHIGOPAL_CENTER.z),tr=-F.heading
 box('grass',tc.x,-.16,tc.z,150,.14,132,tr)
 const templeTile=(x,z,w,d)=>{const p=sakhiStationLocal(SAKHIGOPAL_CENTER.x+x,SAKHIGOPAL_CENTER.z+z);box('tile',p.x,0,p.z,w,.16,d,tr)}
 templeTile(48,0,32,46);templeTile(3,32.9,118,4.6);templeTile(3,-32.9,118,4.6);templeTile(33.6,0,3.2,70.4)
 // Two full-length platforms with the actual doors only 0.09m away.
 for(const s of [-1,1]){
  const x=s*(P.inner+P.outer)/2,w=P.outer-P.inner
  box('stone',x,.36,0,w,.72,2*P.halfLength)
  box('tile',x,H-.10,0,w,.20,2*P.halfLength)
  for(const side of [-1,1])box('warning',x+side*(w/2-.18),H+.009,0,.30,.02,2*P.halfLength-.04)
  for(let z=-P.halfLength+2;z<P.halfLength;z+=3)box('stone',x,H+.005,z,w-.66,.011,.026)
  // Long covered shelter uses the boarding side only; the elevated ramp
  // is clear of roof beams and remains accessible all the way to the bridge.
  const canopyX=s*8.25
  box('cream',canopyX,4.55,0,3.35,.13,80)
  box('roof',canopyX,4.66,0,3.6,.15,81)
  for(const side of [-1,1])box('accent',canopyX+side*1.73,4.55,0,.12,.22,80.8)
  for(let z=-33;z<=33;z+=6){box('metal',canopyX,4.4,z,3.19,.09,.12);box('light',canopyX,4.35,z+2.8,.12,.08,4.8)}
  for(let z=-38;z<=38;z+=12){const x=s*6.83;pole('steel',x,H+1.78,z,.12,3.56);box('metal',x,4.46,z,3.4,.14,.12);box('white',canopyX,4.44,z+3,.12,.11,2.9)}
  // Seating is kept in the broad strip on the ramp-side of the station.
  for(let z=-45;z<=40;z+=17){const x=s*3.04;box('wood',x,H+.45,z,.72,.13,2.2);box('accent',x,H+.53,z,.66,.07,2.15);box('wood',x-s*.31,H+.84,z,.12,.64,2.2);for(const dz of [-.78,.78])pole('metal',x,H+.2,z+dz,.07,.40)}
  sign('SAKHIGOPAL · PLATFORM '+(s>0?1:2),s*8.15,3.8,-16,8.5,.78,Math.PI/2)
  sign('TEMPLE ROAD ↔ NH316',s*8.15,3.72,20,7,.68,Math.PI/2)
 }
 // Footbridge clear above all 5.55m catenary wires and 7.05m gantries.
 // Four gentle ramps afford a physical grade-separated path to both exits.
 box('stone',0,BH-.14,B.z,2*(B.outerX+P.rampHalf),.28,2*B.half)
 // Open only the four ramp entrances on the approach side. The opposite
 // edge and both ends are fully guarded. This matches the collision union.
 const extent=B.outerX+P.rampHalf-.04
 for(const side of [-1,1]){
  const z=B.z+side*(B.half-.06),spans=[]
  if(side>0)spans.push([-extent,extent]);else{let left=-extent;for(const x of [-B.outerX,-P.rampX,P.rampX,B.outerX]){const a=x-P.rampHalf,c=x+P.rampHalf;if(a>left)spans.push([left,a]);left=c}if(left<extent)spans.push([left,extent])}
  for(const [a,b] of spans){for(const y of [.51,1.03])beam('metal',[a,BH+y,z],[b,BH+y,z],.10,.10);for(let x=a;x<=b+.01;x+=Math.max(.22,Math.min(2.3,b-a)))pole('steel',x,BH+.52,z,.063,1.04)}
 }
 for(const x of [-extent,extent])for(const y of [.51,1.03])beam('metal',[x,BH+y,B.z-B.half+.06],[x,BH+y,B.z+B.half-.06],.10,.10)
 for(const x of [-extent,extent])for(const z of [B.z-B.half+.06,B.z+B.half-.06])pole('steel',x,BH+.52,z,.063,1.04)
 box('roof',0,BH+3.05,B.z,2*(extent+.18),.15,2*B.half+.40);box('cream',0,BH+2.9,B.z,2*extent,.10,2*B.half)
 for(let x=-extent+2;x<extent;x+=5){box('light',x,BH+2.81,B.z,3.8,.09,.16);pole('steel',x,BH+1.45,B.z+B.half-.06,.07,2.9)}
 for(const s of [-1,1])for(const [x,base] of [[s*P.rampX,H],[s*B.outerX,.08]]){
  const rampY=z=>base+(BH-base)*(z-B.startZ)/(B.endZ-B.startZ)
  const rampW=2*P.rampHalf
  beam('stone',[x,base-.11,B.startZ],[x,BH-.11,B.endZ],rampW,.22)
  for(const side of [-1,1]){
   const edge=x+side*(P.rampHalf-.035)
   const start=B.startZ+1.35,end=B.z-B.half+.08
   for(const y of [.51,1.05])beam('metal',[edge,rampY(start)+y,start],[edge,rampY(end)+y,end],.09,.09)
   for(let z=start;z<=end;z+=3.5)pole('steel',edge,rampY(z)+.50,z,.065,1.0)
  }
  for(let z=B.startZ+7;z<B.endZ;z+=11){const height=rampY(z)-.2;if(height>1.2){pole('steel',x,height/2,z,.22,height);box('stone',x,.13,z,.75,.26,.75)}}
 }
 for(const s of [-1,1]){
  box('tile',s*31.35,.00,-1.5,27.3,.16,133)
  // Main entrance hall and mirrored public shelter; open aisle through
  // the building, actual connected roofs with grounded steel columns.
  const x=s*35,z=13,w=14,d=26
  // Existing full forecourt slab is already flush at y=.08. No duplicate
  // coplanar floor: apply only narrow, non-obstructing decorative joints.
  for(let zz=-11;zz<=11;zz+=2.5)box('stone',x,.081,z+zz,w-.25,.002,.018);for(const dx of [-5,5])box('accent',x+dx,.083,z,.12,.005,d-.24)
  box('brick',x+s*6.65,2.55,z,.55,5.1,d)
  box('cream',x,5.09,z,w+.4,.40,d+.4)
  box('roof',x,5.39,z,w+1.1,.22,d+1)
  for(let zz=-10;zz<=10;zz+=5){box('metal',x,4.84,z+zz,w-.3,.15,.12);for(const dx of [-3,3])box('light',x+dx,4.74,z+zz+1.2,4.4,.09,.15)}
  for(const zz of [-12,12]){
   box('brick',x+s*4.5,2.2,z+zz,4.1,4.4,.55)
   for(const dx of [-5.9,-1.7]){const px=x+s*dx;pole('steel',px,2.45,z+zz,.18,4.9)}
  }
  for(let zz=-9;zz<=9;zz+=6){box('glass',x+s*6.34,2.9,z+zz,.08,1.7,3.9);box('cream',x+s*6.25,3.78,z+zz,.22,.16,4.2)}
  sign(s>0?'SAKHIGOPAL RAILWAY STATION':'PUBLIC CONCOURSE · NH316',x-s*1.0,4.72,z-13.35,13,.88,Math.PI)
  sign(s>0?'TEMPLE ROAD / ପୂଜା':'NH316 / HIGHWAY',s*36,2.6,-52,6.4,.74,Math.PI)
  for(const zz of [-62,58]){pole('steel',s*18.2,2.34,zz,.13,4.68);box('white',s*18.2,4.73,zz,.24,.20,.45)}
 }
 function buildHouse(p,world=false){
  const a=world?sakhiStationLocal(p.x,p.z):p,rot=world?-F.heading:0
  const dx=(u,v)=>({x:a.x+Math.cos(rot)*u+Math.sin(rot)*v,z:a.z-Math.sin(rot)*u+Math.cos(rot)*v})
  box('stone',a.x,.15,a.z,p.w+.25,.3,p.d+.25,rot)
  box(p.color,a.x,.3+p.h/2,a.z,p.w,p.h,p.d,rot)
  box('cream',a.x,p.h+.30,a.z,p.w+.25,.22,p.d+.25,rot)
  box('roof',a.x,p.h+.5,a.z,p.w+.52,.24,p.d+.52,rot)
  const front=dx(0,p.d/2+.04);box('wood',front.x,1.32,front.z,1.38,2.12,.1,rot)
  for(const side of [-1,1]){const b=dx(side*p.w*.29,p.d/2+.05);box('glass',b.x,1.9,b.z,1.35,1.25,.10,rot);box('cream',b.x,2.58,b.z,1.52,.18,.13,rot)}
 }
 function buildStall(p,world=false){
  const a=world?sakhiStationLocal(p.x,p.z):p
  for(const dx of [-1.45,1.45])for(const dz of [-1.3,1.3])pole('wood',a.x+dx,1.11,a.z+dz,.067,2.22)
  const roof=p.kind==='flower'?'magenta':'roof'
  box(roof,a.x,2.29,a.z,3.6,.16,3.25);for(let i=-2;i<=2;i++)box(i%2?'white':roof,a.x+i*.69,2.39,a.z,.34,.08,3.27)
  box('wood',a.x,.78,a.z,3.0,.18,1.05)
  for(let i=0;i<10;i++){const x=a.x-1.25+i*.27,z=a.z-.09
   if(p.kind==='flower')add(i%2?'flower':'magenta',ball,x,1.00,z,.18,.17,.17)
   else {add('brass',cone,x,1.04,z,.13,.27,.13);pole('brass',x,.91,z,.17,.075)}
  }
  sign(p.kind==='flower'?'FLOWERS · GARLANDS':'PUJA ITEMS · BELLS',a.x,2.0,a.z+1.54,3.0,.31)
 }
 for(const p of SAKHI_STATION_HOUSES)buildHouse(p)
 for(const p of SAKHI_TEMPLE_HOUSES)buildHouse(p,true)
 for(const p of SAKHI_STATION_STALLS)buildStall(p)
 for(const p of SAKHI_TEMPLE_STALLS)buildStall(p,true)
 function palm(x,z,h,seed){
  for(let k=0;k<4;k++){const y=k*h/4;beam('wood',[x+.10*k,y,z],[x+.10*(k+1),y+h/4,z+.05*k],.26-.032*k,.26-.032*k)}
  for(let i=0;i<8;i++){const a=i*Math.PI/4+seed,dx=Math.cos(a),dz=Math.sin(a);beam('leaf',[x+.4,h,z+.15],[x+dx*2.7,h-.85,z+dz*2.7],1.05,.13);beam('leaf',[x+dx*2.1,h-.6,z+dz*2.1],[x+dx*3.65,h-2.0,z+dz*3.65],.64,.10)}
  for(let i=0;i<3;i++)add('wood',ball,x+.42+Math.cos(i*2.1)*.26,h-.25,z+.15+Math.sin(i*2.1)*.26,.19,.21,.19)
 }
 for(const s of [-1,1])for(let i=0;i<9;i++)palm(s*(49+3*Math.sin(i)), -58+i*15,12.3+(i%4)*1.1,i*.7)
 for(let i=0;i<15;i++){const p=sakhiStationLocal(SAKHIGOPAL_CENTER.x-53+i*7.4,SAKHIGOPAL_CENTER.z+(i%2?57:-55));palm(p.x,p.z,14.5+(i%4)*.8,i*.54)}
 for(const {n,g,matrices} of batches.values()){
  const mesh=new THREE.InstancedMesh(g,mats[n],matrices.length);mesh.name='Sakhigopal station/detail '+n
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh)
 }
 const civic=makeRailwayCivicLandmark(SAKHI_CIVIC);civic.root.position.y=.08;root.add(civic.root)
 const setOrigin=origin=>root.position.set(F.x-origin.x,0,F.z-origin.z)
 setOrigin({x:0,z:0})
 return {root,setOrigin,civic,release(){civic.release();root.removeFromParent();geometries.forEach(g=>g.dispose());Object.values(mats).forEach(m=>m.dispose());signMats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
export function makeSakhigopalVisitScene(parent){
 const root=new THREE.Group();root.name='Sakhigopal temple, station and road district';parent.add(root)
 const temple=makeSakhigopalScene(root),station=makeSakhigopalStationScene(root)
 return {root,setOrigin(origin){temple.setOrigin(origin);station.setOrigin(origin)},release(){temple.release();station.release();root.removeFromParent()}}
}
