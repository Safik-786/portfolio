// Virtual Odisha: remove the long empty countryside between visitor areas.
// Each protected band is translated rigidly, never scaled: precincts, local
// roads, parking, shops, elevation, and authored interaction sizes stay intact.
// Coordinates are east +x, north -z, in physical game metres.
const bands=[
 {from:-Infinity,to:120,shiftX:0,shiftZ:0},
 {from:14300,to:15400,shiftX:1400,shiftZ:13760},
 {from:23400,to:24600,shiftX:1500,shiftZ:21440},
 {from:33500,to:34500,shiftX:4390,shiftZ:30100},
 {from:41200,to:Infinity,shiftX:4500,shiftZ:36530},
]
const mix=(a,b,t)=>a+(b-a)*t
function shifts(north){
 for(let i=0;i<bands.length;i++){
  const a=bands[i]
  if(north>=a.from&&north<=a.to)return [a.shiftX,a.shiftZ]
  const b=bands[i+1]
  if(b&&north>a.to&&north<b.from){const t=(north-a.to)/(b.from-a.to);return [mix(a.shiftX,b.shiftX,t),mix(a.shiftZ,b.shiftZ,t)]}
 }
 return [0,0]
}
export function compactCoordinate(x,z){const [dx,dz]=shifts(-z);return {x:x-dx,z:z+dz}}
export function sourceCoordinate(x,z){
 const north=-z
 for(let i=0;i<bands.length;i++){
  const a=bands[i],lo=a.from-a.shiftZ,hi=a.to-a.shiftZ
  if(north>=lo&&north<=hi)return {x:x+a.shiftX,z:z-a.shiftZ}
  const b=bands[i+1]
  if(b&&north>hi&&north<b.from-b.shiftZ){const t=(north-hi)/(b.from-b.shiftZ-hi),dx=mix(a.shiftX,b.shiftX,t),dz=mix(a.shiftZ,b.shiftZ,t);return {x:x+dx,z:z-dz}}
 }
 return {x,z}
}
// Keep the precise road trace in the protected areas, replace the compressed
// gaps with gentle links, retaining the real sequence of towns.
export function compactHighwayPoints(source){
 const kept=[]
 for(let i=0;i<source.length;i++){
  const p=source[i],n=-p.z
  if(i===0||i===source.length-1||bands.some(a=>n>=a.from&&n<=a.to))kept.push(compactCoordinate(p.x,p.z))
 }
 const endIndex=kept.findIndex(p=>p.z<-85)
 const end=kept[endIndex],after=kept[endIndex+1]??end
 const dx=after.x-end.x,dz=after.z-end.z,len=Math.hypot(dx,dz)||1
 const start={x:-4.7,z:0},c1={x:start.x,z:-40},c2={x:end.x-dx/len*28,z:end.z-dz/len*28}
 const entry=Array.from({length:21},(_,i)=>{const t=i/20,u=1-t;return {x:u**3*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*end.x,z:u**3*start.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*end.z}})
 const route=[...entry,...kept.slice(endIndex+1)],smooth=[route[0]]
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],L=Math.hypot(b.x-a.x,b.z-a.z)
  if(L>180){
   const prev=route[i-2]??a,next=route[i+1]??b
   const v1={x:a.x-prev.x,z:a.z-prev.z},v2={x:next.x-b.x,z:next.z-b.z}
   const l1=Math.hypot(v1.x,v1.z)||1,l2=Math.hypot(v2.x,v2.z)||1,handle=Math.min(55,L*.21)
   const c={x:a.x+v1.x/l1*handle,z:a.z+v1.z/l1*handle},d={x:b.x-v2.x/l2*handle,z:b.z-v2.z/l2*handle}
   for(let j=1;j<Math.ceil(L/12);j++){const t=j/Math.ceil(L/12),u=1-t;smooth.push({x:u**3*a.x+3*u*u*t*c.x+3*u*t*t*d.x+t**3*b.x,z:u**3*a.z+3*u*u*t*c.z+3*u*t*t*d.z+t**3*b.z})}
  }
  smooth.push(b)
 }
 return smooth
}
