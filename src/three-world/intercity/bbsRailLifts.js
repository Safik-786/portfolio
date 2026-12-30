// Four real two-stop elevators, independent of the public city metro lift.
// Shaft bounds also define movement support and physical wall/door exclusion.
import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS} from './intercityStationLayout.js'
export const BBS_RAIL_LIFT=Object.freeze({west:B.x+B.halfWidth,east:50.35,halfZ:1.30,ground:.92,low:.928,high:B.height,doorHalf:.91})
export const BBS_RAIL_LIFTS=Object.freeze(INTERCITY_PLATFORMS.map(p=>Object.freeze({platform:p.number,z:p.z})))
const L=BBS_RAIL_LIFT,center=(L.west+L.east)/2
const height=level=>level===1?L.high:L.low
const doorSide=level=>level===1?L.west:L.east
const atLevel=(y,level)=>Math.abs(y-height(level))<.06
const inCabin=(p,l,r=.24)=>p.x>=L.west+r+.18&&p.x<=L.east-r-.18&&Math.abs(p.z-l.z)<=L.halfZ-r-.12
function nearDoor(p,l,level){
 const x=doorSide(level),d=level===1?x-p.x:p.x-x
 return atLevel(p.y,level)&&d>=-.10&&d<=1.70&&Math.abs(p.z-l.z)<=1.05
}
export function createBbsRailLifts(){
 const states=BBS_RAIL_LIFTS.map(l=>({...l,y:L.low,level:0,target:0,door:0,phase:'closed',rider:false}))
 function status(p){
  if(!p)return null
  for(const l of states){
   if(l.rider&&inCabin(p,l))return {platform:l.platform,action:null,label:'Lift to '+(l.target?'footbridge':'platform'),moving:true}
   if(inCabin(p,l)&&atLevel(p.y,l.level)&&l.phase==='open')return {platform:l.platform,action:'travel',label:l.level?'Down to platform':'Up to footbridge'}
   const level=nearDoor(p,l,0)?0:nearDoor(p,l,1)?1:null
   if(level===null)continue
   if(l.phase==='open'&&l.level===level)return {platform:l.platform,action:null,label:'Walk into lift',moving:false}
   if(l.phase==='closed'||l.phase==='open')return {platform:l.platform,action:'call',label:'Call platform '+l.platform+' lift'}
   return {platform:l.platform,action:null,label:l.phase==='moving'?'Lift arriving':'Lift doors moving',moving:true}
  }
  return null
 }
 function action(p){
  const s=status(p);if(!s?.action)return false
  const l=states[s.platform-1]
  if(s.action==='travel'){
   // Only the fully boarded avatar can start a trip. All horizontal motion
   // is suspended while the moving deck physically carries its occupant.
   l.target=1-l.level;l.rider=true;l.phase='closing';return true
  }
  l.target=nearDoor(p,l,1)?1:0
  l.rider=false
  if(l.phase==='open'&&l.level!==l.target)l.phase='closing'
  else if(l.level===l.target)l.phase='opening'
  else l.phase='moving'
  return true
 }
 function step(dt,p){
  dt=Math.max(0,Math.min(.1,dt||0))
  let carried=false
  for(const l of states){
   const wasRider=l.rider
   if(l.phase==='closing'){
    l.door=Math.max(0,l.door-dt*1.7)
    if(l.door===0)l.phase=l.target===l.level?'opening':'moving'
   }else if(l.phase==='moving'){
    const delta=height(l.target)-l.y;l.y+=Math.sign(delta)*Math.min(Math.abs(delta),dt*1.28)
    if(Math.abs(height(l.target)-l.y)<1e-7){l.y=height(l.target);l.level=l.target;l.phase='opening'}
   }else if(l.phase==='opening'){
    l.door=Math.min(1,l.door+dt*1.7)
    if(l.door===1){l.phase='open';l.rider=false}
   }
   if(wasRider){p.y=l.y;carried=true}
  }
  return carried
 }
 return {states,status,action,step,surface:(x,z,y,r=.24)=>bbsRailLiftSurface(x,z,y,r,states)}
}
// undefined means no shaft reservation. null means a real solid barrier, not
// a reason to fall back to another (possibly lower) platform support.
export function bbsRailLiftSurface(x,z,y,r=.24,states=null){
 const l=BBS_RAIL_LIFTS.find(l=>Math.abs(z-l.z)<L.halfZ+r&&x>L.west-r-.045&&x<L.east+r+.045)
 if(!l)return undefined
 const s=states?.[l.platform-1]
 const open=s&&s.phase==='open'&&s.door>=.999&&Math.abs(y-s.y)<.245
 if(Math.abs(z-l.z)>L.halfZ-r-.12)return null
 const innerWest=L.west+r+(open&&s.level===0 ? .17 : 0),innerEast=L.east-r-(open&&s.level===1 ? .17 : 0)
 const inner=x>=innerWest&&x<=innerEast
 if(inner)return open?s.y:null
 // Lower landing opens east; upper landing opens west. The opposite
 // side and both sides during movement remain solid.
 const side=x<innerWest?1:0
 if(open&&s.level===side&&Math.abs(z-l.z)<=L.doorHalf-r)return s.y
 return null
}
