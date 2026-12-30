import {railCounterStaffBlocks} from './intercityStationStaffLayout.js'
// Fictional Grand Central station: the entrance is preserved at the
// existing city landmark. A four-platform rail yard fills the rear lot.
// Local x runs along the tracks; local +z faces the public concourse.
import {INTERCITY_PLATFORM_EDGE} from './intercityTrainLayout.js'
import {STATION_SEAT} from '../stationSeatPose.js'
import {TERMINAL_CIVIC,withinCivicFootprint} from './railwayCivicLayout.js'
export const INTERCITY_PLATFORM_HEIGHT=.92
export const INTERCITY_CONCOURSE_PLATFORM_EDGE=-39+(12-2*INTERCITY_PLATFORM_EDGE)/2
export const INTERCITY_YARD={halfLength:60,front:-32,back:-82,center:-57}
export const INTERCITY_PLATFORMS=Array.from({length:4},(_,i)=>Object.freeze({number:i+1,z:-39-12*i,width:12-2*INTERCITY_PLATFORM_EDGE,halfLength:56,height:INTERCITY_PLATFORM_HEIGHT}))
export const INTERCITY_TRACKS=Array.from({length:3},(_,i)=>Object.freeze({number:i+1,z:-45-12*i,gauge:1.676,direction:i===0?'Bhubaneswar':i===2?'Puri':'Express / passing'}))
export const INTERCITY_BRIDGE={x:46,halfWidth:1.45,front:-34.8,back:-79.2,height:6.25,stairStart:31.5,stairEnd:44.55,stairHalf:1.32}
export const INTERCITY_HALL_SEATS=Object.freeze([-1,1].flatMap(s=>[-15,-21].map(z=>({x:s*19,z,w:5.2,d:STATION_SEAT.depth}))))
export const INTERCITY_HALL_COUNTERS=Object.freeze([-1,1].map(s=>({x:s*17,z:-26,w:8.1,d:1.3})))
const PURI_HALL_COUNTERS=Object.freeze([-1,1].map(s=>({x:s*18,z:-29,w:14.4,d:1.7})))
export const INTERCITY_TERMINAL_FORECOURT=Object.freeze({halfWidth:30,front:17,back:-4,height:.24})
// Four identical ticket kiosks, clear of the counters, bench approaches,
// and central gate approach. The same measured data drives meshes and proximity.
export const INTERCITY_TICKET_MACHINES=Object.freeze([-16.3,-13.9,13.9,16.3].map(x=>Object.freeze([x,-24.2])))
export const INTERCITY_TICKET_KIOSKS=Object.freeze(INTERCITY_TICKET_MACHINES.map(([x,z],i)=>Object.freeze({id:i+1,x,z,w:.94,d:.76,height:1.78,approach:{x,z:z+1.08},floorY:.24})))
export const INTERCITY_TICKET_RANGE=1.8
export function nearestIntercityTicket(x,z,terminal=false){
 const options=INTERCITY_TICKET_KIOSKS.map(k=>({kind:'machine',id:k.id,x:k.approach.x,z:k.approach.z,front:k.z+k.d/2}))
 // Only the actual ticket counter, not the other waiting-hall counter.
 const desk=terminal?{x:-17,z:-26,w:8,d:1.05}:{x:-18,z:-29,w:14.4,d:1.7}
 options.push({kind:'counter',x:Math.max(desk.x-desk.w/2+.55,Math.min(desk.x+desk.w/2-.55,x)),z:desk.z+desk.d/2+.70,front:desk.z+desk.d/2})
 let best=null
 for(const q of options){const distance=Math.hypot(x-q.x,z-q.z);if(!best||distance<best.distance)best={...q,distance}}
 return best
}
export function intercityTicketNearby(x,z,y=.24,terminal=false,code=null){
 if(Math.abs(y-.24)>.23)return false
 if(code==='BBS'&&terminal){
  const desk=INTERCITY_HALL_COUNTERS[0],front=desk.z+desk.d/2,range=2.45
  if(z>=front&&z-front<=range&&Math.abs(x-desk.x)<=desk.w/2+.35)return true
  return INTERCITY_TICKET_KIOSKS.some(k=>z>=k.z+k.d/2&&Math.hypot(x-k.x,z-(k.z+k.d/2))<=range)
 }
 return INTERCITY_TICKET_KIOSKS.some(k=>z>=k.z+k.d/2-.12&&Math.hypot(x-k.x,z-(k.z+k.d/2))<=INTERCITY_TICKET_RANGE)
  ||(()=>{const q=nearestIntercityTicket(x,z,terminal);return q.kind==='counter'&&z>=q.front-.12&&Math.hypot(x-q.x,z-q.front)<=INTERCITY_TICKET_RANGE})()
}
// Footbridge support piers align with portal-frame bays and land on
// platforms, outside the stair corridor and continuous ±2.5 m pedestrian lanes.
// The 0.54 m base plates retain 0.33 m of platform edge clearance.
const BRIDGE_SUPPORT_OFFSET=3.35
export const INTERCITY_BRIDGE_SUPPORTS=Object.freeze(INTERCITY_PLATFORMS.flatMap(p=>[-1,1].flatMap(s=>[-1,1].map(side=>Object.freeze({x:INTERCITY_BRIDGE.x+side*(INTERCITY_BRIDGE.halfWidth+.14),z:p.z+s*BRIDGE_SUPPORT_OFFSET,r:.27,floorY:p.height})))))
export const INTERCITY_BRIDGE_PORTALS=Object.freeze([INTERCITY_BRIDGE.back,...INTERCITY_PLATFORMS.flatMap(p=>[p.z-BRIDGE_SUPPORT_OFFSET,p.z+BRIDGE_SUPPORT_OFFSET]).sort((a,b)=>a-b),INTERCITY_BRIDGE.front])
export const bridgePierBlocks=(x,z,r=.25)=>INTERCITY_BRIDGE_SUPPORTS.some(p=>Math.abs(x-p.x)<p.r+r&&Math.abs(z-p.z)<p.r+r)
export const INTERCITY_REAR_EXITS=[-6.25,0,6.25]
export function yardContains(x,z,r=0){return Math.abs(x)<=INTERCITY_YARD.halfLength-r&&z>=INTERCITY_YARD.back+r&&z<=INTERCITY_YARD.front-r}
export function platformAt(x,z,r=0){return INTERCITY_PLATFORMS.find(p=>Math.abs(x)<=p.halfLength-r&&Math.abs(z-p.z)<=p.width/2-r)??null}
export function intercityBridgeHeight(x,z){
 const b=INTERCITY_BRIDGE
 if(Math.abs(x-b.x)<=b.halfWidth+.00001&&z>=b.back&&z<=b.front)return b.height
 if(x>=b.stairStart&&x<=b.stairEnd+.00001&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)<=b.stairHalf)){
  const t=Math.max(0,Math.min(1,(x-b.stairStart)/(b.stairEnd-b.stairStart)))
  return INTERCITY_PLATFORM_HEIGHT+(b.height-INTERCITY_PLATFORM_HEIGHT)*Math.ceil(t*34)/34
 }
 return null
}
export function intercityYardHeight(x,z){
 const bridge=intercityBridgeHeight(x,z);if(bridge!==null)return bridge
 const p=platformAt(x,z);if(p)return p.height
 if(z<=-32&&z>=INTERCITY_CONCOURSE_PLATFORM_EDGE&&Math.abs(x)<=54.5)return .24+.68*(-32-z)/(-32-INTERCITY_CONCOURSE_PLATFORM_EDGE)
 if(z>-32&&z<=-4&&Math.abs(x)<=30)return .24
 const f=INTERCITY_TERMINAL_FORECOURT;if(z>f.back&&z<=f.front&&Math.abs(x)<=f.halfWidth)return f.height
 return null
}
export function intercityYardWalkable(x,z,r=.25,terminal=true){
 const b=INTERCITY_BRIDGE,nearPlatform=INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)<=b.stairHalf-r)
 // Continuous stair/deck union preserves the open landing; all closed sides
 // and bridge ends form radius-wide barriers even for the planar planner.
 if(nearPlatform&&x>=b.stairStart-r&&x<=b.x+b.halfWidth-r&&z>=b.back+r&&z<=b.front-r)return true
 if(Math.abs(x-b.x)<=b.halfWidth-r&&z>=b.back+r&&z<=b.front-r)return true
 if(Math.abs(x-b.x)<b.halfWidth+r&&z>b.back-r&&z<b.front+r)return false
 if(x>=b.stairStart-r&&x<=b.stairEnd+r&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)>b.stairHalf-r&&Math.abs(z-p.z)<b.stairHalf+.12+r))return false
 const p=platformAt(x,z,r)
 if(p){if(bridgePierBlocks(x,z,r))return false;for(let xx=-48;xx<=26;xx+=12){if(Math.hypot(x-xx,z-p.z)<(xx%24===0?.57:.25)+r)return false;if(Math.abs(x-(xx+3))<1.35+r&&Math.abs(z-(p.z+.38+STATION_SEAT.behind))<STATION_SEAT.depth/2+.06+r)return false}return true}
 if(z>=INTERCITY_CONCOURSE_PLATFORM_EDGE-r&&z<=-32+r&&Math.abs(x)<=56-r){if(Math.abs(z+32)<.4+r&&Math.abs(x)>9.45-r)return false;return true}
 const f=INTERCITY_TERMINAL_FORECOURT
 if(z>f.front-r||z<-32-r||Math.abs(x)>f.halfWidth-r)return false
 if(Math.abs(z+4)<.4+r||Math.abs(z+32)<.4+r){if(Math.abs(x)>9.45-r||[-9.45,-3.15,3.15,9.45].some(j=>Math.abs(x-j)<.27+r))return false}
 if(railCounterStaffBlocks(x,z,r,terminal))return false
 if(INTERCITY_TICKET_KIOSKS.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)||(terminal?INTERCITY_HALL_COUNTERS:PURI_HALL_COUNTERS).some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)||INTERCITY_HALL_SEATS.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+.06+r))return false
 if(z>=-4&&withinCivicFootprint(TERMINAL_CIVIC,x,z,r))return false
 return true
}
// Never allow an avatar to move onto a disconnected lower or upper floor.
// The movement caller applies each supported height after every substep.
export function intercityYardSurface(x,z,previousY,r=.25,terminal=true){
 // Ground beneath the high bridge exists beside each stair. Resolve support
 // by the avatar's previous floor, never by the overhead deck alone.
 const p=platformAt(x,z,r),b=INTERCITY_BRIDGE
 if(p&&Math.abs(previousY-p.height)<.245&&Math.abs(x-b.x)<=b.halfWidth+r+.02&&Math.abs(z-p.z)>b.stairHalf+r)return bridgePierBlocks(x,z,r)?null:p.height
 if(p&&Math.abs(previousY-p.height)<.245&&bridgePierBlocks(x,z,r))return null
 if(!intercityYardWalkable(x,z,r,terminal))return null
 const y=intercityYardHeight(x,z)
 return y===null||Math.abs(y-previousY)>.245?null:y
}
export function intercityPlatformDoor(track,side=1){
 const line=INTERCITY_TRACKS[track-1];if(!line)return null
 const p=INTERCITY_PLATFORMS[side>0?track-1:track]
 return {platform:p.number,x:0,z:p.z+Math.sign(line.z-p.z)*(p.width/2-.45),y:p.height}
}

export function intercityWaitingSeats(){
 return [...INTERCITY_PLATFORMS.flatMap(p=>Array.from({length:7},(_,i)=>-48+i*12).flatMap(x=>[-.84,0,.84].map(dx=>({id:'intercity-'+p.number+'-'+x+'-'+dx,x:x+3+dx,z:p.z+.38,heading:Math.PI,stationBench:true,level:0,floorY:p.height,approach:[x+3+dx,p.z-0.62],camera:[x+2+dx,p.z-2],label:'Railway waiting seat',work:false})))),...INTERCITY_HALL_SEATS.flatMap(o=>[-1.65,0,1.65].map(dx=>({id:'rail-concourse-'+o.x+'-'+o.z+'-'+dx,x:o.x+dx,z:o.z,heading:Math.PI,stationBench:true,level:0,floorY:.24,approach:[o.x+dx,o.z-1.1],camera:[o.x+dx,o.z-2.4],label:'Concourse waiting seat',work:false})))]
}
