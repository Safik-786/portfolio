import {advanceTransmission,driveProfile} from './drivetrain.js'
// A continuous rounded city boulevard: the beach/tower is the start and
// finish, with the route passing all around the inland urban district.
export const ROAD_STRAIGHT=602,ROAD_RADIUS=48,ROAD_HALF=7.6
export const BEACH_ROAD_Z=60,INLAND_ROAD_Z=-685,ROAD_Z=(BEACH_ROAD_Z+INLAND_ROAD_Z)/2
export const ROAD_OUTER_X=ROAD_STRAIGHT+ROAD_RADIUS
export const PARK={minX:19,maxX:49,minZ:42,maxZ:BEACH_ROAD_Z+1.0}
export const CROSS_X=14.2
const H=ROAD_STRAIGHT*2,V=BEACH_ROAD_Z-INLAND_ROAD_Z-2*ROAD_RADIUS,A=Math.PI*ROAD_RADIUS/2
export const ROAD_LENGTH=2*(H+V)+4*A
export const STREET_HALF=5.7,SIDEWALK=3.1,JUNCTION_RADIUS=8.0
export const CITY_STREETS=[...[-32,-230,-440].map(z=>({x0:-ROAD_OUTER_X,z0:z,x1:ROAD_OUTER_X,z1:z})),...[-310,310].map(x=>({x0:x,z0:INLAND_ROAD_Z,x1:x,z1:BEACH_ROAD_Z})),{x0:0,z0:INLAND_ROAD_Z,x1:0,z1:-32},{x0:-42,z0:-32,x1:-42,z1:BEACH_ROAD_Z},{x0:49,z0:-32,x1:49,z1:BEACH_ROAD_Z}]
// Roads that meet at right angles, including the four perimeter straights.
// Enumerate only the quadrants that have two connecting road arms.
const network=[...CITY_STREETS.map(r=>({...r,half:STREET_HALF})),
 {x0:-ROAD_STRAIGHT,x1:ROAD_STRAIGHT,z0:BEACH_ROAD_Z,z1:BEACH_ROAD_Z,half:ROAD_HALF},
 {x0:-ROAD_STRAIGHT,x1:ROAD_STRAIGHT,z0:INLAND_ROAD_Z,z1:INLAND_ROAD_Z,half:ROAD_HALF},
 ...[-ROAD_OUTER_X,ROAD_OUTER_X].map(x=>({x0:x,x1:x,z0:INLAND_ROAD_Z+ROAD_RADIUS,z1:BEACH_ROAD_Z-ROAD_RADIUS,half:ROAD_HALF}))]
