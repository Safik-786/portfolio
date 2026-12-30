import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {BBS_METRO_STATIONS,BBS_BUS_STOPS,bbsBusRoute,bbsBusBayForHeading} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {bbsTerminalWorld} from '../src/three-world/intercity/bbsStationRoad.js'
import {BBS_STATION_VISIBILITY} from '../src/three-world/intercity/bbsStationJourneyGuide.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
const hub=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station'),neighbor=BBS_METRO_STATIONS[hub.index+1],baramunda=BBS_BUS_STOPS.find(s=>s.id==='baramunda')
const world=r=>r.status().intercityMap,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const center=bbsTerminalWorld(0,0)
function assertCityCulling(r){
 const yard=r.root.getObjectByName('Bhubaneswar Railway Station · four intercity platforms'),d=dist(world(r),center)
 assert(yard)
 if(d>BBS_STATION_VISIBILITY.hide){assert(!yard.visible,'real far-city destination culls station');let draws=0;yard.traverseVisible(o=>{if(o.isMesh)draws++});assert.equal(draws,0);assert(r.root.getObjectByName('BBS station guide frame').visible,'independent local arrow frame stays available')}
 if(d<BBS_STATION_VISIBILITY.show)assert(yard.visible,'real return re-enables same station')
}

function timed(r,check,label,max=6000,dt=.15){
 for(let n=0;n<max;n++){
  if(check())return
  r.update(dt)
 }throw Error(label+' timed out '+JSON.stringify({foot:r.foot,guide:r.status().stationGuide,city:r.cityTransitStatus(),paid:r.status().intercityTerminalGatePaid}))
}
function guided(r,action,condition,label){
 assert(action(),label+' route accepted')
 r.update(.05);assert(r.status().stationGuide?.label,label+' live guidance')
 assert(r.root.getObjectByName('BBS station live walking arrow').visible,label+' real world arrow')
 timed(r,condition,label)
}
function scan(r,paid){
 assert(r.status().intercityTerminalGateNearby);assert(r.scanTerminalGate())
 timed(r,()=>r.status().intercityTerminalGatePaid===paid&&!r.status().intercityTerminalGateMoving,'physical fare gate crossing')
}
function metro(r,from,to){
 assert.equal(r.cityTransitStatus()?.metro,from.id);assert(r.cityTransitBoard())
 timed(r,()=>r.cityTransitStatus()?.platformReady,'metro lift to platform')
 assert(r.cityTransitBuy('metro',to.id));timed(r,()=>r.cityTransitStatus()?.canScan,'metro ticket scanner')
 assert(!r.cityTransitBoard());assert(r.cityTransitScan());timed(r,()=>r.cityTransitStatus()?.canBoard,'metro arrives')
 assert(r.cityTransitBoard());timed(r,()=>r.cityTransitStatus()?.canExit&&r.cityTransitStatus()?.phase==='arrived','metro travels')
 assert(r.cityTransitExit());timed(r,()=>!r.cityTransitStatus()?.riding,'metro street exit')
 assert(dist(world(r),to.anchor)<.12);assertCityCulling(r)
}
function bus(r,from,to){
 assert.equal(r.cityTransitStatus()?.bus,from.id);assert(r.cityTransitBuy('bus',to.id));assert(r.cityTransitScan())
 const route=bbsBusRoute(from.id,to.id),pick=bbsBusBayForHeading(from.id,route.at(0).heading).waiting
 if(!r.cityTransitStatus()?.canBoard){if(!r.status().stationGuide)assert(r.guideCityBay(),'physical route to exact reserved bay')
 timed(r,()=>r.cityTransitStatus()?.canBoard,'walk to bus bay and scheduled pickup')}
 assert(dist(world(r),pick)<3.2)
 assert(r.cityTransitBoard());timed(r,()=>r.cityTransitStatus()?.canExit,'bus travels to requested stop')
 assert(r.cityTransitExit());timed(r,()=>!r.cityTransitStatus()?.riding,'bus disembarks')
 const destination=bbsBusBayForHeading(to.id,route.at(route.length).heading).waiting
 assert(dist(world(r),destination)<.15,'map and avatar arrive at exact bay');assertCityCulling(r)
}
for(const privateTrain of [true,false]){
 const scene=new THREE.Group(),r=privateTrain?createPrivateRailRide(scene):createRegionalRailRide(scene,{type:'vande',local:{x:-.85,z:-9.15}})
 if(privateTrain){for(let i=0;i<8000&&r.drive.state.phase!=='arrived';i++)r.drive.update(.15,{throttle:1});assert.equal(r.drive.state.distance,REGIONAL_RAIL_LENGTH);r.update(0);assert(r.disembark())}
 else{r.start();for(let i=0;i<2500&&!r.journey.state.finished;i++)r.journey.update(.15);assert(r.journey.state.finished);r.update(.01);assert(r.requestExit());timed(r,()=>!!r.foot,'express disembarks')}
 assert.equal(r.foot.code,'BBS')
 guided(r,()=>r.guideRailExit(),()=>r.status().intercityTerminalGateNearby,'platform to station exit')
 scan(r,false)
 guided(r,()=>r.guideRailExit(),()=>r.cityTransitStatus()?.metro===hub.id&&!r.status().stationGuide,'station hall to metro entrance')
 metro(r,hub,neighbor);metro(r,neighbor,hub)
 bus(r,hub,baramunda);bus(r,baramunda,hub)
 if(privateTrain){
  guided(r,()=>r.guideRailTickets(),()=>r.status().intercityNearTicket&&!r.status().stationGuide,'returned from bus to ticket counter')
  assert(r.buyPlatformTicket());timed(r,()=>r.status().intercityTerminalGateNearby,'platform ticket auto-guide')
  scan(r,true);assert(!r.status().railReturnAuthorized);assert(!r.guideEngine());assert(!r.boardReturn(),'platform-only ticket cannot drive')
  assert(r.status().intercityTerminalGateNearby,'already at the paid scanner after platform-only entry');scan(r,false)
  guided(r,()=>r.guideRailTickets(),()=>r.status().intercityNearTicket&&!r.status().stationGuide,'return to staffed ticket machine')
  assert(r.buyRailReturnTicket());timed(r,()=>r.status().intercityTerminalGateNearby,'driver pass auto-guide')
 }else{
  guided(r,()=>r.guideRailGate(),()=>r.status().intercityTerminalGateNearby,'street back to rail scanner')
  scan(r,true);assert(r.status().railReturnAuthorized)
  // The return entitlement is retained across the street visit. Exchange
  // it for a platform-only ticket, verify no coach access, then buy again.
  scan(r,false)
  guided(r,()=>r.guideRailTickets(),()=>r.status().intercityNearTicket&&!r.status().stationGuide,'public ticket counter')
  assert(r.buyPlatformTicket());timed(r,()=>r.status().intercityTerminalGateNearby,'platform ticket auto-guide')
  scan(r,true);assert(!r.status().railReturnAuthorized);assert(!r.guideReturnDoor());assert(!r.boardReturn(),'platform-only ticket cannot board return train')
  scan(r,false);guided(r,()=>r.guideRailTickets(),()=>r.status().intercityNearTicket&&!r.status().stationGuide,'return fare counter')
  assert(r.buyRailReturnTicket());timed(r,()=>r.status().intercityTerminalGateNearby,'return ticket auto-guide')
 }
 scan(r,true);assert(r.status().railReturnAuthorized)
 guided(r,()=>privateTrain?r.guideEngine():r.guideReturnDoor(),()=>r.status().intercityCanReturn,'paid platform to correct train door')
 assert(r.boardReturn());timed(r,()=>!r.foot,'physical train threshold crossing')
 if(privateTrain){assert.equal(r.drive.state.distance,REGIONAL_RAIL_LENGTH);assert(r.turnAround());for(let i=0;i<8000&&r.drive.state.phase!=='arrived';i++)r.drive.update(.15,{throttle:1});assert.equal(r.drive.state.distance,0)}
 else{assert.equal(r.journey.state.trip.direction,-1);r.start();for(let i=0;i<2500&&!r.journey.state.finished;i++)r.journey.update(.15);assert.equal(r.journey.state.station.code,'PURI')}
 r.release();assert.equal(scene.children.length,0)
 console.log('PASS '+(privateTrain?'private driver':'express passenger')+' Puri → BBS → metro round trip → Mo Bus round trip → station scanner → correct train doorway → Puri.')
}
