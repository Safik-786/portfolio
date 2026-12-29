// Development module for the real island-platform service. Track A uses
// the existing geographic loop; Track B has its own measured, reverse
// offset alignment. Both have actual platform-aligned station positions.
import {METRO_STATIONS,METRO_ROUTE_SAMPLES,METRO_LENGTH,METRO_TRACK_SEPARATION,METRO_BOARD_LATERAL,metroPoint,stationPoint} from './metroLayout.js'
const OFFSET=METRO_TRACK_SEPARATION
export const DUAL_TRACK_SEPARATION=OFFSET
// Track 2 stops 11.5 metres further along its reverse direction, so every
// passenger door lies beyond the fare line and away from the lift shaft.
export const TRACK2_STOP_ALONG=-11.5
export const trackDoorAlong=(index,localZ)=>index===1?TRACK2_STOP_ALONG-localZ:localZ
export const trackDoorLocal=(index,along)=>index===1?TRACK2_STOP_ALONG-along:along
export const DUAL_STATIONS=METRO_STATIONS.map(st=>({...st,side:1}))
const wrap=(x,l)=>((x%l)+l)%l
const lerp=(a,b,t)=>a+(b-a)*t
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
function createTrack(index){
 const reverse=index===1
 const source=METRO_ROUTE_SAMPLES.map(s=>s.distance)
 const ordered=reverse?source.slice().reverse():source
 let previous=null,distance=0
 const points=ordered.map((d,i)=>{
  // Use the actual closed-loop endpoint at both ends, rather than rounding
  // different headings into a gap at the seam.
  const p=metroPoint(d,reverse?OFFSET:0)
  if(previous)distance+=Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)
  const q={x:p.x,y:p.y,z:p.z,distance,ref:d,heading:p.heading+(reverse?Math.PI:0),pitch:reverse?-p.pitch:p.pitch}
  if(i===0)q.distance=0
  previous=q;return q
 })
 const length=points.at(-1).distance
 const stations=DUAL_STATIONS.map(s=>{
  const ref=reverse&&s.distance===0?METRO_LENGTH:s.distance
  const q=points.find(p=>Math.abs(p.ref-ref)<1e-6)
  if(!q)throw new Error('Metro station midpoint missing on track '+index)
  const stopDistance=q.distance+(reverse?-TRACK2_STOP_ALONG:0)
  if(reverse){const stop=point(stopDistance),i=points.findIndex(p=>p.distance>stopDistance)
   if(i>0&&Math.abs(points[i-1].distance-stopDistance)>1e-7)points.splice(i,0,{...stop,distance:stopDistance,ref:NaN})}
  const platform=stationPoint(s,reverse?OFFSET-METRO_BOARD_LATERAL:METRO_BOARD_LATERAL,trackDoorAlong(index,-6))
  return {...s,distance:stopDistance,boarding:platform,track:index+1}
 }).sort((a,b)=>a.distance-b.distance)
 function point(d){
  d=wrap(d,length);let lo=0,hi=points.length-1
  while(hi-lo>1){const m=(lo+hi)>>1;if(points[m].distance<=d)lo=m;else hi=m}
  const a=points[lo],b=points[hi],t=(d-a.distance)/Math.max(1e-7,b.distance-a.distance)
  return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),heading:a.heading+angle(a.heading,b.heading)*t,pitch:lerp(a.pitch,b.pitch,t),distance:d}
 }
 return {index,number:index+1,length,points,stations,point,reverse}
}
export const DUAL_TRACKS=[createTrack(0),createTrack(1)]
