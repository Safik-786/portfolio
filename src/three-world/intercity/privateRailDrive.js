import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from '../regional/regionalRailwayRoute.js'
import {TRAIN_TYPES} from './intercityTrainLayout.js'

// The terminal yard's local track order is reversed relative to the
// corridor normal: extendedRailPose(0,0) is at yard z=-69, track 3.
// The dedicated scene reserves this actual alignment and never adds AI here.
export const PRIVATE_RAIL_TRACK=0
export const PRIVATE_STATION_TRACK_NUMBER=3
// Same compressed distance-time convention as the public sleeper service,
// while the displayed speed and acceleration remain physical values.
export const PRIVATE_RUN_SCALE=9
export const PRIVATE_MAX_SPEED=TRAIN_TYPES.blue.speed
const SERVICE_BRAKE=2.1,ACCEL=.85,COAST=.18
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const terminal=direction=>direction>0?'BBS':'PURI'
const atTerminal=s=>s.distance<=.025?'PURI':s.distance>=REGIONAL_RAIL_LENGTH-.025?'BBS':null

export function createPrivateRailDrive(){
 const state={distance:0,direction:1,speed:0,physicalSpeed:0,doors:0,phase:'ready',station:'PURI',stationStops:0,arrivalSerial:0,trackIndex:PRIVATE_RAIL_TRACK,throttle:0,braking:false}
 function update(dt,{throttle=0,brake=0}={}){
  if(!Number.isFinite(dt)||dt<=0)return state
  dt=Math.min(dt,.15)
  throttle=clamp(Number.isFinite(throttle)?throttle:0,0,1)
  brake=clamp(Number.isFinite(brake)?brake:0,0,1)
  state.throttle=brake>0?0:throttle;state.braking=brake>0
  if(state.phase==='arrived'){state.throttle=0;state.braking=false;return state}
  // End-buffer supervision is not autopilot: it only caps speed enough
  // to guarantee a stop within the finite game track, even with held power.
  const remaining=state.direction>0?REGIONAL_RAIL_LENGTH-state.distance:state.distance
  const old=state.physicalSpeed,accel=brake>0?-SERVICE_BRAKE*brake:throttle>0?ACCEL*throttle:-COAST
  const proposed=clamp(old+accel*dt,0,PRIVATE_MAX_SPEED)
  const allowed=Math.sqrt(2*SERVICE_BRAKE*Math.max(0,remaining)/PRIVATE_RUN_SCALE)
  const next=Math.min(proposed,allowed),travel=(old+next)*.5*dt*PRIVATE_RUN_SCALE
  state.physicalSpeed=next;state.speed=next*PRIVATE_RUN_SCALE
  if(remaining<=travel+.025){state.distance=state.direction>0?REGIONAL_RAIL_LENGTH:0;state.physicalSpeed=state.speed=0;state.phase='arrived';state.station=terminal(state.direction);state.stationStops++;state.arrivalSerial++;state.throttle=0}
  else{state.distance=clamp(state.distance+state.direction*travel,0,REGIONAL_RAIL_LENGTH);state.station=state.speed===0?atTerminal(state):null;state.phase=state.speed>0?'moving':'stopped'}
  return state
 }
 function turnAround(){
  if(state.phase!=='arrived'||state.speed!==0||!atTerminal(state))return false
  state.direction*=-1;state.phase='ready';state.throttle=0;state.braking=false;return true
 }
 const canDisembark=()=>state.speed===0&&state.physicalSpeed===0&&!!atTerminal(state)
 const canReturnToCity=()=>canDisembark()&&atTerminal(state)==='PURI'
 const nextStation=()=>state.direction>0?REGIONAL_RAIL_STATIONS.find(s=>s.distance>state.distance+.1)??REGIONAL_RAIL_STATIONS.at(-1):[...REGIONAL_RAIL_STATIONS].reverse().find(s=>s.distance<state.distance-.1)??REGIONAL_RAIL_STATIONS[0]
 return {state,update,turnAround,canDisembark,canReturnToCity,nextStation,get destination(){return terminal(state.direction)},get atTerminal(){return atTerminal(state)}}
}
