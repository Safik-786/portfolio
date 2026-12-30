import * as THREE from 'three'
import {createBinduWaterFinish} from './binduWaterFinish.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function pointInRing(x,z,ring){
 let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside}return inside
}
export function ringDistance(x,z,ring){
 let best=Infinity;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/l2));best=Math.min(best,Math.hypot(x-a.x-t*dx,z-a.z-t*dz))}return best
}
// Actual OSM outline and island. Visitor ghats, surface and railings are
// scenic interpretations, not a surveyed architectural drawing.
export function buildBinduSagar(parent,{ring,island,origin,approach}){
 const root=new THREE.Group();root.name='Bindu Sagar sacred tank · mapped shoreline';parent.add(root)
 const finish=createBinduWaterFinish()
 const water=new THREE.MeshStandardMaterial({color:0x467f82,roughness:.34,metalness:.02,side:THREE.DoubleSide,map:finish.map,normalMap:finish.normalMap,normalScale:new THREE.Vector2(.65,.65),roughnessMap:finish.roughnessMap}),stone=new THREE.MeshStandardMaterial({color:0xa39076,roughness:.86}),edge=new THREE.MeshStandardMaterial({color:0xc0b29a,roughness:.88}),dark=new THREE.MeshStandardMaterial({color:0x776852,roughness:.88}),grass=new THREE.MeshStandardMaterial({color:0x78895a,roughness:.9}),gold=new THREE.MeshStandardMaterial({color:0xa38c56,metalness:.3,roughness:.62})
 const ringPath=p=>p.map(o=>new THREE.Vector2(o.x-origin.x,-(o.z-origin.z)))
 const shape=new THREE.Shape(ringPath(ring));if(island?.length)shape.holes.push(new THREE.Path(ringPath(island)))
 const waterGeo=new THREE.ShapeGeometry(shape),uv=waterGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/9.6,uv.getY(i)/9.6);uv.needsUpdate=true;const surface=new THREE.Mesh(waterGeo,water);surface.name='Actual mapped sacred water boundary';surface.rotation.x=-Math.PI/2;surface.position.y=-1.1;root.add(surface)
 const cube=new THREE.BoxGeometry(),batches=new Map()
 function box(m,x,y,z,w,h,d,heading=0){const g=cube.clone();g.scale(w,h,d);g.rotateY(heading);g.translate(x-origin.x,y,z-origin.z);let a=batches.get(m)||[];a.push(g);batches.set(m,a)}
 const N=ring.length
 // Stone-lined water edge. Short projected step segments follow the mapped
 // edge, but stay below the pedestrian plaza. No player enters water.
 for(let i=0;i<N;i++){
  const a=ring[i],b=ring[(i+1)%N],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.2)continue
  const tx=dx/len,tz=dz/len,px=-tz,pz=tx,cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,inside=pointInRing(cx+px,cz+pz,ring),nx=inside?px:-px,nz=inside?pz:-pz,heading=Math.atan2(-dz,dx)
  box(stone,cx,-.55,cz,len+.15,1.1,.53,heading)
  box(edge,cx-nx*.5,.035,cz-nz*.5,len+.25,.14,1.15,heading)
  for(let k=0;k<5;k++)box(k%2?edge:stone,cx+nx*(.7+k*.53),-.18-k*.19,cz+nz*(.7+k*.53),len+.2,.22,.58,heading)
  // Wide public promenade on the southeast visit segment, not over the tank.
  if(approach&&Math.hypot(cx-approach.x,cz-approach.z)<95)box(edge,cx-nx*2,.01,cz-nz*2,len+.2,.11,3.2,heading)
 }
 if(island?.length){
  const islandShape=new THREE.Shape(ringPath(island)),ig=new THREE.ShapeGeometry(islandShape),im=new THREE.Mesh(ig,grass);im.rotation.x=-Math.PI/2;im.position.y=.045;im.name='Mapped sacred island (not walkable)';root.add(im)
  const P={x:island.reduce((a,p)=>a+p.x,0)/island.length,z:island.reduce((a,p)=>a+p.z,0)/island.length}
  box(stone,P.x,.55,P.z,11,1.1,11);box(dark,P.x,2.7,P.z,5.8,3.4,5.8)
  for(let j=0;j<14;j++)box(j%3?stone:edge,P.x,4.5+j*.32,P.z,6.5-j*.36,.34,6.5-j*.36)
  box(gold,P.x,9.06,P.z,.43,.3,.43)
 }
 for(const [m,gs] of batches){const mesh=new THREE.Mesh(mergeGeometries(gs),m);mesh.name='Grounded tank masonry and ghats';root.add(mesh);gs.forEach(g=>g.dispose())}
 cube.dispose()
 return {root,release(){root.removeFromParent();finish.release();root.traverse(o=>o.geometry?.dispose());for(const m of [water,stone,edge,dark,grass,gold])m.dispose()}}
}
