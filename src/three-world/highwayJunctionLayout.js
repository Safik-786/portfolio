// Rounded channelized three-way Puri bypass near Innovation City. The old
// boulevard stays intact; an independent east-to-NH slip road removes the
// need to cross the center island. All distances are game metres.
import {PURI_HIGHWAY_JUNCTION as J,PURI_HIGHWAY_GATE as G} from './regional/regionalGateway.js'
export const NH_APPROACH_HALF=10.2
export const BYPASS_SLIP_HALF=7.6
export const BYPASS_ISLAND_CENTER=Object.freeze({x:633,z:-721})
const cubic=(a,b,c,d,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return {x:u**3*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t**3*d.x,z:u**3*a.z+3*u*u*t*b.z+3*u*t*t*c.z+t**3*d.z}})
export const BYPASS_SLIP_POINTS=Object.freeze([
 ...cubic({x:650,z:-637},{x:650,z:-675},{x:683,z:-675},{x:683,z:-718},30),
 ...cubic({x:683,z:-718},{x:683,z:-768},{x:602,z:-771},{x:602,z:-820},38).slice(1)
])
const chain=[0]
for(let i=1;i<BYPASS_SLIP_POINTS.length;i++)chain.push(chain[i-1]+Math.hypot(BYPASS_SLIP_POINTS[i].x-BYPASS_SLIP_POINTS[i-1].x,BYPASS_SLIP_POINTS[i].z-BYPASS_SLIP_POINTS[i-1].z))
export const BYPASS_SLIP_LENGTH=chain.at(-1)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function bypassSlipAt(distance,offset=0){
 const d=clamp(distance,0,BYPASS_SLIP_LENGTH);let i=0
 while(i+1<chain.length-1&&chain[i+1]<d)i++
 const a=BYPASS_SLIP_POINTS[i],b=BYPASS_SLIP_POINTS[i+1],t=(d-chain[i])/(chain[i+1]-chain[i]||1),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1
 return {x:a.x+dx*t-dz/l*offset,z:a.z+dz*t+dx/l*offset,heading:Math.atan2(dx,dz)}
}
const distanceToSegment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
export function slipDistance(x,z){if(x<580||x>710||z>-610||z<-845)return Infinity;let best=Infinity;for(let i=1;i<BYPASS_SLIP_POINTS.length;i++)best=Math.min(best,distanceToSegment(x,z,BYPASS_SLIP_POINTS[i-1],BYPASS_SLIP_POINTS[i]));return best}
const corners=[{x:618,z:-704},{x:660,z:-694},{x:620,z:-769}]
const toward=(a,b,d)=>{const l=Math.hypot(a.x-b.x,a.z-b.z);return {x:a.x+(b.x-a.x)*d/l,z:a.z+(b.z-a.z)*d/l}}
export const BYPASS_ISLAND_OUTLINE=Object.freeze(corners.flatMap((v,i)=>{const a=toward(v,corners[(i+2)%3],7),b=toward(v,corners[(i+1)%3],7);return Array.from({length:9},(_,j)=>{const t=j/8,u=1-t;return {x:u*u*a.x+2*u*t*v.x+t*t*b.x,z:u*u*a.z+2*u*t*v.z+t*t*b.z}})}))
export function islandClearance(x,z){if(x<610||x>670||z>-685||z<-780)return Infinity
 let inside=false,best=Infinity
 for(let i=0,j=BYPASS_ISLAND_OUTLINE.length-1;i<BYPASS_ISLAND_OUTLINE.length;j=i++){
  const a=BYPASS_ISLAND_OUTLINE[i],b=BYPASS_ISLAND_OUTLINE[j]
  if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside
  best=Math.min(best,distanceToSegment(x,z,a,b))
 }
 return inside?-best:best
}
// A padded plaza reserve prevents procedural buildings and foliage from
// appearing on the island or any of the three merge approaches.
export const junctionReserved=(x,z,margin=0)=>x>J.x-17-margin&&x<695+margin&&z<-623+margin&&z>-832-margin
export const junctionMarkingClear=(x,z)=>x>J.x-20&&x<695&&z<-620&&z>-835
export function nhApproachClearance(x,z,sidewalk=0){
 if(z>J.z+15||z<G.z-30||Math.abs(x-G.x)>25)return -Infinity
 return NH_APPROACH_HALF+sidewalk-distanceToSegment(x,z,{x:G.x,z:G.z-5},J)
}

// The original city-side NH approach also has a planted center divider.
// Wide breaks align with the bypass merger and vehicle turnaround areas.
export const CITY_NH_MEDIAN_RANGES=Object.freeze([[-1308,-1190],[-1156,-1050],[-1016,-920],[-886,-852]])
export function cityMedianClearance(x,z){
 if(Math.abs(x-G.x)>5||z>-840||z<-1320)return Infinity
 let distance=Infinity
 for(const [a,b] of CITY_NH_MEDIAN_RANGES){const qx=Math.abs(x-G.x)-.84,qz=Math.max(a-z,z-b);const signed=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0);distance=Math.min(distance,signed)}
 return distance
}
