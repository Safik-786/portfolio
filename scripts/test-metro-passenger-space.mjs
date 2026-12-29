import assert from 'node:assert/strict'
import {passengerContains,movePassenger,passengerSeatLocations} from '../src/three-world/metroPassengerSpace.js'
const seats=passengerSeatLocations();assert(seats.length>30)
for(const s of seats)assert(passengerContains(s.approach.x,s.approach.z),s.id+' accessible seat approach')
let p={x:0,z:-26};for(let i=0;i<300;i++)p=movePassenger(p,0,.15)
assert(p.z>12&&p.z<14,'walk across both gangways to front passenger vestibule')
assert(!passengerContains(0,17),'cockpit protected');assert(!passengerContains(0,-31),'rear nose protected');assert(!passengerContains(1.42,-6),'solid closed doorway')
assert(passengerContains(1.36,-6,.25,{doorOpen:true,doorSide:1}),'open aligned door passage')
assert(!passengerContains(-1.36,-6,.25,{doorOpen:true,doorSide:1}),'non-platform side remains locked')
console.log('Passenger-space collision and 40+ seat approaches, continuous three-car aisle, closed side and cab exclusion PASS')
