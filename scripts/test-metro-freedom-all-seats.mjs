import assert from 'node:assert/strict'
import {createPassengerJourney} from '../src/three-world/metroPassengerJourney.js'
import {PASSENGER_CAR_OFFSETS,passengerSeatLocations,PASSENGER_ENTRY_X,PASSENGER_AISLE_HALF,PASSENGER_GANGWAY_HALF,passengerContains,movePassenger} from '../src/three-world/metroPassengerSpace.js'
import {DUAL_TRACKS,trackDoorAlong,trackDoorLocal} from '../src/three-world/metroDualLayout.js'
import {FARE_GATE_Z,FARE_GATE_APPROACH,PLATFORM_TICKET_OFFSETS} from '../src/three-world/metroFareGate.js'
import {METRO_LIFT_OFFSET,stationPoint,METRO_TRACK_SEPARATION} from '../src/three-world/metroLayout.js'
import {FLEET_SERVICES} from '../src/three-world/metroFleetTimetable.js'
const seats=passengerSeatLocations();assert(seats.length>=40)
assert(PASSENGER_AISLE_HALF>=.8&&PASSENGER_GANGWAY_HALF>=.85)
assert(FARE_GATE_Z<FARE_GATE_APPROACH&&FARE_GATE_APPROACH<METRO_LIFT_OFFSET)
assert(PLATFORM_TICKET_OFFSETS.every(z=>z>FARE_GATE_Z))
for(const track of DUAL_TRACKS)for(const st of track.stations)for(const local of PASSENGER_CAR_OFFSETS){
 const along=trackDoorAlong(track.index,local),p=track.point(st.distance+local),q=stationPoint(st,track.index?METRO_TRACK_SEPARATION:0,along)
 assert(along+1.15<FARE_GATE_Z,'every boarding door is on the paid platform')
 assert.equal(trackDoorLocal(track.index,along),local)
 assert(Math.hypot(p.x-q.x,p.z-q.z)<.03,'train door aligns with screen opening')
}
for(const track of DUAL_TRACKS){
 const station=track.stations.find(s=>s.id==='mosque'),dest=track.stations.find(s=>s.id==='heritage')
 let frame={id:'active',distance:station.distance,station:station.index,speed:0,doors:1}
 const controller={snapshot:()=>[frame],next:()=>({eta:0,trainId:frame.id})}
 const j=createPassengerJourney(FLEET_SERVICES[track.index],controller)
 for(const door of PASSENGER_CAR_OFFSETS){
  assert(j.board(station.index,dest.index,frame.id,{x:1.20,z:door},{ticketScanned:true}))
  assert.equal(j.ride.local.x,PASSENGER_ENTRY_X)
  // Move to the threshold, then doors close: must not become trapped.
  j.walk(.7,0);frame={...frame,doors:0,station:-1,speed:12,distance:frame.distance+15};j.update(1)
  assert(passengerContains(j.ride.local.x,j.ride.local.z),'door closure corrects invalid doorway position')
  j.walk(-j.ride.local.x,0);assert(Math.abs(j.ride.local.x)<.01,'can step into aisle after departure')
  // Walk to and sit on every individual seat on both sides of all three cars.
  for(const seat of seats){
   j.walk(-j.ride.local.x,0);j.walk(0,seat.z-j.ride.local.z);j.walk(seat.approach.x-j.ride.local.x,0)
   assert(Math.abs(j.ride.local.z-seat.z)<.03&&Math.abs(j.ride.local.x-seat.approach.x)<.03,'seat approachable '+seat.id)
   assert.equal(j.nearbySeat()?.id,seat.id,'nearest seat exact '+seat.id)
   assert(j.toggleSeat(seat.id)&&j.ride.seat===seat.id)
   assert(!j.walk(1,1),'seated character remains on selected cushion')
   assert(j.toggleSeat()&&passengerContains(j.ride.local.x,j.ride.local.z),'stand returns to clear aisle')
  }
  j.walk(-j.ride.local.x,0);j.walk(0,door-j.ride.local.z)
  frame={...frame,doors:1,station:station.index,speed:0,distance:station.distance};j.update(2)
  j.walk(1.38,0);assert(j.canExit()&&j.exit(),'leave through any corresponding door when stopped')
 }
}
console.log('PASS: every paid platform door aligns; both directions, every coach and '+seats.length+' individually selectable seats; no doorway lock after departure')
