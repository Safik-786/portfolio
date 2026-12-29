import source from './data/dasiapitha.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,highwayAt} from './regionalRoute.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const raw=source.points.map(p=>toRegionalMeters(...p)),reference=toRegionalMeters(...source.landmarkReference)
// The temple's own contact map provides the location, not a surveyed
// building footprint. Keep a separate visitor compound off the actual road.
export const DASIA_CENTER={x:reference.x-31,z:reference.z}
export const DASIA_GATE={x:DASIA_CENTER.x+25,z:DASIA_CENTER.z}
export const DASIA_PARK={x:reference.x+10,z:reference.z+3}
export const DASIA_COMPOUND={minX:DASIA_CENTER.x-25,maxX:DASIA_CENTER.x+25,minZ:DASIA_CENTER.z-25,maxZ:DASIA_CENTER.z+25}
export const DASIA_PARKING={minX:DASIA_GATE.x+2,maxX:DASIA_PARK.x+12,minZ:DASIA_PARK.z-11,maxZ:DASIA_PARK.z+13}
export const DASIA_HEIGHT=55*.3048
const nearest=nearestHighway(raw[0].x,raw[0].z)
export const DASIA_EXIT=nearest.distance-30
const start=highwayAt(DASIA_EXIT,-5.7),target=raw[1],heading=Math.atan2(raw[2].x-target.x,raw[2].z-target.z)
const entry=[]
for(let i=0;i<=24;i++){
 const t=i/24,u=1-t,c1={x:start.x+start.tx*23,z:start.z+start.tz*23},c2={x:target.x-Math.sin(heading)*15,z:target.z-Math.cos(heading)*15}
 entry.push({x:u**3*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*target.x,z:u**3*start.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*target.z})
}
const points=[...entry,...raw.slice(2),DASIA_PARK],chain=[0]
for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
export const DASIA_LENGTH=chain.at(-1),DASIA_ROUTE_POINTS=points
function rawAt(d){d=clamp(d,0,DASIA_LENGTH);let lo=0,hi=chain.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(chain[m]<=d)lo=m;else hi=m}const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
export function dasiaAt(distance,offset=0){const d=clamp(distance,0,DASIA_LENGTH),p=rawAt(d),a=rawAt(d-3),b=rawAt(d+3),l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;return {...p,x:p.x-tz*offset,z:p.z+tx*offset,tx,tz,heading:Math.atan2(tx,tz),distance:d}}
export const DASIA_ROADSIDE_GATE_DISTANCE=entry.reduce((len,p,i)=>i?len+Math.hypot(p.x-entry[i-1].x,p.z-entry[i-1].z):0,0)+9
export const dasiaInside=(x,z)=>x>=DASIA_COMPOUND.minX&&x<=DASIA_COMPOUND.maxX&&z>=DASIA_COMPOUND.minZ&&z<=DASIA_COMPOUND.maxZ
export function dasiaFootWalkable(x,z,r=.25){
 const c=DASIA_COMPOUND,p=DASIA_PARKING,g=DASIA_GATE,C=DASIA_CENTER
 const arrival=x>=c.maxX-2+r&&x<=p.maxX-r&&z>=Math.min(p.minZ,g.z-5)+r&&z<=Math.max(p.maxZ,g.z+5)-r
 const courtyard=x>=c.minX+1+r&&x<=c.maxX-1-r&&z>=c.minZ+1+r&&z<=c.maxZ-1-r
 const entrance=Math.abs(z-g.z)<=2-r&&x>=c.maxX-2-r&&x<=c.maxX+4+r
 if(!arrival&&!courtyard&&!entrance)return false
 if(Math.abs(x-c.maxX)<.65+r&&Math.abs(z-g.z)>2-r)return false
 // Main shrine, steps, private rooms and lotus pond have physical exclusions.
 if(x>C.x-18-r&&x<C.x+10.8+r&&Math.abs(z-C.z)<8.8+r)return false
 if(x>C.x-18-r&&x<C.x-4+r&&z>C.z+10-r&&z<C.z+22+r)return false
 for(const a of [[-21,-21],[18,-20],[20,20],[-21,20]])if(Math.hypot(x-C.x-a[0],z-C.z-a[1])<.55+r)return false
 for(const zz of [-8,11])if(Math.abs(x-C.x-32)<1.9+r&&Math.abs(z-C.z-zz)<1.45+r)return false
 for(const xx of [-15,-11,-7])for(const zz of [-18,-14])if(Math.abs(x-C.x-xx)<1+r&&Math.abs(z-C.z-zz)<1+r)return false
 for(const zz of [-6,11])if(Math.abs(x-C.x-49)<2.2+r&&Math.abs(z-C.z-zz)<1.0+r)return false
 return true
}
