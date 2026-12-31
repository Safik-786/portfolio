import assert from 'node:assert/strict'
import * as THREE from 'three'
import {test} from 'node:test'
import {PURI_RUNWAYS,PURI_RUNWAY_TURNS,RUNWAY,AIRPORT_HOME,AIRPORT_Y,AIRPORT_WEST_SERVICE,AIRPORT_HANGAR,AIRPORT_TERMINAL_ENVELOPE,airportReserved,onRunway,taxiSurface} from '../src/three-world/airportLayout.js'
import {BBI_RUNWAYS,BBI_RUNWAY_TURNS,BBI_GAME_AIRFIELD,BBI_ARRIVAL_HALL,REGIONAL_AIRFIELDS,regionalRunwayAt,regionalTaxiAt,regionalSafeHeight,createRegionalFlightState,stepRegionalFlight,engageRegionalAutopilot} from '../src/three-world/regional/regionalFlight.js'
import {newJet,stepJet,parkJet,canExitJet,safeJetY} from '../src/three-world/jetFlight.js'
import {gameRunwayNumberPaint} from '../src/three-world/virtualRunwayGeometry.js'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {makeBbiGameAirfield} from '../src/three-world/regional/regionalFlightScenery.js'
import {runwayContains,taxiPathContains,runwayTaxiRoute} from '../src/three-world/virtualRunwayLayout.js'
import {bbsMappedRoadSegments} from '../src/three-world/regional/bbsRoadCorridors.js'
import {BBS_METRO_POINTS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {REGIONAL_RAIL_CENTERLINE} from '../src/three-world/regional/regionalRailwayRoute.js'
import {PURI_MAP_OFFSET} from '../src/three-world/odishaMapCoordinates.js'
import {BBI_AIRPORT_ROAD_NETWORK,BBI_AIRPORT_T1,BBI_AIRPORT_T2} from '../src/three-world/regional/bbiAirportRoute.js'

const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
function eachPathPoint(points,step,fn){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(distance(a,b)/step));for(let j=0;j<=n;j++)fn(interpolate(a,b,j/n))}}
const actualRunwayRect=(r,x,z)=>runwayContains(r,x,z)
test('three distinct virtual runway data and continuous taxi footprint at each airport; real roads/rail/metro remain clear',()=>{
 assert.equal(PURI_RUNWAYS.length,3);assert.equal(BBI_RUNWAYS.length,3)
 assert.equal(PURI_RUNWAYS[0],RUNWAY);assert.equal(BBI_GAME_AIRFIELD.runwayX,BBI_RUNWAYS[0].x)
 for(const [airport,runways,turns] of [['PURI',PURI_RUNWAYS,PURI_RUNWAY_TURNS],['BBS',BBI_RUNWAYS,BBI_RUNWAY_TURNS]]){
  for(const r of runways){
   assert(r.length>=1100&&r.width>=36)
   for(const other of runways)if(other!==r)assert(Math.abs(other.x-r.x)>r.halfWidth+other.halfWidth+80)
   for(let z=r.minZ+3;z<r.maxZ-3;z+=9){
    if(airport==='PURI'){assert(airportReserved(r.x,z)&&onRunway(r.x,z)&&taxiSurface(r.x,z,-2.5));assert.equal(safeJetY(r.x,z),AIRPORT_Y)}
    else {assert.equal(regionalRunwayAt(r.x,z,-2.5)?.id,r.id);assert.equal(regionalTaxiAt(r.x,z,-2.5)?.id,'BBS')}
   }
  }
  for(const t of turns){let count=0;eachPathPoint(t.points,2,p=>{
   assert(taxiPathContains(t,p.x,p.z,-2.5),'solid curved centerline with aircraft clearance')
   if(airport==='PURI'){assert(airportReserved(p.x,p.z,-2.5));assert(taxiSurface(p.x,p.z,-2.5))}
   else assert.equal(regionalTaxiAt(p.x,p.z,-2.5)?.id,'BBS')
   count++
  });assert(count>40)}
  assert.equal(REGIONAL_AIRFIELDS[airport].runways.length,3);assert.equal(REGIONAL_AIRFIELDS[airport].turns.length,turns.length)
 }
 assert.equal(REGIONAL_AIRFIELDS.PURI.runways[2].x,PURI_RUNWAYS[2].x+PURI_MAP_OFFSET.x)
 assert.equal(REGIONAL_AIRFIELDS.PURI.turns[0].points[0].z,PURI_RUNWAY_TURNS[0].points[0].z+PURI_MAP_OFFSET.z)
 const conflict=(x,z,margin)=>BBI_RUNWAYS.some(r=>runwayContains(r,x,z,margin))||BBI_RUNWAY_TURNS.some(t=>taxiPathContains(t,x,z,margin))
 let checked=0
 for(const s of bbsMappedRoadSegments())eachPathPoint([s.a,s.b],2,p=>{assert(!conflict(p.x,p.z,s.half+4),'no mapped public road overlap '+s.id);checked++})
 for(const path of BBI_AIRPORT_ROAD_NETWORK)eachPathPoint(path.points,3,p=>{assert(!conflict(p.x,p.z,7));checked++})
 eachPathPoint(REGIONAL_RAIL_CENTERLINE,3,p=>{assert(!conflict(p.x,p.z,7),'rail corridor');checked++})
 // The original primary crosses the existing elevated metro in the authored
 // map; never change that alignment here. Only new paved strips/linkways
 // must avoid every metro centerline sample.
 eachPathPoint(BBS_METRO_POINTS,3,p=>{assert(!BBI_RUNWAYS.slice(1).some(r=>runwayContains(r,p.x,p.z,7))&&!BBI_RUNWAY_TURNS.some(t=>taxiPathContains(t,p.x,p.z,7)),'new pavement avoids metro');checked++})
 for(const t of [BBI_AIRPORT_T1,BBI_AIRPORT_T2])for(const p of t.footprint)assert(!conflict(p.x,p.z,8))
 assert(!conflict(BBI_ARRIVAL_HALL.x,BBI_ARRIVAL_HALL.z,50))
 for(const s of [...AIRPORT_WEST_SERVICE,AIRPORT_HANGAR])for(const t of PURI_RUNWAY_TURNS)assert(!taxiPathContains(t,s.x,s.z,Math.hypot(s.w,s.d)/2+1),'service grounds clear')
 for(const r of PURI_RUNWAYS.slice(1))assert(r.x+r.halfWidth<AIRPORT_TERMINAL_ENVELOPE.minX)
 console.log('mapped road/rail/metro samples',checked)
})
test('solid render geometry agrees with all runway centers, edges and rounded taxi paths at both airports',()=>{
 const a=makeAirport(new THREE.Group()),b=makeBbiGameAirfield(new THREE.Group());b.setOrigin({x:0,z:0})
 const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
 try{
  for(const [scene,runways,turns] of [[a,PURI_RUNWAYS,PURI_RUNWAY_TURNS],[b,BBI_RUNWAYS,BBI_RUNWAY_TURNS]]){
   scene.root.updateMatrixWorld(true)
   const extra=scene.root.getObjectByName('Additional playable runway strips and continuous rounded taxi links')
   assert(extra);assert(extra.children.length<=6,'bounded static submission count')
   const road=extra.getObjectByName('Two additional solid virtual runways'),taxi=extra.getObjectByName('All rounded physical runway-end taxi connections')
   assert(road&&taxi)
   const painted=extra.getObjectByName('Additional runway centerlines, edges and threshold markings'),numbers=gameRunwayNumberPaint(runways)
   assert.deepEqual(painted.userData.gameRunwayNumbers,numbers)
   assert.equal(new Set(numbers.map(n=>n.runway+'-'+n.end)).size,6,'both endpoints on all three game runways have a painted identification')
   for(const n of numbers){const r=runways.find(q=>q.id===n.runway);assert(runwayContains(r,n.x,n.z,-3),'paint number lies on physical runway')}

   for(const r of runways.slice(1))for(const x of [r.x-r.halfWidth+.15,r.x,r.x+r.halfWidth-.15])for(let z=r.minZ+.15;z<r.maxZ;z+=73){ray.set(new THREE.Vector3(x,r.ground+1,z),down);assert(ray.intersectObject(road,false).length,'paved runway render '+r.id)}
   for(const t of turns)eachPathPoint(t.points,4,p=>{
    ray.set(new THREE.Vector3(p.x,runways[0].ground+1,p.z),down);const hit=ray.intersectObject(taxi,false)[0];assert(hit&&Math.abs(hit.point.y-runways[0].ground)<.03,'solid continuous taxi route '+t.id+' '+p.x+','+p.z)
   })
  }
 }finally{a.release();b.release()}
})
test('manual gameplay takeoff and touchdown actually work for each strip including secondary ones',()=>{
 for(const r of PURI_RUNWAYS){
  const jet=newJet();Object.assign(jet,{x:r.x,z:(r.minZ+r.maxZ)/2,heading:Math.PI,speed:33,throttle:.75})
  stepJet(jet,1,0,1,.05);assert.equal(jet.landed,false,'local takeoff '+r.id)
  Object.assign(jet,{x:r.x,z:(r.minZ+r.maxZ)/2,y:AIRPORT_Y+.05,speed:29,throttle:0,verticalSpeed:-.5,heading:0})
  stepJet(jet,0,0,-1,.05);assert(jet.landed,'local touchdown '+r.id)
 }
 for(const a of Object.values(REGIONAL_AIRFIELDS))for(const r of a.runways){
  const f=createRegionalFlightState({from:a.id,autopilot:false});Object.assign(f,{x:r.x,z:(r.minZ+r.maxZ)/2,heading:0,speed:33,throttle:.75,stage:'taxi',landed:true})
  stepRegionalFlight(f,.06,{throttle:1,vertical:1});assert(!f.landed,'regional takeoff '+r.id)
  Object.assign(f,{x:r.x,z:(r.minZ+r.maxZ)/2,y:r.ground+.035,speed:29,throttle:0,verticalSpeed:-.5,heading:0,landed:false,stage:'flight'})
  stepRegionalFlight(f,.10,{vertical:-1});assert(f.landed,'regional touchdown '+r.id)
  assert.equal(regionalTaxiAt(f.x,f.z,-1)?.id,a.id)
 }
})
test('Puri secondary strips park through real rounded taxi routes; regional secondary departures run on their actual strip',()=>{
 for(const r of PURI_RUNWAYS.slice(1))for(const heading of [0,Math.PI]){
  const h=newJet();Object.assign(h,{x:r.x,z:r.maxZ-90,heading,landed:true,speed:0,throttle:0});parkJet(h);assert(h.taxiRoute?.length>30)
  let arrived=false
  for(let i=0;i<25000;i++){const prev={...h};stepJet(h,0,0,0,1/60);assert(taxiSurface(h.x,h.z,-2.5));assert(Math.hypot(h.x-prev.x,h.z-prev.z)<.8);if(canExitJet(h)&&!h.parking){arrived=true;break}}
  assert(arrived&&Math.hypot(h.x-AIRPORT_HOME.x,h.z-AIRPORT_HOME.z)<3.3,'actual home taxi '+r.id)
 }
 for(const a of Object.values(REGIONAL_AIRFIELDS))for(const r of a.runways.slice(1)){
  const north=a.id==='PURI',f=createRegionalFlightState({from:a.id,autopilot:false})
  Object.assign(f,{x:r.x,z:north?r.maxZ-100:r.minZ+100,y:a.ground,heading:north?Math.PI:0,landed:true,speed:0,stage:'taxi'})
  assert(engageRegionalAutopilot(f),'secondary departure '+r.id)
  const samples=f.route.samples.filter(p=>p.landed&&p.stage==='takeoff');assert(samples.length>20)
  for(const p of samples)assert.equal(regionalRunwayAt(p.x,p.z,1)?.id,r.id)
  let airborne=false,landed=false
  for(let i=0;i<3000&&f.stage!=='arrived';i++){stepRegionalFlight(f,.15);airborne||=!f.landed;if(airborne&&f.landed)landed=true}
  assert(airborne&&landed&&f.stage==='arrived','actual secondary departure/return '+r.id)
 }
})
test('manual regional aircraft starts from rest and physically negotiates every BBI rounded turn',()=>{
 for(const t of BBI_RUNWAY_TURNS)for(const reversed of [false,true]){
  const points=reversed?[...t.points].reverse():t.points,f=createRegionalFlightState({from:'BBS',autopilot:false}),a=points[0],b=points[1]
  Object.assign(f,{x:a.x,z:a.z,y:BBI_GAME_AIRFIELD.ground,heading:Math.atan2(b.x-a.x,b.z-a.z),landed:true,speed:0,stage:'taxi',throttle:0})
  let k=1,finished=false,moved=0
  for(let i=0;i<2500;i++){
   while(k<points.length-1&&Math.hypot(f.x-points[k].x,f.z-points[k].z)<5)k++
   const q=points[k],d=Math.hypot(f.x-q.x,f.z-q.z),heading=Math.atan2(q.x-f.x,q.z-f.z),error=Math.atan2(Math.sin(heading-f.heading),Math.cos(heading-f.heading))
   if(k===points.length-1&&d<4){finished=true;break}
   // Automated joystick regression only, exercising the game's existing
   // steering/throttle input and physical taxi collision from rest.
   const wanted=Math.abs(error)>.6?3.8:d<18?6.5:10.5,input=Math.max(-1,Math.min(1,(wanted/57-f.throttle)*5)),before={...f}
   stepRegionalFlight(f,.12,{steer:Math.max(-1,Math.min(1,-error*2.4)),throttle:Math.max(0,input),brake:Math.max(0,-input)})
   assert(f.landed&&regionalTaxiAt(f.x,f.z,-1),'turn remains on actual ground '+t.id)
   const step=distance(f,before);assert(step<1.5);moved+=step
  }
  assert(finished&&moved>30,'physical taxi from rest in either direction '+t.id)
 }
})
test('auto park from low west-strip airspace preserves a safe primary return approach',()=>{
 for(const y of [20,170]){
  const s=newJet();Object.assign(s,{x:PURI_RUNWAYS[2].x,z:-2350,y,heading:-1.8,speed:42,landed:false,stage:'flight'})
  parkJet(s);let arrived=false
  for(let i=0;i<24000;i++){stepJet(s,0,0,0,1/60);if(canExitJet(s)&&!s.parking){arrived=true;break}}
  assert(arrived,'no low-altitude trap when returning from additional strip')
 }
})
