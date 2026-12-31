import {runwayTaxiRoute,runwayContains} from './virtualRunwayLayout.js'
// Civilian sightseeing jet in this virtual world. All rates/ranges are
// intentionally arcade-style values, not real-world aircraft instruction.
import {AIRPORT_Y,AIRPORT_HOME,RUNWAY,PURI_RUNWAYS,PURI_RUNWAY_TURNS,AIRPORT_BOUNDS,onRunway,taxiSurface} from './airportLayout.js'
export {AIRPORT_HOME,RUNWAY}
export const JET_LIMITS={minX:AIRPORT_BOUNDS.minX-260,maxX:1260,minZ:AIRPORT_BOUNDS.minZ-420,maxZ:150,ceiling:280}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),approach=(v,to,rate)=>v+clamp(to-v,-rate,rate)
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const toward=(h,x,z)=>Math.atan2(x-h.x,z-h.z)
const GROUND=AIRPORT_Y
const approachSpot={x:RUNWAY.x,z:-1200},touch={x:RUNWAY.x,z:-930}
export function newJet(){
 return {...AIRPORT_HOME,y:GROUND,heading:AIRPORT_HOME.heading,speed:0,verticalSpeed:0,throttle:0,bank:0,pitch:0,wheelSpin:0,noseSteer:0,gear:1,
  landed:true,parking:false,taxiRoute:null,taxiIndex:0,stage:'parked',notice:'Ready for departure',parked:true}
}
export const canExitJet=h=>h.landed&&Math.abs(h.speed)<.45&&Math.abs(h.verticalSpeed)<.05&&taxiSurface(h.x,h.z,.65)
export function jetApproach(h,side=-1){
 const x=side*2.55,z=6.9,c=Math.cos(h.heading),s=Math.sin(h.heading)
 return [h.x+x*c+z*s,h.z-x*s+z*c]
}
export function jetContains(h,x,z,r=.25){
 if(!h.landed)return false
 const dx=x-h.x,dz=z-h.z,c=Math.cos(h.heading),s=Math.sin(h.heading)
 const lateral=dx*c-dz*s,longitudinal=dx*s+dz*c
 return (Math.abs(lateral)<1.36+r&&Math.abs(longitudinal)<11.45+r) ||
  (Math.abs(lateral)<11.3+r&&longitudinal>-5.9-r&&longitudinal<3.7+r)
}
export function jetAltitude(h){return Math.max(0,h.y-GROUND)}
// Dedicated empty airport approach corridor and cautious virtual scenic
// floor over buildings. A plane may not descend through the city or ground.
function inAirfieldCorridor(x,z){return PURI_RUNWAYS.some(r=>Math.abs(x-r.x)<44&&z>=r.minZ-360&&z<=r.maxZ+50)}
function primarySafeJetY(x,z){
 if(Math.abs(x-RUNWAY.x)<44&&z>=RUNWAY.minZ-360&&z<=RUNWAY.maxZ+50)return GROUND
 const d=Math.max(0,Math.abs(x-RUNWAY.x)-44,z-(RUNWAY.maxZ+50),(RUNWAY.minZ-360)-z)
 return GROUND+clamp(d*1.2,8,145)
}
const returnAltitude=h=>Math.max(GROUND+112,primarySafeJetY(h.x,h.z)+5)
export function safeJetY(x,z){
 if(inAirfieldCorridor(x,z))return GROUND
 const dist=Math.min(...PURI_RUNWAYS.map(r=>Math.max(0,Math.abs(x-r.x)-44,z-(r.maxZ+50),(r.minZ-360)-z)))
 return GROUND+clamp(dist*1.2,8,145)
}
export function parkJet(h){
 if(h.parking)return
 h.parking=true;h.parked=false
 if(h.landed){h.stage='taxi-home';h.taxiRoute=runwayTaxiRoute(PURI_RUNWAYS,PURI_RUNWAY_TURNS,h,AIRPORT_HOME);h.taxiIndex=0}
 else h.stage=h.y<returnAltitude(h)-2?'return-climb':'return'
 h.notice='Returning to executive airport'
}
export function cancelJetPark(h){if(h.parking){h.parking=false;h.taxiRoute=null;h.taxiIndex=0;h.stage=h.landed?'taxi':'flight';h.notice='Manual control'}}
function turnCommand(h,target,k=1.6){return clamp(-angle(target-h.heading)*k,-1,1)}
function auto(h){
 if(h.stage==='return-climb'){
  if(h.y>returnAltitude(h))h.stage='return'
  else return {speed:36,turn:turnCommand(h,toward(h,approachSpot.x,approachSpot.z)),vertical:1}
 }
 if(h.stage==='return'){
  const d=Math.hypot(h.x-approachSpot.x,h.z-approachSpot.z)
  if(d<21&&h.speed<18){
   h.stage=h.y>GROUND+120?'holding':'final-turn';h.notice='Aligning with airport runway'
  }else return {speed:clamp(d*.30,9,54),turn:turnCommand(h,toward(h,approachSpot.x,approachSpot.z),2.5),vertical:clamp((returnAltitude(h)-h.y)/13,-.9,.8)}
 }
 if(h.stage==='holding'){
  if(h.y<GROUND+109){h.stage='return';return {speed:15,turn:turnCommand(h,toward(h,approachSpot.x,approachSpot.z),2.5),vertical:-.65}}
  // Virtual holding arc. Do not snap height or heading while descending.
  return {speed:18,turn:1,vertical:-1}
 }
 if(h.stage==='final-turn'){
  const desired=toward(h,RUNWAY.x,Math.max(h.z+130,-1020))
  if(Math.abs(h.x-RUNWAY.x)<19&&Math.abs(angle(h.heading))<.27&&h.z<-1010){h.stage='approach'}
  else if(h.z>-990||h.z<-1282){h.stage='return';return {speed:20,turn:turnCommand(h,toward(h,approachSpot.x,approachSpot.z),2.5),vertical:clamp((GROUND+90-h.y)/12,-.75,.7)}}
  else return {speed:18,turn:turnCommand(h,desired,2.5),vertical:clamp((GROUND+55-h.y)/9,-1,.8)}
 }
 if(h.stage==='approach'){
  if(h.landed){h.stage='taxi-home'}
  else {
   const desired=toward(h,RUNWAY.x,Math.max(-880,h.z+100)),remaining=touch.z-h.z
   const target=GROUND+Math.max(0,remaining*.11)
   if(h.z>-540&&h.y>GROUND+2){h.stage='return';return {speed:24,turn:turnCommand(h,toward(h,approachSpot.x,approachSpot.z),2.5),vertical:1}}
   return {speed:22,turn:turnCommand(h,desired,2.5),vertical:remaining>20?clamp((target-h.y)/8,-1,.75):-1}
  }
 }
 if(h.stage==='taxi-home'){
  if(!h.landed){h.stage='return-climb';return {speed:36,turn:0,vertical:1}}
  const dx=AIRPORT_HOME.x-h.x,dz=AIRPORT_HOME.z-h.z,d=Math.hypot(dx,dz)
  if(d<3.25&&h.speed<.5){h.parking=false;h.taxiRoute=null;h.taxiIndex=0;h.parked=true;h.stage='parked';h.notice='Parked at executive airport';return {speed:0,turn:0,vertical:0}}
  if(h.taxiRoute){
   const points=h.taxiRoute
   while(h.taxiIndex<points.length-1&&Math.hypot(h.x-points[h.taxiIndex].x,h.z-points[h.taxiIndex].z)<6)h.taxiIndex++
   if(h.taxiIndex<points.length-1){
    const q=points[h.taxiIndex],v=Math.hypot(h.x-q.x,h.z-q.z),desired=toward(h,q.x,q.z),error=Math.abs(angle(desired-h.heading))
    return {speed:error>.55?3.6:v<19?clamp(v*.55,4,8):13,turn:turnCommand(h,desired,2.4),vertical:0}
   }
   h.taxiRoute=null
  }
  const desired=toward(h,AIRPORT_HOME.x,AIRPORT_HOME.z),error=angle(desired-h.heading)
  const targetSpeed=d<3.25?0:Math.abs(error)>.60?clamp(d*.15,3,5):clamp((d-1.2)*.14,.72,15)
  return {speed:targetSpeed,turn:turnCommand(h,desired,2.4),vertical:0}
 }
 return {speed:0,turn:0,vertical:0}
}
// Automatic parking returns to the original stand/primary approach. Extra
// manual strips must not become low-altitude traps on that return path.
const flightSafety=(h,x,z)=>h.parking?primarySafeJetY(x,z):safeJetY(x,z)
export function stepJet(h,throttle,turn,vertical,dt,occupied=true,brake=false){
 dt=clamp(dt,0,.05);if(!dt||!occupied)return h
 throttle=clamp(throttle,-1,1);turn=clamp(turn,-1,1);vertical=clamp(vertical,-1,1)
 let target
 if(h.parking){const cmd=auto(h);target=cmd.speed;turn=cmd.turn;vertical=cmd.vertical}
 else {
  // The user can release forward at cruising speed, brake with reverse
  // or Space, and use simple ascend/descend buttons while airborne.
  h.throttle=clamp(h.throttle+throttle*dt*.65,0,1)
  if(h.landed&&throttle<0)h.throttle=approach(h.throttle,0,dt*1.2)
  target=brake?0:h.throttle*(h.landed?57:72)
  if(!h.landed)target=Math.max(23,target)
 }
 if(h.parking)h.throttle=approach(h.throttle,target/72,dt*.8)
 const was=h.speed;h.speed=approach(h.speed,target,dt*(target<h.speed?(h.landed?12:7.5):(h.landed?8:5)))
 if(h.landed&&target<.25&&h.speed<.28)h.speed=0
 const steerRate=h.landed?clamp(h.speed*.22,0,.68):(h.parking?1.10-Math.min(.58,h.speed*.007):.72-Math.min(.36,h.speed*.004))
 h.heading=angle(h.heading-turn*steerRate*dt)
 h.noseSteer=approach(h.noseSteer,h.landed?-turn*.43:0,dt*2.2)
 h.wheelSpin+=((h.speed+was)*.5)*dt
 const inRunway=h.parking?runwayContains(RUNWAY,h.x,h.z,-1):onRunway(h.x,h.z,-1)
 const canRotate=h.landed&&inRunway&&Math.abs(Math.cos(h.heading))>.88&&h.speed>=31
 if(canRotate&&vertical>.1){
  h.landed=false;h.parked=false;h.stage=h.parking?h.stage:'flight';h.verticalSpeed=2.8
  h.notice='Airborne · scenic flight'
 }
 if(!h.landed){
  const desired=vertical*(vertical>=0?12:9)
  h.verticalSpeed=approach(h.verticalSpeed,desired,dt*7)
  const safety=flightSafety(h,h.x,h.z),nextY=h.y+h.verticalSpeed*dt
  // Near runway, allow a smooth roll-in only with a forward-aligned
  // landing. If the plane is not aligned, maintain safe flying height.
  const touchdownAllowed=inRunway&&Math.abs(Math.cos(h.heading))>.88&&h.speed<=37&&h.verticalSpeed<=0
  const minY=inRunway?(touchdownAllowed?GROUND:GROUND+3):Math.max(safety,GROUND+2.25)
  h.y=clamp(Math.max(nextY,Math.min(h.y,minY)),GROUND,JET_LIMITS.ceiling)
  if(h.y<=GROUND+.055&&touchdownAllowed){
   h.y=GROUND;h.landed=true;h.verticalSpeed=0;h.stage=h.parking?'taxi-home':'rollout';h.notice='Touchdown · brake to park';h.throttle=0
  }else if(h.y<minY+.12&&h.verticalSpeed<0){h.verticalSpeed=0;h.notice='Line up over the runway to land'}
 }else {
  h.y=GROUND;h.verticalSpeed=0
  if(!h.parking&&h.speed>.45){h.parked=false;h.stage=canRotate?'takeoff-ready':'taxi';h.notice=canRotate?'Lift to take off':'Taxi / accelerate on runway'}
  if(!h.parking&&h.speed<.45){h.stage='parked';h.parked=true;h.notice='Parked · exit available'}
 }
 const nx=h.x+Math.sin(h.heading)*h.speed*dt,nz=h.z+Math.cos(h.heading)*h.speed*dt
 const inside=nx>=JET_LIMITS.minX&&nx<=JET_LIMITS.maxX&&nz>=JET_LIMITS.minZ&&nz<=JET_LIMITS.maxZ
 const clear=h.landed?taxiSurface(nx,nz,-2.5):h.y>=flightSafety(h,nx,nz)-.10||flightSafety(h,nx,nz)<=flightSafety(h,h.x,h.z)+.02
 if(inside&&clear){h.x=nx;h.z=nz}
 else {h.speed=approach(h.speed,h.landed?0:24,dt*18);if(h.landed)h.throttle=0}
 h.bank=approach(h.bank,h.landed?0:turn*clamp(h.speed*.008,0,.42),dt*1.2)
 // Body nose pitches gently during takeoff, descent and rollout.
 h.pitch=approach(h.pitch,h.landed?0:clamp(-vertical*.19,-.19,.16),dt*.73)
 h.gear=approach(h.gear,h.landed||h.y-GROUND<15||h.stage==='approach'?1:0,dt*.6)
 return h
}
