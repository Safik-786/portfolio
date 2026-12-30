import source from './data/dhauli.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,highwayAt} from './regionalRoute.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const raw=source.road.map(p=>toRegionalMeters(...p)),stupa=source.stupa.slice(0,-1).map(p=>toRegionalMeters(...p))
export const DHAULI_CENTER={x:stupa.reduce((a,p)=>a+p.x,0)/stupa.length,z:stupa.reduce((a,p)=>a+p.z,0)/stupa.length}
export const DHAULI_RIVER=source.river.map(p=>toRegionalMeters(...p))
export const DHAULI_RADIUS=15,DHAULI_TERRACE_RADIUS=20.5,DHAULI_TERRACE_HEIGHT=45,DHAULI_PARK_HEIGHT=23,DHAULI_LOWER_HEIGHT=40.6,DHAULI_STUPA_HEIGHT=22
const nearest=nearestHighway(raw[0].x,raw[0].z)
export const DHAULI_EXIT=nearest.distance-28
const start=highwayAt(DHAULI_EXIT,-5.7),target=raw[1],angle=Math.atan2(raw[2].x-target.x,raw[2].z-target.z)
const len=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
function curve(a,b,c,d,n){return Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return {x:u**3*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t**3*d.x,z:u**3*a.z+3*u*u*t*b.z+3*u*t*t*c.z+t**3*d.z}})}
const entry=curve(start,{x:start.x+start.tx*18,z:start.z+start.tz*18},{x:target.x-Math.sin(angle)*8,z:target.z-Math.cos(angle)*8},target,24)
const road=[...entry,...raw.slice(2)],last=raw.at(-1),prev=raw.at(-2),l=len(prev,last),tx=(last.x-prev.x)/l,tz=(last.z-prev.z)/l
export const DHAULI_PARK={x:last.x-tz*9+tx*3,z:last.z+tx*9+tz*3}
export const DHAULI_PARK_FRAME={...DHAULI_PARK,heading:Math.atan2(-tz,tx)}
const parkCurve=curve(last,{x:last.x+tx*3,z:last.z+tz*3},{x:DHAULI_PARK.x+tz*3,z:DHAULI_PARK.z-tx*3},DHAULI_PARK,16)
const path=[...road,...parkCurve.slice(1)]
function chainFor(pts){const c=[0];for(let i=1;i<pts.length;i++)c.push(c.at(-1)+len(pts[i-1],pts[i]));return c}
const chain=chainFor(path)
export const DHAULI_ROAD_END=chain[road.length-1],DHAULI_LENGTH=chain.at(-1),DHAULI_ROUTE_POINTS=path
function sample(pts,c,d){d=clamp(d,0,c.at(-1));let lo=0,hi=c.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=d)lo=m;else hi=m}const t=(d-c[lo])/(c[hi]-c[lo]||1),a=pts[lo],b=pts[hi];return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)}}
const rawChain=chainFor(raw),startOfRaw=chain[entry.length-1]-rawChain[1],baseline=source.roadElevation[0]
function measured(d){const at=clamp(d-startOfRaw,0,rawChain.at(-1));let i=0;while(i<rawChain.length-2&&rawChain[i+1]<at)i++;return mix(source.roadElevation[i],source.roadElevation[i+1],(at-rawChain[i])/(rawChain[i+1]-rawChain[i]||1))-baseline}
// Smooth noisy 90m elevation samples and constrain playable gradients.
// Neither the road elevation nor stairs are a survey; hill relief is data based.
const hStep=4,n=Math.ceil(DHAULI_LENGTH/hStep),hs=Array.from({length:n+1},(_,i)=>{
 const d=i*DHAULI_LENGTH/n,avg=[-72,-48,-24,0,24,48,72].reduce((s,o)=>s+measured(d+o),0)/7
 const startBlend=smooth(d/160),endBlend=smooth((d-(DHAULI_ROAD_END-65))/65)
 return mix(Math.max(-1,avg)*startBlend,DHAULI_PARK_HEIGHT,endBlend)
})
hs[0]=0;hs[n]=DHAULI_PARK_HEIGHT
const maxDelta=.095*DHAULI_LENGTH/n
for(let i=1;i<=n;i++)hs[i]=clamp(hs[i],hs[i-1]-maxDelta,hs[i-1]+maxDelta)
hs[n]=DHAULI_PARK_HEIGHT
for(let i=n-1;i>=0;i--)hs[i]=clamp(hs[i],hs[i+1]-maxDelta,hs[i+1]+maxDelta)
export function dhauliRoadHeight(d){const u=clamp(d/DHAULI_LENGTH,0,1)*n,i=Math.min(n-1,Math.floor(u));return mix(hs[i],hs[i+1],u-i)}
export function dhauliAt(distance,offset=0){const d=clamp(distance,0,DHAULI_LENGTH),p=sample(path,chain,d),a=sample(path,chain,d-3),b=sample(path,chain,d+3),l=len(a,b)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l,grade=Math.atan2(dhauliRoadHeight(d+3)-dhauliRoadHeight(d-3),Math.max(1,Math.min(DHAULI_LENGTH,d+3)-Math.max(0,d-3)));return {...p,x:p.x-tz*offset,z:p.z+tx*offset,tx,tz,heading:Math.atan2(tx,tz),distance:d,y:dhauliRoadHeight(d)+.045,grade}}
const C=DHAULI_CENTER,foot=source.foot.map(p=>toRegionalMeters(...p))
// Follow OSM public walkway up to the lower plaza, then an authored broad
// front stairway facing west. Do not route cars into the monument.
export const DHAULI_STAIR_START={x:C.x-38,z:C.z},DHAULI_STAIR_END={x:C.x-DHAULI_TERRACE_RADIUS+.7,z:C.z}
const mainFoot=foot.slice(0,-2).filter(p=>p.x<DHAULI_STAIR_START.x-1)
export const DHAULI_FOOT_POINTS=[DHAULI_PARK,...mainFoot,DHAULI_STAIR_START]
const fc=chainFor(DHAULI_FOOT_POINTS)
export const DHAULI_FOOT_LENGTH=fc.at(-1)
const climbStart=len(DHAULI_FOOT_POINTS[0],DHAULI_FOOT_POINTS[1]),stairCount=Math.ceil((DHAULI_LOWER_HEIGHT-DHAULI_PARK_HEIGHT)/.16),finalCount=Math.ceil((DHAULI_TERRACE_HEIGHT-DHAULI_LOWER_HEIGHT)/.16)
export const DHAULI_APPROACH_STEPS=stairCount,DHAULI_FRONT_STEPS=finalCount
export function dhauliFootAt(d,offset=0){
 d=clamp(d,0,DHAULI_FOOT_LENGTH);const p=sample(DHAULI_FOOT_POINTS,fc,d),a=sample(DHAULI_FOOT_POINTS,fc,d-1),b=sample(DHAULI_FOOT_POINTS,fc,d+1),l=len(a,b)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l,u=clamp((d-climbStart)/(DHAULI_FOOT_LENGTH-climbStart),0,1),i=Math.floor(u*stairCount+1e-7),y=mix(DHAULI_PARK_HEIGHT,DHAULI_LOWER_HEIGHT,i/stairCount)
 return {...p,x:p.x-tz*offset,z:p.z+tx*offset,heading:Math.atan2(tx,tz),y,distance:d}
}
export const DHAULI_CLIMB_START=climbStart
export function dhauliFrontHeight(x){const t=clamp((x-DHAULI_STAIR_START.x)/(DHAULI_STAIR_END.x-DHAULI_STAIR_START.x),0,1);return mix(DHAULI_LOWER_HEIGHT,DHAULI_TERRACE_HEIGHT,Math.floor(t*finalCount+1e-7)/finalCount)}
function nearLine(x,z,pts,c){let best={error:Infinity,distance:0};for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),e=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if(e<best.error)best={error:e,distance:mix(c[i-1],c[i],t)}}return best}
// Grade the side landings alongside the last approach treads; the
// existing central walking route retains its actual discrete stair heights.
// The curved tread quads define the exact opening cut into the plaza.
// Resolve the few intersecting treads instead of a nearest-centerline
// endpoint distance, which also includes points outside the physical tread.
const lowerPlazaTreads=Array.from({length:stairCount},(_,i)=>{
 const a=climbStart+i*(DHAULI_FOOT_LENGTH-climbStart)/stairCount,b=climbStart+(i+1)*(DHAULI_FOOT_LENGTH-climbStart)/stairCount
 const corners=[dhauliFootAt(a,-2.18),dhauliFootAt(a,2.18),dhauliFootAt(b,2.18),dhauliFootAt(b,-2.18)]
 return {corners,y:dhauliFootAt(a+.0001).y+.08}
}).filter(t=>Math.max(...t.corners.map(p=>p.x))>=DHAULI_STAIR_START.x-7&&Math.min(...t.corners.map(p=>p.x))<=DHAULI_STAIR_START.x+.4)
function lowerPlazaTreadHeight(x,z){
 let best=null
 for(const {corners,y} of lowerPlazaTreads){
  let positive=false,negative=false
  for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4],v=(b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x);positive||=v>1e-6;negative||=v<-1e-6}
  if(!(positive&&negative))best=best===null?y:Math.max(best,y)
 }
 return best
}
export function dhauliPlazaHeight(x){
 return mix(DHAULI_LOWER_HEIGHT-2,DHAULI_LOWER_HEIGHT,clamp((x-(DHAULI_STAIR_START.x-6.6))/6.6,0,1))+.08
}
export function dhauliWalkHeight(x,z){
 const r=Math.hypot(x-C.x,z-C.z)
 if(x>=DHAULI_STAIR_START.x&&x<=DHAULI_STAIR_END.x&&Math.abs(z-C.z)<=4.6)return dhauliFrontHeight(x)+.08
 if(r<=DHAULI_TERRACE_RADIUS+.1)return DHAULI_TERRACE_HEIGHT+.08
 const p=nearLine(x,z,DHAULI_FOOT_POINTS,fc)
 const plaza=x>=DHAULI_STAIR_START.x-6.75&&x<=DHAULI_STAIR_START.x+.4&&Math.abs(z-C.z)<=7
 if(plaza)return lowerPlazaTreadHeight(x,z)??dhauliPlazaHeight(x)
 if(p.error<2.4&&p.distance>climbStart)return dhauliFootAt(p.distance).y+.08
 if(Math.hypot(x-DHAULI_PARK.x,z-DHAULI_PARK.z)<13)return DHAULI_PARK_HEIGHT+.08
 return dhauliFootAt(p.distance).y+.08
}
export const DHAULI_PARKED=[{x:DHAULI_PARK.x-7.8,z:DHAULI_PARK.z,heading:Math.PI/2},{x:DHAULI_PARK.x-7.8,z:DHAULI_PARK.z+3.05,heading:Math.PI/2}]
export const DHAULI_STALL={x:DHAULI_PARK.x-8.5,z:DHAULI_PARK.z+8}
export const DHAULI_TREES=[{x:C.x-33,z:C.z-9},{x:C.x-33,z:C.z+10},{x:C.x-24,z:C.z-17},{x:C.x-24,z:C.z+17},{x:DHAULI_PARK.x-10,z:DHAULI_PARK.z-8},{x:DHAULI_PARK.x+9,z:DHAULI_PARK.z+7}]
export function dhauliWalkable(x,z,r=.25){
 const outer=Math.hypot(x-C.x,z-C.z)
 const stairs=x>=DHAULI_STAIR_START.x-r&&x<=DHAULI_STAIR_END.x+r&&Math.abs(z-C.z)<4.35-r
 const terrace=outer<=DHAULI_TERRACE_RADIUS-r&&outer>=DHAULI_RADIUS+r
 const lower=x>=DHAULI_STAIR_START.x-7+r&&x<=DHAULI_STAIR_START.x+.4&&Math.abs(z-C.z)<=7-r
 const park=Math.abs(x-DHAULI_PARK.x)<11-r&&Math.abs(z-DHAULI_PARK.z)<10-r
 const foot=nearLine(x,z,DHAULI_FOOT_POINTS,fc).error<2.1-r
 if(!stairs&&!terrace&&!lower&&!park&&!foot)return false
 if(outer<DHAULI_RADIUS+r)return false
 for(const p of DHAULI_TREES)if(Math.hypot(x-p.x,z-p.z)<.48+r)return false
 for(const p of DHAULI_PARKED)if(Math.abs(x-p.x)<2.25+r&&Math.abs(z-p.z)<.97+r)return false
 if(Math.abs(x-DHAULI_STALL.x)<1.68+r&&Math.abs(z-DHAULI_STALL.z)<1.25+r)return false
 return true
}
export const dhauliInside=()=>false
const grid=source.hillGrid,hg=source.hillElevation,origin=toRegionalMeters(...grid.origin),xp=toRegionalMeters(grid.origin[0],grid.origin[1]+grid.step[1]),zp=toRegionalMeters(grid.origin[0]+grid.step[0],grid.origin[1]),dx=xp.x-origin.x,dz=zp.z-origin.z
function dem(x,z){const u=(x-origin.x)/dx,v=(z-origin.z)/dz,off=Math.max(-u,u-(grid.size-1),-v,v-(grid.size-1),0),i=clamp(Math.floor(u),0,grid.size-2),j=clamp(Math.floor(v),0,grid.size-2),a=clamp(u-i,0,1),b=clamp(v-j,0,1),h=mix(mix(hg[j*grid.size+i],hg[j*grid.size+i+1],a),mix(hg[(j+1)*grid.size+i],hg[(j+1)*grid.size+i+1],a),b)-baseline;return h*(1-smooth(off/1.5))}
export function dhauliTerrainHeight(x,z){
 let y=dem(x,z)
 const r=Math.hypot(x-C.x,z-C.z),pr=Math.hypot(x-DHAULI_PARK.x,z-DHAULI_PARK.z)
 if(r<DHAULI_TERRACE_RADIUS+12)y=mix(DHAULI_TERRACE_HEIGHT-.42,y,smooth((r-DHAULI_TERRACE_RADIUS)/12))
 if(pr<21)y=mix(DHAULI_PARK_HEIGHT-.18,y,smooth((pr-13)/8))
 const road=nearLine(x,z,path,chain)
 if(road.error<16)y=mix(dhauliRoadHeight(road.distance)-.18,y,smooth((road.error-5)/11))
 const foot=nearLine(x,z,DHAULI_FOOT_POINTS,fc)
 if(foot.error<9){const stair=foot.distance>=climbStart-1;y=mix(dhauliFootAt(foot.distance).y-(stair?.90:.16),y,smooth((foot.error-(stair?5.2:2.5))/(stair?3.8:6.5)))}
 if(x>=DHAULI_STAIR_START.x-2&&x<=DHAULI_STAIR_END.x&&Math.abs(z-C.z)<7.5)y=mix(dhauliFrontHeight(x)-.20,y,smooth((Math.abs(z-C.z)-4.5)/3))
 // Lower plaza was formerly a high floating slab. Locally cut the
 // real terrain under the corrected graded side landings, with enough
 // margin for the coarse DEM triangles, never raising the original hill.
 const px0=DHAULI_STAIR_START.x-6.6,px1=DHAULI_STAIR_START.x+.4
 const plazaGap=Math.hypot(Math.max(px0-x,x-px1,0),Math.max(Math.abs(z-C.z)-7,0))
 if(plazaGap<6){
  const target=dhauliPlazaHeight(clamp(x,px0,px1))-.50
  y=Math.min(y,mix(target,y,smooth(plazaGap/6)))
 }
 return y
}
