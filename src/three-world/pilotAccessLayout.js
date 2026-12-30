// Original virtual airport pedestrian route. Fixed barriers end before the
// runway. Only paint/wayfinding continues to an authorized parked aircraft.
import {AIRPORT_HOME,RUNWAY} from './airportLayout.js'
import {PILOT_ID,PILOT_GATE} from './puriPassengerFlight.js'
import {pilotStairBottom} from './privateJetBoarding.js'
export const PILOT_RAIL_THICKNESS=.105
export const PILOT_RAIL_SEGMENTS=Object.freeze([
 // Two-sided concourse queue and turn through the actual south portal.
 [-790.72,-535.15,-797.35,-535.15],
 [-789.8,-532.45,-794.65,-532.45],
 [-797.35,-535.15,-797.35,-522.65],
 [-794.65,-532.45,-794.65,-522.65],
 // Preserve a 5.3m crosswalk through the established metro promenade.
 [-797.8,-517.35,-797.8,-515.8],
 [-794.2,-517.35,-794.2,-512.2],
 [-797.8,-515.8,-830.55,-515.8],
 [-794.2,-512.2,-830.55,-512.2]
].map(Object.freeze))
export const PILOT_PROTECTED_PATH=Object.freeze([PILOT_ID,[-796,-533.8],[-796,-514],PILOT_GATE,[-829.5,-514]].map(Object.freeze))
export const PILOT_APRON_TURN=Object.freeze([-829.5,-541.06])
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Resume along the forward leg nearest the avatar rather than taking a
// shortcut across a rail or sending a pilot backward after a small drift.
function remainingPath(points,p){
 let best=Infinity,k=0
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1))),err=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
  if(err<best-.01){best=err;k=i}
 }
 return points.slice(k+1,-1).filter(q=>d(p,q)>.55)
}
export function pilotGuideVia(player,verified,flight){
 const p=[player.x,player.z]
 if(!verified)return remainingPath(PILOT_PROTECTED_PATH.slice(0,4),p)
 if(Math.hypot(flight.x-AIRPORT_HOME.x,flight.z-AIRPORT_HOME.z)>5||Math.abs(Math.atan2(Math.sin(flight.heading-AIRPORT_HOME.heading),Math.cos(flight.heading-AIRPORT_HOME.heading)))>.3)return []
 return remainingPath([PILOT_GATE,PILOT_PROTECTED_PATH.at(-1),PILOT_APRON_TURN,pilotStairBottom(flight)],p)
}
export function pilotRailOutsideRunway(){
 return PILOT_RAIL_SEGMENTS.every(([x,z,X,Z])=>Math.min(x,X)-PILOT_RAIL_THICKNESS/2>RUNWAY.x+RUNWAY.halfWidth)
}
