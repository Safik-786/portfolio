import assert from 'node:assert/strict'
import * as THREE from 'three'
import {pavedUnion,pavedRect,pavedDisk} from '../src/three-world/regional/oldTownPavedUnion.js'
import {OLD_TOWN_ROAD_NETWORK,OLD_TOWN_LINGARAJ as L} from '../src/three-world/regional/oldTownRoute.js'
import {mappedBridgeAt} from '../src/three-world/regional/bbsRoadCorridors.js'
import {makeOldTownScene} from '../src/three-world/regional/oldTownVisit.js'
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)
const area=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a.x*b.z-b.x*a.z},0))/2
const inside=(poly,p,eps=0)=>poly.every((a,i)=>cross(a,poly[(i+1)%poly.length],p)>=eps)
const rect=(x0,z0,x1,z1)=>[{x:x0,z:z0},{x:x1,z:z0},{x:x1,z:z1},{x:x0,z:z1}]
assert(Math.abs(pavedUnion([rect(0,0,6,4),rect(3,1,8,5),rect(4,2,5,3)]).reduce((n,p)=>n+area(p),0)-35)<1e-7)
assert.equal(pavedUnion([rect(0,0,2,2),rect(0,0,2,2)]).length,1)
const local=p=>({x:p.x-L.mainSanctum.x,z:p.z-L.mainSanctum.z})
const verges=[],asphalt=[],paint=[],joints=new Map(),probes=[]
for(const e of OLD_TOWN_ROAD_NETWORK)for(let j=1;j<e.points.length;j++){
 const a=e.points[j-1],b=e.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
 if(len<.01||mappedBridgeAt((a.x+b.x)/2,(a.z+b.z)/2)?.y>.25)continue
 verges.push(pavedRect(local(a),local(b),11.4,.05));asphalt.push(pavedRect(local(a),local(b),7.6,.08))
 const nx=-dz/len,nz=dx/len
 for(const off of [-3.35,3.35])paint.push(pavedRect(local({x:a.x+nx*off,z:a.z+nz*off}),local({x:b.x+nx*off,z:b.z+nz*off}),.075))
 for(let d=3;d<len-4;d+=13){const w=Math.min(3,len-d),from=d-w/2,to=d+w/2;paint.push(pavedRect(local({x:a.x+dx*from/len,z:a.z+dz*from/len}),local({x:a.x+dx*to/len,z:a.z+dz*to/len}),.09))}
 for(const p of [a,b])joints.set(p.x+':'+p.z,p)
 for(const t of [.19,.53,.87])for(const off of [-3.57,.13,3.61]){
  probes.push(local({x:a.x+dx*t-dz/len*off,z:a.z+dz*t+dx/len*off}))
 }
}
for(const p of joints.values())asphalt.push(pavedDisk(local(p),3.8))
const gridpolys=polys=>{const grid=new Map();for(const p of polys){const xs=p.map(q=>q.x),zs=p.map(q=>q.z);for(let x=Math.floor(Math.min(...xs)/32);x<=Math.floor(Math.max(...xs)/32);x++)for(let z=Math.floor(Math.min(...zs)/32);z<=Math.floor(Math.max(...zs)/32);z++){const k=x+':'+z,arr=grid.get(k)||[];arr.push(p);grid.set(k,arr)}}return p=>grid.get(Math.floor(p.x/32)+':'+Math.floor(p.z/32))||[]}
let tested=0
for(const source of [verges,asphalt,paint]){
 const union=pavedUnion(source),sourceAt=gridpolys(source),unionAt=gridpolys(union)
 for(const poly of source){
  const c=poly.reduce((p,q)=>({x:p.x+q.x/poly.length,z:p.z+q.z/poly.length}),{x:0,z:0})
  for(const v of poly)for(const f of [.07,.51,.95,1.07]){
   const p={x:c.x+(v.x-c.x)*f,z:c.z+(v.z-c.z)*f}
   const original=sourceAt(p).some(s=>inside(s,p,-1e-5)),matches=unionAt(p).filter(s=>inside(s,p,-1e-5)),strict=matches.filter(s=>inside(s,p,1e-5))
   assert.equal(matches.length>0,original,'union preserves exact sampled footprint')
   assert(strict.length<=1,'no overlapping interior')
   tested++
  }
 }
}
const parent=new THREE.Group(),site=makeOldTownScene(parent),roads=[],lines=[]
site.root.updateMatrixWorld(true);site.root.traverse(o=>{if(o.name==='Mapped Old Town road surface')roads.push(o);else if(o.name==='Old Town urban scenery'&&o.material?.color?.getHex()===0xebeadf)lines.push(o)})
let triangles=0
const a3=new THREE.Vector3(),b3=new THREE.Vector3(),c3=new THREE.Vector3()
for(const o of [...roads,...lines]){
 const g=o.geometry,position=g.attributes.position,normal=g.attributes.normal,ix=g.index
 if(roads.includes(o))triangles+=ix.count/3
 for(let i=0;i<normal.count;i++)assert(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<.001,'normalized normals')
 for(let i=0;i<ix.count;i+=3){
  a3.fromBufferAttribute(position,ix.getX(i));b3.fromBufferAttribute(position,ix.getX(i+1));c3.fromBufferAttribute(position,ix.getX(i+2))
  assert(b3.sub(a3).cross(c3.sub(a3)).lengthSq()>1e-14,'no degenerate Float32 triangles')
 }
}
assert(roads.length<=36&&triangles<34428,'retain road batch budget and reduce geometry')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let count=0
for(let i=0;i<probes.length;i+=3){
 const p=probes[i];ray.set(new THREE.Vector3(p.x,1,p.z),down);ray.far=2
 const hits=ray.intersectObjects(roads)
 assert(hits.some(h=>Math.abs(h.point.y-.045)<.0001),'actual continuous asphalt')
 const top=hits.filter(h=>Math.abs(h.point.y-.045)<.0001)
 assert(top.length<=2,'no multilayer asphalt overlaps (at most two triangles meeting along an edge)')
 count++
}
let paintRays=0
for(let i=0;i<paint.length;i+=13){
 const poly=paint[i],p=poly.reduce((c,v)=>({x:c.x+v.x/poly.length,z:c.z+v.z/poly.length}),{x:0,z:0})
 ray.set(new THREE.Vector3(p.x,1,p.z),down)
 const hits=ray.intersectObjects(lines).filter(h=>Math.abs(h.point.y-.050)<.0001)
 assert(hits.length>=1&&hits.length<=2,'exact paint top, no coplanar duplicate intersections');paintRays++
}
site.release()
console.log({sourceVerge:verges.length,sourceAsphalt:asphalt.length,sourcePaint:paint.length,paintRays,footprintProbes:tested,actualRoadRays:count,roadDraws:roads.length,roadTriangles:triangles,baselineRoadTriangles:34428},'PASS')
