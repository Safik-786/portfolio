import * as THREE from 'three'
import {BBS_CITY_ROAD_EDGES} from './bbsCityTransitLayout.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {nearestHighway} from './regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {bbsStationRoadContains,BBS_ACCESS_Y} from '../intercity/bbsStationRoad.js'

const TILE=384,tiles=new Map(),radius=7.6,key=(x,z)=>x+':'+z
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function cell(x,z){const k=key(x,z);if(!tiles.has(k))tiles.set(k,{edges:[],joints:[]});return tiles.get(k)}
for(const {a,b} of BBS_CITY_ROAD_EDGES){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/64))
 for(let i=0;i<n;i++){
  const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},q={x:a.x+(b.x-a.x)*(i+1)/n,z:a.z+(b.z-a.z)*(i+1)/n},x=Math.floor((p.x+q.x)/2/TILE),z=Math.floor((p.z+q.z)/2/TILE)
  cell(x,z).edges.push({a:p,b:q});cell(x,z).joints.push(p,q)
 }
}
const nearestSegment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
export function bbsCityRoadGround(x,z,r=.25){
 if(bbsStationRoadContains(x,z,r))return BBS_ACCESS_Y
 const a=Math.floor(x/TILE),b=Math.floor(z/TILE)
 for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
  for(const s of tiles.get(key(i,j))?.edges??[])if(nearestSegment(x,z,s.a,s.b)<radius-r)return .08
 }
 return null
}
export function createBbsCityRoadScene(parent){
 const root=new THREE.Group();root.name='Streamed connected public city roads and terrain';parent.add(root)
 const highwayRoot=new THREE.Group();highwayRoot.name='Shared NH316 highway and grade-separated junctions';root.add(highwayRoot)
 const highway=createHighwayStreamer(highwayRoot,{behind:1,ahead:1,signs:REGIONAL_DESTINATIONS.filter(d=>!d.connectedOnly).map(d=>({id:d.id,name:d.name,exit:d.exit}))})
 const box=new THREE.BoxGeometry(),disk=new THREE.CylinderGeometry(1,1,1,16),plane=new THREE.PlaneGeometry(TILE,TILE)
 const mat=color=>new THREE.MeshStandardMaterial({color,roughness:1}),asphalt=mat(0x45494d),pavement=mat(0xc4bdad),line=mat(0xf2eed9),grass=[mat(0x9ba87c),mat(0x9da983),mat(0x96a17b)],batches=new Map(),active=new Map()
 const tmp=new THREE.Object3D()
 function make(i,j){
  const group=new THREE.Group();group.name='City road tile '+key(i,j);group.userData={x:i*TILE,z:j*TILE};root.add(group)
  const ground=new THREE.Mesh(plane,grass[Math.abs(i*17+j*13)%grass.length]);ground.name='Continuous streamed city terrain';ground.rotation.x=-Math.PI/2;ground.position.set(TILE/2,-.14,TILE/2);group.add(ground)
  const data=tiles.get(key(i,j));if(!data)return group
  function add(geo,m,x,y,z,w,h,d,angle=0){
   const k=geo.id+':'+m.id;let b=batches.get(k);if(!b)batches.set(k,b={geo,m,items:[]});tmp.position.set(x-i*TILE,y,z-j*TILE);tmp.rotation.set(0,angle,0);tmp.scale.set(w,h,d);tmp.updateMatrix();b.items.push(tmp.matrix.clone())
  }
  for(const {a,b} of data.edges){
   const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),x=(a.x+b.x)/2,z=(a.z+b.z)/2,ang=Math.atan2(dx,dz),nx=dz/len,nz=-dx/len
   // Fallback geometry is beneath existing authored district roads/paving:
   // no equal-depth surfaces, and the terminal's raised access takes precedence.
   add(box,pavement,x,-.032,z,15.2,.034,len+.08,ang)
   add(box,asphalt,x,-.015,z,9.6,.042,len+.09,ang)
   for(const side of [-1,1])add(box,line,x+nx*side*4.35,.012,z+nz*side*4.35,.08,.01,len,ang)
   for(let d=4;d<len-3;d+=13)add(box,line,a.x+dx*d/len,.013,a.z+dz*d/len,.09,.01,3.3,ang)
  }
  const seen=new Set();for(const p of data.joints){const k=p.x+':'+p.z;if(seen.has(k))continue;seen.add(k);add(disk,pavement,p.x,-.032,p.z,7.6,.034,7.6);add(disk,asphalt,p.x,-.0145,p.z,4.8,.041,4.8)}
  for(const {geo,m,items} of batches.values()){
   const mesh=new THREE.InstancedMesh(geo,m,items.length);mesh.name=m===asphalt?'Connected mapped transit carriageway':m===pavement?'Walkable transit pavement':'Road lane markings';items.forEach((a,k)=>mesh.setMatrixAt(k,a));mesh.computeBoundingSphere();group.add(mesh)
  }
  batches.clear();return group
 }
 let lastHighway=null,lastObserver=null,lastNear=null
 function update(origin,observer){
  if(!observer)return
  const x=Math.floor(observer.x/TILE),z=Math.floor(observer.z/TILE),wanted=new Set()
  for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++){const k=key(i,j);wanted.add(k);if(!active.has(k))active.set(k,make(i,j))}
  for(const [k,m] of active)if(!wanted.has(k)){m.removeFromParent();m.traverse(o=>{if(o.isInstancedMesh)o.dispose()});active.delete(k)}
  for(const m of active.values())m.position.set(m.userData.x-origin.x,0,m.userData.z-origin.z)
  if(!lastObserver||Math.hypot(observer.x-lastObserver.x,observer.z-lastObserver.z)>32){lastNear=nearestHighway(observer.x,observer.z);lastObserver={x:observer.x,z:observer.z}}
  const near=lastNear;highwayRoot.visible=near.error<1250
  if(highwayRoot.visible){
   if(!lastHighway||Math.abs(near.distance-lastHighway.distance)>150){const result=highway.update(near.distance,1,observer);lastHighway={distance:near.distance,origin:result.origin}}
   highwayRoot.position.set(lastHighway.origin.x-origin.x,0,lastHighway.origin.z-origin.z)
  }
 }
 return {root,update,get activeTiles(){return active.size},release(){highway.release();for(const m of active.values())m.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent();[box,disk,plane].forEach(g=>g.dispose());[asphalt,pavement,line,...grass].forEach(m=>m.dispose());active.clear()}}
}
