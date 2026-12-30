import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_BUS_STOPS,bbsBusRoute,bbsBusVehiclePose,bbsBusBayForHeading,bbsBusTurnaroundRoute} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {createBbsBusGround} from '../src/three-world/regional/bbsBusGround.js'
import {bbsNorthBridgeGround,bbsNorthBridgeBusRise} from '../src/three-world/intercity/bbsStationRoad.js'
import {makeBbsBusTimetable,bbsServiceBusAt,createBbsCityTransit,bbsBusesOverlap} from '../src/three-world/regional/bbsCityTransit.js'
const options={roadGroundOverride:bbsNorthBridgeGround,busRise:bbsNorthBridgeBusRise},ground=createBbsBusGround(options),hub='bhubaneswar-station',dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
let samples=0,offCenter=0,offWheels=0,maxStep=0,maxYawPerSecond=0,turnSamples=0,turnOff=0
function sampleRoute(route,turn=false){
 let prev=null
 for(let d=0;d<=route.length;d+=4){
  const p=bbsBusVehiclePose(route,d),expected=Math.max(bbsNorthBridgeBusRise(p.x,p.z),p.rise??0),center=ground.support(p.x,p.z,expected)
  if(turn){turnSamples++;if(center===null)turnOff++}else{samples++;if(center===null)offCenter++;for(const x of [-1.57,1.57])for(const z of [-4.6,4.6])if(ground.support(p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z,expected)===null)offWheels++}
  if(prev){const step=dist(p,prev);maxStep=Math.max(maxStep,step);assert(step<4.002,'arc-length route never jumps ahead of traveled distance')}prev=p
 }
 for(const stop of route.allStops){const p=bbsBusVehiclePose(route,stop.distance);assert(dist(p,stop.bay.center)<.03,'exact curb center');assert(angle(p.heading,stop.bay.heading)<.001,'exact approach heading');assert(route.speedAt(stop.distance)<.1,'bus stops with zero velocity')}
}
for(const s of BBS_BUS_STOPS.filter(s=>s.id!==hub)){
 const f=bbsBusRoute(hub,s.id),r=bbsBusRoute(s.id,hub)
 for(const route of [f,r]){assert(route&&route.length>0);sampleRoute(route)}
 for(const route of [bbsBusTurnaroundRoute(f,r),bbsBusTurnaroundRoute(r,f)]){assert(route);sampleRoute(route,true)}
}
assert.equal(offCenter,0,'every sampled bus center stays on physical roadway')
assert(offWheels<50,'wheel probes on paved geometry, with limited tight-corner off-road shoulders')
assert(turnOff<=3,'actual graph turnarounds still track connected roads')
const lines=makeBbsBusTimetable();assert.equal(lines.length,14)
for(const l of lines){
 assert.equal(l.period%60,0,'one-minute service identity stagger')
 for(const trip of l.trips){
  for(const t of [trip.t0,trip.moveAt,trip.t1]){
   const a=bbsServiceBusAt(l,t-.002),b=bbsServiceBusAt(l,t+.002);assert(dist(a,b)<.10,'continuous phase/reversal boundary');assert(angle(a.heading,b.heading)<.08,'continuous yaw across phase boundary')
  }
  assert(bbsServiceBusAt(l,trip.t1+1).doors,'actual station dwell opens doors')
 }
 let previous=null
 for(let t=0;t<l.period;t+=1){const p=bbsServiceBusAt(l,t);if(previous){maxYawPerSecond=Math.max(maxYawPerSecond,angle(p.heading,previous.heading));assert(dist(p,previous)<25,'bounded physical service speed')}previous=p}
}
const scene=new THREE.Group(),transit=createBbsCityTransit(scene,options)
const neighborhoods=[]
for(const station of BBS_BUS_STOPS){
 const observer={...station.anchor,y:.16},origin={...observer},seen=new Map()
 let maxVisible=0,moved=0,stable=0
 // At least one complete one-minute scheduled departure opportunity.
 for(let i=0;i<410;i++){transit.update(.15,origin,observer);const buses=transit.busTraffic();maxVisible=Math.max(maxVisible,buses.length)
  for(const b of buses){assert(!buses.some(q=>b!==q&&bbsBusesOverlap(b,q)),'no overlapping vehicle shells');const prev=seen.get(b.id);if(prev){const d=dist(b,prev);assert(d<3.7,'stable streamed identity has no position jump');stable++;if(d>.025)moved++}seen.set(b.id,b)}
  for(const id of seen.keys())if(!buses.some(b=>b.id===id))seen.delete(id)
 }
 assert(maxVisible>0,'visible scheduled service in '+station.id);assert(moved>10,'service actually moves in '+station.id)
 neighborhoods.push({station:station.id,maxVisible,moved,stable})
}
transit.release();assert.equal(scene.children.length,0)
console.log('PASS all city neighborhoods, directed curb arrivals, connected road turnarounds, physical schedule, wheel envelope and safe streamed fleet', {samples,offCenter,offWheels,maxStep,maxYawPerSecond,turnSamples,turnOff,neighborhoods})
