// Existing decorative processional paths are an axis-aligned union of stone
// strips. Never render overlapping coplanar slabs at crossings: black
// squares and shimmering were visible in the actual top-down render.
export function templePathRects(W,D){
 const raw=[],add=(x,z,w,d)=>raw.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2})
 add(0,(D-8)/2,12,D+8);add(0,-(D+36)/2,9,D-36)
 for(const side of [-1,1]){add(side*29,0,5,79);add(0,side*29,58,5);add(side*(W-9),0,6,2*D-14);add(0,side*(D-9),2*W-14,6);add(side*(W+35)/2,0,W-35,8)}
 return raw
}
export function templeBypassRects(bedi){
 return [{x0:bedi.x-8.5,x1:bedi.x+8.5,z0:bedi.z-6.6,z1:bedi.z-3.8},...[-1,1].map(side=>({x0:bedi.x+side*8-1.75,x1:bedi.x+side*8+1.75,z0:bedi.z-7.55,z1:bedi.z+.95}))]
}
export function unionTemplePathRects(raw){
 const xs=[...new Set(raw.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b)
 const result=[]
 for(let i=1;i<xs.length;i++){
  const x0=xs[i-1],x1=xs[i],mid=(x0+x1)/2
  const z=raw.filter(r=>r.x0<mid&&r.x1>mid).map(r=>[r.z0,r.z1]).sort((a,b)=>a[0]-b[0])
  const merged=[]
  for(const [a,b] of z){const previous=merged.at(-1);if(previous&&a<=previous[1])previous[1]=Math.max(previous[1],b);else merged.push([a,b])}
  for(const [z0,z1] of merged){
   const previous=result.find(r=>r.x1===x0&&r.z0===z0&&r.z1===z1)
   if(previous)previous.x1=x1
   else result.push({x0,x1,z0,z1})
  }
 }
 return result
}
