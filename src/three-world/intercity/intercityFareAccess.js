// Fictional station access only. A ticket opens one chosen gate; the
// protected platform area is never reachable from an unscanned side path.
export const RAIL_GATE_Z=-33.35
export const RAIL_GATE_LANES=Object.freeze([-6.25,0,6.25])
export const RAIL_GATE_HALF=1.46
export const RAIL_GATE_INNER_Z=-36.2
export const RAIL_GATE_OUTER_Z=-30.9
export const RAIL_TICKET_TYPES=Object.freeze(['blue','vande','private','platform'])
export const createRailAccess=()=>({ticket:null,paid:false,lane:0,mode:null,amount:0,phase:'closed'})
export function railTicketPlatform(type){return type==='blue'?1:type==='vande'?2:type==='private'?3:null}
export function buyRailAccess(state,type){
 if(!RAIL_TICKET_TYPES.includes(type)||state.paid||state.phase!=='closed')return false
 state.ticket={type,destination:type==='platform'?null:'BBS'};return true
}
export function nearestRailGate(x){return RAIL_GATE_LANES.reduce((a,b)=>Math.abs(b-x)<Math.abs(a-x)?b:a)}
export function railGateApproach(state,x=0){return {x:nearestRailGate(x),z:state.paid?RAIL_GATE_INNER_Z:RAIL_GATE_OUTER_Z}}
export function railGateNearby(state,x,z){const a=railGateApproach(state,x);return Math.abs(a.x-x)<1.65&&Math.abs(a.z-z)<1.15}
export function requestRailGate(state,x,z){
 if(state.phase!=='closed'||!railGateNearby(state,x,z)||(!state.paid&&!state.ticket))return false
 state.lane=nearestRailGate(x);state.mode=state.paid?'exit':'entry';state.phase='opening';return true
}
export function stepRailAccess(state,dt){
 if(state.phase==='opening'){state.amount=Math.min(1,state.amount+Math.max(0,dt)*2.1);if(state.amount===1){state.phase='open';return true}}
 if(state.phase==='closing'){state.amount=Math.max(0,state.amount-Math.max(0,dt)*2.1);if(state.amount===0){state.phase='closed';state.mode=null}}
 return false
}
export function railAccessWalkable(state,x,z,r=.25){
 const lane=state.phase==='open'&&Math.abs(x-state.lane)<=RAIL_GATE_HALF-r
 // Solid scanner housings and perimeter rails at the whole gate line.
 if(Math.abs(z-RAIL_GATE_Z)<=.36+r)return Boolean(lane)
 if(z<RAIL_GATE_Z){
  if(state.paid)return true
  // Limited passage to the far side of the selected gate during scan,
  // never an authorization to enter from a track or side of the station.
  return state.mode==='entry'&&lane&&z>=RAIL_GATE_INNER_Z-.45
 }
 if(state.paid&&!lane&&z<RAIL_GATE_Z+.7)return false
 return true
}
export function completeRailCrossing(state,x,z){
 if(state.phase!=='open'||Math.abs(x-state.lane)>RAIL_GATE_HALF-.12)return null
 if(state.mode==='entry'&&z<=RAIL_GATE_INNER_Z+.3){
  state.paid=true;state.phase='closing';return 'entry'
 }
 if(state.mode==='exit'&&z>=RAIL_GATE_OUTER_Z-.3){
  state.paid=false;state.phase='closing';if(state.ticket?.type==='platform')state.ticket=null;return 'exit'
 }
 return null
}
export function canBoardRailAccess(state){return state.paid&&['blue','vande','private'].includes(state.ticket?.type)}
export function resetRailAccess(state){Object.assign(state,createRailAccess())}
