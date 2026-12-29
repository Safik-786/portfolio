// Deterministic automatic-service timetable over each actual dual-track
// alignment. Positions, doors and ETA derive from the same clock.
import {DUAL_TRACKS} from './metroDualLayout.js'
const MAX_SPEED=24.65,SERVICE_ACCEL=1.0,SERVICE_BRAKE=1.35,DWELL=12,DOOR_TIME=1.2
export const FLEET_TRAIN_LENGTH=48
export const FLEET_MIN_GAP=76
export const FLEET_WAIT_TARGET=60
const wrap=(x,l)=>((x%l)+l)%l
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function buildTimetable(track){
 const nodes=track.points,speeds=nodes.map(p=>{
  const prev=track.point(p.distance-2),next=track.point(p.distance+2)
  const d=Math.abs(Math.atan2(Math.sin(next.heading-prev.heading),Math.cos(next.heading-prev.heading)))
  return Math.min(MAX_SPEED,Math.sqrt(.85/Math.max(d/4,1e-8)))
 })
 const stationAt=new Map(track.stations.map(s=>[s.distance,s]))
 // Each station is an exact zero-speed point. Propagate a physical
 // acceleration/braking envelope around the closed line in both directions.
 for(let i=0;i<nodes.length;i++)if(stationAt.has(nodes[i].distance)||i===nodes.length-1)speeds[i]=0
 for(let i=1;i<nodes.length;i++){const d=nodes[i].distance-nodes[i-1].distance;speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i-1]**2+2*SERVICE_ACCEL*d))}
 for(let i=nodes.length-2;i>=0;i--){const d=nodes[i+1].distance-nodes[i].distance;speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+2*SERVICE_BRAKE*d))}
 const phases=[],arrivals=[]
 let time=0
 for(let i=0;i<nodes.length-1;i++){
  const a=nodes[i],b=nodes[i+1],s=stationAt.get(a.distance)
  if(s){arrivals.push({station:s.index,time});phases.push({start:time,end:time+DWELL,distance:a.distance,station:s.index});time+=DWELL}
  const v0=speeds[i],v1=speeds[i+1],length=b.distance-a.distance
  if(length<1e-7)continue
  if(v0+v1<1e-8)throw new Error('Consecutive zero-speed track nodes')
  const duration=2*length/(v0+v1)
  phases.push({start:time,end:time+duration,distance:a.distance,length,v0,v1});time+=duration
 }
 const lap=time
 function sample(time){
  const t=wrap(time,lap);let lo=0,hi=phases.length-1
  while(lo<hi){const m=(lo+hi)>>1;if(phases[m].end<=t)lo=m+1;else hi=m}
  const p=phases[lo],elapsed=t-p.start
  if(p.station!==undefined){
   const doors=clamp(Math.min(elapsed,DWELL-elapsed)/DOOR_TIME,0,1)
   return {distance:p.distance,speed:0,station:p.station,doors,phase:doors>=1?'dwelling':elapsed<DOOR_TIME?'opening':'closing'}
  }
  const dur=p.end-p.start,a=(p.v1-p.v0)/dur
  return {distance:p.distance+clamp(p.v0*elapsed+.5*a*elapsed**2,0,p.length),speed:Math.max(0,p.v0+a*elapsed),acceleration:a,doors:0,station:-1,phase:'moving'}
 }
 return {track,lap,arrivals,sample,phases}
}
function minimumGap(svc,count){
 const headway=svc.lap/count
 let min=Infinity
 // All trains have the same cyclic profile with a fixed clock phase.
 // Adjacent spacing is invariant to train identity. Half-second samples
 // plus every dwell boundary, with a conservative unsampled motion margin.
 const times=[...Array.from({length:Math.ceil(svc.lap/.25)},(_,i)=>i*.25),...svc.arrivals.flatMap(x=>[x.time,x.time+DWELL,x.time-headway,x.time+DWELL-headway])]
 for(const t of times){
  const a=svc.sample(t),b=svc.sample(t+headway)
  min=Math.min(min,wrap(b.distance-a.distance,svc.track.length))
 }
 return min-MAX_SPEED*.25
}
export const FLEET_SERVICES=DUAL_TRACKS.map(track=>{
 const svc=buildTimetable(track)
 let trainCount=Math.ceil(svc.lap/FLEET_WAIT_TARGET)
 if(minimumGap(svc,trainCount)<FLEET_MIN_GAP)throw new Error('Cannot reach 60-second headway with safe spacing')
 // A few seconds of spare capacity keep the normal scheduled wait below
 // the user's maximum even if opening animation is included.
 if(minimumGap(svc,trainCount+1)>=FLEET_MIN_GAP)trainCount++
 return {...svc,trainCount,headway:svc.lap/trainCount,minGap:minimumGap(svc,trainCount)}
})
export function fleetSnapshot(service,elapsed){
 return Array.from({length:service.trainCount},(_,id)=>({id:`track-${service.track.number}-train-${id+1}`,track:service.track.number,...service.sample(elapsed+id*service.headway)}))
}
export function fleetArrival(service,station,elapsed){
 const arrival=service.arrivals.find(x=>x.station===station)
 if(!arrival)return null
 let best=null
 for(let i=0;i<service.trainCount;i++){
  const time=elapsed+i*service.headway,state=service.sample(time)
  const eta=state.station===station&&state.phase==='dwelling'&&state.doors>=.96?0:state.station===station&&state.phase==='opening'?Math.max(0,DOOR_TIME-wrap(time-arrival.time,service.lap)):wrap(arrival.time-time,service.lap)+DOOR_TIME
  if(!best||eta<best.eta)best={trainId:`track-${service.track.number}-train-${i+1}`,track:service.track.number,eta}
 }
 return best
}

