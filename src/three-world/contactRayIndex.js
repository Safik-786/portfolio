import * as THREE from 'three'

// Scratch rays are aligned to the body X or Z axis. Index triangle projected
// bounds in the two perpendicular dimensions. Every triangle hit by that
// ray must overlap its bin: this is an exact broadphase, not a simplified
// surface or substituted hit point. Small or rotated meshes use Three raycast.
const N=32,MIN_TRIANGLES=256,cache=new WeakMap()
function prepare(geometry){
 const p=geometry.attributes.position,index=geometry.index,count=Math.floor((index?.count??p?.count??0)/3)
 if(count<MIN_TRIANGLES||!p)return null
 const existing=cache.get(geometry)
 if(existing?.version===p.version&&existing.indexVersion===(index?.version??0))return existing
 geometry.computeBoundingBox()
 const b=geometry.boundingBox,mins=[b.min.x,b.min.y,b.min.z],maxs=[b.max.x,b.max.y,b.max.z],scales=maxs.map((v,i)=>N/Math.max(1e-6,v-mins[i])),get=(axis,j)=>axis===0?p.getX(j):axis===1?p.getY(j):p.getZ(j),at=j=>index?index.getX(j):j
 const grids=[[],null,[]],bin=(v,i)=>Math.max(0,Math.min(N-1,Math.floor((v-mins[i])*scales[i])))
 for(const axis of [0,2]){
  const grid=Array.from({length:N*N},()=>[]),u=axis===0?2:0,v=1
  for(let i=0;i<count;i++){
   const a=at(i*3),b=at(i*3+1),c=at(i*3+2),au=get(u,a),bu=get(u,b),cu=get(u,c),av=get(v,a),bv=get(v,b),cv=get(v,c)
   const x0=bin(Math.min(au,bu,cu),u),x1=bin(Math.max(au,bu,cu),u),y0=bin(Math.min(av,bv,cv),v),y1=bin(Math.max(av,bv,cv),v)
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)grid[x+y*N].push(i)
  }
  grids[axis]=grid.map(list=>Uint32Array.from(list))
 }
 const data={version:p.version,indexVersion:index?.version??0,mins,maxs,scales,grids,bin,count,p,index};cache.set(geometry,data);return data
}
export function warmContactRayMesh(mesh){if(mesh?.isMesh&&!Array.isArray(mesh.material))prepare(mesh.geometry)}
const inv=new THREE.Matrix4(),ray=new THREE.Ray(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),point=new THREE.Vector3(),world=new THREE.Vector3()
export function intersectContactMesh(raycaster,mesh){
 if(Array.isArray(mesh.material))return raycaster.intersectObject(mesh,false)[0]??null
 const g=mesh.geometry,data=prepare(g)
 if(!data)return raycaster.intersectObject(mesh,false)[0]??null
 inv.copy(mesh.matrixWorld).invert();ray.copy(raycaster.ray).applyMatrix4(inv)
 const axis=Math.abs(ray.direction.x)>.9999999&&Math.abs(ray.direction.y)<1e-6&&Math.abs(ray.direction.z)<1e-6?0:Math.abs(ray.direction.z)>.9999999&&Math.abs(ray.direction.x)<1e-6&&Math.abs(ray.direction.y)<1e-6?2:null
 if(axis===null)return raycaster.intersectObject(mesh,false)[0]??null
 if(!ray.intersectsBox(g.boundingBox))return null
 const u=axis===0?2:0,v=1,x=ray.origin.getComponent(u),y=ray.origin.getComponent(v)
 if(x<data.mins[u]||x>data.maxs[u]||y<data.mins[v]||y>data.maxs[v])return null
 const list=data.grids[axis][data.bin(x,u)+data.bin(y,v)*N],idx=data.index,p=data.p,side=mesh.material.side
 let best=null,distance=raycaster.far,lo=g.drawRange.start,hi=lo+g.drawRange.count
 for(const i of list){
  const o=i*3;if(o<lo||o+2>=hi)continue
  a.fromBufferAttribute(p,idx?idx.getX(o):o);b.fromBufferAttribute(p,idx?idx.getX(o+1):o+1);c.fromBufferAttribute(p,idx?idx.getX(o+2):o+2)
  const hit=side===THREE.BackSide?ray.intersectTriangle(c,b,a,true,point):ray.intersectTriangle(a,b,c,side!==THREE.DoubleSide,point)
  if(!hit)continue
  world.copy(hit).applyMatrix4(mesh.matrixWorld)
  const d=raycaster.ray.origin.distanceTo(world)
  if(d<raycaster.near||d>distance)continue
  distance=d;best={distance:d,point:world.clone(),object:mesh,face:{normal:THREE.Triangle.getNormal(a,b,c,new THREE.Vector3())}}
 }
 return best
}
