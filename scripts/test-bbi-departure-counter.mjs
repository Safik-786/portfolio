import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBI_PUBLIC_LOBBIES,bbiDepartureCounterAt} from '../src/three-world/regional/bbiAirportVisit.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
const l=BBI_PUBLIC_LOBBIES[0],counter=l.amenities.find(a=>a.type==='counter'),p=l.world(counter.x,counter.z-counter.d/2-1.2),spawn=l.world(0,2.5)
assert(bbiDepartureCounterAt(p));assert(!bbiDepartureCounterAt(spawn))
const root=new THREE.Group()
const visitor=createRegionalFlightRide(root,{mode:'private',from:'BBS',groundVisitor:{...spawn,heading:Math.atan2(l.n.x,l.n.z)},scenery:false,autopilot:false})
assert(visitor.status().airVisitor&&!visitor.status().airCanReturn);assert(!visitor.boardReturn());assert(!visitor.guideToPlane())
assert(visitor.guideToCounter())
for(let i=0;i<1000&&visitor.status().airGuiding;i++)visitor.update(.12)
assert(visitor.status().airCounter,'visitor physically reaches ticket counter: '+JSON.stringify(visitor.foot))
const actual={...visitor.foot};visitor.release()
for(const mode of ['passenger','private']){
 const r=createRegionalFlightRide(root,{mode,from:'BBS',groundDeparture:actual,scenery:false,autopilot:false})
 assert(r.foot&&Math.hypot(r.foot.x-p.x,r.foot.z-p.z)<.5)
 assert(!r.status().airVisitor)
 if(mode==='passenger'){assert(r.status().airTicket&&!r.status().airScanned);assert(!r.boardReturn());assert(!r.scanTicket());assert(r.guideToTerminal())
  for(let i=0;i<1000&&r.status().airGuiding;i++)r.update(.12)
  assert(r.status().airNearTicket,'actual path to existing terminal scan')
  assert(r.scanTicket());assert(r.status().airScanned)
 }else{assert(r.status().airPilotId);assert(!r.boardReturn());assert(r.guideToPlane())}
 r.release()
}
console.log('BBI unpaid visitor physically reaches service desk; real passenger ticket & terminal scan / pilot ID issue through regional airfield controller PASS')
