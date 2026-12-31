import {bbsPaidPlatformPath,bbsExitGatePath,bbsEntryGatePath,bbsTicketGuidePath,stationStreetPath,stationPublicDetour,guideInfo} from './bbsStationJourneyGuide.js'
import {createBbsRailLifts,bbsRailLiftSurface} from './bbsRailLifts.js'
import {bbsStationExteriorBlocks} from './bbsStationExterior.js'
import {INTERCITY_BRIDGE as BRIDGE,INTERCITY_PLATFORMS,INTERCITY_PLATFORM_HEIGHT,INTERCITY_YARD,intercityYardSurface,platformAt,intercityTicketNearby,intercityWaitingSeats} from './intercityStationLayout.js'
import {createRailAccess,buyRailAccess,railGateNearby,requestRailGate,stepRailAccess,railAccessWalkable,completeRailCrossing,RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import {bbsTerminalWorld,bbsStationRoadContains,BBS_ACCESS_Y} from './bbsStationRoad.js'
import {stationSeatRoot,stationSeatAvailable} from '../stationSeatPose.js'
import {createRailBoarding,stepRailBoarding,railDoorPassage,railDoorCrossed,railDoorNear,nearRailConsist,railPlatformGuide} from './intercityBoarding.js'
import {findGroundRoute} from '../groundPath.js'

const RADIUS=.24
// The raised bridge deck and the low platform are separate physical levels.
// Allow the public ground-level passage under its high slab, beside the stair
// flights, without weakening the guardrails for anyone standing upstairs.
export function privateTerminalSurface(x,z,y,r=RADIUS,code='BBS'){if(code==='BBS'){const lift=bbsRailLiftSurface(x,z,y,r);if(lift!==undefined)return lift;if(bbsStationExteriorBlocks(x,z,r))return null}return intercityYardSurface(x,z,y,r)}
export function createPrivateTerminalVisit({x,z,heading=0,rotation=0,externalSurface=null,externalBlocked=null,vehicleBlocked=null,code='BBS',boardingDoor=null,worldPoint=bbsTerminalWorld,accessSurface=(x,z,r)=>bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null}){
 const access=createRailAccess();access.ticket={type:'private',destination:code};access.paid=true
 const boarding={x,z,y:INTERCITY_PLATFORM_HEIGHT},doorState=createRailBoarding()
 if(boardingDoor)Object.assign(doorState,{door:boardingDoor,amount:1,target:1})
 const lifts=code==='BBS'?createBbsRailLifts():null
 const foot={code,...boarding,heading};let guide=[],guideLabel=null,boardRequested=false,seated=null,stallTime=0,replanCooldown=0
 const support=(x,z,y=foot.y)=>{
  const lift=lifts?.surface(x,z,y,RADIUS);if(lift!==undefined)return access.paid?lift:null
  if(code==='BBS'&&bbsStationExteriorBlocks(x,z,RADIUS))return null
  const mapped=worldPoint(x,z);if(!access.paid&&(vehicleBlocked?.(mapped.x,mapped.z,RADIUS)||code==='BBS'&&externalBlocked?.(mapped.x,mapped.z,RADIUS,y)))return null
  if(boardingDoor&&Math.abs(y-INTERCITY_PLATFORM_HEIGHT)<.245&&railDoorPassage(doorState,x,z,RADIUS,railAuthorized(),true))return INTERCITY_PLATFORM_HEIGHT
  const h=privateTerminalSurface(x,z,y,RADIUS,code);if(h!==null)return railAccessWalkable(access,x,z,RADIUS)?h:null
  // Fare validation applies to the station footprint, not an infinite
  // half-plane behind its gate. The connected road curves around the rail
  // reservation and must remain accessible after the exit scan.
  if(access.paid||Math.abs(x)<=INTERCITY_YARD.halfLength+RADIUS&&z>=INTERCITY_YARD.back-RADIUS&&z<=INTERCITY_YARD.front+RADIUS)return null
  const p=worldPoint(x,z);if(externalBlocked?.(p.x,p.z,RADIUS,y))return null;const accessY=accessSurface(p.x,p.z,RADIUS),next=accessY!==null&&accessY!==undefined&&Math.abs(accessY-y)<=.245?accessY:externalSurface?.(p.x,p.z,RADIUS,y)??null
  return next!==null&&Math.abs(next-y)<=.245?next:null
 }
 const railAuthorized=()=>access.paid&&(code!=='BBS'||access.ticket?.type==='private')
 const startGuide=(path,label)=>{if(!path.length)return false;guide=path;guideLabel=label;stallTime=0;replanCooldown=0;return true}
 const move=(x,z)=>{const y=support(x,z);if(y===null)return false;foot.x=x;foot.z=z;foot.y=y;completeRailCrossing(access,x,z);return true}
 function guideToExit(){
  if(seated||!access.paid)return false
  if(code==='BBS')return startGuide(bbsExitGatePath(foot,support),'Station exit scanner')
  const platform=INTERCITY_PLATFORMS.reduce((a,b)=>Math.abs(a.z-foot.z)<Math.abs(b.z-foot.z)?a:b)
  const first=INTERCITY_PLATFORMS[0],finish=[0,RAIL_GATE_INNER_Z],target=[30.7,platform.z]
  let path=[]
  if(foot.y>=BRIDGE.height-.22){path=[[BRIDGE.x,foot.z],[BRIDGE.x,first.z],[30.7,first.z]]}
  else if(foot.y>INTERCITY_PLATFORM_HEIGHT+.23){path=[[BRIDGE.x,platform.z],[BRIDGE.x,first.z],[30.7,first.z]]}
  else if(platform.number!==1){
   path=findGroundRoute([foot.x,foot.z],target,(x,z)=>support(x,z,INTERCITY_PLATFORM_HEIGHT)!==null,.65)
   if(!path.length)return false
   path.push([BRIDGE.x,platform.z],[BRIDGE.x,first.z],[30.7,first.z])
  }else{
   path=findGroundRoute([foot.x,foot.z],finish,(x,z)=>support(x,z,foot.y)!==null,.65)
   if(!path.length)return false;guide=path;return true
  }
  path.push([30.7,first.z+2.55],[0,first.z+2.55],finish);guide=path;return true
 }
 function guideToCity(){if(seated||access.paid)return false;if(code==='BBS')return startGuide(stationStreetPath(foot,[0,29],support),'Metro entrance');const target=[0,29];const path=findGroundRoute([foot.x,foot.z],target,(x,z)=>support(x,z,BBS_ACCESS_Y)!==null,.65);if(!path.length)return false;guide=path;return true}
 const nearPublicRail=()=>Math.abs(foot.x)<60&&foot.z>=-31&&foot.z<55
 function guideToTickets(){if(code!=='BBS'||seated||access.paid||!nearPublicRail())return false;return startGuide(bbsTicketGuidePath(foot,support),'Railway ticket counter')}
 function guideToGate(){if(code!=='BBS'||seated||access.paid||!access.ticket||!nearPublicRail())return false;return startGuide(bbsEntryGatePath(foot,support),'Railway ticket scanner')}
 function guideToPublic(target,label){if(code!=='BBS'||seated||access.paid)return false;return startGuide(stationStreetPath(foot,target,support),label)}
 function scan(){if(seated||!requestRailGate(access,foot.x,foot.z))return false;guide=[];return true}
 function guideThroughGate(){if(access.phase!=='open')return false;guide=[[access.lane,access.mode==='exit'?RAIL_GATE_OUTER_Z:RAIL_GATE_INNER_Z]];guideLabel='Walk through open gate';return true}
 function update(dt,{forward=0,side=0,orbit=0,pace=2.7}={}){
  if(seated)return foot
  dt=Math.min(.1,Math.max(0,dt||0));if(lifts?.step(dt,foot)){guide=[];return foot}if(boardingDoor)stepRailBoarding(doorState,dt,{doors:[boardingDoor],point:foot,authorized:railAuthorized(),stopped:true});const opened=stepRailAccess(access,dt);if(opened)guideThroughGate()
  const n=Math.max(1,Math.hypot(forward,side)),manual=Math.abs(forward)+Math.abs(side)>.04
  let dx=(Math.sin(orbit)*forward+Math.cos(orbit)*side)*pace*dt/n,dz=(Math.cos(orbit)*forward-Math.sin(orbit)*side)*pace*dt/n
  if(manual){guide=[];stallTime=0;replanCooldown=0}
  else if(guide.length){while(guide.length&&Math.hypot(guide[0][0]-foot.x,guide[0][1]-foot.z)<.10)guide.shift();if(guide.length){const [x,z]=guide[0],d=Math.hypot(x-foot.x,z-foot.z),s=Math.min(d,7.5*dt);dx=(x-foot.x)*s/d;dz=(z-foot.z)*s/d}}
  const fromX=foot.x,fromZ=foot.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07))
  for(let i=0;i<steps;i++){const x=foot.x+dx/steps,z=foot.z+dz/steps;if(!move(x,z)&&!move(x,foot.z))move(foot.x,z)}
  const movedX=foot.x-fromX,movedZ=foot.z-fromZ,moved=Math.hypot(movedX,movedZ);if(moved>.0001)foot.heading=rotation+Math.atan2(movedX,movedZ)
  if(code==='BBS'&&!manual&&!access.paid&&access.phase==='closed'&&guide.length&&guideLabel!=='Walk through open gate'){
   replanCooldown=Math.max(0,replanCooldown-dt);stallTime=moved>.001?0:stallTime+dt
   if(stallTime>=.45&&replanCooldown===0){const revised=stationPublicDetour(foot,guide,support);if(revised.length)guide=revised;replanCooldown=1.2;stallTime=0}
  }else stallTime=0
  return foot
 }
 function nearSeat(){
  if(seated)return seated
  let best=null,distance=1.0
  for(const q of intercityWaitingSeats()){
   const d=Math.hypot(foot.x-q.approach[0],foot.z-q.approach[1]);if(d<distance&&stationSeatAvailable(q,foot,(x,z)=>support(x,z,q.floorY)!==null)){best=q;distance=d}
  }
  return best
 }
 function toggleSeat(){
  if(seated){const q=seated;seated=null;foot.x=q.approach[0];foot.z=q.approach[1];foot.y=q.floorY;foot.heading=rotation+q.heading;guide=[];return true}
  const q=nearSeat();if(!q)return false;seated=q;const p=stationSeatRoot(q);foot.x=p.x;foot.y=p.y;foot.z=p.z;foot.heading=rotation+q.heading;guide=[];return true
 }
 function nearTicket(){return !seated&&!access.paid&&intercityTicketNearby(foot.x,foot.z,foot.y,true,foot.code)}
 function buyTerminalTicket(type){if(!nearTicket()||!['platform','private'].includes(type)||type==='private'&&code!=='BBS'||!buyRailAccess(access,type))return false;if(code==='BBS')guideToGate();return true}
 const buyPlatformTicket=()=>buyTerminalTicket('platform')
 const nearEngine=()=>!seated&&(boardingDoor?railAuthorized()&&railDoorNear(boardingDoor,foot):railAuthorized()&&Math.abs(foot.y-boarding.y)<.2&&Math.hypot(foot.x-boarding.x,foot.z-boarding.z)<2.7)
 function guideToTrain(){
  if(seated||!railAuthorized())return false
  const target=boardingDoor?.approach??boarding
  if(code==='BBS')return startGuide(bbsPaidPlatformPath(foot,[target.x,target.z],support),'Private driver cab')
  // Paid platform visitors can return to the actual engine at BBS as well
  // as Nandankanan, even after walking around the train's full length.
  const path=findGroundRoute([foot.x,foot.z],[target.x,target.z],(x,z)=>support(x,z,INTERCITY_PLATFORM_HEIGHT)!==null,.35)
  if(path.length){guide=path;return true}
  if(!boardingDoor)return false
  const platform=platformAt(target.x,target.z)
  if(!platform)return false
  const waypoints=railPlatformGuide(foot,boardingDoor,platform.number)
  guide=waypoints.map(p=>[p.x,p.z]);return guide.length>0
 }
 function requestBoard(){
  if(!boardingDoor||!nearEngine()||doorState.amount<.999)return false
  boardRequested=true
  if(railDoorCrossed(doorState,foot,railAuthorized(),true))return true
  // First align the narrow engine aperture, then cross the actual threshold.
  guide=[[boardingDoor.approach.x,boardingDoor.approach.z],[boardingDoor.inside.x,boardingDoor.inside.z]];guideLabel='Board driver cab'
  return true
 }
 return {foot,access,lifts,railLiftAction(){if(seated||!access.paid)return false;const ok=lifts?.action(foot);if(ok)guide=[];return !!ok},get seated(){return !!seated},toggleSeat,buyPlatformTicket,buyTerminalTicket,guideToGate,guideToTickets,guideToPublic,guideStatus:()=>guideInfo(foot,guide,guideLabel,support),doorState,nearEngine,requestBoard,boarded:()=>boardRequested&&railDoorCrossed(doorState,foot,railAuthorized(),true),guideToTrain,guideWaypoints(points){if(seated||access.paid||!points.length)return false;const first=points.reduce((best,p,i)=>Math.hypot(p.x-foot.x,p.z-foot.z)<Math.hypot(points[best].x-foot.x,points[best].z-foot.z)?i:best,0);guide=points.slice(first).map(p=>[p.x,p.z]);return true},relocate(x,z,y,heading){if(seated||access.paid||support(x,z,y)===null)return false;foot.x=x;foot.z=z;foot.y=y;foot.heading=heading;guide=[];return true},update,guideToExit,guideToCity,scan,guideThroughGate,canWalk:(x,z,y=foot.y)=>support(x,z,y)!==null,canBoard:()=>nearEngine()&&(!boardingDoor||doorState.amount>=.999),stopGuide:()=>{guide=[]},status:()=>({railLift:access.paid&&!seated?lifts?.status(foot)??null:null,stationGuide:code==='BBS'?guideInfo(foot,guide,guideLabel,support):null,railReturnAuthorized:railAuthorized(),intercityWaitingSeat:!!nearSeat(),intercityNearTicket:nearTicket(),intercityTerminalTicket:access.ticket?.type??null,intercityTerminalGateNearby:railGateNearby(access,foot.x,foot.z),intercityTerminalGateMoving:access.phase==='opening'||access.phase==='closing',intercityTerminalGateOpen:access.phase==='open',intercityTerminalGatePaid:access.paid,privateRailGuiding:guide.length>0,privateRailNearConsist:boardingDoor?railAuthorized()&&nearRailConsist([boardingDoor],foot):false,privateRailNearEngine:nearEngine(),privateRailDoorOpening:!!boardingDoor&&!!doorState.door&&doorState.amount<.999,privateRailNearCity:foot.z>=15,intercityTerminalCanLeave:!access.paid&&foot.z>=RAIL_GATE_OUTER_Z-.25})}
}
