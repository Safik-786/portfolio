import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeStation} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER,METRO_LIFT_LATERAL,METRO_LIFT_OFFSET,METRO_LIFT_SHAFT_HALF,METRO_LIFT_SHAFT_DEPTH,stationPoint} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const root=new THREE.Group(),eps=1e-6
const edge=METRO_PLATFORM_EDGE,out=METRO_PLATFORM_OUTER,shaftX=METRO_LIFT_LATERAL,shaftZ=METRO_LIFT_OFFSET,half=METRO_LIFT_SHAFT_HALF,depth=METRO_LIFT_SHAFT_DEPTH
const rectangles=[[edge,out,-32,shaftZ-depth],[edge,out,shaftZ+depth,32],[edge,shaftX-half,shaftZ-depth,shaftZ+depth],[shaftX+half,out,shaftZ-depth,shaftZ+depth]]
let expectedArea=0,oldBoxes=0
for(const [x0,x1,z0,z1] of rectangles){
 if(x1<=x0||z1<=z0)continue
 let nx=0,nz=0
 for(let x=Math.ceil((x0+.02)/1.2)*1.2;x<x1-.02;x+=1.2)nx++
 for(let z=Math.ceil((z0+.02)/1.2)*1.2;z<z1-.02;z+=1.2)nz++
 expectedArea+=nx*.012*(z1-z0)+nz*.012*(x1-x0)-nx*nz*.012*.012
 oldBoxes+=nx+nz
}
for(const s of METRO_STATIONS){
 const station=makeStation(root,s,s.index,()=>0),quads=[],meshes=[]
 station.group.updateMatrixWorld(true)
 const local=new THREE.Matrix4().copy(station.group.matrixWorld).invert()
 station.group.traverse(o=>{
  if(!o.isMesh||o.material?.name!=='Fine sealed platform joints')return
  meshes.push(o)
  if(o.isInstancedMesh){
   const m=new THREE.Matrix4()
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m)
    const b=new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(local.clone().multiply(o.matrixWorld).multiply(m))
    quads.push([b.min.x,b.max.x,b.min.z,b.max.z])
   }
  }else{
   const pos=o.geometry.attributes.position
   const mat=local.clone().multiply(o.matrixWorld)
   for(let i=0;i<pos.count;i+=4){
    const b=new THREE.Box3()
    for(let k=0;k<4;k++)b.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos,i+k).applyMatrix4(mat))
    quads.push([b.min.x,b.max.x,b.min.z,b.max.z])
   }
  }
 })
 assert.equal(meshes.length,1,'one shared draw batch')
 let overlap=0
 for(let i=0;i<quads.length;i++)for(let j=i+1;j<quads.length;j++){
  const a=quads[i],b=quads[j]
  if(Math.min(a[1],b[1])-Math.max(a[0],b[0])>eps&&Math.min(a[3],b[3])-Math.max(a[2],b[2])>eps)overlap++
 }
 console.log(s.id,'visual joint regions',quads.length,'overlapping top areas',overlap)
 assert.equal(overlap,0,'no coplanar joint intersections')
 const area=quads.reduce((sum,q)=>sum+(q[1]-q[0])*(q[3]-q[2]),0)
 assert(Math.abs(area-expectedArea)<.0001,'exact original union area '+area+' expected '+expectedArea)
 assert(meshes[0].geometry.index.count/3<=oldBoxes*12,'no increased triangle count')
 assert(quads.every(q=>q[0]>=edge-eps&&q[1]<=out+eps&&q[2]>=-32-eps&&q[3]<=32+eps),'joints remain in original island footprint')
 const ray=new THREE.Raycaster()
 for(const z of [-30,-15,0,15,30]){
  const p=stationPoint(s,(METRO_PLATFORM_EDGE+METRO_PLATFORM_OUTER)/2,z)
  ray.set(new THREE.Vector3(p.x,s.y+.04,p.z),new THREE.Vector3(0,-1,0));ray.far=.1
  assert(ray.intersectObject(station.group,true).length,'unchanged continuous platform underfoot')
 }
 station.release()
}
