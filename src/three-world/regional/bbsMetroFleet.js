import {BBS_METRO_STATIONS,BBS_METRO_LENGTH,bbsMetroPoint} from './bbsCityTransitLayout.js'
import {makeTrain,cloneServiceTrain} from '../metroGeometry.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t)
export const BBS_METRO_HEADWAY=48
export const BBS_METRO_DWELL=22
// Track 2 physically faces the return direction. The authored three
// screen doors are at -22/-6/+10 along each platform. Shift the reverse
// consist's centre by -12 m in route coordinates so its reversed coach
// offsets land at +10/-6/-22, matching the same physical three doors.
export const BBS_REVERSE_STOP_SHIFT=-12
export function bbsMetroRunDistance(routeDistance,track){return track===1?BBS_METRO_LENGTH-routeDistance-BBS_REVERSE_STOP_SHIFT:routeDistance}
export function bbsMetroServicePoint(runDistance,track){const p=bbsMetroPoint(track===1?BBS_METRO_LENGTH-runDistance:runDistance,track);return track===1?{...p,heading:p.heading+Math.PI,pitch:-p.pitch}:p}

export function makeBbsMetroTimetable(){
 return [0,1].map(track=>{
  const rows=(track===0?BBS_METRO_STATIONS:BBS_METRO_STATIONS.slice().reverse()),stops=[];let clock=0
  for(let i=0;i<rows.length;i++){
   const s=rows[i],next=rows[i+1],arrival=clock,leave=arrival+BBS_METRO_DWELL
   const run=next?Math.max(9,Math.abs(next.distance-s.distance)/105):0
   stops.push({id:s.id,index:s.index,distance:s.distance,arrival,leave,run,nextDistance:next?.distance??s.distance});clock=leave+run
  }
  return {track,stops,duration:clock}
 })
}
export const BBS_METRO_TIMETABLE=makeBbsMetroTimetable()
export function bbsMetroServiceAt(track,start,time){
 const line=BBS_METRO_TIMETABLE[track],t=time-start;if(t<0||t>=line.duration)return null
 for(const stop of line.stops){
  if(t<stop.leave){
   if(t<stop.arrival)return null
   const elapsed=t-stop.arrival,remaining=stop.leave-t,doors=Math.min(clamp(elapsed/.7,0,1),clamp(remaining/.7,0,1))
   return {id:track+':'+start,track,start,index:stop.index,station:stop.index,stationId:stop.id,distance:stop.distance,speed:0,doors,phase:'stop',remaining}
  }
  if(t<stop.leave+stop.run){
   const u=clamp((t-stop.leave)/stop.run,0,1),length=stop.nextDistance-stop.distance
   return {id:track+':'+start,track,start,index:stop.index,station:-1,stationId:null,distance:stop.distance+length*ease(u),speed:Math.abs(length)*6*u*(1-u)/stop.run,doors:0,phase:'moving',remaining:0}
  }
 }
 return null
}
export function bbsMetroFleetAt(time){
 const out=[]
 for(const line of BBS_METRO_TIMETABLE){const max=Math.floor(time/BBS_METRO_HEADWAY),min=Math.floor((time-line.duration)/BBS_METRO_HEADWAY)+1
  for(let i=min;i<=max;i++){const r=bbsMetroServiceAt(line.track,i*BBS_METRO_HEADWAY,time);if(r)out.push(r)}}
 return out
}
export function bbsMetroArrival(stationId,track,time){
 const stop=BBS_METRO_TIMETABLE[track].stops.find(s=>s.id===stationId);if(!stop)return null
 const start=Math.floor((time-stop.arrival)/BBS_METRO_HEADWAY)*BBS_METRO_HEADWAY,r=bbsMetroServiceAt(track,start,time)
 if(r?.stationId===stationId&&r.remaining>=11)return {train:r.doors>.95?r:null,countdown:r.doors>.95?0:1}
 return {train:null,countdown:Math.max(0,Math.ceil(start+BBS_METRO_HEADWAY+stop.arrival+0.7-time))}
}
// At most three additional exact reused trains near the observer. Pool is
// lazily created; all train bodies share existing geometry and materials.
export function makeBbsMetroFleet(parent){
 let template=null,pool=[],origin={x:0,z:0},screens=new Map()
 function prepare(){if(template)return;template=makeTrain(parent,d=>bbsMetroPoint(d,0));template.root.visible=false
  for(let i=0;i<3;i++){const holder={track:0},train=cloneServiceTrain(parent,template,d=>{const p=bbsMetroServicePoint(d,holder.track);return {...p,x:p.x-origin.x,z:p.z-origin.z}});train.root.visible=false;pool.push({train,holder})}
 }
 function update(time,offset,observer,selected,infra){
  origin=offset;const rows=bbsMetroFleetAt(time)
  const current=new Map()
  for(const r of rows)if(r.stationId)current.set(r.stationId+':'+r.track,r)
  for(const [k] of screens)if(!current.has(k)){const [id,track]=k.split(':');infra.setScreen(id,Number(track),0)}
  for(const [k,r] of current)infra.setScreen(r.stationId,r.track,r.doors)
  screens=current
  const near=observer?rows.filter(r=>r.id!==selected).map(r=>({r,p:bbsMetroServicePoint(bbsMetroRunDistance(r.distance,r.track),r.track)})).map(v=>({...v,d:Math.hypot(v.p.x-observer.x,v.p.z-observer.z)})).filter(v=>v.d<260).sort((a,b)=>a.d-b.d).slice(0,3):[]
  if(near.length)prepare()
  pool.forEach(({train,holder},i)=>{const row=near[i]?.r;train.root.visible=!!row;if(row){holder.track=row.track;train.update({...row,distance:bbsMetroRunDistance(row.distance,row.track),doorSide:1})}})
 }
 return {update,prepare,release(){pool.forEach(p=>p.train.root.removeFromParent());template?.release();pool=[];template=null}}
}
