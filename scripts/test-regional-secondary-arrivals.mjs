import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createRegionalFlightState,stepRegionalFlight,startRegionalReturn,selectRegionalArrival,canSelectRegionalArrival,regionalTaxiAt,regionalRunwayAt,regionalFlightCanExit,REGIONAL_AIRFIELDS,engageRegionalAutopilot} from '../src/three-world/regional/regionalFlight.js'

const norm=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const other=code=>code==='PURI'?'BBS':'PURI'
function fly(s,expected){
 const airport=REGIONAL_AIRFIELDS[s.to]
 let seconds=0,landings=0,airborne=!s.landed,offPavement=0,maxMove=0,maxTurn=0
 assert.equal(s.route.arrivalRunwayId,expected)
 for(;seconds<650&&s.stage!=='arrived';seconds+=.1){
  const before={...s}
  stepRegionalFlight(s,.1)
  maxMove=Math.max(maxMove,norm(s,before));assert(norm(s,before)<=10.6+.05,'frame motion bounded')
  if(!s.landed)airborne=true
  if(s.landed){
   if(!regionalTaxiAt(s.x,s.z,-2.5))offPavement++
   if(before.landed)maxTurn=Math.max(maxTurn,turn(s.heading,before.heading))
  }
  if(airborne&&!before.landed&&s.landed){
   landings++;assert.equal(regionalRunwayAt(s.x,s.z,-1)?.id,expected,'actual selected game strip at touchdown')
   assert(Math.abs(before.verticalSpeed)<1.4,'continuous game landing animation')
  }
 }
 assert.equal(s.stage,'arrived',expected)
 assert.equal(landings,1);assert.equal(offPavement,0,'physical taxi link coverage with wheel clearance')
 assert(maxTurn<.18,'no abrupt ground rotation')
 assert(regionalFlightCanExit(s),'exit only at the original service stand')
 assert(Math.hypot(s.x-airport.home.x,s.z-airport.home.z)<.03)
 console.log(expected,'parked in game',seconds.toFixed(1),'s; max frame displacement',maxMove.toFixed(2),'m; max ground heading step',maxTurn.toFixed(3))
}
test('all six arrival strips and physical secondary taxi parking',()=>{
 for(const a of Object.values(REGIONAL_AIRFIELDS))for(const r of a.runways){
  const s=createRegionalFlightState({from:other(a.id)})
  assert(canSelectRegionalArrival(s));assert(selectRegionalArrival(s,r.id));fly(s,r.id)
 }
})
test('switch destination runway during cruise without position/speed jump; fly selected round trip',()=>{
 for(const from of ['PURI','BBS']){
  const s=createRegionalFlightState({from})
  for(let i=0;i<1500&&!(s.stage==='cruise'&&canSelectRegionalArrival(s));i++)stepRegionalFlight(s,.05)
  assert(s.stage==='cruise'&&canSelectRegionalArrival(s))
  const before={...s};assert(selectRegionalArrival(s,s.to+'-3'));assert.equal(norm(before,s),0);assert.equal(s.heading,before.heading);assert.equal(s.speed,before.speed)
  fly(s,s.to+'-3');assert(startRegionalReturn(s));assert.equal(s.arrivalRunwayId,from+'-1','fresh return defaults to primary')
  assert(selectRegionalArrival(s,from+'-2'));fly(s,from+'-2')
 }
})
test('manual override preserved, invalid airport choices rejected, arrival lock, passenger primary unchanged',()=>{
 const s=createRegionalFlightState({from:'PURI'})
 assert(!selectRegionalArrival(s,'PURI-2'))
 assert(!selectRegionalArrival(s,'garbage'))
 for(let i=0;i<2500&&s.stage!=='cruise';i++)stepRegionalFlight(s,.05)
 assert(selectRegionalArrival(s,'BBS-2'))
 stepRegionalFlight(s,.08,{steer:.8});assert(!s.autopilot)
 assert.equal(s.arrivalRunwayId,'BBS-2');assert(engageRegionalAutopilot(s));assert.equal(s.route.arrivalRunwayId,'BBS-2')
 for(let i=0;i<4000&&s.stage!=='descent';i++)stepRegionalFlight(s,.1)
 assert(!canSelectRegionalArrival(s));assert(!selectRegionalArrival(s,'BBS-3'));assert.equal(s.route.arrivalRunwayId,'BBS-2')
 const p=createRegionalFlightState({mode:'passenger',arrivalRunwayId:'BBS-3'})
 assert.equal(p.arrivalRunwayId,'BBS-1');assert(!canSelectRegionalArrival(p));assert(!selectRegionalArrival(p,'BBS-3'))
 stepRegionalFlight(p,.1,{steer:.8});assert(p.autopilot)
})