// Passenger express trip uses the chosen origin and destination as the
// only scheduled stops. It still obeys curve limits and any moving train
// ahead. This route plan is separate from the regular public timetable.
export function planMetroExpress(track,origin,destination){
 if(origin===destination)return null
 const a=track.stations.find(s=>s.index===origin),b=track.stations.find(s=>s.index===destination)
 if(!a||!b)return null
 const length=wrap(b.distance-a.distance,track.length),n=Math.ceil(length),nodes=[]
 for(let i=0;i<=n;i++){
  const d=length*i/n,p=track.point(a.distance+d),before=track.point(a.distance+d-2),after=track.point(a.distance+d+2)
  const bend=Math.abs(Math.atan2(Math.sin(after.heading-before.heading),Math.cos(after.heading-before.heading)))/4
  nodes.push({d,point:p,speed:i===0||i===n?0:Math.min(MAX_SPEED,Math.sqrt(.85/Math.max(bend,1e-8)))})
 }
 for(let i=1;i<=n;i++)nodes[i].speed=Math.min(nodes[i].speed,Math.sqrt(nodes[i-1].speed**2+2*SERVICE_ACCEL*(nodes[i].d-nodes[i-1].d)))
 for(let i=n-1;i>=0;i--)nodes[i].speed=Math.min(nodes[i].speed,Math.sqrt(nodes[i+1].speed**2+2*SERVICE_BRAKE*(nodes[i+1].d-nodes[i].d)))
 let duration=0
 for(let i=1;i<=n;i++)duration+=2*(nodes[i].d-nodes[i-1].d)/(nodes[i].speed+nodes[i-1].speed)
 const skipped=track.stations.filter(s=>{const d=wrap(s.distance-a.distance,track.length);return d>0&&d<length}).map(s=>s.index)
 return {track:track.number,origin,destination,length,duration,skipped,nodes}
}
export function fastestMetroExpress(origin,destination){
 return DUAL_TRACKS.map(track=>planMetroExpress(track,origin,destination)).filter(Boolean).sort((a,b)=>a.duration-b.duration)[0]??null
}
// Conservative dynamic protection for the integration stage: an express
// train may never accelerate beyond the speed from which it can brake to
// the reserved separation behind a stopped train ahead.
export function expressSpeedLimit(availableSpeed,gapAhead){
 const distance=Math.max(0,gapAhead-FLEET_MIN_GAP)
 return Math.min(availableSpeed,Math.sqrt(2*SERVICE_BRAKE*distance))
}
