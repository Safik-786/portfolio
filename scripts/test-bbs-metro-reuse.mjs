import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_METRO_STATIONS as stations,bbsMetroPoint,BBS_METRO_PLATFORM_Y} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {METRO_TRACK_SEPARATION} from '../src/three-world/metroLayout.js'
import {STANDARD_STATION_TEMPLATE} from '../src/three-world/metroGeometry.js'
import {bbsStationTemplate,bbsStationPoint,bbsStationRamp,bbsStationLift,bbsStationBoard,bbsPlatformWalkable,makeBbsMetroStations,createBbsStationVisit} from '../src/three-world/regional/bbsMetroStation.js'
import {BBS_METRO_HEADWAY,BBS_METRO_TIMETABLE,bbsMetroFleetAt,bbsMetroArrival,bbsMetroServiceAt} from '../src/three-world/regional/bbsMetroFleet.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const root=new THREE.Group(),kit=makeBbsMetroStations(root)
for(const s of stations){
 const p=bbsStationTemplate(s),a=bbsMetroPoint(s.distance,0),b=bbsMetroPoint(s.distance,1)
 assert.ok(dist(p,a)<1e-8);assert.ok(Math.abs(dist(a,b)-METRO_TRACK_SEPARATION)<1e-8)
 const model=kit.ensure(s.id).kit
 assert.equal(model.group.userData.template,STANDARD_STATION_TEMPLATE)
 assert.equal(model.platformTickets.length,3);assert.equal(model.landingDoors.length,4);assert.equal(model.cabinDoors.length,4)
 assert.ok(model.waitingSeats.length>=9);assert.ok(model.fareLeaves.length===2)
 model.setLift(.5,1);assert.ok(model.landingDoors.every(d=>Math.abs(d.panel.position.z-d.z)<1e-6),'doors interlocked while moving')
 model.setLift(0,1);assert.ok(model.landingDoors.filter(d=>d.side===1).every(d=>Math.abs(d.panel.position.z-d.z)>.4))
 assert.ok(model.landingDoors.filter(d=>d.side===-1).every(d=>Math.abs(d.panel.position.z-d.z)<1e-6))
 model.setFareGate(1);assert.ok(model.fareLeaves.every(d=>Math.abs(d.pivot.rotation.y)>1))
}
kit.update(stations[0].center);assert.ok(kit.activeCount<15,'far station assets released')
kit.release();assert.equal(root.children.length,0)
assert.ok(!bbsPlatformWalkable({x:5.55,z:20}),'lift shaft is not walkable floor')
assert.ok(!bbsPlatformWalkable({x:5.9,z:5}),'unpaid blocked')
for(const s of stations)for(const track of [0,1]){
 let worst=0;for(let t=0;t<BBS_METRO_HEADWAY;t+=.5){const a=bbsMetroArrival(s.id,track,t);assert(a);worst=Math.max(worst,a.countdown);if(a.train){assert.equal(a.train.stationId,s.id);assert(a.train.doors>.95)}}
 assert.ok(worst<=BBS_METRO_HEADWAY+1)
}
assert.ok(bbsMetroFleetAt(0).length>2,'trains active before ticket purchase')
const from=stations.find(s=>s.id==='bhubaneswar-station'),to=stations[from.index+1],scene=new THREE.Group(),t=createBbsCityTransit(scene),p=from.anchor,origin={x:p.x,z:p.z}
let last=null,seen=new Set()
function tick(){const q=t.update(.15,origin,p,{x:0,z:0});if(q&&last)assert.ok(Math.hypot(q.x-last.x,q.z-last.z,q.y-last.y)<50,'continuous physical path');last=q;const status=t.status(p);seen.add(status?.phase);return status}
function wait(pred,max=5000){for(let i=0;i<max;i++){const s=tick();if(pred(s))return s}throw Error('Timeout: '+JSON.stringify(t.status(p)))}
tick();assert(t.status(p).callLift);assert(!t.buy('metro',to.id,p));assert(!t.scan(p));assert(t.board(p))
wait(s=>s.platformReady);assert(seen.has('lift-up'));assert(Math.abs(t.pose.y-BBS_METRO_PLATFORM_Y)<.02)
assert(t.buy('metro',to.id,p));wait(s=>s.canScan);assert(!t.board(p));assert(t.scan(p));wait(s=>s.canBoard)
assert(seen.has('gate-open')&&seen.has('gate-cross')&&seen.has('gate-close'));assert(t.board(p))
wait(s=>s.phase==='moving');wait(s=>s.canExit&&s.phase==='arrived');assert(t.exit())
wait(()=>!t.riding);const arrival=t.takeArrival();assert.equal(arrival.stationId,to.id);assert(dist(arrival,to.anchor)<.1,'street approach finish')
assert(t.status(to.anchor).callLift);assert(seen.has('lift-down')&&seen.has('platform-exit'))
t.release();assert.equal(scene.children.length,0)
console.log('PASS shared Puri station kit across 15 stops, interlocked lift and fare doors, streamed fleet and actual board/arrival ride')
