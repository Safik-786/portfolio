import * as THREE from 'three'

// Fictional game architecture inspired by the provided terminal photographs.
// Dimensions are design targets, not a survey or real airport interior plan.
export const BBI_GRAND_HALL_EAVE=19.1
export const BBI_GRAND_HALL_CREST=24.15
export const BBI_GRAND_HALL_THICKNESS=.28
const LOW=BBI_GRAND_HALL_EAVE+.35
export const bbiGrandRoofHeight=x=>LOW+(BBI_GRAND_HALL_CREST-LOW)*(.5+.5*Math.cos(x*Math.PI/32))

// A tessellated, closed roof over the retained authored terminal polygon.
// Shared subdivision vertices prevent cracks between the original triangles.
export function makeBbiGrandHallRoofGeometry(l,origin){
 const outline=l.ring.map(p=>new THREE.Vector2(p.x-origin.x,p.z-origin.z))
 const triangles=THREE.ShapeUtils.triangulateShape(outline,[]),n=24,top=[],indices=[],seen=new Map()
 function vertex(p){
  const key=Math.round(p.x*1e5)+':'+Math.round(p.y*1e5)
  if(seen.has(key))return seen.get(key)
  const x=p.x+origin.x,z=p.y+origin.z,i=top.length/3
  top.push(p.x,bbiGrandRoofHeight(l.local(x,z).x),p.y);seen.set(key,i);return i
 }
 function triangle(a,b,c){
  if(a===b||b===c||c===a)return
  const x0=top[a*3],z0=top[a*3+2],x1=top[b*3],z1=top[b*3+2],x2=top[c*3],z2=top[c*3+2],up=(z1-z0)*(x2-x0)-(x1-x0)*(z2-z0)
  if(Math.abs(up)<1e-9)return
  indices.push(a,up>0?b:c,up>0?c:b)
 }
 for(const [a,b,c] of triangles){
  const A=outline[a],B=outline[b],C=outline[c],grid=[]
  for(let i=0;i<=n;i++){grid[i]=[];for(let j=0;j<=n-i;j++){
   const bi=i/n,ci=j/n,ai=1-bi-ci
   grid[i][j]=vertex(new THREE.Vector2(A.x*ai+B.x*bi+C.x*ci,A.y*ai+B.y*bi+C.y*ci))
  }}
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
   triangle(grid[i][j],grid[i+1][j],grid[i][j+1])
   if(j<n-i-1)triangle(grid[i+1][j],grid[i+1][j+1],grid[i][j+1])
  }
 }
 const topCount=top.length/3,v=top.slice(),closed=[],edges=new Map()
 for(let i=0;i<topCount;i++)v.push(top[i*3],top[i*3+1]-BBI_GRAND_HALL_THICKNESS,top[i*3+2])
 for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=indices.slice(i,i+3);closed.push(a,b,c,c+topCount,b+topCount,a+topCount)
  for(const [u,w] of [[a,b],[b,c],[c,a]]){const k=Math.min(u,w)+':'+Math.max(u,w);if(edges.has(k))edges.delete(k);else edges.set(k,[u,w])}
 }
 // Closed roof edge and a smooth silver clerestory fascia joining eave to roof.
 const fascia=[]
 for(const [u,w] of edges.values()){
  closed.push(w,u,u+topCount,w,u+topCount,w+topCount)
  const [ux,uy,uz]=top.slice(u*3,u*3+3),[wx,wy,wz]=top.slice(w*3,w*3+3),base=BBI_GRAND_HALL_EAVE-.015
  fascia.push(ux,base,uz,wx,base,wz,wx,wy-BBI_GRAND_HALL_THICKNESS,wz,ux,base,uz,wx,wy-BBI_GRAND_HALL_THICKNESS,wz,ux,uy-BBI_GRAND_HALL_THICKNESS,uz)
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geometry.setIndex(closed);geometry.computeVertexNormals()
 const fasciaGeometry=new THREE.BufferGeometry();fasciaGeometry.setAttribute('position',new THREE.Float32BufferAttribute(fascia,3));fasciaGeometry.computeVertexNormals()
 return {geometry,fasciaGeometry}
}
