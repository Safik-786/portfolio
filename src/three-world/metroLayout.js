import {METRO_COACH_HALF,METRO_PLATFORM_GAP} from './metroCabinDimensions.js'
import {TEMPLE_METRO} from './templeSiteLayout.js'
import {ROOF_HEIGHT} from './towerJourney.js'

// One continuous elevated railway, measured in metres. Platform deck level
// is 0.95 m above the rail datum and matches the train entrance floor.
export const METRO_RAIL_OFFSET=.95
export const METRO_TRACK_SEPARATION=9.04
export const METRO_PLATFORM_LENGTH=64
export const METRO_PLATFORM_OFFSET=4.5
export const METRO_DOOR_OFFSET=-6
export const METRO_LIFT_OFFSET=20
export const METRO_LIFT_LATERAL=5.55
export const METRO_STREET_OFFSET=8.5
export const METRO_STREET_LANDING_RISE=.15
export const METRO_STREET_LANDING_END=10.175
export const METRO_STREET_RAMP_END=13.0
export const METRO_STREET_LANDING_HALF_DEPTH=2.6
export function metroStreetRampHeight(station,lateral,along,landingHeight,heightAt){
 const frac=Math.max(0,Math.min(1,(lateral-METRO_STREET_LANDING_END)/(METRO_STREET_RAMP_END-METRO_STREET_LANDING_END)))
 const a=stationPoint(station,METRO_STREET_RAMP_END,METRO_LIFT_OFFSET-METRO_STREET_LANDING_HALF_DEPTH),b=stationPoint(station,METRO_STREET_RAMP_END,METRO_LIFT_OFFSET+METRO_STREET_LANDING_HALF_DEPTH)
 const za=Math.max(0,Math.min(1,(along-METRO_LIFT_OFFSET+METRO_STREET_LANDING_HALF_DEPTH)/(2*METRO_STREET_LANDING_HALF_DEPTH)))
 const endpoint=(heightAt(a.x,a.z)*(1-za)+heightAt(b.x,b.z)*za)+.025
 return landingHeight+(endpoint-landingHeight)*frac
}
// Raised landing height is measured over the entire cabin and vestibule,
// not just the call point. Prevent terrain or adjacent paving hiding the floor.
export function metroStreetLandingHeight(station,heightAt){
 let height=-Infinity
 for(const lateral of [3.69,4.3,5.55,6.7,7.41,8.5,9.5,10.175])for(const along of [17.4,18.7,20,21.3,22.6]){
  const p=stationPoint(station,lateral,along),y=heightAt(p.x,p.z)
  if(Number.isFinite(y))height=Math.max(height,y)
 }
 return Math.min(station.y-3.2,(Number.isFinite(height)?height:0)+METRO_STREET_LANDING_RISE)
}
export function metroStationLocal(station,x,z){
 const dx=x-station.x,dz=z-station.z,h=station.heading
 return {lateral:(dx*Math.cos(h)-dz*Math.sin(h))*station.side,along:dx*Math.sin(h)+dz*Math.cos(h)}
}
export function metroLiftInterior(station,x,z,r=.25){
 const {lateral,along}=metroStationLocal(station,x,z)
 return Math.abs(lateral-METRO_LIFT_LATERAL)<=1.59-r&&Math.abs(along-METRO_LIFT_OFFSET)<=1.97-r
}
export function metroLiftDoorPassage(station,x,z,floor,r=.25){
 const {lateral,along}=metroStationLocal(station,x,z),side=floor==='street'?1:-1
 return Math.abs(along-METRO_LIFT_OFFSET)<=.93-r&&side*(lateral-METRO_LIFT_LATERAL)>=.92-r&&side*(lateral-METRO_LIFT_LATERAL)<=2.37+r
}
export function metroLiftPastDoor(station,x,z,floor){
 const {lateral,along}=metroStationLocal(station,x,z),side=floor==='street'?1:-1
 return Math.abs(along-METRO_LIFT_OFFSET)<=.93&&side*(lateral-METRO_LIFT_LATERAL)>=2.02
}
export function metroLiftCallNearby(station,x,z,level){
 const dx=x-station.x,dz=z-station.z,h=station.heading
 const lateral=(dx*Math.cos(h)-dz*Math.sin(h))*station.side,along=dx*Math.sin(h)+dz*Math.cos(h)
 // Call anywhere on the approach and to either side of the doorway. Entry
 // itself still requires the exact unobstructed boarding point/interlock.
 if(level==='street')return lateral>=6.9&&lateral<=14.1&&Math.abs(along-METRO_LIFT_OFFSET)<=4.6
 if(level==='platform')return lateral>=METRO_PLATFORM_EDGE&&lateral<=METRO_PLATFORM_OUTER&&Math.abs(along-METRO_LIFT_OFFSET)<=4.6
 return false
}
export const METRO_BOARD_LATERAL=2.40
export const METRO_PLATFORM_EDGE=METRO_COACH_HALF+METRO_PLATFORM_GAP
export const METRO_PLATFORM_OUTER=METRO_TRACK_SEPARATION-METRO_PLATFORM_EDGE
export const METRO_LIFT_SHAFT_HALF=1.86
export const METRO_LIFT_SHAFT_DEPTH=2.30
export const METRO_STATION_HALF=METRO_PLATFORM_LENGTH/2
const PI=Math.PI
const definitions=[
 ['tower','Saffix Tower Central',-40,16,ROOF_HEIGHT,0,1],
 ['coastal','Puri Golden Beach',230,105,76,PI/2,1],
 ['heritage','Jagannath Heritage',TEMPLE_METRO.x,TEMPLE_METRO.z,TEMPLE_METRO.y,TEMPLE_METRO.heading,TEMPLE_METRO.side],
 ['mosque','Pearl Mosque',780,-310,52,PI,1],
 ['innovation','Innovation City',490,-775,40,-PI/2,1],
 ['entertainment','Royal Entertainment',90,-855,34,-PI/2,1],
 ['railway','Grand Central Railway',-340,-855,40,-PI/2,1],
 ['airport','Executive Airport',-769,-540,54,0,1],
]
export const METRO_STATIONS=definitions.map(([id,name,x,z,y,heading,side],index)=>({id,name,index,x,z,y,heading,side,platformLength:METRO_PLATFORM_LENGTH,distance:0}))
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export function stationPoint(station,lateral=METRO_PLATFORM_OFFSET,longitudinal=0){
 const s=typeof station==='number'?METRO_STATIONS[station]:station,along=s.heading
 return {x:s.x+Math.sin(along)*longitudinal+Math.cos(along)*lateral*s.side,y:s.y,z:s.z+Math.cos(along)*longitudinal-Math.sin(along)*lateral*s.side,heading:along}
}
export function metroBoardPoint(station){return stationPoint(station,METRO_BOARD_LATERAL,METRO_DOOR_OFFSET)}
export function metroLiftPoint(station){return stationPoint(station,METRO_LIFT_LATERAL,METRO_LIFT_OFFSET)}
export function metroLiftApproachPoint(station){return stationPoint(station,METRO_LIFT_LATERAL-METRO_LIFT_SHAFT_HALF-.43,METRO_LIFT_OFFSET)}
export function metroStreetPoint(station){return stationPoint(station,METRO_STREET_OFFSET,METRO_LIFT_OFFSET)}
const samples=[]
const rail=(s,along)=>{const p=stationPoint(s,0,along);p.y-=METRO_RAIL_OFFSET;return p}
function append(p){
 const previous=samples.at(-1)
 if(previous&&Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<1e-8)return
 const distance=previous?previous.distance+Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z):0
 samples.push({x:p.x,y:p.y,z:p.z,distance})
}
function straight(s,from,to){
 const n=Math.max(1,Math.ceil(Math.abs(to-from)))
 for(let i=0;i<=n;i++)append(rail(s,lerp(from,to,i/n)))
}
// Grade transitions ease in/out through 5% of each line span; the central
// climb is constant. This keeps every 64m station straight, level and aligned
// with the sliding doors, without abrupt changes in vehicle pitch.
function gradeFraction(t){
 const ease=.055,den=1-ease
 if(t<ease)return t*t/(2*ease*den)
 if(t>1-ease)return 1-(1-t)*(1-t)/(2*ease*den)
 return (t-ease/2)/den
}
function connect(a,b){
 const p=rail(a,METRO_STATION_HALF),q=rail(b,-METRO_STATION_HALF)
 const chord=Math.hypot(q.x-p.x,q.z-p.z)
 // A cubic with tangency aligned to both full station straight sections.
 // The return is specifically curved north of the tower, never over the
 // lobby or helipad; the west airport approach never crosses its runway.
 const handle=chord*(a.id==='airport'?.43:.37)
 const c={x:p.x+Math.sin(a.heading)*handle,z:p.z+Math.cos(a.heading)*handle}
 const d={x:q.x-Math.sin(b.heading)*handle,z:q.z-Math.cos(b.heading)*handle}
 const n=Math.ceil(chord*1.75),flat=[]
 let length=0
 for(let k=0;k<=n;k++){
  const t=k/n,u=1-t
  const x=u*u*u*p.x+3*u*u*t*c.x+3*u*t*t*d.x+t*t*t*q.x
  const z=u*u*u*p.z+3*u*u*t*c.z+3*u*t*t*d.z+t*t*t*q.z
  if(k)length+=Math.hypot(x-flat[k-1].x,z-flat[k-1].z)
  flat.push({x,z,length})
 }
 for(const point of flat)append({...point,y:lerp(p.y,q.y,gradeFraction(point.length/length))})
}
straight(METRO_STATIONS[0],0,METRO_STATION_HALF)
for(let i=0;i<METRO_STATIONS.length;i++){
 const a=METRO_STATIONS[i],b=METRO_STATIONS[(i+1)%METRO_STATIONS.length]
 connect(a,b);straight(b,-METRO_STATION_HALF,0)
 if(b.index!==0){b.distance=samples.at(-1).distance;straight(b,0,METRO_STATION_HALF)}
}
export const METRO_LENGTH=samples.at(-1).distance
export const METRO_ROUTE_SAMPLES=Object.freeze(samples)
for(const s of METRO_STATIONS)Object.freeze(s)
Object.freeze(METRO_STATIONS)
export const wrapMetroDistance=d=>((d%METRO_LENGTH)+METRO_LENGTH)%METRO_LENGTH
export const metroDistanceAhead=(from,to)=>wrapMetroDistance(to-from)
function segmentAt(distance){
 let lo=0,hi=samples.length-1
 while(hi-lo>1){const mid=(lo+hi)>>1;if(samples[mid].distance<=distance)lo=mid;else hi=mid}
 return lo
}
export function metroPoint(distance,lateral=0){
 const d=wrapMetroDistance(distance),i=segmentAt(d),a=samples[i],b=samples[i+1],t=clamp((d-a.distance)/(b.distance-a.distance),0,1)
 // Average tangent across neighbouring short samples so sleepers, bogies,
 // track and camera orientations use one smooth, stable source of truth.
 const prev=samples[i>0?i-1:samples.length-2],next=samples[i+2<samples.length?i+2:1]
 const da=[b.x-prev.x,b.y-prev.y,b.z-prev.z],db=[next.x-a.x,next.y-a.y,next.z-a.z]
 const lenA=Math.hypot(...da),lenB=Math.hypot(...db)
 let tx=lerp(da[0]/lenA,db[0]/lenB,t),ty=lerp(da[1]/lenA,db[1]/lenB,t),tz=lerp(da[2]/lenA,db[2]/lenB,t)
 const len=Math.hypot(tx,ty,tz);tx/=len;ty/=len;tz/=len
 const heading=Math.atan2(tx,tz),pitch=Math.atan2(ty,Math.hypot(tx,tz))
 return {x:lerp(a.x,b.x,t)+Math.cos(heading)*lateral,y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)-Math.sin(heading)*lateral,heading,pitch,tx,ty,tz,distance:d}
}
// A track reservation for scenery placement. True horizontal closest
// distance to each short segment, not just to station marker circles.
export function metroTrackDistance(x,z){
 return closestTrack(x,z,Infinity)
}
function closestTrack(x,z,best){
 for(let i=0;i<samples.length-1;i+=5){
  const a=samples[i],b=samples[Math.min(samples.length-1,i+5)],dx=b.x-a.x,dz=b.z-a.z
  // Even the second track can extend only one track separation
  // beyond this segment's bounds. Reject distant samples before sqrt.
  const limit=best+METRO_TRACK_SEPARATION+1e-8
  if(x<Math.min(a.x,b.x)-limit||x>Math.max(a.x,b.x)+limit||
     z<Math.min(a.z,b.z)-limit||z>Math.max(a.z,b.z)+limit)continue
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1)
  best=Math.min(best,Math.hypot(x-a.x-dx*t,z-a.z-dz*t))
  // Reserve the real second guideway as well as the original alignment.
  const len=Math.hypot(dx,dz)
  if(len>1e-8){const ox=dz/len*METRO_TRACK_SEPARATION,oz=-dx/len*METRO_TRACK_SEPARATION,t2=clamp(((x-a.x-ox)*dx+(z-a.z-oz)*dz)/(dx*dx+dz*dz),0,1);best=Math.min(best,Math.hypot(x-a.x-ox-dx*t2,z-a.z-oz-dz*t2))}
 }
 return best
}
export const metroReserved=(x,z,margin=5)=>closestTrack(x,z,margin)<margin
export function nearestMetroStation(x,z,range=Infinity){
 let best=null,d=range
 for(const s of METRO_STATIONS){const p=metroStreetPoint(s),q=Math.hypot(p.x-x,p.z-z);if(q<d){best=s;d=q}}
 return best
}
export function metroPlatformContains(station,x,z,r=.25,liftOpen=false){
 const s=typeof station==='number'?METRO_STATIONS[station]:station,dx=x-s.x,dz=z-s.z,h=s.heading
 const lateral=(dx*Math.cos(h)-dz*Math.sin(h))*s.side,longitudinal=dx*Math.sin(h)+dz*Math.cos(h)
 const onPlatform=lateral>=METRO_PLATFORM_EDGE+r&&lateral<=METRO_PLATFORM_OUTER-r&&Math.abs(longitudinal)<=METRO_STATION_HALF-r
 const shaft=lateral>METRO_LIFT_LATERAL-METRO_LIFT_SHAFT_HALF-r&&lateral<METRO_LIFT_LATERAL+METRO_LIFT_SHAFT_HALF+r&&Math.abs(longitudinal-METRO_LIFT_OFFSET)<METRO_LIFT_SHAFT_DEPTH+r
 return onPlatform&&(!shaft||liftOpen)
}
// Curvature-aware line limit with an anticipatory braking envelope. The
// sharpest elevated junctions are taken slowly, rather than cornering at
// the 90 km/h open-straight maximum. Limit lateral acceleration to a comfortable .85m/s².
const limitSteps=Math.ceil(METRO_LENGTH/2),limitStride=METRO_LENGTH/limitSteps
// The personal game-driver train accelerates faster than public service.
export const METRO_PRIVATE_MAX_SPEED=40
function makeSpeedLimits(maxSpeed,braking){
 const values=Array.from({length:limitSteps},(_,i)=>{
  const d=i*limitStride,a=metroPoint(d-2),b=metroPoint(d+2)
  const theta=Math.abs(Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading)))
  return Math.min(maxSpeed,Math.sqrt(.85/Math.max(theta/4,1e-8)))
 })
 for(let loop=0;loop<2;loop++)for(let i=limitSteps-1;i>=0;i--){
  const next=values[(i+1)%limitSteps]
  values[i]=Math.min(values[i],Math.sqrt(next*next+2*braking*limitStride))
 }
 return values
}
const limits=makeSpeedLimits(25,1.02),privateLimits=makeSpeedLimits(METRO_PRIVATE_MAX_SPEED,3.1)
export function metroSpeedLimit(distance,quickDriver=false){
 const d=wrapMetroDistance(distance)/limitStride,i=Math.floor(d),values=quickDriver?privateLimits:limits
 return lerp(values[i%limitSteps],values[(i+1)%limitSteps],d-i)
}
