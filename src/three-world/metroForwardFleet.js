import {FLEET_SERVICES,fleetSnapshot,fleetArrival} from './metroFleetTimetable.js'
const svc=FLEET_SERVICES[0]
// Single-player virtual metro: the private driver reserves all of Track 1
// before pulling out of the private bay. Public services continue on Track
// 2. Track 1 reopens only after the private consist is safely back in its
// home bay; no stationary public train can block manual driving.
export function createForwardMetroFleet(){
 let now=0,reserved=false
 const privateActive=driver=>driver.role==='driver'||driver.service&&driver.requested===0&&driver.station!==0
 const snapshot=()=>reserved?[]:fleetSnapshot(svc,now)
 function driverInput(driver,input,dt,time){now=time;reserved=privateActive(driver);return input}
 function update(dt,time,driver){now=time;reserved=privateActive(driver);return snapshot()}
 function next(station){return reserved?null:fleetArrival(svc,station,now)}
 return {snapshot,driverInput,update,next,get reserved(){return reserved},get waiting(){return false}}
}
