import * as THREE from 'three'

// A planar incremental union of convex source footprints. Each footprint
// is clipped against nearby prior footprints only; resulting pieces have
// disjoint interiors. This avoids coplanar duplicate road/verge faces
// without changing the mapped road coverage or introducing a dependency.
const EPS=1e-7,CELL=32
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)
const area=p=>p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a.x*b.z-b.x*a.z},0)/2
function clean(p){
 const res=[]
 for(const v of p)if(!res.length||Math.hypot(v.x-res.at(-1).x,v.z-res.at(-1).z)>EPS)res.push(v)
 if(res.length>1&&Math.hypot(res[0].x-res.at(-1).x,res[0].z-res.at(-1).z)<EPS)res.pop()
 return res.length>=3&&Math.abs(area(res))>1e-6?res:[]
}
function bounds(p){return p.reduce((b,v)=>({x0:Math.min(b.x0,v.x),x1:Math.max(b.x1,v.x),z0:Math.min(b.z0,v.z),z1:Math.max(b.z1,v.z)}),{x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity})}
const hit=(a,b)=>a.x0<b.x1-EPS&&a.x1>b.x0+EPS&&a.z0<b.z1-EPS&&a.z1>b.z0+EPS
function clip(p,a,b,inside){
 const out=[]
 for(let i=0;i<p.length;i++){
  const u=p[i],v=p[(i+1)%p.length],du=cross(a,b,u),dv=cross(a,b,v)
  const ui=inside?du>=-EPS:du<=EPS,vi=inside?dv>=-EPS:dv<=EPS
  if(ui)out.push(u)
  if(ui!==vi){const t=Math.max(0,Math.min(1,du/(du-dv)));out.push({x:u.x+(v.x-u.x)*t,z:u.z+(v.z-u.z)*t})}
 }
 return clean(out)
}
function subtract(p,c){
 let shared=p
 for(let i=0;i<c.length&&shared.length;i++)shared=clip(shared,c[i],c[(i+1)%c.length],true)
 if(!shared.length)return [p]
 const outside=[];let remaining=p
 for(let i=0;i<c.length&&remaining.length;i++){
  const a=c[i],b=c[(i+1)%c.length],part=clip(remaining,a,b,false)
  if(part.length)outside.push(part)
  remaining=clip(remaining,a,b,true)
 }
 return outside
}
function keys(b){const out=[];for(let x=Math.floor(b.x0/CELL);x<=Math.floor(b.x1/CELL);x++)for(let z=Math.floor(b.z0/CELL);z<=Math.floor(b.z1/CELL);z++)out.push(x+':'+z);return out}
export function pavedUnion(footprints){
 const grid=new Map(),result=[]
 for(let source of footprints){
  if(area(source)<0)source=source.slice().reverse()
  const bb=bounds(source),cells=keys(bb),near=new Set(cells.flatMap(k=>grid.get(k)??[]))
  let pieces=[source]
  for(const c of near)if(hit(bb,c.bb)){
   pieces=pieces.flatMap(p=>hit(bounds(p),c.bb)?subtract(p,c.source):[p])
   if(!pieces.length)break
  }
  result.push(...pieces)
  const item={source,bb};for(const k of cells){if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item)}
 }
 return result
}
export function pavedRect(a,b,width,extend=0){
 const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),tx=dx/l,tz=dz/l,nx=-tz*width/2,nz=tx*width/2,e=extend/2
 return [{x:a.x-tx*e-nx,z:a.z-tz*e-nz},{x:b.x+tx*e-nx,z:b.z+tz*e-nz},{x:b.x+tx*e+nx,z:b.z+tz*e+nz},{x:a.x-tx*e+nx,z:a.z-tz*e+nz}]
}
export function pavedDisk(p,r,n=12){return Array.from({length:n},(_,i)=>({x:p.x+r*Math.cos(i*2*Math.PI/n),z:p.z+r*Math.sin(i*2*Math.PI/n)}))}
export function pavedPrism(source,top,bottom){
 // Clip in doubles, then triangulate the actual Float32 vertex positions
 // so sub-millimetre duplicate points cannot create zero-area faces.
 const p=clean(source.map(a=>({x:Math.fround(a.x),z:Math.fround(a.z)})))
 const positions=[],uv=[],normals=[],indices=[]
 const vertex=(a,y,nx,ny,nz)=>{positions.push(a.x,y,a.z);uv.push(a.x,a.z);normals.push(nx,ny,nz);return positions.length/3-1}
 const n=p.length
 for(const y of [top,bottom])for(const a of p)vertex(a,y,0,y===top?1:-1,0)
 for(let i=1;i<n-1;i++)if(cross(p[0],p[i],p[i+1])>1e-7)indices.push(0,i+1,i,n,n+i,n+i+1)
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
  if(l<1e-5)continue
  const nx=dz/l,nz=-dx/l,k=vertex(a,bottom,nx,0,nz)
  vertex(b,bottom,nx,0,nz);vertex(b,top,nx,0,nz);vertex(a,top,nx,0,nz);indices.push(k,k+2,k+1,k,k+3,k+2)
 }
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setIndex(indices)
 return g
}
