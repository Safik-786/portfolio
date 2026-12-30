import * as THREE from 'three'
import {createVegetation} from '../vegetation.js'
// Authored station garden outside the live rail and road reservation.
// Ground and collision use this same local metric plan; no invented
// geographic claim. Existing licensed palms and mature tree LODs are reused.
export const BBS_LANDSCAPE=Object.freeze({
 park:{x0:36.15,x1:88.4,z0:-16.8,z1:3.9},
 entry:{x0:36.8,x1:38.8,z0:-7.4,z1:5.35},
 paths:[{x0:36.8,x1:87.8,z0:-7.4,z1:-3.7},{x0:36.8,x1:87.8,z0:-16.2,z1:-15.2},{x0:36.8,x1:38.8,z0:-16.2,z1:5.35},{x0:52.5,x1:54.8,z0:-15.6,z1:3.6},{x0:66.5,x1:68.8,z0:-15.6,z1:3.6},{x0:80.5,x1:82.8,z0:-15.6,z1:3.6},{x0:86.15,x1:88.1,z0:-16.2,z1:3.6}],
 lawns:[{x0:39.1,x1:52.1,z0:-15.1,z1:-7.6},{x0:55,x1:66.1,z0:-15.1,z1:-7.6},{x0:69,x1:80.1,z0:-15.1,z1:-7.6},{x0:83,x1:86,z0:-15.1,z1:-7.6},{x0:39.1,x1:52.1,z0:-3.5,z1:3.6},{x0:55,x1:66.1,z0:-3.5,z1:3.6},{x0:69,x1:80.1,z0:-3.5,z1:3.6},{x0:83,x1:86,z0:-3.5,z1:3.6}],
 beds:[{x0:31.25,x1:35.55,z0:6.0,z1:18.3,side:true},
  ...[41.2,55.6,69.6].flatMap(x=>[{x0:x,x1:x+10.0,z0:-14.6,z1:-9.2},{x0:x,x1:x+10.0,z0:-2.7,z1:2.75}]),
  ...[44,57.5,71].map(x=>({x0:x,x1:x+10.6,z0:43.25,z1:47.0,outer:true}))],
 benches:[45.7,59.8,74.0].flatMap(x=>[{x,z:-8.28,face:1},{x,z:-3.08,face:-1}])
})
const rect=(x,z,r)=>{const dx=Math.max(r.x0-x,x-r.x1),dz=Math.max(r.z0-z,z-r.z1);return dx>0||dz>0?-Math.hypot(Math.max(0,dx),Math.max(0,dz)):-Math.max(dx,dz)}
const inside=(x,z,r)=>rect(x,z,r)>=0
export function landscapeWalkClearance(x,z){const g=BBS_LANDSCAPE;return Math.max(rect(x,z,g.park),rect(x,z,g.entry))}
export function landscapeBlockClearance(x,z){
 if(x<27||x>95||z<-22||z>52)return Infinity
 const g=BBS_LANDSCAPE;return Math.min(...g.beds.map(b=>-rect(x,z,b)),...g.benches.map(b=>-rect(x,z,{x0:b.x-1.3,x1:b.x+1.3,z0:b.z-.37,z1:b.z+.37})))
}
export function landscapeReserved(x,z,r=0){const g=BBS_LANDSCAPE;return landscapeWalkClearance(x,z)>-r||g.beds.some(b=>rect(x,z,b)>-r)}
export function landscapeFloor(x,z){
 const g=BBS_LANDSCAPE
 if(inside(x,z,g.entry)&&z>2.7){const t=Math.max(0,Math.min(1,(z-2.7)/1.45));return .24+.06*t*t*(3-2*t)}
 if(g.paths.some(r=>inside(x,z,r)))return .24
 if(g.lawns.some(r=>inside(x,z,r)))return .217
 return .20
}
export const landscapeSurface=(x,z,r=.24)=>landscapeWalkClearance(x,z)>=r&&landscapeBlockClearance(x,z)>=r?landscapeFloor(x,z):null
const trees=[]
for(const [i,b] of BBS_LANDSCAPE.beds.entries()){
 const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,y=.48
 if(b.side){trees.push({kind:'palm',x,z:z-3.4,y,height:6.5,angle:.15},{kind:'ornamental',x,z:z+3.2,y,height:5.25,angle:.9});continue}
 if(b.outer){trees.push({kind:'palm',x,z,y,height:6.4,angle:i*.9});continue}
 trees.push({kind:i%2?'blossom':'mature',x:x-2.35,z,y,height:i%2?6.8:7.9,angle:i*.78},{kind:'ornamental',x:x+2.7,z,y,height:4.9,angle:i*.5})
}
export const BBS_LANDSCAPE_TREES=Object.freeze(trees)
export function makeBbsStationLandscape(parent,world,origin){
 const root=new THREE.Group();root.name='BBS landscaped public garden and ordered station planting islands';parent.add(root)
 const materials=new Set(),geos=new Set(),cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,6),petal=new THREE.IcosahedronGeometry(1,0),leaf=new THREE.OctahedronGeometry(1,0),batches=new Map(),tmp=new THREE.Object3D(),camera=new THREE.Vector3();let vegetation=null,released=false
 geos.add(cube);geos.add(cyl);geos.add(petal);geos.add(leaf)
 const mat=(color,extra={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.86,...extra});materials.add(m);return m}
 const ground=mat(0xaaa58d),stone=mat(0xc4a886),coping=mat(0xe0c5a2),mortar=mat(0xa6886a),soil=mat(0x654e39),grass=mat(0x799766),grass2=mat(0x6f915f),walk=mat(0xc5c0ae),wood=mat(0x885a37),metal=mat(0x454f4c,{metalness:.58,roughness:.47}),leafMat=mat(0x4d7e46),flowerMats=[mat(0xc85b79),mat(0xe6ab4b),mat(0xf2d7aa)]
 const w0=world(0,0),w1=world(0,1),yaw=Math.atan2(w1.x-w0.x,w1.z-w0.z)
 function batch(geo,m,x,y,z,w,h,d,rotation=0){const p=world(x,z),key=geo.id+':'+m.id,row=batches.get(key)??{geo,m,list:[]};tmp.position.set(p.x-origin.x,y,p.z-origin.z);tmp.rotation.set(0,yaw+rotation,0);tmp.scale.set(w,h,d);tmp.updateMatrix();row.list.push(tmp.matrix.clone());batches.set(key,row)}
 function box(m,x,y,z,w,h,d){batch(cube,m,x,y,z,w,h,d)}
 function slab(r,y,m,base=.015){box(m,(r.x0+r.x1)/2,(base+y)/2,(r.z0+r.z1)/2,r.x1-r.x0,y-base,r.z1-r.z0)}
 const g=BBS_LANDSCAPE;slab(g.park,.20,ground);slab(g.entry,.20,ground)
 // Paved paths are physical slabs. The entry has smooth 6cm ramp to the
 // established rear parking footway, with a real matching side face.
 for(const r of g.paths){
  if(r.z1>4){const v=[],idx=[],n=Math.ceil((r.z1-r.z0)/.22)
   for(let i=0;i<=n;i++){const z=r.z0+(r.z1-r.z0)*i/n;for(const x of [r.x0,r.x1]){const p=world(x,z);v.push(p.x-origin.x,landscapeFloor(x,z),p.z-origin.z)}if(i<n){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3)}}
   for(const x of [r.x0,r.x1])for(let i=0;i<n;i++){const z0=r.z0+(r.z1-r.z0)*i/n,z1=r.z0+(r.z1-r.z0)*(i+1)/n,a=world(x,z0),b=world(x,z1),j=v.length/3;v.push(a.x-origin.x,landscapeFloor(x,z0),a.z-origin.z,a.x-origin.x,.20,a.z-origin.z,b.x-origin.x,landscapeFloor(x,z1),b.z-origin.z,b.x-origin.x,.20,b.z-origin.z);idx.push(j,j+1,j+2,j+2,j+1,j+3)}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();geos.add(geo);const m=new THREE.Mesh(geo,walk);m.name='Continuous graded garden entry ramp';root.add(m)
  }else slab(r,.24,walk,.20)
 }
 // Individual manicured lawn rectangles with subtle alternating mowing
 // strips and generous walking aisles.
 for(const r of g.lawns){slab(r,.216,grass,.20);for(let x=r.x0+.3,i=0;x<r.x1-.3;x+=1.7,i++){const w=Math.min(.8,r.x1-x);if(i%2===0)box(grass2,x+w/2,.217,(r.z0+r.z1)/2,w,.002,r.z1-r.z0-.08)}}
 for(const b of g.beds){const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,w=b.x1-b.x0,d=b.z1-b.z0
  slab(b,.39,stone);box(coping,x,.425,z,w,.07,d);box(soil,x,.465,z,w-.38,.03,d-.38)
  // Recessed narrow stone joints and inset low clipped foliage; edging
  // bounds exactly match the physical planted-bed collision.
  for(let a=b.x0+.7;a<b.x1-.35;a+=1.55){box(mortar,a,.26,b.z0+.025,.018,.25,.04);box(mortar,a,.26,b.z1-.025,.018,.25,.04)}
  for(let a=b.z0+.7;a<b.z1-.35;a+=1.55){box(mortar,b.x0+.025,.26,a,.04,.25,.018);box(mortar,b.x1-.025,.26,a,.04,.25,.018)}
  // Small native-style flower borders use original low-poly stem,
  // leaf and petal silhouettes, batched by three shared materials. No
  // expensive 19k-face hedge replicated dozens of times on mobile.
  for(const zz of [b.z0+.57,b.z1-.57]){
   box(grass2,x,.482,zz,w-.85,.008,.36)
   for(let a=b.x0+.75,i=0;a<b.x1-.55;a+=.58,i++){
    const zf=zz+.09*Math.sin(i*2.9+x),h=.20+.07*Math.sin(i*1.6+x)**2,y=.48+h
    batch(cyl,leafMat,a,.48+h/2,zf,.012,h,.012)
    for(const side of [-1,1])batch(leaf,leafMat,a+side*.055,.48+h*.45,zf,.076,.027,.04,side*.7)
    for(let j=0;j<5;j++){const t=j*Math.PI*2/5+i*.4;batch(petal,flowerMats[((i+Math.round(z))%3+3)%3],a+Math.cos(t)*.055,y,zf+Math.sin(t)*.055,.065,.027,.045,-t)}
    batch(petal,flowerMats[1],a,y+.019,zf,.045,.032,.045)
   }
  }
 }
 for(const b of g.benches){const z=b.z,f=b.face,x=b.x,y=landscapeFloor(x,z)
  // Solid premium timber slats on a continuous steel frame, not flat signs.
  for(let i=0;i<5;i++)box(wood,x,y+.46,z-.24+i*.11,2.38,.065,.095)
  for(const side of [-1,1]){box(metal,x+side*1.02,y+.24,z,.075,.48,.50);box(metal,x+side*1.02,y+.68,z-f*.29,.075,.72,.075);box(metal,x+side*1.16,y+.64,z,.065,.07,.52)}
  for(let i=0;i<4;i++)box(wood,x,y+.65+i*.105,z-f*.29,2.35,.085,.055)
 }
 for(const [key,row] of batches){const m=new THREE.InstancedMesh(row.geo,row.m,row.list.length);m.name='Batched garden architecture · '+key;row.list.forEach((q,i)=>m.setMatrixAt(i,q));m.computeBoundingSphere();root.add(m)}
 function ensure(){if(vegetation||released||typeof window==='undefined'||typeof document==='undefined')return
  vegetation=createVegetation()
  for(const t of BBS_LANDSCAPE_TREES){const p=world(t.x,t.z);vegetation.add(root,t.kind,p.x-origin.x,t.y,p.z-origin.z,t.height,t.angle,true)}

 }
 return {root,update(origin,observer,visible){if(!visible||released||!observer){root.visible=false;return}const p=world(58,-5),distance=Math.hypot(observer.x-p.x,observer.z-p.z);root.visible=distance<450;if(!root.visible)return;if(distance<300)ensure();camera.set(observer.x-origin.x,observer.y??1.7,observer.z-origin.z);vegetation?.update(camera,typeof performance!=='undefined'?performance.now():Date.now(),{quality:'auto',reducedMotion:true})},release(){if(released)return;released=true;vegetation?.release();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent();geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())}}
}
