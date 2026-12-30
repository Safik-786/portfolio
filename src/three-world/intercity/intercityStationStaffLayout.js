// Positions local to the actual two concourse designs. +Z is the public
// counter face. The staff area lies behind each desk, not on the approach.
const staff=(x,z,height,role)=>Object.freeze({x,y:.24,z,height,heading:0,role})
export const PURI_RAIL_COUNTER_STAFF=Object.freeze([
 staff(-21,-30.47,1.77,'Ticket agent'),staff(-15,-30.47,1.70,'Ticket and information agent'),
 staff(18,-30.47,1.80,'Travel lounge attendant')
])
export const TERMINAL_RAIL_COUNTER_STAFF=Object.freeze([
 staff(-19,-27.30,1.77,'Ticket agent'),staff(-15,-27.30,1.70,'Ticket and information agent'),
 staff(17,-27.30,1.80,'Waiting hall attendant')
])
export const railCounterStaff=(terminal=true)=>terminal?TERMINAL_RAIL_COUNTER_STAFF:PURI_RAIL_COUNTER_STAFF
export function railCounterStaffBlocks(x,z,r=.25,terminal=true){return railCounterStaff(terminal).some(p=>Math.hypot(x-p.x,z-p.z)<.32*p.height/1.76+r)}
