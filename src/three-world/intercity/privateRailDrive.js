import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from '../regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_END,BBS_NAND_RAIL_STATIONS} from '../regional/nandankananRailRoute.js'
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
const stops=[...REGIONAL_RAIL_STATIONS,...BBS_NAND_RAIL_STATIONS.slice(1)]
const terminals=[{code:'PURI',distance:0},{code:'BBS',distance:REGIONAL_RAIL_LENGTH},{code:'NAND',distance:BBS_NAND_RAIL_END}]
const atTerminal=s=>terminals.find(t=>Math.abs(t.distance-s.distance)<=.025)?.code??null

export function createPrivateRailDrive(){
 let legFrom=0,target=terminals[1]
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
  const remaining=Math.abs(target.distance-state.distance)
  const old=state.physicalSpeed,accel=brake>0?-SERVICE_BRAKE*brake:throttle>0?ACCEL*throttle:-COAST
  const proposed=clamp(old+accel*dt,0,PRIVATE_MAX_SPEED)
  const allowed=Math.sqrt(2*SERVICE_BRAKE*Math.max(0,remaining)/PRIVATE_RUN_SCALE)
  const next=Math.min(proposed,allowed),travel=(old+next)*.5*dt*PRIVATE_RUN_SCALE
  state.physicalSpeed=next;state.speed=next*PRIVATE_RUN_SCALE
  if(remaining<=travel+.025){state.distance=target.distance;state.physicalSpeed=state.speed=0;state.phase='arrived';state.station=target.code;state.stationStops++;state.arrivalSerial++;state.throttle=0}
  else{state.distance=clamp(state.distance+state.direction*travel,0,BBS_NAND_RAIL_END);state.station=state.speed===0?atTerminal(state):null;state.phase=state.speed>0?'moving':'stopped'}
  return state
 }
 function turnAround(){
  if(state.phase!=='arrived'||state.speed!==0||!atTerminal(state))return false
  return depart(-state.direction)
 }
 function depart(direction){
  const current=terminals.findIndex(t=>t.code===atTerminal(state)),next=terminals[current+direction]
  if(!next)return false
  legFrom=state.distance;target=next;state.direction=direction;state.phase='ready';state.throttle=0;state.braking=false;return true
 }
 const canContinue=()=>state.phase==='arrived'&&state.speed===0&&atTerminal(state)==='BBS'
 const continueJourney=()=>canContinue()&&depart(state.direction)
 const canDisembark=()=>state.speed===0&&state.physicalSpeed===0&&!!atTerminal(state)
 const canReturnToCity=()=>canDisembark()&&atTerminal(state)==='PURI'
 const nextStation=()=>state.direction>0?stops.find(s=>s.distance>state.distance+.1&&s.distance<=target.distance)??target:[...stops].reverse().find(s=>s.distance<state.distance-.1&&s.distance>=target.distance)??target
 return {state,update,turnAround,continueJourney,canContinue,canDisembark,canReturnToCity,nextStation,get legDistance(){return Math.abs(state.distance-legFrom)},get legLength(){return Math.abs(target.distance-legFrom)},get destination(){return target.code},get atTerminal(){return atTerminal(state)}}
}
