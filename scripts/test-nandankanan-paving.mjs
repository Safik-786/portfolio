import assert from 'node:assert/strict'
import * as THREE from 'three'
import {NAND_ENTRY as O} from '../src/three-world/regional/nandankananRoute.js'
import {NAND_PUBLIC_PATH,NAND_FOREST_TRAIL,NAND_VIEWPOINT,nandPavingPolygons,makeNandankananScene,nandWalkable} from '../src/three-world/regional/nandankananVisit.js'
const local=p=>({x:p.x-O.x,z:p.z-O.z})
// Independently construct the exact original BoxGeometry rectangles and
// 12-sided CylinderGeometry footprints, including the viewing terrace.
const original=(points,width)=>{
 const ps=points.map(local),polys=[]
 for(let i=1;i<ps.length;i++){
  const a=ps[i-1],b=ps[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len,nx=-tz*width/2,nz=tx*width/2
  polys.push([{x:a.x-tx*.02-nx,z:a.z-tz*.02-nz},{x:b.x+tx*.02-nx,z:b.z+tz*.02-nz},{x:b.x+tx*.02+nx,z:b.z+tz*.02+nz},{x:a.x-tx*.02+nx,z:a.z-tz*.02+nz}])
 }
 for(const p of ps)polys.push(disk(p,width/2))
 return polys
}
function disk(p,r){return Array.from({length:12},(_,i)=>({x:p.x+Math.cos(i*Math.PI/6)*r,z:p.z+Math.sin(i*Math.PI/6)*r}))}
const tile=[...original(NAND_PUBLIC_PATH,6.4),disk(local(NAND_VIEWPOINT),5.4)],stone=original(NAND_FOREST_TRAIL,6.2),source=[...tile,...stone]
const check=nandPavingPolygons(),pieces=[...check.tilePieces,...check.stonePieces]
assert.equal(tile.length,16);assert.equal(stone.length,29)
const contains=(poly,p,eps)=>poly.every((a,i)=>{const b=poly[(i+1)%poly.length];return (b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)>=eps})
const parent=new THREE.Group(),scene=makeNandankananScene(parent,'zoo-tour',{localOnly:true}),floor=scene.root.children.filter(o=>o.name.startsWith('Nandankanan continuous'));scene.root.updateMatrixWorld(true)
assert.equal(floor.length,2)
let tris=0
const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3()
for(const mesh of floor){
 const {index,attributes:{position,normal}}=mesh.geometry;tris+=index.count/3
 for(let i=0;i<index.count;i+=3){a.fromBufferAttribute(position,index.getX(i));b.fromBufferAttribute(position,index.getX(i+1));c.fromBufferAttribute(position,index.getX(i+2));assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14,'non-degenerate finished slab')}
 for(let i=0;i<normal.count;i++)assert(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<.001)
}
assert(tris<1404,'less geometry than the original overlapping boxes/cylinders')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let probes=0,hits=0,outside=0
for(const poly of source){
 const cent=poly.reduce((v,p)=>({x:v.x+p.x/poly.length,z:v.z+p.z/poly.length}),{x:0,z:0})
 for(const v of poly)for(const f of [.11,.37,.63,.91,1.07,1.19]){
  const p={x:cent.x+(v.x-cent.x)*f+.00017,z:cent.z+(v.z-cent.z)*f-.00029}
  const old=source.some(q=>contains(q,p,-1e-6)),actual=pieces.filter(q=>contains(q,p,-1e-6))
  assert.equal(actual.length>0,old,'same sampled footprint')
  assert(pieces.filter(q=>contains(q,p,1e-6)).length<=1,'no overlapped interiors')
  ray.set(new THREE.Vector3(p.x,.9,p.z),down)
  const top=ray.intersectObjects(floor).filter(h=>Math.abs(h.point.y-.08)<1e-5)
  assert.equal(top.length>0,old,'actual slab top preserves footprint')
  assert(top.length<=1,'no duplicated actual top faces')
  if(old){hits++;const want=tile.some(q=>contains(q,p,1e-6));if(want)assert.equal(top[0].object,floor[0],'tile wins only overlap')}
  else outside++
  probes++
 }
}
let centerline=0
for(const points of [NAND_PUBLIC_PATH,NAND_FOREST_TRAIL])for(let i=1;i<points.length;i++){
 const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.7)
 for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,p=local({x,z});assert(nandWalkable(x,z,.32));ray.set(new THREE.Vector3(p.x,.9,p.z),down);assert(ray.intersectObjects(floor).some(h=>Math.abs(h.point.y-.08)<1e-5),'all original walkable centerline supported');centerline++}
}
scene.release();assert.equal(parent.children.length,0)
console.log({probes,hits,outside,centerline,sourcePolygons:source.length,unionPieces:pieces.length,pavingDraws:floor.length,pavingTriangles:tris,baselinePavingTriangles:1404},'PASS')
