import assert from 'node:assert/strict'
import {createForwardMetroFleet} from '../src/three-world/metroForwardFleet.js'
import {FLEET_SERVICES,fleetSnapshot} from '../src/three-world/metroFleetTimetable.js'
import {puriMetroTicketPlan} from '../src/three-world/metroRouteChoice.js'
const f=createForwardMetroFleet(),driver={role:'none',service:false,requested:null,station:0}
f.update(10,10,driver);const before=f.snapshot(),reverseBefore=fleetSnapshot(FLEET_SERVICES[1],10)
assert(before.length&&reverseBefore.length);assert.equal(f.serviceTime,10)
driver.role='driver';f.driverInput(driver,{},.1,10)
assert(f.reserved&&f.reservedTrack===0&&!f.snapshot().length&&!f.next(3))
for(let t=11;t<=100;t++)f.update(1,t,driver)
assert.equal(f.serviceTime,10)
assert.notDeepEqual(reverseBefore,fleetSnapshot(FLEET_SERVICES[1],100),'other direction remains live')
assert.equal(puriMetroTicketPlan(3,4,{available:[false,true]}).track,0,'reservation does not silently reroute short ticket')
assert.equal(puriMetroTicketPlan(3,4,{available:[false,true]}).available,false)
driver.role='none';driver.service=true;driver.requested=0;driver.station=4
f.update(1,101,driver);assert(f.reserved,'keep reserved through private physical return')
driver.station=0;driver.service=false;f.update(1,102,driver)
assert(!f.reserved&&f.reservedTrack===null);assert.deepEqual(f.snapshot(),before,'same train identities and positions on service reopening')
f.update(.25,102.25,driver);assert.equal(f.serviceTime,10.25);assert.notDeepEqual(f.snapshot(),before,'resume continuous timetable')
console.log('Exclusive private Track 1 reservation pauses actual timetable, Track 2 stays active, shortest ticket waits, safe bay release resumes identical service positions PASS')
