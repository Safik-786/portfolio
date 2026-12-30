import {METRO_COACH_X_SCALE,METRO_CABIN_THRESHOLD} from './metroCabinDimensions.js'
import {FLEET_SERVICES,fleetArrival,fleetSnapshot} from './metroFleetTimetable.js'
import {PASSENGER_CAR_OFFSETS,passengerCarAt,passengerContains,movePassenger,passengerSeatLocations,PASSENGER_ENTRY_X,recoverPassengerPosition} from './metroPassengerSpace.js'
const seats=passengerSeatLocations(),findSeat=id=>seats.find(s=>s.id===id)
const carPose=(track,d,x,z,car)=>{const p=track.point(d+PASSENGER_CAR_OFFSETS[car]),along=z-PASSENGER_CAR_OFFSETS[car];return {x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*along,y:p.y+.95+Math.sin(p.pitch)*along,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*along,heading:p.heading}}
const worldAt=(track,d,x,z)=>{
 for(let i=0;i<PASSENGER_CAR_OFFSETS.length-1;i++){const boundary=(PASSENGER_CAR_OFFSETS[i]+PASSENGER_CAR_OFFSETS[i+1])/2;if(Math.abs(z-boundary)<.9){const a=carPose(track,d,x,z,i),b=carPose(track,d,x,z,i+1),u=(z-boundary+.9)/1.8,t=u*u*(3-2*u);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,heading:a.heading+Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading))*t}}}
 return carPose(track,d,x,z,passengerCarAt(z))
}
export function createPassengerJourney(service=FLEET_SERVICES[1],controller=null){
 let ride=null,clock=0,snapshotClock=-Infinity,cached=null
 const snapshot=()=>{if(controller)return controller.snapshot();if(snapshotClock!==clock){cached=fleetSnapshot(service,clock);snapshotClock=clock}return cached}
 const train=()=>ride?snapshot().find(t=>t.id===ride.id):null
 const currentStation=()=>train()?.station??-1
 function update(elapsed){clock=elapsed;const t=train();if(ride&&!ride.seat&&t&&t.doors<.999)ride.local=recoverPassengerPosition(ride.local,{doorOpen:false});return t}
 function next(station){return controller?controller.next(station):fleetArrival(service,station,clock)}
 function board(station,destination,trainId,local,{ticketScanned=false,ticketPlan=null}={}){
  if(ride||!ticketScanned||ticketPlan&&(ticketPlan.trackNumber!==service.track.number||ticketPlan.origin!==station||ticketPlan.destination!==destination)||station===destination||!service.track.stations.some(s=>s.index===destination))return false
  const t=snapshot().find(t=>t.id===trainId&&t.station===station&&t.speed===0&&t.doors>=.999)
  if(!t||!passengerContains(local.x,local.z,.25,{doorOpen:true})||Math.abs(Math.abs(local.x)-1.2*METRO_COACH_X_SCALE)>.42)return false
  // Only a real door vestibule can board; no arbitrary entry through a window.
  if(!PASSENGER_CAR_OFFSETS.some(z=>Math.abs(z-local.z)<.75))return false
  ride={id:t.id,station,destination,ticketPlan,local:{x:Math.sign(local.x||1)*PASSENGER_ENTRY_X,z:local.z},seat:null,facing:0};return true
 }
 function walk(dx,dz){if(!ride||ride.seat)return false;const t=train(),old=ride.local;ride.local=movePassenger(old,dx,dz,{doorOpen:t.station>=0&&t.doors>=.999,doorSide:1});if(Math.hypot(ride.local.x-old.x,ride.local.z-old.z)>.001)ride.facing=Math.atan2(ride.local.x-old.x,ride.local.z-old.z);return true}
 function nearbySeat(){if(!ride)return null;if(ride.seat)return findSeat(ride.seat);let best=null,distance=.80;for(const s of seats){const d=Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z);if(d<distance){best=s;distance=d}}return best}
 function toggleSeat(id){if(!ride)return false;if(ride.seat){const s=findSeat(ride.seat);ride.local={...s.approach};ride.seat=null;return true}
  const s=findSeat(id);if(!s||Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z)>.85)return false
  ride.local={x:s.x,z:s.z};ride.seat=id;return true
 }
 function canExit(){const t=train();return !!(ride&&!ride.seat&&t.station>=0&&t.speed===0&&t.doors>=.999&&ride.local.x>METRO_CABIN_THRESHOLD-.42&&PASSENGER_CAR_OFFSETS.some(z=>Math.abs(z-ride.local.z)<.75))}
 function exit(){if(!canExit())return null;const result={station:currentStation(),local:{...ride.local},destination:ride.destination,ticketPlan:ride.ticketPlan};ride=null;return result}
 function localWorld(x,z){const t=train();return t?worldAt(service.track,t.distance,x,z):null}
 function position(){const t=train();if(!t)return null;const p=localWorld(ride.local.x-(ride.seat?Math.sign(ride.local.x)*.21:0),ride.local.z);if(ride.seat){const s=findSeat(ride.seat);p.y+=s.level;p.heading+=s.heading;p.avatarHeading=p.heading}else p.avatarHeading=p.heading+(ride.facing??0);return p}
 return {update,next,board,walk,nearbySeat,toggleSeat,canExit,exit,position,localWorld,snapshot,get ride(){return ride},get train(){return train()},get currentStation(){return currentStation()}}
}
