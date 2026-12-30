import {airportApproachVehicleClearance,airportApproach} from './airportLayout.js'
import {NH_APPROACH_HALF,BYPASS_SLIP_HALF,slipDistance,islandClearance,junctionReserved,nhApproachClearance,cityMedianClearance} from './highwayJunctionLayout.js'
import {PURI_HIGHWAY_GATE,PURI_HIGHWAY_JUNCTION} from './regional/regionalGateway.js'
import {puriFleetClearance} from './puriFleetLayout.js'
import {TEMPLE_DROP_OFF,TEMPLE_METRO_DROP_OFF} from './templeSiteLayout.js'
import {advanceTransmission,driveProfile} from './drivetrain.js'
import {FUEL_STOP,FUEL_COLLIDERS} from './fuelStationLayout.js'
import {LANDMARK_ROADS} from './landmarkRoads.js'
import {TOURISM_PARKING,PARKED_TOURISM_COLLIDERS} from './tourismLayout.js'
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
export const CITY_STREETS=[...[-32,-230,-440].map(z=>({x0:-ROAD_OUTER_X,z0:z,x1:ROAD_OUTER_X,z1:z})),...[-310,310].map(x=>({x0:x,z0:INLAND_ROAD_Z,x1:x,z1:BEACH_ROAD_Z})),{x0:0,z0:INLAND_ROAD_Z,x1:0,z1:-32},{x0:-42,z0:-32,x1:-42,z1:BEACH_ROAD_Z},{x0:49,z0:-32,x1:49,z1:BEACH_ROAD_Z},{x0:TEMPLE_DROP_OFF.x,z0:-230,x1:TEMPLE_DROP_OFF.x,z1:TEMPLE_DROP_OFF.z,access:'temple',dropoff:true},{x0:310,z0:TEMPLE_METRO_DROP_OFF.z,x1:TEMPLE_METRO_DROP_OFF.x,z1:TEMPLE_METRO_DROP_OFF.z,access:'temple-metro',dropoff:true},...LANDMARK_ROADS,{x0:PURI_HIGHWAY_JUNCTION.x,z0:PURI_HIGHWAY_GATE.z-5,x1:PURI_HIGHWAY_JUNCTION.x,z1:PURI_HIGHWAY_JUNCTION.z,access:"regional",half:NH_APPROACH_HALF}]
// Roads that meet at right angles, including the four perimeter straights.
// Enumerate only the quadrants that have two connecting road arms.
const network=[...CITY_STREETS.map(r=>({...r,half:r.half??STREET_HALF})),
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
// A corner only contributes within its finite square. Index the exact
// existing pavement corner domains once instead of scanning every junction
// for each sample of each swept car.
const CORNER_CELL=32,cornerGrid=new Map(),cornerKey=(x,z)=>x+':'+z
for(const c of JUNCTION_CORNERS){
 const x=c.x+c.sx*(c.verticalHalf+SIDEWALK),z=c.z+c.sz*(c.horizontalHalf+SIDEWALK)
 const xx=x+c.sx*JUNCTION_RADIUS,zz=z+c.sz*JUNCTION_RADIUS
 for(let i=Math.floor(Math.min(x,xx)/CORNER_CELL);i<=Math.floor(Math.max(x,xx)/CORNER_CELL);i++)for(let j=Math.floor(Math.min(z,zz)/CORNER_CELL);j<=Math.floor(Math.max(z,zz)/CORNER_CELL);j++){
  const k=cornerKey(i,j);if(!cornerGrid.has(k))cornerGrid.set(k,[]);cornerGrid.get(k).push(c)
 }
}
function cornerClearance(x,z,extra=0){
 let best=-Infinity
 const candidates=extra===SIDEWALK?cornerGrid.get(cornerKey(Math.floor(x/CORNER_CELL),Math.floor(z/CORNER_CELL)))??[]:JUNCTION_CORNERS
 for(const c of candidates){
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
const streetProbes=CITY_STREETS.map(r=>{const dx=r.x1-r.x0,dz=r.z1-r.z0;return {...r,dx,dz,len2:dx*dx+dz*dz}})
export function streetDistance(x,z){let d2=Infinity;for(const r of streetProbes){
 const t=clamp(((x-r.x0)*r.dx+(z-r.z0)*r.dz)/r.len2,0,1),xx=x-r.x0-r.dx*t,zz=z-r.z0-r.dz*t
 d2=Math.min(d2,xx*xx+zz*zz)
 }return Math.sqrt(d2)}
export function roadClearance(x,z){
 const a=FUEL_STOP.apron,bay=Math.min(x-a.minX,a.maxX-x,z-a.minZ,a.maxZ-z)
 let clearance=Math.max(ROAD_HALF+SIDEWALK-Math.abs(roadOffset(x,z)),STREET_HALF+SIDEWALK-streetDistance(x,z),nhApproachClearance(x,z,SIDEWALK),BYPASS_SLIP_HALF+SIDEWALK-slipDistance(x,z),cornerClearance(x,z,SIDEWALK),Math.min(x-PARK.minX,PARK.maxX-x,z-PARK.minZ,PARK.maxZ-z),bay,puriFleetClearance(x,z))
 for(const {rect:r} of TOURISM_PARKING)clearance=Math.max(clearance,Math.min(x-r.minX,r.maxX-x,z-r.minZ,r.maxZ-z))
 for(const b of PARKED_TOURISM_COLLIDERS){
  const dx=Math.max(b.minX-x,0,x-b.maxX),dz=Math.max(b.minZ-z,0,z-b.maxZ),d2=dx*dx+dz*dz
  if(d2>0&&(clearance<=0||d2>=clearance*clearance))continue
  clearance=Math.min(clearance,d2>0?Math.sqrt(d2):-Math.min(x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z))
 }
 // Pump islands and canopy piers are physical exclusions, not pass-through
 // scenery; keep the connected driving surface around them.
 if(x>a.minX-10&&x<a.maxX+10&&z>a.minZ-10&&z<a.maxZ+10)for(const b of FUEL_COLLIDERS){
  const dx=Math.max(b[0]-x,0,x-b[1]),dz=Math.max(b[2]-z,0,z-b[3])
  const outside=Math.hypot(dx,dz),signed=outside>0?outside:-Math.min(x-b[0],b[1]-x,z-b[2],b[3]-z)
  clearance=Math.min(clearance,signed)
 }
 return Math.min(clearance,islandClearance(x,z),cityMedianClearance(x,z),airportApproachVehicleClearance(x,z))
}
export function onRoad(x,z,margin=0){return roadClearance(x,z)>=-margin}
export const roadReserved=(x,z,margin=1.5)=>onRoad(x,z,margin)||airportApproach(x,z,margin)||junctionReserved(x,z,margin)||cityMedianClearance(x,z)<=margin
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
export const MOTORCYCLE_HOMES=[25.1,30.9,36.7].map(x=>({x,z:43.6,heading:0}))
export function newCar(home){return {...home,home:{...home},speed:0,steer:0,wheelSpin:0,reverseHold:0,reverseBlend:0,reversePhase:0,braking:false,flame:0,burstId:0,lastGear:1,shiftLock:0,shiftHold:0,rpm:780,contact:null,lastImpact:null,impactId:0,damageEpoch:0}}
export function resetCar(car){Object.assign(car,car.home,{speed:0,steer:0,wheelSpin:0,reverseHold:0,reverseBlend:0,reversePhase:0,braking:false,flame:0,lastGear:1,shiftLock:0,shiftHold:0,rpm:driveProfile(car.index).idle,contact:null,lastImpact:null,damageEpoch:(car.damageEpoch??0)+1})}
export function carApproach(car,side=1){
 const x=car.x+Math.cos(car.heading)*side*((car.halfWidth??1.01)+.62),z=car.z-Math.sin(car.heading)*side*1.65
 return [x,z]
}
export function carContains(car,x,z,r=.25){
 const dx=x-car.x,dz=z-car.z,c=Math.cos(car.heading),s=Math.sin(car.heading)
 return Math.abs(dx*c-dz*s)<(car.halfWidth??1.01)+r&&Math.abs(dx*s+dz*c)<(car.halfLength??2.23)+r
}
// Driver door first; if parked tight against a barrier use another clear
// side/front/rear position. Never place a pedestrian inside a car or rail.
export function findCarExit(car,walkable,preferred=1){
 const forward=[Math.sin(car.heading),Math.cos(car.heading)],right=[Math.cos(car.heading),-Math.sin(car.heading)]
 const w=car.halfWidth??1.01,l=car.halfLength??2.23
 const candidates=[carApproach(car,preferred),carApproach(car,-preferred)]
 for(const z of [-1.65,0,1.65])for(const side of [preferred,-preferred])candidates.push([car.x+right[0]*side*(w+.55)+forward[0]*z,car.z+right[1]*side*(w+.55)+forward[1]*z])
 for(const end of [-1,1])for(const x of [0,preferred*.65,-preferred*.65])candidates.push([car.x+forward[0]*end*(l+.65)+right[0]*x,car.z+forward[1]*end*(l+.65)+right[1]*x])
 return candidates.find(p=>!carContains(car,...p,.25)&&walkable(...p,.25))??null
}
export function nearestCar(cars,x,z){
 let result=null,best=2
 for(const car of cars){if(Math.abs(car.speed)>.5)continue;for(const side of [-1,1]){const a=carApproach(car,side),d=Math.hypot(x-a[0],z-a[1]);if(d<best){best=d;result=car}}}
 return result
}
const ROAD_TOLERANCE=.018,VEHICLE_GAP=.07,SWEEP_STEP=.28
const dot=(ax,az,bx,bz)=>ax*bx+az*bz
function roadNormal(px,pz,fallbackX,fallbackZ,clearanceAt=roadClearance){
 const h=.13
 let nx=clearanceAt(px+h,pz)-clearanceAt(px-h,pz),nz=clearanceAt(px,pz+h)-clearanceAt(px,pz-h)
 let n=Math.hypot(nx,nz)
 if(n<1e-7){
  // At a seam between road reservations, the signed clearance gradient can
  // cancel. Pick the strongest local inward direction before falling back.
  let best=clearanceAt(px,pz)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=Math.cos(a),z=Math.sin(a),clearance=clearanceAt(px+x*h,pz+z*h)
   if(clearance>best){best=clearance;nx=x;nz=z}
  }
  n=Math.hypot(nx,nz)
 }
 if(n<1e-7){nx=fallbackX;nz=fallbackZ;n=Math.hypot(nx,nz)}
 return n>1e-7?[nx/n,nz/n]:[0,1]
}
// Exact oriented rectangle-vs-rectangle SAT, including crossing edge/edge
// contacts that a pair of "corner inside" tests cannot detect.
function vehicleContact(x,z,heading,w,l,other){
 const c=Math.cos(heading),s=Math.sin(heading),fX=s,fZ=c,rX=c,rZ=-s
 const oc=Math.cos(other.heading),os=Math.sin(other.heading),ow=other.halfWidth??.99,ol=other.halfLength??2.17
 const dx=x-other.x,dz=z-other.z
 if(Math.abs(dx)>w+l+ow+ol+VEHICLE_GAP||Math.abs(dz)>w+l+ow+ol+VEHICLE_GAP)return null
 let depth=Infinity,nx=0,nz=0
 for(const [ax,az] of [[rX,rZ],[fX,fZ],[oc,-os],[os,oc]]){
  const radius=w*Math.abs(dot(rX,rZ,ax,az))+l*Math.abs(dot(fX,fZ,ax,az))
   +ow*Math.abs(dot(oc,-os,ax,az))+ol*Math.abs(dot(os,oc,ax,az))
  const d=dot(dx,dz,ax,az),penetration=radius+VEHICLE_GAP-Math.abs(d)
  if(penetration<=0)return null
  if(penetration<depth){depth=penetration;const sign=d<0?-1:1;nx=ax*sign;nz=az*sign}
 }
 // Local contact on the nearest face of this vehicle, not its center.
 const side=dot(-nx,-nz,rX,rZ),front=dot(-nx,-nz,fX,fZ)
 let lx=clamp(dot(-dx,-dz,rX,rZ),-w,w),lz=clamp(dot(-dx,-dz,fX,fZ),-l,l)
 if(Math.abs(side)>=Math.abs(front))lx=Math.sign(side||1)*w
 else lz=Math.sign(front||1)*l
 return {kind:'vehicle',depth,normalX:nx,normalZ:nz,pointX:x+rX*lx+fX*lz,pointZ:z+rZ*lx+fZ*lz,localX:lx,localZ:lz,other}
}
// Determine the actual invalid point on the vehicle footprint. Sampling the
// longitudinal edge stations (not just the center) follows the curved and
// concave sidewalk reservations. All samples stay on the drivable surface.
// Collision footprint follows the rendered coachwork bounds when present.
// Broad vehicle SAT retains the conservative parking envelope for other cars.
function roadProbe(x,z,heading,self,firstOnly=false){
 const c=Math.cos(heading),s=Math.sin(heading),w=self?.halfWidth??.99,l=self?.halfLength??2.17
 const f=self?.roadFootprint,left=f?.minX??-w,right=f?.maxX??w,rear=f?.minZ??-l,front=f?.maxZ??l
 const clearanceAt=self?.roadClearance??roadClearance
 let worst=null
 const count=Math.max(4,Math.ceil((front-rear)/.87))
 for(const lx of [left,0,right])for(let i=0;i<=count;i++){
  const lz=rear+(front-rear)*i/count
  const px=x+c*lx+s*lz,pz=z-s*lx+c*lz,clearance=clearanceAt(px,pz)+ROAD_TOLERANCE
  if(clearance<0){
   if(firstOnly)return true
   if(!worst||-clearance>worst.depth)worst={kind:'road',depth:-clearance,pointX:px,pointZ:pz,localX:lx,localZ:lz}
  }
 }
 return worst
}
export function driveContact(x,z,heading,cars=[],self=null){
 const w=self?.halfWidth??.99,l=self?.halfLength??2.17
 let worst=roadProbe(x,z,heading,self)
 if(worst){const [nx,nz]=roadNormal(worst.pointX,worst.pointZ,x-worst.pointX,z-worst.pointZ,self?.roadClearance??roadClearance);return {...worst,normalX:nx,normalZ:nz}}
 for(const car of cars)if(car!==self){
  const contact=vehicleContact(x,z,heading,w,l,car)
  if(contact&&(!worst||contact.depth>worst.depth))worst=contact
 }
 return worst
}
// Search/binary refinement only needs a boolean. Do not calculate normals or
// scan every remaining point after finding one off-road sample.
export function canDrive(x,z,heading,cars=[],self=null){
 if(roadProbe(x,z,heading,self,true))return false
 const w=self?.halfWidth??.99,l=self?.halfLength??2.17
 for(const car of cars)if(car!==self&&vehicleContact(x,z,heading,w,l,car))return false
 return true
}
// Conservative advancement to the first valid fraction. Each frame is swept
// in short spatial steps before the search, so high-speed cars cannot hop
// over a sidewalk edge or thin corner of a parked car.
function advanceSafe(car,dx,dz,angle,cars){
 if(Math.abs(dx)+Math.abs(dz)+Math.abs(angle)<1e-9)return 0
 const x=car.x,z=car.z,heading=car.heading
 if(canDrive(x+dx,z+dz,heading+angle,cars,car)){car.x=x+dx;car.z=z+dz;car.heading=heading+angle;return 1}
 if(!canDrive(x,z,heading,cars,car))return 0
 let lo=0,hi=1
 for(let i=0;i<7;i++){
  const t=(lo+hi)/2
  if(canDrive(x+dx*t,z+dz*t,heading+angle*t,cars,car))lo=t
  else hi=t
 }
 car.x=x+dx*lo;car.z=z+dz*lo;car.heading=heading+angle*lo;return lo
}
// Recover tiny existing overlaps caused by frame precision or a second
// vehicle. Never leave an invalid footprint wedged in place. The correction
// is bounded, collision-tested and applied only to an already invalid pose.
function recoverContact(car,cars){
 if(canDrive(car.x,car.z,car.heading,cars,car))return true
 let x=car.x,z=car.z
 for(let i=0;i<8;i++){
  const hit=driveContact(x,z,car.heading,cars,car)
  if(!hit){car.x=x;car.z=z;return true}
  const shift=Math.min(.12,hit.depth+.016)
  x+=hit.normalX*shift;z+=hit.normalZ*shift
  if(Math.hypot(x-car.x,z-car.z)>.40)break
 }
 for(const r of [.04,.08,.16,.24,.36,.45])for(let i=0;i<16;i++){
  const a=2*Math.PI*i/16,xx=car.x+r*Math.cos(a),zz=car.z+r*Math.sin(a)
  if(canDrive(xx,zz,car.heading,cars,car)){car.x=xx;car.z=zz;return true}
 }
 return false
}
function contactFrame(car,hit,dt){
 const previous=car.contact,quiet=hit?0:Math.min(2,(previous?.quiet??1)+dt)
 const cooldown=Math.max(0,(previous?.cooldown??0)-dt)
 if(!hit){car.contact={active:false,quiet,cooldown,strength:Math.max(0,(previous?.strength??0)-dt*3),normalSpeed:0,slipSpeed:0};return}
 const strength=clamp((hit.normalSpeed+.27*hit.slipSpeed)/11,0,1)
 const lateral=dot(-hit.normalX,-hit.normalZ,Math.cos(car.heading),-Math.sin(car.heading)),longitudinal=dot(-hit.normalX,-hit.normalZ,Math.sin(car.heading),Math.cos(car.heading))
 const side=Math.abs(lateral)>=Math.abs(longitudinal)?(lateral>=0?'right':'left'):(longitudinal>=0?'front':'rear')
 const active={...hit,other:undefined,active:true,quiet,cooldown,side,strength}
 // One finite burst on a distinct, moving impact, not a new fire every
 // frame at a wall. A new high-energy contact re-arms after separation.
 const energetic=hit.normalSpeed>.75||hit.slipSpeed>2.8
 if(energetic&&cooldown<=0&&(!previous||!previous.active&&(previous.quiet??1)>=.16||previous.active&&(previous.strength??0)<.08&&strength>.32)){
  car.impactId=(car.impactId??0)+1
  active.cooldown=.65
  car.lastImpact={...active,id:car.impactId}
 }
 car.contact=active
}
export function stepCar(car,throttle,steer,dt,cars=[],handbrake=false){
 dt=clamp(dt,0,.05);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1)
 if(!dt)return
 if(!recoverContact(car,cars)){car.speed=0;car.braking=true;car.reverseHold=0;car.reverseBlend=Math.max(0,(car.reverseBlend??0)-dt*4);return}
 car.flame=Math.max(0,(car.flame??0)-dt)
 const profile=driveProfile(car.index),bike=car.kind==='motorcycle'
 let target=handbrake?0:throttle>=0?throttle*profile.maxSpeed:throttle*6
 if(bike){
  // S/down first brakes. Only a continuous hold at rest begins a
  // low-speed, foot-powered parking maneuver (not an engine reverse gear).
  if(handbrake||throttle>=-.05||car.speed>.07)car.reverseHold=0
  else car.reverseHold=Math.min(.30,(car.reverseHold??0)+dt)
  if(throttle<0)target=car.reverseHold>=.30&&!handbrake?throttle*.83:0
  if(car.speed<-.07&&throttle>=0)target=0
 }
 const accelerating=profile.accel*(1-.29*Math.min(1,Math.abs(car.speed)/profile.maxSpeed))*(car.shiftHold>0?.28:1)
 const rate=handbrake?16:bike&&car.speed<0&&target===0?3.3:throttle<0&&car.speed>0?(bike?8.5:10.5):bike&&target<0?1.6:throttle===0?1.9:target<car.speed?3.2:accelerating
 car.speed+=clamp(target-car.speed,-rate*dt,rate*dt)
 if(bike&&target===0&&Math.abs(car.speed)<.07)car.speed=0
 car.braking=handbrake||throttle<0&&car.speed>=0
 car.steer+=(steer-car.steer)*Math.min(1,dt*2.8)
 if(Math.abs(car.speed)<.07&&throttle===0)car.speed=0
 let strongest=null,distance=0
 const steps=Math.max(1,Math.ceil(Math.abs(car.speed)*dt/SWEEP_STEP)),h=dt/steps
 for(let i=0;i<steps;i++){
  const beforeX=car.x,beforeZ=car.z,abs=Math.abs(car.speed)
  let turn=bike?clamp(-car.speed/1.465*Math.tan(car.steer*.34/(1+abs*.071)),-.88,.88):clamp(-car.speed/2.6*Math.tan(car.steer*.26/(1+abs*.050)),-.56,.56)
  // Parking-speed steering remains usable when a bumper is touching the
  // outside edge. The small yaw is still collision-checked, never teleported.
  if(abs<.35&&Math.abs(throttle)>.05&&(car.contact?.active||(car.contact?.quiet??1)<.30||strongest))turn=-Math.sign(throttle)*car.steer*.45
  const angle=turn*h,heading=car.heading+angle
  const vx=Math.sin(heading)*car.speed,vz=Math.cos(heading)*car.speed,dx=vx*h,dz=vz*h
  const hit=driveContact(car.x+dx,car.z+dz,heading,cars,car)
  if(!hit){car.x+=dx;car.z+=dz;car.heading=heading}
  else{
   const t=advanceSafe(car,dx,dz,angle,cars)
   const nx=hit.normalX,nz=hit.normalZ,remaining=1-t
   const outward=dot(dx,dz,nx,nz),normalSpeed=Math.max(0,-dot(vx,vz,nx,nz))
   let slideX=(dx-Math.min(0,outward)*nx)*remaining,slideZ=(dz-Math.min(0,outward)*nz)*remaining
   // Resolve the blocked outward motion but allow the tangential component
   // to continue. Keep a tiny collision-checked inward separation epsilon.
   const slideStartX=car.x,slideStartZ=car.z
   const tangentLength=Math.hypot(slideX,slideZ)
   if(abs<.5&&Math.abs(angle*remaining)>1e-5){
    // Rotate a blocked nose a few millimeters inward as part of the
    // low-speed steering maneuver; this bounded correction permits escape
    // without forcing a full reverse, and it is swept like any move.
    const separation=Math.min(.020,Math.abs(angle*remaining)*Math.hypot(car.halfWidth??.99,car.halfLength??2.17)+.002)
    advanceSafe(car,nx*separation,nz*separation,angle*remaining,cars)
   }else if(tangentLength>1e-6){
    const nudge=Math.min(.018,tangentLength*.20)
    slideX=slideX*.96+nx*nudge;slideZ=slideZ*.96+nz*nudge
    const yawLeft=angle*remaining
    const slideHit=driveContact(car.x+slideX,car.z+slideZ,car.heading+yawLeft,cars,car)
    if(!slideHit){car.x+=slideX;car.z+=slideZ;car.heading+=yawLeft}
    else{
     const slid=advanceSafe(car,slideX,slideZ,0,cars)
     if(slid<.01){
      // A concave corner may have two simultaneous normals. Project once
      // more against the second constraint rather than tunnelling across it.
      const sx=slideHit.normalX,sz=slideHit.normalZ,d=dot(slideX,slideZ,sx,sz)
      advanceSafe(car,slideX-Math.min(0,d)*sx,slideZ-Math.min(0,d)*sz,0,cars)
     }
     advanceSafe(car,0,0,yawLeft,cars)
    }
   }else if(Math.abs(angle*remaining)>1e-5){
    // On a head-on stop, a collision-checked inward trim allows steering
    // out from contact even while the vehicle has almost no forward speed.
    advanceSafe(car,nx*.013,nz*.013,angle*remaining,cars)
   }
   const slipSpeed=Math.abs(dot(car.x-slideStartX,car.z-slideStartZ,-nz,nx))/h
   const moved=Math.hypot(car.x-beforeX,car.z-beforeZ),blocked=clamp(1-moved/Math.max(abs*h,.001),0,1)
   // A distinct collision loses its normal momentum immediately. A
   // square rail strike drops speed sharply; a glancing scrape preserves
   // most tangential momentum. Do not multiply speed on every substep.
   const normalFraction=Math.min(1,normalSpeed/Math.max(abs,.1))
   const freshImpact=!strongest&&!car.contact?.active&&(car.contact?.quiet??1)>=.10&&normalSpeed>2.2
   const impulse=freshImpact?abs*(.08+.62*normalFraction*normalFraction):0
   if(freshImpact){
    // Inward clearance prevents the next steering/reverse input from
    // sticking on the same contact edge. Keep physical collision checks.
    advanceSafe(car,nx*.105,nz*.105,0,cars)
    if(normalFraction<.90&&Math.abs(car.speed)>4){
     const tangentX=vx+normalSpeed*nx,tangentZ=vz+normalSpeed*nz
     if(Math.hypot(tangentX,tangentZ)>1){const target=Math.atan2(tangentX,tangentZ)+(car.speed<0?Math.PI:0),delta=Math.atan2(Math.sin(target-car.heading),Math.cos(target-car.heading));advanceSafe(car,0,0,clamp(delta,-.11,.11),cars)}
    }
   }
   const scrub=2.0+22*normalFraction+9*blocked
   car.speed=Math.sign(car.speed)*Math.max(0,abs-impulse-scrub*h)
   if(abs<.6&&Math.abs(car.speed)<.08)car.speed=0
   car.braking=true
   const tangentX=vx+normalSpeed*nx,tangentZ=vz+normalSpeed*nz,tangent=Math.hypot(tangentX,tangentZ)
   const contact={...hit,normalSpeed,slipSpeed,tangentX:tangent>1e-5?tangentX/tangent:0,tangentZ:tangent>1e-5?tangentZ/tangent:0}
   if(!strongest||normalSpeed+slipSpeed*.27>strongest.normalSpeed+strongest.slipSpeed*.27)strongest=contact
  }
  distance+=dot(car.x-beforeX,car.z-beforeZ,Math.sin(car.heading),Math.cos(car.heading))
 }
 car.wheelSpin+=distance/.36
 if(bike){
  const backing=car.speed<-.06||(target<0&&!handbrake)
  car.reverseBlend=clamp((car.reverseBlend??0)+(backing?1:-1)*dt*4,0,1)
  if(distance<0&&backing)car.reversePhase=((car.reversePhase??0)-distance/.68)%1
 }
 contactFrame(car,strongest,dt)
 advanceTransmission(car,throttle,dt)
}
