import source from './data/pipili.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,highwayAt} from './regionalRoute.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),raw=source.points.map(p=>toRegionalMeters(...p)),market=source.marketStreet.map(p=>toRegionalMeters(...p))
export const PIPILI_CENTER=toRegionalMeters(...source.junction)
const nearest=nearestHighway(raw[0].x,raw[0].z)
export const PIPILI_EXIT=nearest.distance-30
const start=highwayAt(PIPILI_EXIT,-5.7),target=raw[1],theta=Math.atan2(raw[2].x-target.x,raw[2].z-target.z)
function curve(a,b,c,d,steps=24){return Array.from({length:steps+1},(_,i)=>{const t=i/steps,u=1-t;return {x:u**3*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t**3*d.x,z:u**3*a.z+3*u*u*t*b.z+3*u*t*t*c.z+t**3*d.z}})}
const entry=curve(start,{x:start.x+start.tx*22,z:start.z+start.tz*22},{x:target.x-Math.sin(theta)*12,z:target.z-Math.cos(theta)*12},target)
const road=[...entry,...raw.slice(2)],chainLength=pts=>pts.slice(1).reduce((l,p,i)=>l+Math.hypot(p.x-pts[i].x,p.z-pts[i].z),0)
export const PIPILI_MARKET_START=chainLength(road)
const paved=[...road,...market.slice(1)],tail=market.at(-1),prev=market.at(-2),v=Math.hypot(tail.x-prev.x,tail.z-prev.z),tx=(tail.x-prev.x)/v,tz=(tail.z-prev.z)/v,nx=-tz,nz=tx
export const PIPILI_MARKET_END=chainLength(paved)
export const PIPILI_PARK={x:tail.x-nx*12+tx*4,z:tail.z-nz*12+tz*4}
export const PIPILI_PARK_HEADING=Math.atan2(-nx,-nz)
const parking=curve(tail,{x:tail.x+tx*4,z:tail.z+tz*4},{x:PIPILI_PARK.x+nx*4,z:PIPILI_PARK.z+nz*4},PIPILI_PARK,18)
const points=[...paved,...parking.slice(1)],chain=[0]
for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
export const PIPILI_LENGTH=chain.at(-1),PIPILI_ROUTE_POINTS=points
function rawAt(d){d=clamp(d,0,PIPILI_LENGTH);let lo=0,hi=chain.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(chain[m]<=d)lo=m;else hi=m}const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
export function pipiliAt(distance,offset=0){const d=clamp(distance,0,PIPILI_LENGTH),p=rawAt(d),a=rawAt(d-2.5),b=rawAt(d+2.5),l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;return {...p,x:p.x-tz*offset,z:p.z+tx*offset,tx,tz,nx:-tz,nz:tx,heading:Math.atan2(tx,tz),distance:d}}
export function localPoint(p,x,z){return {x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z}}
export function localXY(p,x,z){const dx=x-p.x,dz=z-p.z,c=Math.cos(p.heading),s=Math.sin(p.heading);return {x:dx*c-dz*s,z:dx*s+dz*c}}
export const PIPILI_SHOPS=[]
for(const side of [-1,1])for(let i=0;i<18;i++){
 const p=pipiliAt(PIPILI_MARKET_START+91+i*7.45,side*9.8),heading=Math.atan2(-p.nx*side,-p.nz*side)
 PIPILI_SHOPS.push({id:'chandua-'+side+'-'+i,x:p.x,z:p.z,heading,side,index:i,width:6.12,depth:6.1})
}
export const PIPILI_PARK_FRAME={...PIPILI_PARK,heading:PIPILI_PARK_HEADING}
export const PIPILI_PARKED=[{...localPoint(PIPILI_PARK_FRAME,-6.4,3.4),heading:PIPILI_PARK_HEADING},{...localPoint(PIPILI_PARK_FRAME,6.4,3.4),heading:PIPILI_PARK_HEADING}]
export const PIPILI_TREES=[pipiliAt(PIPILI_MARKET_START+77,-9.7),pipiliAt(PIPILI_MARKET_START+77,9.7),pipiliAt(PIPILI_MARKET_END-14,9.5),localPoint(PIPILI_PARK_FRAME,-9,6),localPoint(PIPILI_PARK_FRAME,9,6)]
const minDist=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
export function pipiliFootWalkable(x,z,r=.25){
 const park=localXY(PIPILI_PARK_FRAME,x,z),onPark=Math.abs(park.x)<10-r&&park.z>=-8+r&&park.z<=7-r
 const street=market.slice(1).some((p,i)=>minDist(x,z,market[i],p)<13.3-r)
 const connector=parking.slice(1).some((p,i)=>minDist(x,z,parking[i],p)<4-r)
 if(!onPark&&!street&&!connector)return false
 for(const p of PIPILI_PARKED){const q=localXY(p,x,z);if(Math.abs(q.x)<1.05+r&&Math.abs(q.z)<2.3+r)return false}
 for(const t of PIPILI_TREES)if(Math.hypot(x-t.x,z-t.z)<.48+r)return false
 for(const shop of PIPILI_SHOPS){const q=localXY(shop,x,z)
  if(Math.abs(q.x)>shop.width/2+.12+r||Math.abs(q.z)>shop.depth/2+.10+r)continue
  // Rear and side walls are solid; the front is open for browsing.
  if(Math.abs(q.x)>shop.width/2-.19-r||q.z<-1.18+r)return false
 }
 return true
}
export const pipiliInside=()=>false