export const ROAD_JUNCTIONS=[],JUNCTION_CORNERS=[]
for(const h of network.filter(r=>r.z0===r.z1))for(const v of network.filter(r=>r.x0===r.x1)){
 const x=v.x0,z=h.z0,xmin=Math.min(h.x0,h.x1),xmax=Math.max(h.x0,h.x1),zmin=Math.min(v.z0,v.z1),zmax=Math.max(v.z0,v.z1)
 if(x<xmin-.01||x>xmax+.01||z<zmin-.01||z>zmax+.01)continue
 const j={x,z,horizontalHalf:h.half,verticalHalf:v.half};ROAD_JUNCTIONS.push(j)
 for(const sx of [-1,1])for(const sz of [-1,1])if((sx<0?x>xmin+.01:x<xmax-.01)&&(sz<0?z>zmin+.01:z<zmax-.01))JUNCTION_CORNERS.push({...j,sx,sz})
}
export function cornerPoint(c,t,extra=0){
 const r=JUNCTION_RADIUS,a=Math.PI+Math.PI/2*t
 return {x:c.x+c.sx*(c.verticalHalf+extra+r+r*Math.cos(a)),z:c.z+c.sz*(c.horizontalHalf+extra+r+r*Math.sin(a))}
}
function cornerClearance(x,z,extra=0){
 let best=-Infinity
 for(const c of JUNCTION_CORNERS){
  const dx=(x-c.x)*c.sx-c.verticalHalf-extra,dz=(z-c.z)*c.sz-c.horizontalHalf-extra
  if(dx<0||dz<0||dx>JUNCTION_RADIUS||dz>JUNCTION_RADIUS)continue
  best=Math.max(best,Math.hypot(JUNCTION_RADIUS-dx,JUNCTION_RADIUS-dz)-JUNCTION_RADIUS)
 }
 return best
}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function roadOffset(x,z){
 const qx=Math.abs(x)-ROAD_STRAIGHT,qz=Math.abs(z-ROAD_Z)-(V/2)
 return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-ROAD_RADIUS
}
export function inParking(x,z,margin=0){return x>=PARK.minX-margin&&x<=PARK.maxX+margin&&z>=PARK.minZ-margin&&z<=PARK.maxZ+margin}
export function streetDistance(x,z){let d=Infinity;for(const r of CITY_STREETS){const dx=r.x1-r.x0,dz=r.z1-r.z0,t=clamp(((x-r.x0)*dx+(z-r.z0)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-r.x0-dx*t,z-r.z0-dz*t))}return d}
export function roadClearance(x,z){return Math.max(ROAD_HALF+SIDEWALK-Math.abs(roadOffset(x,z)),STREET_HALF+SIDEWALK-streetDistance(x,z),cornerClearance(x,z,SIDEWALK),Math.min(x-PARK.minX,PARK.maxX-x,z-PARK.minZ,PARK.maxZ-z))}
export function onRoad(x,z,margin=0){return roadClearance(x,z)>=-margin}
export const roadReserved=(x,z,margin=1.5)=>onRoad(x,z,margin)
export function boardwalkX(z,dockStart){
 const t=clamp((z-(BEACH_ROAD_Z+ROAD_HALF+SIDEWALK))/(dockStart-(BEACH_ROAD_Z+ROAD_HALF+SIDEWALK)),0,1)
 return CROSS_X+3.6*Math.sin(Math.PI*t)*Math.sin(2*Math.PI*t)
}
export function roadPoint(distance,lateral=0){
 let t=((distance+ROAD_STRAIGHT+CROSS_X)%ROAD_LENGTH+ROAD_LENGTH)%ROAD_LENGTH,r=ROAD_RADIUS+lateral
 if(t<H)return {x:-ROAD_STRAIGHT+t,z:BEACH_ROAD_Z+lateral,heading:Math.PI/2}
 t-=H
 if(t<A){const a=t/ROAD_RADIUS;return {x:ROAD_STRAIGHT+Math.sin(a)*r,z:BEACH_ROAD_Z-ROAD_RADIUS+Math.cos(a)*r,heading:Math.PI/2+a}}
 t-=A
 if(t<V)return {x:ROAD_OUTER_X+lateral,z:BEACH_ROAD_Z-ROAD_RADIUS-t,heading:Math.PI}
 t-=V
 if(t<A){const a=t/ROAD_RADIUS;return {x:ROAD_STRAIGHT+Math.cos(a)*r,z:INLAND_ROAD_Z+ROAD_RADIUS-Math.sin(a)*r,heading:Math.PI+a}}
 t-=A
 if(t<H)return {x:ROAD_STRAIGHT-t,z:INLAND_ROAD_Z-lateral,heading:Math.PI*1.5}
 t-=H
 if(t<A){const a=t/ROAD_RADIUS;return {x:-ROAD_STRAIGHT-Math.sin(a)*r,z:INLAND_ROAD_Z+ROAD_RADIUS-Math.cos(a)*r,heading:Math.PI*1.5+a}}
 t-=A
 if(t<V)return {x:-ROAD_OUTER_X-lateral,z:INLAND_ROAD_Z+ROAD_RADIUS+t,heading:Math.PI*2}
 t-=V
 const a=t/ROAD_RADIUS;return {x:-ROAD_STRAIGHT-Math.cos(a)*r,z:BEACH_ROAD_Z-ROAD_RADIUS+Math.sin(a)*r,heading:2*Math.PI+a}
}
export const CAR_HOMES=[22.2,28.0,33.8,39.6,45.4].map(x=>({x,z:48.5,heading:0}))
export function newCar(home){return {...home,home:{...home},speed:0,steer:0,wheelSpin:0,braking:false,flame:0,burstId:0,lastGear:1,shiftLock:0,shiftHold:0,rpm:780}}
export function resetCar(car){Object.assign(car,car.home,{speed:0,steer:0,wheelSpin:0,braking:false,flame:0,lastGear:1,shiftLock:0,shiftHold:0,rpm:driveProfile(car.index).idle})}
export function carApproach(car,side=1){
 const x=car.x+Math.cos(car.heading)*side*((car.halfWidth??1.01)+.62),z=car.z-Math.sin(car.heading)*side*1.65
 return [x,z]
}
export function carContains(car,x,z,r=.25){
 const dx=x-car.x,dz=z-car.z,c=Math.cos(car.heading),s=Math.sin(car.heading)
 return Math.abs(dx*c-dz*s)<(car.halfWidth??1.01)+r&&Math.abs(dx*s+dz*c)<(car.halfLength??2.23)+r
}
export function nearestCar(cars,x,z){
 let result=null,best=2
 for(const car of cars){if(Math.abs(car.speed)>.5)continue;for(const side of [-1,1]){const a=carApproach(car,side),d=Math.hypot(x-a[0],z-a[1]);if(d<best){best=d;result=car}}}
 return result
}
export function canDrive(x,z,heading,cars=[],self=null){
 const c=Math.cos(heading),s=Math.sin(heading)
 const w=self?.halfWidth??.99,l=self?.halfLength??2.17
 for(const lateral of [-w,0,w])for(const forward of [-l,0,l]){
  const px=x+c*lateral+s*forward,pz=z-s*lateral+c*forward
  if(!onRoad(px,pz,.04)||cars.some(car=>car!==self&&carContains(car,px,pz,.08)))return false
 }
 // Reciprocal corner test catches crossing boxes rather than just centres.
 return !cars.some(car=>car!==self&&[-1,1].some(a=>[-1,1].some(b=>{
  const px=car.x+Math.cos(car.heading)*a*(car.halfWidth??.99)+Math.sin(car.heading)*b*(car.halfLength??2.17),pz=car.z-Math.sin(car.heading)*a*(car.halfWidth??.99)+Math.cos(car.heading)*b*(car.halfLength??2.17)
  return carContains({x,z,heading,halfWidth:w,halfLength:l},px,pz,.08)
 })))
}
export function stepCar(car,throttle,steer,dt,cars=[],handbrake=false){
 dt=clamp(dt,0,.05);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1)
 if(!dt)return
 car.flame=Math.max(0,(car.flame??0)-dt)
 const profile=driveProfile(car.index),target=handbrake?0:throttle>=0?throttle*profile.maxSpeed:throttle*6
 const accelerating=profile.accel*(1-.29*Math.min(1,Math.abs(car.speed)/profile.maxSpeed))*(car.shiftHold>0?.28:1)
 const rate=handbrake?16:throttle<0&&car.speed>0?10.5:throttle===0?1.9:target<car.speed?3.2:accelerating
 car.speed+=clamp(target-car.speed,-rate*dt,rate*dt)
 car.braking=handbrake||throttle<0&&car.speed>=0
 car.steer+=(steer-car.steer)*Math.min(1,dt*2.8)
 if(Math.abs(car.speed)<.07&&throttle===0)car.speed=0
 const turn=-car.speed/2.6*Math.tan(car.steer*.26/(1+Math.abs(car.speed)*.050))
 const heading=car.heading+clamp(turn,-.56,.56)*dt
 const x=car.x+Math.sin(heading)*car.speed*dt,z=car.z+Math.cos(heading)*car.speed*dt
 if(canDrive(x,z,heading,cars,car)){car.x=x;car.z=z;car.heading=heading;car.wheelSpin+=car.speed*dt/.36}
 else{
  // Slow edge contact rather than a dead stop: make a tiny move toward
  // drivable ground, never through another vehicle; reversal stays possible.
  const nx=roadClearance(x+.12,z)-roadClearance(x-.12,z),nz=roadClearance(x,z+.12)-roadClearance(x,z-.12),n=Math.hypot(nx,nz)
  let recovered=false
  if(n>1e-5)for(const d of [.10,.20,.35,.52,.72]){
   const px=x+nx/n*d,pz=z+nz/n*d
   if(canDrive(px,pz,heading,cars,car)){car.x=px;car.z=pz;car.heading=heading;car.speed*=.54;recovered=true;break}
  }
  if(!recovered){
   // At low speed preserve steering control even against the outside
   // of a sidewalk; a small steering rotation or inward nudge releases it.
   const aim=car.heading-Math.sign(throttle||1)*car.steer*dt*.60
   if(canDrive(car.x,car.z,aim,cars,car))car.heading=aim
   else if(n>1e-5){const px=car.x+nx/n*.22,pz=car.z+nz/n*.22;if(canDrive(px,pz,aim,cars,car)){car.x=px;car.z=pz;car.heading=aim}}
   car.speed=0;car.braking=true
  }
 }
 advanceTransmission(car,throttle,dt)
}
