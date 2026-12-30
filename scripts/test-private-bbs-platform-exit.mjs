import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {INTERCITY_BRIDGE,INTERCITY_PLATFORM_HEIGHT,platformAt} from '../src/three-world/intercity/intercityStationLayout.js'
import {createPrivateTerminalVisit,privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {bbsStationRoadContains,bbsTerminalWorld,BBS_STATION_ACCESS_POINTS} from '../src/three-world/intercity/bbsStationRoad.js'
import {mapHudKey} from '../src/three-world/railMapTracking.js'
import {equalHudSnapshot} from '../src/three-world/performancePolicy.js'
import {keyboardMode,keyAction} from '../src/three-world/keyboardControls.js'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
// Route is swept at the actual avatar's ground height, including stairs and
// bridge, with the gate state checked at each movement substep.
for(const start of [-52.65,52.65]){
 const v=createPrivateTerminalVisit({x:start,z:-65.65,rotation:Math.PI/2});assert(v.access.paid);assert(v.canBoard());assert(!v.scan());assert(v.guideToExit())
 let top=false,steps=0
 for(;steps<2000&&!v.status().intercityTerminalGateNearby;steps++){v.update(.1);if(v.foot.y>INTERCITY_BRIDGE.height-.02)top=true}
 assert(steps<1500&&top,'guide uses the actual stair and high bridge from either end');assert(v.status().intercityTerminalGatePaid);assert(v.scan())
 for(let i=0;i<150;i++)v.update(.1)
 assert(!v.status().intercityTerminalGatePaid);assert(v.status().intercityTerminalCanLeave)
 assert(v.guideToCity());for(let i=0;i<1000&&v.status().privateRailGuiding;i++)v.update(.1)
 assert(Math.abs(v.foot.z-29)<.2);assert(bbsStationRoadContains(...Object.values(bbsTerminalWorld(v.foot.x,v.foot.z))));assert(!v.canBoard())
 const o=bbsTerminalWorld(0,0),rot=Math.PI/2,c=Math.cos(rot),s=Math.sin(rot)
 for(let i=1;i<BBS_STATION_ACCESS_POINTS.length;i++){const p=BBS_STATION_ACCESS_POINTS[i-1],q=BBS_STATION_ACCESS_POINTS[i],dx=(p.x+q.x)/2-o.x,dz=(p.z+q.z)/2-o.z;assert(v.canWalk(dx*c-dz*s,dx*s+dz*c,.24),'exit ticket opens continuous mapped public road segment '+i)}
 assert(!v.canWalk(0,-69,.24),'cannot use the city road to enter the tracks')
}
assert.equal(privateTerminalSurface(INTERCITY_BRIDGE.x,-65.65,INTERCITY_PLATFORM_HEIGHT),INTERCITY_PLATFORM_HEIGHT,'walk under footbridge on platform')
assert.equal(privateTerminalSurface(INTERCITY_BRIDGE.x,-65.65,INTERCITY_BRIDGE.height),INTERCITY_BRIDGE.height,'bridge deck remains upstairs')
assert.equal(privateTerminalSurface(INTERCITY_BRIDGE.x+INTERCITY_BRIDGE.halfWidth+.5,-65.65,INTERCITY_BRIDGE.height),null,'upstairs cannot fall through guardrail')
const scene=new THREE.Group(),old=new THREE.Group();scene.add(old);const ride=createPrivateRailRide(scene)
assert(!ride.disembark(),'Puri exit retains existing city handoff')
ride.update(.1,{throttle:1});assert(!ride.canExit());assert(!ride.disembark())
Object.assign(ride.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});ride.update(0)
assert(ride.canExit());assert.equal(ride.status().privateRailExitStation,'BBS');assert(ride.disembark())
let status=ride.status();assert(status.intercityFoot&&status.privateRailFoot&&status.passengerWalking&&!status.passengerSeated);assert(platformAt(ride.foot.x,ride.foot.z)?.number===3);assert.equal(ride.foot.y,.92)
const map0=mapHudKey(status.intercityMap);ride.update(.1,{forward:1,orbit:0,pace:2});assert.equal(ride.drive.state.distance,REGIONAL_RAIL_LENGTH);assert.equal(ride.drive.state.speed,0);assert(!ride.turnAround(),'cannot move parked train while outside')
// Walk back to physical cabin then can re-board the exact same train.
assert(ride.boardReturn());for(let k=0;k<160&&ride.foot;k++)ride.update(.05);assert(!ride.foot);assert.equal(ride.status().zone,'intercityDriver');assert(ride.disembark());assert(ride.guideExit())
for(let i=0;i<2000&&!ride.status().intercityTerminalGateNearby;i++)ride.update(.1)
assert(ride.status().intercityTerminalGateNearby);status=ride.status();assert(!equalHudSnapshot(map0,mapHudKey(status.intercityMap)),'walking at fixed train distance updates live map coordinates')
assert(ride.scanTerminalGate());for(let i=0;i<150;i++)ride.update(.1);assert(!ride.status().intercityTerminalGatePaid);assert(ride.guideExit());for(let i=0;i<1000&&ride.status().privateRailGuiding;i++)ride.update(.1);assert(ride.status().privateRailNearCity);assert(ride.getPosition().y===.24);ride.release();assert(old.visible)
assert.equal(keyboardMode({intercity:{isPrivate:true,foot:{code:'BBS'}}}),'intercityFoot');assert.equal(keyAction('b','intercityFoot'),'boost')
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:TransportHud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx');const {default:OdishaOverview}=await vite.ssrLoadModule('/src/three-world/OdishaOverview.jsx');const commands={current:{}}
 const h=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'intercityDriver',privateRailCanExit:true,privateRailExitStation:'BBS',intercityStation:'BBS',intercityMap:{x:500,z:-1000,heading:0}},commands,mobile:true}));assert.match(h,/aria-label="Exit at Bhubaneswar"/);assert.match(h,/Current railway location">Bhubaneswar</);assert.match(h,/viewBox="-700 -2200 2400 2400"/);assert.match(h,/scale\(\.92\)/)
 const map=renderToStaticMarkup(createElement(OdishaOverview,{position:{x:550,z:-1040,heading:1},mode:'rail',follow:true}));assert.match(map,/viewBox="-650 -2240 2400 2400"/);assert.match(map,/data-world-position="550 -1040"/)
 const foot=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'intercity',intercityFoot:true,privateRailFoot:true,intercityTerminal:'BBS',intercityTerminalGatePaid:true,intercityTerminalGateNearby:false,intercityMap:{x:500,z:-1000}},commands,mobile:true}));assert.match(foot,/Go to station exit/);assert.match(foot,/Bhubaneswar Railway Station/);assert.doesNotMatch(foot,/Passenger view/)
 const out=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'intercity',intercityFoot:true,privateRailFoot:true,intercityTerminal:'BBS',intercityTerminalGatePaid:false,intercityTerminalGateNearby:true},commands,mobile:true}));assert.match(out,/Walk to city/)
}finally{await vite.close()}
console.log('PASS BBS Platform 3 safe private train exit, same train reboard, collision-safe route under/across bridge, paid scanner, real city road access, fixed-chainage map tracking and entry/exit HUD')
