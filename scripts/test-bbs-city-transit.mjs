import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_METRO_STATIONS as stations,BBS_BUS_STOPS,bbsMetroPoint,bbsBusRoute,bbsBusBayForHeading,bbsBusVehiclePose,bbsTransitWalkable} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {BBS_BUS_SEATS,BBS_BUS_FLOOR,BBS_BUS_UPPER,moveBbsBusPassenger,busCabinHeight,createBbsCityTransit,makeBbsBusTimetable,bbsServiceBusAt} from '../src/three-world/regional/bbsCityTransit.js'
const rail=stations.find(s=>s.id==='bhubaneswar-station'),baramunda=stations.find(s=>s.id==='baramunda'),zoo=stations.find(s=>s.id==='nandankanan')
assert.equal(stations.length,15);assert.equal(BBS_BUS_STOPS.length,15)
for(const s of stations){
 const p=bbsMetroPoint(s.distance,2);assert(Math.hypot(p.x-s.center.x,p.z-s.center.z)<1e-5);assert(bbsTransitWalkable(s.center.x,s.center.z));if(s!==rail){const route=bbsBusRoute(rail.id,s.id);assert(route&&route.length>0,s.name);assert(bbsBusRoute(s.id,rail.id))}
}
const lines=makeBbsBusTimetable();assert.equal(lines.length,14)
for(const line of lines){for(const part of line.trips){const p=bbsServiceBusAt(line,part.t1+2);assert(p.doors&&p.stop===part.stop);assert(!bbsServiceBusAt(line,(part.t0+part.t1)/2).doors)}}
assert.equal(BBS_BUS_SEATS.length,24)
let p={x:0,z:-6.9,deck:0};for(let i=0;i<70;i++)p=moveBbsBusPassenger(p,0,.06);assert.equal(p.deck,1);assert.equal(busCabinHeight(p),BBS_BUS_UPPER)
for(let i=0;i<70;i++)p=moveBbsBusPassenger(p,0,-.06);assert.equal(p.deck,0);assert.equal(busCabinHeight(p),BBS_BUS_FLOOR)
for(const seat of BBS_BUS_SEATS){let w={x:0,z:seat.z,deck:seat.deck};for(let i=0;i<20;i++)w=moveBbsBusPassenger(w,seat.approach.x/20,0);assert.equal(w.deck,seat.deck);assert(Math.abs(w.x-seat.approach.x)<.001)}
const root=new THREE.Group(),t=createBbsCityTransit(root)
const from=rail.anchor
function waitCity(check,at=from){for(let i=0;i<15000;i++){t.update(.15,{x:at.x,z:at.z},at);const u=t.status(at);if(check(u))return u}throw Error('city transit timeout '+JSON.stringify(t.status(at)))}
assert(!t.buy('metro',zoo.id,from));assert(!t.scan(from));assert(t.board(from));assert(!t.exit())
waitCity(s=>s?.platformReady)
assert(t.buy('metro',zoo.id,from));waitCity(s=>s?.canScan);assert(!t.board(from));assert(t.scan(from));waitCity(s=>s?.canBoard);assert(t.board(from))
let pose=null,last=null,stop=false
for(let i=0;i<15000;i++){pose=t.update(.15,{x:from.x,z:from.z},from,{x:0,z:0});if(last&&pose)assert(Math.hypot(pose.x-last.x,pose.z-last.z)<90,'continuous moving train');last=pose;const s=t.status(from);stop||=s.phase==='stop';if(s.canExit&&s.phase==='arrived')break}
assert(stop&&t.status(from).canExit);assert(t.exit());waitCity(()=>!t.riding,zoo.anchor);const arrival=t.takeArrival();assert.equal(arrival.stationId,zoo.id);assert(Math.hypot(arrival.x-zoo.anchor.x,arrival.z-zoo.anchor.z)<.1);assert(!t.riding)
const route=bbsBusRoute(rail.id,baramunda.id),bay=bbsBusBayForHeading(rail.id,route.at(0).heading),pickup=bay.waiting
assert(t.buy('bus',baramunda.id,from));assert(t.scan(from));assert(!t.board(from),'road center cannot board')
assert(t.status(pickup).departureSeconds<=60)
for(let i=0;i<405&&!t.status(pickup).canBoard;i++)t.update(.15,{x:from.x,z:from.z},pickup)
assert(t.status(pickup).canBoard);assert(t.board(pickup));assert(Math.hypot(t.pose.x-pickup.x,t.pose.z-pickup.z)<.01,'no teleport at boarding')
for(let i=0;i<25;i++)t.update(.15,{x:from.x,z:from.z},pickup)
assert(t.status(from).seat);assert(t.seat());assert(t.status(from).seated);assert(t.seat());assert(!t.status(from).seated)
for(let i=0;i<15000;i++){pose=t.update(.15,{x:from.x,z:from.z},from);if(t.status(from).canExit)break}
assert(t.status(from).canExit);assert(t.exit());for(let i=0;i<25;i++)t.update(.15,{x:baramunda.center.x,z:baramunda.center.z},baramunda.center);assert.equal(t.takeArrival().stationId,baramunda.id);t.release();assert.equal(root.children.length,0)
console.log('PASS: 15 city stops, bidirectional bus graph, continuous train movement, dwell, ticket scan, lift-assisted arrival, both bus decks, 24 seat approaches and real bus travel to Baramunda')
