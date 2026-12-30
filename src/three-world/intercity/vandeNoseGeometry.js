import * as THREE from 'three'

// Existing compressed game nose envelope. Split its upper surface at
// material boundaries instead of pushing a separate box through the skin.
const profile=[[0,1.5,3.45],[.35,1.47,3.12],[.82,1.28,2.65],[1.25,.91,1.95],[1.48,.55,1.42]]
const gasketStart=.10,gasketEnd=.91,glassStart=.145,glassEnd=.865
const sections=[...new Set([...profile.map(p=>p[0]),gasketStart,gasketEnd,glassStart,glassEnd])].sort((a,b)=>a-b)
function ringAt(t){
 const j=Math.min(profile.length-2,Math.max(0,profile.findIndex(p=>p[0]>=t)-1))
 const [a,w0,h0]=profile[j],[b,w1,h1]=profile[j+1],u=(t-a)/(b-a)
 return [THREE.MathUtils.lerp(w0,w1,u),THREE.MathUtils.lerp(h0,h1,u)]
}
export function makeVandeNoseGeometry(end,side){
 const buckets=Object.fromEntries(['body','seal','glass'].map(k=>[k,{v:[],i:[],map:new Map()}]))
 const vertex=(bucket,p)=>{const key=p.map(x=>x.toFixed(8)).join(',');let n=bucket.map.get(key);if(n===undefined){n=bucket.v.length/3;bucket.v.push(...p);bucket.map.set(key,n)}return n}
 const tri=(kind,a,b,c,reverse=false)=>{
  const bucket=buckets[kind],ids=[a,b,c].map(p=>vertex(bucket,p))
  if((side<0)!==reverse)ids.reverse();bucket.i.push(...ids)
 }
 const quad=(kind,a,b,c,d)=>{tri(kind,a,b,c);tri(kind,b,d,c)}
 const ring=t=>{const [w,h]=ringAt(t),z=end+side*t;return [[-w,.85,z],[w,.85,z],[w,h-.22,z],[.72*w,h,z],[-.72*w,h,z],[-w,h-.22,z]]}
 const top=(t,f)=>{const [w,h]=ringAt(t);return [w*f,h,end+side*t]}
 for(let j=0;j<sections.length-1;j++){
  const t0=sections[j],t1=sections[j+1],mid=(t0+t1)/2,a=ring(t0),b=ring(t1)
  for(let n=0;n<6;n++)if(n!==3)quad('body',a[n],a[(n+1)%6],b[n],b[(n+1)%6])
  // Six segments across the true loft top, solid edge-to-edge. The glass
  // and surrounding gasket share exact vertices with adjacent painted skin.
  const gasket=mid>gasketStart&&mid<gasketEnd,glass=mid>glassStart&&mid<glassEnd
  for(const [hi,lo,kind] of gasket?[[.72,.666,'body'],[.666,.61,'seal'],[.61,-.61,glass?'glass':'seal'],[-.61,-.666,'seal'],[-.666,-.72,'body']]:[[.72,.666,'body'],[.666,.61,'body'],[.61,-.61,'body'],[-.61,-.666,'body'],[-.666,-.72,'body']]){
   quad(kind,top(t0,hi),top(t0,lo),top(t1,hi),top(t1,lo))
  }
 }
 const first=ring(sections[0]),last=ring(sections.at(-1))
 // Retain the original tip and close the rear at the existing bulkhead.
 for(let i=1;i<5;i++){tri('body',last[0],last[i],last[i+1]);tri('body',first[0],first[i+1],first[i])}
 return Object.fromEntries(Object.entries(buckets).map(([kind,{v,i}])=>{
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(i);g.computeVertexNormals();g.computeBoundingBox();return [kind,g]
 }))
}
