import assert from 'node:assert/strict'
import * as THREE from 'three'
import {test} from 'node:test'
import {createRegionalFlightState,stepRegionalFlight,startRegionalReturn,engageRegionalAutopilot,cancelRegionalAutopilot,regionalTaxiAt,regionalFlightCanExit,BBI_GAME_AIRFIELD,PURI_GAME_AIRFIELD,regionalSafeHeight} from '../src/three-world/regional/regionalFlight.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {makeFlightTerrain,makeBbiGameAirfield} from '../src/three-world/regional/regionalFlightScenery.js'
import {BBI_AIRPORT_T1} from '../src/three-world/regional/bbiAirportRoute.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const norm=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
function simulate(s,dt=.05){
 let elapsed=0,landings=0,maxMove=0,flare=0,takeoff=false,rollout=false,airborne=false
 for(;elapsed<800&&s.stage!=='arrived';elapsed+=dt){
  const before={...s,route:null};stepRegionalFlight(s,dt)
  const move=norm(s,before);maxMove=Math.max(maxMove,move)
  assert(move<=106*dt+.05,'continuous bounded movement')
  if(s.stage==='takeoff')takeoff=true
  if(!s.landed)airborne=true
  if(s.stage==='rollout')rollout=true
  if(s.landed)assert(regionalTaxiAt(s.x,s.z,1),'all wheels over virtual paved airport')
  if(!before.landed&&s.landed){landings++;flare=Math.abs(before.verticalSpeed);assert(flare<1.4,'gentle landing')}
 }
 assert.equal(s.stage,'arrived');assert(s.landed&&s.speed===0&&regionalFlightCanExit(s));assert(airborne&&takeoff&&rollout)
 assert.equal(landings,1);assert(elapsed>100&&elapsed<400)
 console.log('flight',s.from,'→',s.to,Math.round(s.total),'m; seconds',elapsed.toFixed(1),'touchdown m/s',flare.toFixed(3),'max frame displacement',maxMove.toFixed(3))
}
test('round-trip actual continuous Puri–BBI flight, flare, ground rollout and home parking',()=>{
 const s=createRegionalFlightState({mode:'private'})
 assert(!regionalFlightCanExit(s));simulate(s)
 assert(Math.hypot(s.x-BBI_GAME_AIRFIELD.home.x,s.z-BBI_GAME_AIRFIELD.home.z)<.02)
 assert(startRegionalReturn(s));simulate(s)
 assert(Math.hypot(s.x-PURI_GAME_AIRFIELD.home.x,s.z-PURI_GAME_AIRFIELD.home.z)<.02)
 assert(startRegionalReturn(s));simulate(s) // returned heading opposite, actual apron U-turn
})
test('passenger auto service cannot be overridden; private manual override and airborne rejoin are continuous',()=>{
 const p=createRegionalFlightState({mode:'passenger',localFlight:{x:-873,y:2.25,z:-590,heading:Math.PI,landed:true}})
 assert(p.autopilot);stepRegionalFlight(p,.1,{steer:1,vertical:-1,brake:1});assert(p.autopilot)
 simulate(p)
 const s=createRegionalFlightState({mode:'private'})
 for(let i=0;i<1000&&s.stage!=='cruise';i++)stepRegionalFlight(s,.05)
 assert(s.autopilot&&!s.landed)
 const old={...s};stepRegionalFlight(s,.05,{steer:.8,vertical:.3,throttle:.7})
 assert(!s.autopilot&&norm(old,s)<6)
 for(let i=0;i<100;i++)stepRegionalFlight(s,.05,{steer:.15,vertical:.1,throttle:.5})
 assert(s.y>=regionalSafeHeight(s.x,s.z)-.25)
 const before={...s};assert(engageRegionalAutopilot(s));assert.equal(norm(before,s),0)
 for(let i=0;i<10000&&s.stage!=='arrived';i++){const prev={...s};stepRegionalFlight(s,.05);assert(norm(s,prev)<5.5)}
 assert(regionalFlightCanExit(s)&&s.stage==='arrived')
 assert(!cancelRegionalAutopilot(p))
})
test('bounded terrain streaming, actual runway geometry and continuous game walk to existing BBI terminal/metro',()=>{
 const root=new THREE.Group(),terrain=makeFlightTerrain(root),field=makeBbiGameAirfield(root)
 for(let i=0;i<40;i++){const z=800-i*480,p={x:-1450-i*70,y:190,z};terrain.update(p,{x:Math.round(p.x/512)*512,z:Math.round(z/512)*512});assert(terrain.activeTiles<=49)}
 field.root.updateMatrixWorld(true);const runway=field.root.getObjectByName('Long north/south game runway')
 assert(runway&&Math.abs(runway.scale.z-(BBI_GAME_AIRFIELD.maxZ-BBI_GAME_AIRFIELD.minZ))<.001)
 terrain.release();field.release();assert.equal(root.children.length,0)
 const scene=new THREE.Group(),old=new THREE.Group();scene.add(old)
 const ride=createRegionalFlightRide(scene,{scenery:false})
 for(let i=0;i<2000&&ride.flight.stage!=='arrived';i++)ride.update(.15)
 assert(ride.status().airCanExit);assert(ride.requestExit());for(let i=0;i<180&&!ride.foot;i++)ride.update(.1);assert.equal(ride.foot.code,'BBS');assert(ride.guideToTerminal())
 for(let i=0;i<2000&&ride.status().airGuiding;i++)ride.update(.15)
 assert(!ride.status().airGuiding);assert(Math.hypot(ride.foot.x-BBI_AIRPORT_T1.publicApproach.x,ride.foot.z-BBI_AIRPORT_T1.publicApproach.z)<.25)
 assert.equal(ride.status().cityTransit.metroName,'Airport Terminal 1')
 assert(ride.guideToPlane());for(let i=0;i<2000&&ride.status().airGuiding;i++)ride.update(.15)
 assert(ride.status().airCanReturn);assert(ride.boardReturn());for(let i=0;i<180&&ride.foot;i++)ride.update(.1);assert(!ride.foot)
 for(let i=0;i<2000&&ride.flight.stage!=='arrived';i++)ride.update(.15)
 assert(ride.requestExit());assert.equal(ride.arrival.code,'PURI');assert(Math.abs(ride.arrival.localFlight.x+850)<.1&&Math.abs(ride.arrival.localFlight.z+535)<.1)
 ride.release();assert(old.visible&&scene.children.length===1)
})
