import {rooms,corridor} from './worldData.js'
export const METRO_ROOF_CONNECTOR={x0:-32.60,x1:-27,z0:8,z1:24}
export const ROOF_RECTS=[...rooms,corridor].map(({position:[x,z],size:[w,d]})=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2})).concat(METRO_ROOF_CONNECTOR)
export const HELIPAD={x:32,z:16,radius:6.45}
const inside=(x,z)=>ROOF_RECTS.some(r=>x>=r.x0-1e-6&&x<=r.x1+1e-6&&z>=r.z0-1e-6&&z<=r.z1+1e-6)
export function canWalkRoof(x,z,r=.25){
 if(!inside(x,z))return false
 // Sample the full visitor radius over the union of all roof slabs,
 // so internal seams never behave like walls and edges cannot be crossed.
 for(let i=0;i<12;i++){const a=i*Math.PI/6;if(!inside(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
 return true
}
const xs=[...new Set(ROOF_RECTS.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b),zs=[...new Set(ROOF_RECTS.flatMap(r=>[r.z0,r.z1]))].sort((a,b)=>a-b)
const segments=[]
function edge(ax,az,bx,bz){
 // This west opening meets the elevated station platform at the same grade.
 if(ax===METRO_ROOF_CONNECTOR.x0&&bx===METRO_ROOF_CONNECTOR.x0&&az>=8&&bz<=24)return
 // Leave only the cabin threshold unrailed; the landing doors guard it.
 if(az===36&&bz===36&&ax<2.42&&bx>-2.42){
  if(ax<-2.42)segments.push([ax,az,-2.42,bz]);if(bx>2.42)segments.push([2.42,az,bx,bz]);return
 }
 segments.push([ax,az,bx,bz])
}
for(let i=0;i<xs.length-1;i++)for(let k=0;k<zs.length-1;k++){
 const a=xs[i],b=xs[i+1],c=zs[k],d=zs[k+1],x=(a+b)/2,z=(c+d)/2
 if(!inside(x,z))continue
 if(!inside(a-.02,z))edge(a,c,a,d)
 if(!inside(b+.02,z))edge(b,c,b,d)
 if(!inside(x,c-.02))edge(a,c,b,c)
 if(!inside(x,d+.02))edge(a,d,b,d)
}
// Merge collinear neighbouring spans for clean continuous handrails.
export const ROOF_EDGES=segments.reduce((out,e)=>{
 const horizontal=e[1]===e[3],last=out.find(q=>horizontal?q[1]===q[3]&&q[1]===e[1]&&Math.abs(q[2]-e[0])<.001:q[0]===q[2]&&q[0]===e[0]&&Math.abs(q[3]-e[1])<.001)
 if(last){last[2]=e[2];last[3]=e[3]}else out.push([...e]);return out
},[])
