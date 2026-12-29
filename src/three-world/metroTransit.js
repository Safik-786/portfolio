import {METRO_STATIONS,METRO_LENGTH,metroPoint,metroDistanceAhead,wrapMetroDistance,metroStreetPoint,metroSpeedLimit,METRO_PRIVATE_MAX_SPEED} from './metroLayout.js'

// Metro driving is expressed in physical metres/seconds, not animation
// frames. Protection remains active in both passenger and manual modes.
export const METRO_MAX_SPEED=25
export const METRO_ACCELERATION=1.0
export const METRO_SERVICE_BRAKE=1.35
// Passenger comfort: changes in traction/braking are limited in m/s³.
export const METRO_JERK=1.05
export const METRO_DOOR_TIME=1.2
export const METRO_DWELL=5
export const METRO_DRIVER_DWELL=10
export const PRIVATE_DRIVER_DWELL=.7
export const PRIVATE_DRIVER_DOOR_TIME=.38
const PRIVATE_ACCEL=3.2,PRIVATE_BRAKE=4.2,PRIVATE_JERK=7.0
export const PRIVATE_SKIP_RANGE=350
const METRO_DEPARTURE_ASSIST_SPEED=3
export const METRO_LIFT_SPEED=5.2
const STOP_SPEED=.025,STOP_DISTANCE=.035,TRAIN_STOP_DISTANCE=.006
export const METRO_FINAL_ALIGN_RANGE=.50
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const validStation=i=>Number.isInteger(i)&&i>=0&&i<METRO_STATIONS.length
const nextStation=i=>(i+1)%METRO_STATIONS.length
const stable=s=>validStation(s.station)&&s.speed<=STOP_SPEED
const opened=s=>stable(s)&&s.phase==='dwelling'&&s.doors>=1-1e-6
const fromPlatform=level=>level==='platform'
const validLevel=level=>level==='platform'||level==='street'
const liftY=(lift,floor)=>floor==='platform'?lift.platformY:lift.streetY
function makeLift(station,terrainHeight){
 const p=metroStreetPoint(station),streetY=terrainHeight(p.x,p.z,station)
 return {station:station.index,streetY:Number.isFinite(streetY)?streetY:0,platformY:station.y,
  floor:'street',target:'street',requested:null,y:Number.isFinite(streetY)?streetY:0,velocity:0,doors:1,phase:'open',occupied:false}
}
export function makeMetroTransit(terrainHeight=()=>0){
 return {distance:0,speed:0,acceleration:0,doors:1,doorSide:METRO_STATIONS[0].side,station:0,target:1,phase:'dwelling',role:'none',
  dwell:0,departureAssist:false,alignment:null,quickDriver:false,destination:null,requested:null,ticket:null,gate:null,service:false,tripCount:0,stationStops:0,
  lifts:METRO_STATIONS.map(s=>makeLift(s,terrainHeight)),activeLift:null,elapsed:0}
}
export function metroCanBoard(s,index){return validStation(index)&&s.role==='none'&&s.activeLift===null&&opened(s)&&s.station===index&&s.gate===index&&s.ticket?.station===index}
export function metroCanDrive(s,index){return index===0&&s.role==='none'&&s.activeLift===null&&opened(s)&&s.station===0}
export function metroCanLeave(s,index=s.station){return s.role!=='none'&&opened(s)&&index===s.station}
export function requestMetroTrain(s,index){
 if(!validStation(index)||s.role!=='none'||s.activeLift!==null)return false
 s.requested=index;s.service=true
 // A visitor who called the service while it is parked at the tower can
 // wait at that very station. A call elsewhere dispatches the real train
 // through every intervening stop rather than teleporting it.
 if(opened(s)&&s.station!==index)s.dwell=Math.min(s.dwell,1.4)
 return true
}
export function buyMetroTicket(s,index,destination=null){
 if(!validStation(index)||s.role!=='none'||s.activeLift!==null||destination!==null&&(!validStation(destination)||index===destination))return false
 s.ticket={station:index,destination};s.gate=null;return true
}
export function useMetroGate(s,index){
 if(!validStation(index)||s.role!=='none'||s.activeLift!==null||s.ticket?.station!==index)return false
 s.gate=index;return true
}
export function setMetroDestination(s,index){
 if(!validStation(index)||s.role!=='passenger'||index===s.station&&opened(s))return false
 s.destination=index;s.service=true
 return true
}
export function boardMetro(s,index,options={}){
 const {driver=false,destination=null,quickDriver=false}=options
 if(driver?!metroCanDrive(s,index):!metroCanBoard(s,index))return false
 if(!driver&&destination!==null&&(!validStation(destination)||destination===index))return false
 if(!driver&&s.ticket?.destination!=null&&destination!==null&&destination!==s.ticket.destination)return false
 s.role=driver?'driver':'passenger';s.quickDriver=driver&&quickDriver;s.service=true;s.requested=null
 s.destination=driver?null:(s.ticket?.destination??destination??nextStation(index))
 s.ticket=null;s.gate=null
 s.dwell=driver?0:1.6;s.departureAssist=false
 if(s.quickDriver)s.phase='closing' // cockpit entry closes doors; throttle remains manual
 return true
}
export function leaveMetro(s,index=s.station){
 if(!metroCanLeave(s,index))return false
 const driver=s.role==='driver';s.role='none';s.quickDriver=false;s.destination=null;s.requested=null;s.departureAssist=false
 // Once a rider leaves, the train returns to continuous automatic service
 // and can be called or boarded by another visitor.
 s.dwell=METRO_DWELL;s.service=true
 if(driver&&s.homeStation===0){s.requested=0;s.service=index!==0;s.dwell=0}
 return true
}
export function closeMetroDoors(s,{start=false}={}){
 if(!opened(s)||s.role!=='driver'||s.dwell>1e-6)return false
 s.phase='closing';s.departureAssist=Boolean(start);return true
}
export function openMetroDoors(s){
 if(s.role!=='driver'||!stable(s)||!['ready','stationStop'].includes(s.phase)||s.doors>1e-6)return false
 s.phase='opening';s.departureAssist=false;return true
}
// A lift call and lift boarding are separate. Calling the car does not move
// the visitor, and riders must enter the open stable cabin before travel.
export function callMetroLift(s,index,from){
 if(!validStation(index)||!validLevel(from)||s.role!=='none'||s.activeLift!==null)return false
 const lift=s.lifts[index]
 if(lift.occupied)return false
 if(lift.phase==='open'&&lift.floor===from)return true
 lift.requested=from
 if(lift.phase==='open'){lift.target=from;lift.phase='closing'}
 return true
}
export function metroLiftCanEnter(s,index,floor){
 const lift=s.lifts[index]
 return !!lift&&s.role==='none'&&s.activeLift===null&&lift.phase==='open'&&lift.doors>=1-1e-6&&(!floor||lift.floor===floor)&&!lift.occupied
}
export function enterMetroLift(s,index,floor){
 if(!metroLiftCanEnter(s,index,floor))return false
 const lift=s.lifts[index];lift.occupied=true;lift.requested=null;s.activeLift=index
 return true
}
export function travelMetroLift(s,index,to){
 const lift=s.lifts[index]
 if(!lift||s.activeLift!==index||!lift.occupied||!validLevel(to)||lift.floor===to||lift.phase!=='open'||lift.doors<1-1e-6)return false
 lift.target=to;lift.requested=null;lift.phase='closing';return true
}
export function metroLiftCanLeave(s,index){
 const lift=s.lifts[index]
 return !!lift&&s.activeLift===index&&lift.occupied&&lift.phase==='open'&&lift.doors>=1-1e-6&&Math.abs(lift.y-liftY(lift,lift.floor))<STOP_DISTANCE
}
export function leaveMetroLift(s,index){
 if(!metroLiftCanLeave(s,index))return false
 s.lifts[index].occupied=false;s.activeLift=null;return true
}
function stepLift(lift,dt){
 if(lift.phase==='open'){
  if(!lift.occupied&&lift.requested&&lift.requested!==lift.floor){
   lift.target=lift.requested;lift.phase='closing'
  }else lift.requested=null
 }else if(lift.phase==='closing'){
  lift.doors=Math.max(0,lift.doors-dt/METRO_DOOR_TIME)
  if(lift.doors===0){lift.phase='moving';lift.velocity=0}
 }else if(lift.phase==='moving'){
  const direction=fromPlatform(lift.target)?1:-1,target=liftY(lift,lift.target),remaining=Math.abs(target-lift.y)
  const speed=Math.min(METRO_LIFT_SPEED,Math.sqrt(2*2.6*remaining))
  lift.velocity=Math.min(speed,lift.velocity+dt*2.6)
  const travel=lift.velocity*dt
  if(remaining<=travel+STOP_DISTANCE){
   lift.y=target;lift.floor=lift.target;lift.velocity=0;lift.phase='opening'
  }else lift.y+=direction*travel
 }else if(lift.phase==='opening'){
  lift.doors=Math.min(1,lift.doors+dt/METRO_DOOR_TIME)
  if(lift.doors===1){lift.phase='open';if(lift.requested===lift.floor)lift.requested=null}
 }
}
// Forecast the actual simulation, including closing/reopening doors and
// an in-flight call reversal. The clone never mutates the real lift.
export function metroLiftEta(s,index,floor){
 const lift=s.lifts[index];if(!lift||!validLevel(floor))return null
 const ready=l=>l.phase==='open'&&l.floor===floor&&l.doors>=1-1e-6
 if(ready(lift))return 0
 if(lift.requested!==floor&&lift.target!==floor)return null
 const copy={...lift},step=1/30
 for(let i=1;i<=3600;i++){stepLift(copy,step);if(ready(copy))return Math.ceil(i*step-1e-6)}
 return null
}
function arriveTrain(s){
 const target=METRO_STATIONS[s.target],driver=s.role==='driver'
 s.distance=target.distance;s.speed=0;s.acceleration=0;s.station=s.target;s.target=nextStation(s.station)
 s.phase=driver&&!s.quickDriver?'stationStop':'opening';s.doorSide=target.side;s.dwell=driver?0:METRO_DWELL
 s.departureAssist=false;s.alignment=null;s.stationStops++
 if(s.station===0)s.tripCount++
}
export function canSkipMetroStation(s){
 const remaining=metroDistanceAhead(s.distance,METRO_STATIONS[s.target].distance)
 return s.role==='driver'&&s.quickDriver&&s.phase==='moving'&&s.doors<1e-6&&remaining>8&&remaining<=PRIVATE_SKIP_RANGE
}
export function skipMetroStation(s,expectedTarget){
 if(!canSkipMetroStation(s)||expectedTarget!==s.target)return false
 s.target=nextStation(s.target);s.alignment=null
 return true
}
function trainStep(s,dt,input){
 s.elapsed+=dt
 const quick=s.role==='driver'&&s.quickDriver,doorTime=quick?PRIVATE_DRIVER_DOOR_TIME:METRO_DOOR_TIME,
  accel=quick?PRIVATE_ACCEL:METRO_ACCELERATION,serviceBrake=quick?PRIVATE_BRAKE:METRO_SERVICE_BRAKE,
  jerk=quick?PRIVATE_JERK:METRO_JERK,maxSpeed=quick?METRO_PRIVATE_MAX_SPEED:METRO_MAX_SPEED
 // A driver who brakes within the displayed zero-metre zone should not
 // be stranded a few centimetres short of the screen doors. Gently dock
 // the final half metre, then enable the interlocked door button.
 if(s.phase==='aligning'&&s.alignment){
  const a=s.alignment
  a.elapsed=Math.min(a.duration,a.elapsed+dt)
  const t=a.elapsed/a.duration,ease=t*t*(3-2*t)
  const old=s.speed;s.distance=wrapMetroDistance(a.start+a.distance*ease)
  s.speed=a.distance*6*t*(1-t)/a.duration;s.acceleration=(s.speed-old)/dt
  if(t>=1)arriveTrain(s)
  return
 }
 // Open and close doors only at an exact platform stop.
 if(s.phase==='opening'){
  s.doors=Math.min(1,s.doors+dt/doorTime)
  if(s.doors>=1){s.phase='dwelling';s.dwell=s.role==='driver'?(quick?PRIVATE_DRIVER_DWELL:METRO_DRIVER_DWELL):METRO_DWELL}
  return
 }
 if(s.phase==='dwelling'){
  // A chosen destination or requested platform holds the real stopped train
  // until the passenger exits/boards. Manual driving always requires an
  // explicit door-close control before acceleration.
  if(s.role==='driver'){s.dwell=Math.max(0,s.dwell-dt);return}
  if(s.role==='passenger'&&s.destination===s.station||s.role==='none'&&(!s.service||s.requested===s.station))return
  s.dwell=Math.max(0,s.dwell-dt)
  if(s.dwell===0)s.phase='closing'
  return
 }
 if(s.phase==='closing'){
  if(Number(input.brake??0)>0)s.departureAssist=false
  s.doors=Math.max(0,s.doors-dt/doorTime)
  if(s.doors===0)s.phase='ready'
  return
 }
 // Manual station stops wait for the explicit open-door action.
 if(s.phase==='stationStop'||s.doors>1e-6)return
 const brake=clamp(Number(input.brake??0),0,1)
 const manualThrottle=clamp(Number(input.throttle??input.accelerate??0),0,1)
 const driver=s.role==='driver'
 // Close & start supplies a short, gentle departure assist after closing.
 // Manual throttle or brake takes control immediately; the assist never
 // remains active past low departure speed.
 if(s.departureAssist&&(brake>0||manualThrottle>0||s.speed>=METRO_DEPARTURE_ASSIST_SPEED))s.departureAssist=false
 const throttle=s.departureAssist&&driver ? .7 : manualThrottle
 if(s.phase==='ready'){
  if(driver&&(throttle<=0||brake>0))return
  s.phase='moving';s.station=-1
 }
 if(s.phase!=='moving')return
 const target=METRO_STATIONS[s.target]
 let remaining=metroDistanceAhead(s.distance,target.distance)
 // The last sample can be just below the target due to wrapping.
 if(remaining>METRO_LENGTH-.01)remaining=0
 // Use a conservative stopping envelope with a reaction-distance reserve
 // for ramping traction into braking. A look-ahead curve limit prevents an
 // abrupt clamp at the entrance to a bend. Near the platform, target speed
 // decays continuously to zero rather than snapping to a stop at line speed.
 const oldSpeed=s.speed,lookAhead=Math.max(4,oldSpeed*1.45)
 const comfortBrake=quick?3.0:.95,reserve=comfortBrake*(quick?.55:2.25)
 const stopLimit=Math.max(0,Math.sqrt(reserve*reserve+2*comfortBrake*Math.max(0,remaining))-reserve)
 const safeSpeed=Math.min(maxSpeed-.35,metroSpeedLimit(s.distance,quick),metroSpeedLimit(s.distance+lookAhead,quick),stopLimit,Number.isFinite(input.speedCap)?Math.max(0,input.speedCap):Infinity)
 const traction=driver?(brake>0?-serviceBrake*brake:throttle>0?accel*throttle:-.04):accel
 // Speed-smoothing controller is independent of input, including full
 // manual traction. It brakes comfortably before curves and every station.
 const regulation=clamp((safeSpeed-oldSpeed)*2.15,-serviceBrake,accel)
 let desired=Math.min(traction,regulation)
 if(desired<0)desired=Math.max(desired,-oldSpeed*2.4)
 if(driver&&brake>0&&s.acceleration<0&&oldSpeed<=s.acceleration*s.acceleration/(2*jerk)+.025)desired=0
 if(oldSpeed<STOP_SPEED&&driver&&brake>0)desired=0
 const delta=clamp(desired-s.acceleration,-jerk*dt,jerk*dt)
 s.acceleration=clamp(s.acceleration+delta,-serviceBrake,accel)
 s.speed=clamp(oldSpeed+s.acceleration*dt,0,Math.min(maxSpeed,Number.isFinite(input.hardSpeedCap)?Math.max(0,input.hardSpeedCap):maxSpeed))
 if(s.speed<STOP_SPEED&&driver&&brake>0){s.speed=0;s.acceleration=0}
 const distance=(oldSpeed+s.speed)*.5*dt
 // Clamped swept distance never crosses a platform. Stop only at low
 // speed and within centimetres of the exact aligned doorway position.
 if(remaining<=TRAIN_STOP_DISTANCE+distance&&s.speed<.02){
  arriveTrain(s)
 }else if(driver&&remaining<=(quick?1.8:METRO_FINAL_ALIGN_RANGE)&&s.speed<=(quick?.22:.14)){
  const left=Math.max(0,remaining-distance)
  s.distance=wrapMetroDistance(s.distance+Math.min(distance,remaining))
  if(left<=TRAIN_STOP_DISTANCE)arriveTrain(s)
  else{s.phase='aligning';s.alignment={start:s.distance,distance:left,elapsed:0,duration:quick?Math.max(.22,Math.sqrt(left)*.85):Math.max(.45,Math.sqrt(left)*2.25)};s.departureAssist=false}
 }else{
  s.distance=wrapMetroDistance(s.distance+Math.min(distance,remaining))
 }

}
export function stepMetroTransit(s,dt,input={}){
 // Large background/resume frames are bounded and split, preventing
 // instantaneous movement, skipped stations or opening doors in transit.
 let remaining=clamp(Number.isFinite(dt)?dt:0,0,.25)
 if(input.closeDoors)closeMetroDoors(s,{start:Boolean(input.start)})
 if(input.openDoors)openMetroDoors(s)
 while(remaining>1e-8){const step=Math.min(remaining,1/60);trainStep(s,step,input);for(const lift of s.lifts)stepLift(lift,step);remaining-=step}
 return s
}
export function metroStatus(s){
 const st=validStation(s.station)?METRO_STATIONS[s.station]:null,target=METRO_STATIONS[s.target]
 return {role:s.role,phase:s.phase,station:st,target,destination:s.destination===null?null:METRO_STATIONS[s.destination],speed:s.speed,
  speedKmh:Math.round(s.speed*3.6),speedLimitKmh:Math.round(metroSpeedLimit(s.distance,s.role==='driver'&&s.quickDriver)*3.6),doors:s.doors,doorSide:s.doorSide,
  doorWaitSeconds:s.role==='driver'&&s.phase==='dwelling'?Math.max(0,Math.ceil(s.dwell-1e-6)):0,
  point:metroPoint(s.distance),remaining:metroDistanceAhead(s.distance,target.distance),
  canBoard:!!st&&metroCanBoard(s,st.index),canDrive:!!st&&metroCanDrive(s,st.index),canLeave:metroCanLeave(s),activeLift:s.activeLift===null?null:s.lifts[s.activeLift]}
}

// Forecast using the same train motion and stop/door logic; never pretend
// a distant train is ten seconds away or mutate the actual service.
export function metroTrainEta(s,index){
 if(!validStation(index)||s.role!=='none'||s.requested!==index)return null
 if(opened(s)&&s.station===index)return 0
 const copy={...s},dt=1/15
 for(let i=1;i<=18000;i++){trainStep(copy,dt,{});if(opened(copy)&&copy.station===index)return Math.ceil(i*dt)}
 return null
}
