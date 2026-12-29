import {METRO_LENGTH,METRO_STATIONS,metroDistanceAhead} from './metroLayout.js'
import {FLEET_SERVICES,fleetSnapshot,fleetArrival,FLEET_MIN_GAP} from './metroFleetTimetable.js'
import {makeMetroTransit,stepMetroTransit} from './metroTransit.js'
const svc=FLEET_SERVICES[0],gap=(a,b)=>metroDistanceAhead(a,b)
function stateFrom(t){
 const state=makeMetroTransit();state.lifts=[];state.distance=t.distance;state.speed=t.speed;state.acceleration=t.acceleration??0;state.station=t.station;state.doors=t.doors;state.doorSide=1;state.role='none';state.service=true
 if(t.station>=0){state.target=(t.station+1)%METRO_STATIONS.length;state.phase=t.phase==='opening'?'opening':t.phase==='closing'?'closing':'dwelling';state.dwell=5}
 else{state.target=METRO_STATIONS.reduce((best,s)=>gap(t.distance,s.distance)<gap(t.distance,METRO_STATIONS[best].distance)?s.index:best,0);state.phase='moving'}
 return {id:t.id,track:1,state}
}
function rows(states){return states.map(({id,track,state:s})=>({id,track,distance:s.distance,speed:s.speed,acceleration:s.acceleration,station:s.station,doors:s.doors,doorSide:1,phase:s.phase==='dwelling'?'dwelling':s.phase}))}
function spacing(distance,other){return other.reduce((d,o)=>Math.min(d,gap(distance,o.distance)),METRO_LENGTH)}
function limits(distance,others,dt,braking=.85){const clear=Math.max(0,spacing(distance,others)-FLEET_MIN_GAP);return {speedCap:Math.sqrt(2*braking*clear),hardSpeedCap:clear/Math.max(dt,.001)}}
// Use the normal timetable until a private train reserves the forward
// line. Thereafter each real service train advances under a measured
// block-spacing constraint, rather than running through the driver.
export function createForwardMetroFleet(){
 let states=null,now=0,reserved=false,cache=null,waiting=false
 const snapshot=()=>states?rows(states):fleetSnapshot(svc,now)
 function driverInput(driver,input,dt,time){
  now=time
  const active=driver.role==='driver'||driver.service&&driver.requested===0&&driver.station!==0
  if(!active||driver.station===0&&driver.phase==='dwelling'){reserved=false;waiting=false;return input}
  if(!reserved){
   const others=snapshot(),pos=driver.distance,ahead=spacing(pos,others),behind=others.reduce((d,o)=>Math.min(d,gap(o.distance,pos)),METRO_LENGTH)
   // The entire consist stays in the pocket while waiting for a clear
   // merge. Front-car nose remains well inside the straight siding.
   if(ahead>=FLEET_MIN_GAP+6&&behind>=FLEET_MIN_GAP+6){if(!states)states=others.map(stateFrom);reserved=true;waiting=false}
   else if(driver.distance<35){const left=Math.max(0,15-driver.distance);waiting=left<2;return {...input,speedCap:Math.sqrt(1.5*left),hardSpeedCap:left/Math.max(dt,.001)}}
   else {if(!states)states=others.map(stateFrom);reserved=true}
  }
  waiting=false
  return {...input,...limits(driver.distance,snapshot(),dt,driver.quickDriver?2.2:.85)}
 }
 function update(dt,time,driver){
  now=time;if(!states)return snapshot()
  const before=rows(states)
  if(reserved&&driver.station===0&&driver.phase==='dwelling'&&driver.role==='none')reserved=false
  const movingDriver=reserved?{distance:driver.distance}:null
  for(const q of states){const others=before.filter(t=>t.id!==q.id);if(movingDriver)others.push(movingDriver);stepMetroTransit(q.state,dt,limits(q.state.distance,others,dt))}
  return snapshot()
 }
 function next(station){
  if(!states)return fleetArrival(svc,station,now)
  const present=snapshot().find(t=>t.station===station&&t.doors>=.96);if(present)return {trainId:present.id,eta:0,track:1}
  const k=station+':'+Math.floor(now)
  if(cache?.key===k)return cache.value
  const copies=states.map(t=>({id:t.id,track:1,state:{...t.state,lifts:[]}}));let result=null
  for(let elapsed=.25;elapsed<=180;elapsed+=.25){
   const before=rows(copies)
   for(const q of copies)stepMetroTransit(q.state,.25,limits(q.state.distance,before.filter(t=>t.id!==q.id),.25))
   const t=rows(copies).find(t=>t.station===station&&t.doors>=.96)
   if(t){result={trainId:t.id,eta:Math.ceil(elapsed),track:1};break}
  }
  cache={key:k,value:result};return result
 }
 return{snapshot,driverInput,update,next,get reserved(){return reserved},get waiting(){return waiting}}
}
