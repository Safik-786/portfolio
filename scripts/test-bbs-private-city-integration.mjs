import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {bbsTerminalLocal} from '../src/three-world/intercity/bbsStationRoad.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {BBS_METRO_STATIONS, BBS_BUS_STOPS,bbsBusRoute,bbsBusBayForHeading} from '../src/three-world/regional/bbsCityTransitLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),ride=createPrivateRailRide(scene)
Object.assign(ride.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});ride.update(0)
assert(ride.disembark());assert(ride.guideExit())
for(let i=0;i<2000&&!ride.status().intercityTerminalGateNearby;i++)ride.update(.1)
assert(ride.scanTerminalGate());for(let i=0;i<150;i++)ride.update(.1)
assert(ride.guideExit());for(let i=0;i<1000&&ride.status().privateRailGuiding;i++)ride.update(.1)
const hub=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station'),to=BBS_METRO_STATIONS[hub.index+1]
assert.equal(ride.cityTransitStatus()?.metro,hub.id)
assert(ride.cityTransitBuy('metro',to.id));assert(!ride.cityTransitBoard());assert(ride.cityTransitScan());assert(ride.cityTransitBoard())
const old=ride.status().intercityMap;let i=0
for(;i<3000&&!ride.cityTransitStatus()?.canExit;i++)ride.update(.15)
assert(ride.cityTransitStatus()?.canExit,'metro arrival '+i)
const last=ride.status().intercityMap;assert(Math.hypot(last.x-old.x,last.z-old.z)>100)
assert(ride.cityTransitExit());for(let n=0;n<25;n++)ride.update(.15)
const at=ride.status().intercityMap;assert(Math.hypot(at.x-to.center.x,at.z-to.center.z)<.1,'real destination: '+JSON.stringify(at))
assert.equal(ride.cityTransitStatus()?.metro,to.id);assert(!ride.cityTransitStatus()?.riding)
assert(ride.cityTransitBuy('metro',hub.id));assert(ride.cityTransitScan());assert(ride.cityTransitBoard())
for(let n=0;n<3000&&!ride.cityTransitStatus()?.canExit;n++)ride.update(.15)
assert(ride.cityTransitExit());for(let n=0;n<25;n++)ride.update(.15)
assert.equal(ride.cityTransitStatus()?.metro,hub.id)
// Transfer into the bus using the same real hub stop; do not substitute a new scene.
const busStop=BBS_BUS_STOPS.find(s=>s.id==='baramunda')
assert.equal(ride.cityTransitStatus()?.bus,hub.id)
assert(ride.cityTransitBuy('bus',busStop.id));assert(ride.cityTransitScan());assert(!ride.cityTransitBoard(),'metro entrance is not bus boarding curb')
const busRoute=bbsBusRoute(hub.id,busStop.id),pickup=bbsBusBayForHeading(hub.id,busRoute.at(0).heading).waiting
const walkTo=(point)=>{const q=bbsTerminalLocal(point.x,point.z)
 for(let n=0;n<300&&Math.hypot(q.x-ride.foot.x,q.z-ride.foot.z)>.25;n++)ride.update(.1,{forward:1,orbit:Math.atan2(q.x-ride.foot.x,q.z-ride.foot.z)})
 assert(Math.hypot(q.x-ride.foot.x,q.z-ride.foot.z)<.6,'manual station-to-bay walking')
}
walkTo(hub.anchor);walkTo(pickup)
for(let n=0;n<420&&!ride.cityTransitStatus()?.canBoard;n++)ride.update(.15)
assert(ride.cityTransitStatus()?.canBoard);assert(ride.cityTransitBoard())
for(let n=0;n<3000&&!ride.cityTransitStatus()?.canExit;n++)ride.update(.15)
assert(ride.cityTransitStatus()?.canExit,'boardable double-decker reaches Baramunda')
assert(ride.cityTransitExit());for(let n=0;n<25;n++)ride.update(.15)
const atBus=ride.status().intercityMap,dest=bbsBusBayForHeading(busStop.id,busRoute.at(busRoute.length).heading).waiting;assert(Math.hypot(atBus.x-dest.x,atBus.z-dest.z)<.1)
ride.release();assert.equal(scene.children.length,0)
console.log('PASS private rail arrival to connected city metro, fare controls, live coordinates, physical destination, return service and cleanup')
