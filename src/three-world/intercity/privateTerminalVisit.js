import {INTERCITY_BRIDGE as BRIDGE,INTERCITY_PLATFORMS,INTERCITY_PLATFORM_HEIGHT,INTERCITY_YARD,intercityYardSurface,platformAt,intercityTicketNearby,intercityWaitingSeats} from './intercityStationLayout.js'
import {createRailAccess,buyRailAccess,railGateNearby,requestRailGate,stepRailAccess,railAccessWalkable,completeRailCrossing,RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import {bbsTerminalWorld,bbsStationRoadContains,BBS_ACCESS_Y} from './bbsStationRoad.js'
import {stationSeatRoot,stationSeatAvailable} from '../stationSeatPose.js'
import {findGroundRoute} from '../groundPath.js'

const RADIUS=.24
// The raised bridge deck and the low platform are separate physical levels.
// Allow the public ground-level passage under its high slab, beside the stair
// flights, without weakening the guardrails for anyone standing upstairs.
export function privateTerminalSurface(x,z,y,r=RADIUS){return intercityYardSurface(x,z,y,r)}
export function createPrivateTerminalVisit({x,z,heading=0,rotation=0,externalSurface=null,externalBlocked=null,vehicleBlocked=null,code='BBS',worldPoint=bbsTerminalWorld,accessSurface=(x,z,r)=>bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null}){
 const access=createRailAccess();access.ticket={type:'private',destination:code};access.paid=true
 const boarding={x,z,y:INTERCITY_PLATFORM_HEIGHT}
 const foot={code,...boarding,heading};let guide=[],seated=null
 const support=(x,z,y=foot.y)=>{
  const mapped=worldPoint(x,z);if(!access.paid&&vehicleBlocked?.(mapped.x,mapped.z,RADIUS))return null
  const h=privateTerminalSurface(x,z,y,RADIUS);if(h!==null)return railAccessWalkable(access,x,z,RADIUS)?h:null
  // Fare validation applies to the station footprint, not an infinite
  // half-plane behind its gate. The connected road curves around the rail
  // reservation and must remain accessible after the exit scan.
  if(access.paid||Math.abs(x)<=INTERCITY_YARD.halfLength+RADIUS&&z>=INTERCITY_YARD.back-RADIUS&&z<=INTERCITY_YARD.front+RADIUS)return null
  const p=worldPoint(x,z);if(externalBlocked?.(p.x,p.z,RADIUS,y))return null;const accessY=accessSurface(p.x,p.z,RADIUS),next=accessY!==null&&accessY!==undefined&&Math.abs(accessY-y)<=.245?accessY:externalSurface?.(p.x,p.z,RADIUS,y)??null
  return next!==null&&Math.abs(next-y)<=.245?next:null
 }
 const move=(x,z)=>{const y=support(x,z);if(y===null)return false;foot.x=x;foot.z=z;foot.y=y;completeRailCrossing(access,x,z);return true}
 function guideToExit(){
  if(seated||!access.paid)return false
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
 function guideToCity(){if(seated||access.paid)return false;const target=[0,29];const path=findGroundRoute([foot.x,foot.z],target,(x,z)=>support(x,z,BBS_ACCESS_Y)!==null,.65);if(!path.length)return false;guide=path;return true}
 function scan(){if(seated||!requestRailGate(access,foot.x,foot.z))return false;guide=[];return true}
 function guideThroughGate(){if(access.phase!=='open')return false;guide=[[access.lane,access.mode==='exit'?RAIL_GATE_OUTER_Z:RAIL_GATE_INNER_Z]];return true}
 function update(dt,{forward=0,side=0,orbit=0,pace=2.7}={}){
  if(seated)return foot
  dt=Math.min(.1,Math.max(0,dt||0));const opened=stepRailAccess(access,dt);if(opened)guideThroughGate()
  const n=Math.max(1,Math.hypot(forward,side)),manual=Math.abs(forward)+Math.abs(side)>.04
  let dx=(Math.sin(orbit)*forward+Math.cos(orbit)*side)*pace*dt/n,dz=(Math.cos(orbit)*forward-Math.sin(orbit)*side)*pace*dt/n
  if(manual)guide=[]
  else if(guide.length){while(guide.length&&Math.hypot(guide[0][0]-foot.x,guide[0][1]-foot.z)<.10)guide.shift();if(guide.length){const [x,z]=guide[0],d=Math.hypot(x-foot.x,z-foot.z),s=Math.min(d,7.5*dt);dx=(x-foot.x)*s/d;dz=(z-foot.z)*s/d}}
  const fromX=foot.x,fromZ=foot.z,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07))
  for(let i=0;i<steps;i++){const x=foot.x+dx/steps,z=foot.z+dz/steps;if(!move(x,z)&&!move(x,foot.z))move(foot.x,z)}
  const movedX=foot.x-fromX,movedZ=foot.z-fromZ;if(Math.hypot(movedX,movedZ)>.0001)foot.heading=rotation+Math.atan2(movedX,movedZ)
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
 function nearTicket(){return !seated&&!access.paid&&intercityTicketNearby(foot.x,foot.z,foot.y,true)}
 function buyPlatformTicket(){return nearTicket()&&buyRailAccess(access,'platform')}
 return {foot,access,get seated(){return !!seated},toggleSeat,buyPlatformTicket,guideToTrain(){if(seated||code!=='NAND'||!access.paid)return false;const path=findGroundRoute([foot.x,foot.z],[boarding.x,boarding.z],(x,z)=>support(x,z,INTERCITY_PLATFORM_HEIGHT)!==null,.35);if(!path.length)return false;guide=path;return true},guideWaypoints(points){if(seated||access.paid||!points.length)return false;const first=points.reduce((best,p,i)=>Math.hypot(p.x-foot.x,p.z-foot.z)<Math.hypot(points[best].x-foot.x,points[best].z-foot.z)?i:best,0);guide=points.slice(first).map(p=>[p.x,p.z]);return true},relocate(x,z,y,heading){if(seated||access.paid||support(x,z,y)===null)return false;foot.x=x;foot.z=z;foot.y=y;foot.heading=heading;guide=[];return true},update,guideToExit,guideToCity,scan,guideThroughGate,canWalk:(x,z,y=foot.y)=>support(x,z,y)!==null,canBoard:()=>!seated&&access.paid&&Math.abs(foot.y-boarding.y)<.2&&Math.hypot(foot.x-boarding.x,foot.z-boarding.z)<2.7,stopGuide:()=>{guide=[]},status:()=>({intercityWaitingSeat:!!nearSeat(),intercityNearTicket:nearTicket(),intercityTerminalTicket:access.ticket?.type??null,intercityTerminalGateNearby:railGateNearby(access,foot.x,foot.z),intercityTerminalGateMoving:access.phase==='opening'||access.phase==='closing',intercityTerminalGateOpen:access.phase==='open',intercityTerminalGatePaid:access.paid,privateRailGuiding:guide.length>0,privateRailNearCity:foot.z>=15,intercityTerminalCanLeave:!access.paid&&foot.z>=RAIL_GATE_OUTER_Z-.25})}
}
