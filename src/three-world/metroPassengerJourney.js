import {FLEET_SERVICES,fleetArrival,fleetSnapshot} from './metroFleetTimetable.js'
import {PASSENGER_CAR_OFFSETS,passengerCarAt,passengerContains,movePassenger,passengerSeatLocations} from './metroPassengerSpace.js'
const seats=passengerSeatLocations(),findSeat=id=>seats.find(s=>s.id===id)
const worldAt=(track,d,x,z)=>{const car=passengerCarAt(z),p=track.point(d+PASSENGER_CAR_OFFSETS[car]),along=z-PASSENGER_CAR_OFFSETS[car];return {x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*along,y:p.y+.95+Math.sin(p.pitch)*along,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*along,heading:p.heading}}
export function createPassengerJourney(service=FLEET_SERVICES[1],controller=null){
 let ride=null,clock=0
 const snapshot=()=>controller?controller.snapshot():fleetSnapshot(service,clock)
 const train=()=>ride?snapshot().find(t=>t.id===ride.id):null
 const currentStation=()=>train()?.station??-1
 function update(elapsed){clock=elapsed;return train()}
 function next(station){return controller?controller.next(station):fleetArrival(service,station,clock)}
 function board(station,destination,trainId,local,{ticketScanned=false}={}){
  if(ride||!ticketScanned||station===destination||!service.track.stations.some(s=>s.index===destination))return false
  const t=snapshot().find(t=>t.id===trainId&&t.station===station&&t.speed===0&&t.doors>=.999)
  if(!t||!passengerContains(local.x,local.z,.25,{doorOpen:true})||Math.abs(Math.abs(local.x)-1.2)>.30)return false
  // Only a real door vestibule can board; no arbitrary entry through a window.
  if(!PASSENGER_CAR_OFFSETS.some(z=>Math.abs(z-local.z)<.75))return false
  ride={id:t.id,station,destination,local:{...local},seat:null};return true
 }
 function walk(dx,dz){if(!ride||ride.seat)return false;const t=train();ride.local=movePassenger(ride.local,dx,dz,{doorOpen:t.station>=0&&t.doors>=.999,doorSide:1});return true}
 function nearbySeat(){if(!ride)return null;if(ride.seat)return findSeat(ride.seat);return seats.find(s=>Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z)<.55)??null}
 function toggleSeat(id){if(!ride)return false;if(ride.seat){const s=findSeat(ride.seat);ride.local={...s.approach};ride.seat=null;return true}
  const s=findSeat(id);if(!s||Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z)>.65)return false
  ride.local={x:s.x,z:s.z};ride.seat=id;return true
 }
 function canExit(){const t=train();return !!(ride&&!ride.seat&&t.station>=0&&t.speed===0&&t.doors>=.999&&ride.local.x>1.0&&PASSENGER_CAR_OFFSETS.some(z=>Math.abs(z-ride.local.z)<.75))}
 function exit(){if(!canExit())return null;const result={station:currentStation(),local:{...ride.local},destination:ride.destination};ride=null;return result}
 function position(){const t=train();if(!t)return null;const p=worldAt(service.track,t.distance,ride.local.x-(ride.seat?Math.sign(ride.local.x)*.21:0),ride.local.z);if(ride.seat){const s=findSeat(ride.seat);p.y+=s.level;p.heading+=s.heading}return p}
 return {update,next,board,walk,nearbySeat,toggleSeat,canExit,exit,position,snapshot,get ride(){return ride},get train(){return train()},get currentStation(){return currentStation()}}
}
