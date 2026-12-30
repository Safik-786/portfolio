// In-game route/fare selection. Uses actual simulated timetable distance
// and stop order, not hop count or the first approaching train.
import {FLEET_SERVICES} from './metroFleetTimetable.js'
const wrap=(n,length)=>((n%length)+length)%length
export const metroGameFare=metres=>Math.max(1,Math.ceil(Math.max(0,metres)/250))
const puriPlans=new Map()
for(const service of FLEET_SERVICES){
 const {track,arrivals,lap}=service
 for(const a of track.stations)for(const b of track.stations){
  if(a.index===b.index)continue
  const key=a.index+':'+b.index,metres=wrap(b.distance-a.distance,track.length),start=arrivals.find(s=>s.station===a.index),end=arrivals.find(s=>s.station===b.index)
  const stops=track.stations.filter(s=>wrap(s.distance-a.distance,track.length)>0&&wrap(s.distance-a.distance,track.length)<=metres+1e-6).sort((x,y)=>wrap(x.distance-a.distance,track.length)-wrap(y.distance-a.distance,track.length))
  const plan=Object.freeze({track:track.index,trackNumber:track.number,origin:a.index,destination:b.index,distance:metres,duration:wrap(end.time-start.time,lap),fare:metroGameFare(metres),nextName:stops[0]?.name??b.name,stops:stops.map(s=>s.index)})
  const rows=puriPlans.get(key)??[];rows.push(plan);puriPlans.set(key,rows)
 }
}
export function puriMetroOptions(from,to,available=[true,true]){
 const plans=(puriPlans.get(from+':'+to)??[]).slice().sort((a,b)=>a.duration-b.duration||a.distance-b.distance||a.track-b.track)
 // Do not silently send the rider on the scenic long loop when the
 // shorter track is reserved. Preserve the short ticket until reopening;
 // a longer available trip is an explicit, separately quoted alternative.
 return plans.map(p=>({...p,available:available[p.track]!==false}))
}
export function puriMetroTicketPlan(from,to,{available=[true,true],alternate=false,lockedTrack=null}={}){
 const rows=puriMetroOptions(from,to,available),best=rows[0]
 if(!best)return null
 if(lockedTrack!==null)return rows.find(p=>p.track===lockedTrack)??null
 if(alternate)return rows.find(p=>p.track!==best.track&&p.available)??null
 return best
}
export function linearMetroTicketPlan(lines,from,to){
 if(from===to)return null
 const choices=[]
 for(const line of lines){
  const i=line.stops.findIndex(s=>s.id===from),j=line.stops.findIndex(s=>s.id===to)
  if(i<0||j<=i)continue
  const a=line.stops[i],b=line.stops[j],distance=Math.abs(b.distance-a.distance)
  choices.push({track:line.track,trackNumber:line.track+1,origin:from,destination:to,distance,duration:b.arrival-a.arrival,fare:metroGameFare(distance),nextId:line.stops[i+1].id,stops:line.stops.slice(i+1,j+1).map(s=>s.id)})
 }
 return choices.sort((a,b)=>a.duration-b.duration||a.distance-b.distance)[0]??null
}
