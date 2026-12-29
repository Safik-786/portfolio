import source from './data/sakhigopal.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,highwayAt} from './regionalRoute.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const raw=source.points.map(p=>toRegionalMeters(...p)),footprint=source.temple.slice(0,-1).map(p=>toRegionalMeters(...p))
export const SAKHIGOPAL_CENTER={x:footprint.reduce((s,p)=>s+p.x,0)/footprint.length,z:footprint.reduce((s,p)=>s+p.z,0)/footprint.length}
const nearest=nearestHighway(raw[0].x,raw[0].z)
export const SAKHIGOPAL_EXIT=nearest.distance-44
const start=highwayAt(SAKHIGOPAL_EXIT,-5.7),target=raw[0],heading=Math.atan2(target.x-raw[1].x,target.z-raw[1].z)+Math.PI
// Authored taper from the northbound lane to the mapped public road.
// Real flyover geometry is not inferred from the 2D OSM road record.
const entry=[]
for(let i=0;i<=30;i++){
 const t=i/30,u=1-t,c1={x:start.x+start.tx*40,z:start.z+start.tz*40},c2={x:target.x-Math.sin(heading)*45,z:target.z-Math.cos(heading)*45}
 entry.push({x:u**3*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*target.x,z:u**3*start.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*target.z})
}
const last=raw.at(-1),center=SAKHIGOPAL_CENTER
// Fictional public visitor parking spur at the east entrance. No vehicles
// enter the compound. Map data only anchors the real road and precinct.
export const SAKHIGOPAL_GATE={x:center.x+30,z:center.z}
export const SAKHIGOPAL_PARK={x:last.x+9,z:center.z-6}
const path=[...entry,...raw.slice(1),{x:last.x+5,z:last.z+10},SAKHIGOPAL_PARK],chain=[0]
for(let i=1;i<path.length;i++)chain.push(chain.at(-1)+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z))
export const SAKHIGOPAL_LENGTH=chain.at(-1)
export const SAKHIGOPAL_ROUTE_POINTS=path
function rawAt(d){d=clamp(d,0,SAKHIGOPAL_LENGTH);let lo=0,hi=chain.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(chain[m]<=d)lo=m;else hi=m}const t=(d-chain[lo])/(chain[hi]-chain[lo]||1),a=path[lo],b=path[hi];return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
export function sakhigopalAt(distance,offset=0){const d=clamp(distance,0,SAKHIGOPAL_LENGTH),p=rawAt(d),a=rawAt(d-4),b=rawAt(d+4),l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;return {...p,x:p.x-tz*offset,z:p.z+tx*offset,tx,tz,heading:Math.atan2(tx,tz),distance:d}}
export const SAKHIGOPAL_COMPOUND={minX:center.x-30,maxX:center.x+30,minZ:center.z-29,maxZ:center.z+29}
export const SAKHIGOPAL_PARKING={minX:SAKHIGOPAL_GATE.x+3,maxX:SAKHIGOPAL_PARK.x+13,minZ:SAKHIGOPAL_PARK.z-12,maxZ:SAKHIGOPAL_PARK.z+14}
export const SAKHIGOPAL_HEIGHT=60*.3048
export function sakhigopalFootWalkable(x,z,r=.25){
 const c=SAKHIGOPAL_COMPOUND,p=SAKHIGOPAL_PARKING,g=SAKHIGOPAL_GATE
 const onPlaza=x>=c.maxX-2+r&&x<=p.maxX+r&&z>=Math.min(p.minZ,g.z-5)+r&&z<=Math.max(p.maxZ,g.z+5)-r
 const courtyard=x>=c.minX+1+r&&x<=c.maxX-1-r&&z>=c.minZ+1+r&&z<=c.maxZ-1-r
 const entrance=Math.abs(z-g.z)<=2-r&&x>=c.maxX-2-r&&x<=c.maxX+4+r
 if(!onPlaza&&!courtyard&&!entrance)return false
 if(Math.abs(x-c.maxX)<.75+r&&Math.abs(z-g.z)>2-r)return false
 // The sacred shrine and all non-public interior are solid, not navigable.
 if(x>center.x-21-r&&x<center.x+17.5+r&&Math.abs(z-center.z)<8+r)return false
 if(Math.hypot(x-(center.x+23),z-center.z)<.75+r)return false
 for(const xx of [-23,20])for(const zz of [-22,22])if(Math.hypot(x-center.x-xx,z-center.z-zz)<.45+r)return false
 for(const zz of [-9,9])if(Math.abs(x-center.x-37)<1.75+r&&Math.abs(z-center.z-zz)<1.35+r)return false
 return true
}
export const sakhigopalInside=(x,z)=>x>=SAKHIGOPAL_COMPOUND.minX&&x<=SAKHIGOPAL_COMPOUND.maxX&&z>=SAKHIGOPAL_COMPOUND.minZ&&z<=SAKHIGOPAL_COMPOUND.maxZ
