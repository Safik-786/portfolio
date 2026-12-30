import {FLEET_SERVICES,fleetSnapshot,fleetArrival} from './metroFleetTimetable.js'
const svc=FLEET_SERVICES[0]
// The established single-player game policy gives the private driver the
// exclusive complete Track 1 loop. Normal forward service is explicitly
// suspended during that virtual reservation (not diverted onto Track 2).
// Pause its own timetable clock: when the private train returns fully to
// its separate tower bay, resume the exact same service identities and
// positions, rather than jumping every public train to the wall clock.
// Track 2 is independent and keeps its continuous timetable throughout.
export function createForwardMetroFleet(){
 let now=0,serviceTime=0,reserved=false
 const privateActive=driver=>driver.role==='driver'||driver.service&&driver.requested===0&&driver.station!==0
 function advance(time,driver){
  const next=privateActive(driver),dt=Math.max(0,time-now)
  if(!reserved&&!next)serviceTime+=dt
  // A reservation transition uses the last safely observed public clock.
  // Release occurs only once the private train is back in its separate bay.
  now=Math.max(now,time);reserved=Boolean(next)
 }
 const snapshot=()=>reserved?[]:fleetSnapshot(svc,serviceTime)
 function driverInput(driver,input,dt,time){advance(time,driver);return input}
 function update(dt,time,driver){advance(time,driver);return snapshot()}
 function next(station){return reserved?null:fleetArrival(svc,station,serviceTime)}
 return {snapshot,driverInput,update,next,get reserved(){return reserved},get reservedTrack(){return reserved?0:null},get serviceTime(){return serviceTime},get waiting(){return false}}
}
