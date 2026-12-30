import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from '../regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_END,BBS_NAND_RAIL_STATIONS} from '../regional/nandankananRailRoute.js'
import {railDisplayRemaining,railDisplayLeg} from './railDistanceDisplay.js'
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
const stops=[...REGIONAL_RAIL_STATIONS,...BBS_NAND_RAIL_STATIONS.slice(1).filter(s=>!s.referenceOnly)]
const OPTIONAL=REGIONAL_RAIL_STATIONS.filter(s=>!['PURI','BBS'].includes(s.code))
const PROMPT_DISPLAY_METRES=2000,IGNORE_CLEARANCE=20
const terminals=[{code:'PURI',distance:0},{code:'BBS',distance:REGIONAL_RAIL_LENGTH},{code:'NAND',distance:BBS_NAND_RAIL_END}]
const atTerminal=s=>terminals.find(t=>Math.abs(t.distance-s.distance)<=.025)?.code??null

export function createPrivateRailDrive(){
 let legFrom=0,target=terminals[1],decisions=new Map(),planned=null,dwell=0,throttleReleased=false
 const state={distance:0,direction:1,speed:0,physicalSpeed:0,doors:0,phase:'ready',station:'PURI',stationStops:0,arrivalSerial:0,trackIndex:PRIVATE_RAIL_TRACK,throttle:0,braking:false}
 function nextOptional(){
  return OPTIONAL.filter(s=>(s.distance-state.distance)*state.direction>0&&(target.distance-s.distance)*state.direction>0&&!decisions.has(s.code)).sort((a,b)=>(a.distance-b.distance)*state.direction)[0]??null
 }
 function stationPrompt(){
  if(planned||['arrived','stationStop'].includes(state.phase))return null
  const s=nextOptional()
  return s&&railDisplayRemaining(state.distance,s.distance)<=PROMPT_DISPLAY_METRES&&(s.distance-state.distance)*state.direction>IGNORE_CLEARANCE?{code:s.code,name:s.name}:null
 }
 function chooseStation(code,choice){
  const prompt=stationPrompt();if(!prompt||prompt.code!==code||!['stop','skip'].includes(choice))return false
  decisions.set(code,choice)
  if(choice==='stop')planned=OPTIONAL.find(s=>s.code===code)
  return true
 }
 function update(dt,{throttle=0,brake=0}={}){
  if(!Number.isFinite(dt)||dt<=0)return state
  dt=Math.min(dt,.15)
  throttle=clamp(Number.isFinite(throttle)?throttle:0,0,1)
  brake=clamp(Number.isFinite(brake)?brake:0,0,1)
  state.throttle=brake>0?0:throttle;state.braking=brake>0
  if(state.phase==='arrived'){state.throttle=0;state.braking=false;return state}
  if(state.phase==='stationStop'){
   dwell=Math.max(0,dwell-dt);if(throttle<.05)throttleReleased=true
   state.throttle=0;state.braking=false
   if(dwell>0||!throttleReleased||throttle<.05||brake>0)return state
   state.phase='ready';state.station=null
  }
  let upcoming=nextOptional()
  if(upcoming&&(upcoming.distance-state.distance)*state.direction<=IGNORE_CLEARANCE){decisions.set(upcoming.code,'skip');upcoming=nextOptional()}
  // Before the 2 km displayed approach, regulate speed early enough to
  // preserve the player's ability to select Stop, without an abrupt brake.
  // An unanswered popup expires 20 game metres before the platform.
  const limitTarget=planned??upcoming??target

  // End-buffer supervision is not autopilot: it only caps speed enough
  // to guarantee a stop within the finite game track, even with held power.
  const remaining=Math.abs(limitTarget.distance-state.distance)
  const old=state.physicalSpeed,accel=brake>0?-SERVICE_BRAKE*brake:throttle>0?ACCEL*throttle:-COAST
  const proposed=clamp(old+accel*dt,0,PRIVATE_MAX_SPEED)
  // Discrete braking envelope reserves this frame's trapezoid travel
  // and the next frame's full braking distance. This avoids a final
  // one-frame speed snap when the platform is just under the cab.
  const step=SERVICE_BRAKE*dt,disc=step*step-4*(step*old-2*SERVICE_BRAKE*Math.max(0,remaining)/PRIVATE_RUN_SCALE)
  const allowed=Math.max(0,(-step+Math.sqrt(Math.max(0,disc)))/2)
  const next=Math.min(proposed,Math.max(allowed,old-SERVICE_BRAKE*dt)),travel=(old+next)*.5*dt*PRIVATE_RUN_SCALE
  if(next<proposed-.0001){state.braking=true;state.throttle=0}
  state.physicalSpeed=next;state.speed=next*PRIVATE_RUN_SCALE
  if((planned||limitTarget===target)&&remaining<=travel+.025){state.distance=limitTarget.distance;state.physicalSpeed=state.speed=0;state.phase=planned?'stationStop':'arrived';state.station=limitTarget.code;state.stationStops++;state.arrivalSerial++;state.throttle=0;if(planned){dwell=2.5;throttleReleased=false;planned=null}}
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
  legFrom=state.distance;target=next;decisions=new Map();planned=null;dwell=0;state.direction=direction;state.phase='ready';state.throttle=0;state.braking=false;return true
 }
 const canContinue=()=>state.phase==='arrived'&&state.speed===0&&atTerminal(state)==='BBS'
 const continueJourney=()=>canContinue()&&depart(state.direction)
 const canDisembark=()=>state.speed===0&&state.physicalSpeed===0&&!!atTerminal(state)
 const canReturnToCity=()=>canDisembark()&&atTerminal(state)==='PURI'
 const nextStation=()=>planned??nextOptional()??stops.find(s=>s.code===target.code)??target
 return {state,update,turnAround,continueJourney,stationPrompt,chooseStation,canContinue,canDisembark,canReturnToCity,nextStation,get displayLeg(){return railDisplayLeg(legFrom,target.distance,state.distance)},get legDistance(){return Math.abs(state.distance-legFrom)},get legLength(){return Math.abs(target.distance-legFrom)},get destination(){return target.code},get atTerminal(){return atTerminal(state)}}
}
