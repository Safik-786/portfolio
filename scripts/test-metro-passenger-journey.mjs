import assert from 'node:assert/strict'
import {createPassengerJourney} from '../src/three-world/metroPassengerJourney.js'
import {FLEET_SERVICES} from '../src/three-world/metroFleetTimetable.js'
const j=createPassengerJourney(),svc=FLEET_SERVICES[1]
const st=3,dest=2,call=j.next(st);assert(call.eta<=60)
j.update(call.eta+1.3)
assert(!j.board(st,dest,call.trainId,{x:1.12,z:10}), 'ticket required')
assert(j.board(st,dest,call.trainId,{x:1.12,z:10},{ticketScanned:true}), 'walk-up aligned vestibule')
j.walk(-1.12,0);j.walk(0,-2.2)
let p=j.position();assert(p&&Number.isFinite(p.y));let seat=j.nearbySeat();assert(seat)
assert(j.toggleSeat(seat.id));assert(j.ride.seat);assert(!j.walk(0,10));assert(j.toggleSeat())
j.walk(-j.ride.local.x,0);j.walk(0,-17);assert(j.ride.local.z<-8,'move to another car')
const before=j.position();j.update(call.eta+20);const after=j.position();assert(Math.hypot(after.x-before.x,after.z-before.z)>5,'ride moves with same real scheduled train')
assert(!j.canExit(),'cannot exit moving train')
console.log('Scheduled passenger journey: precise boarding, ticket interlock, walking, sitting, relative moving-car transforms PASS')
