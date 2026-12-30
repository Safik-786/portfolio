import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_TICKET_KIOSKS,INTERCITY_HALL_COUNTERS,intercityTicketNearby} from '../src/three-world/intercity/intercityStationLayout.js'
import {createPrivateTerminalVisit,privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z,canBoardRailAccess} from '../src/three-world/intercity/intercityFareAccess.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false})
yard.root.updateMatrixWorld(true)
assert.equal(yard.counterStaff.mesh.count,3)
const get=n=>yard.root.getObjectByName(n)
assert.equal(get('BBS kiosk · continuous solid cabinet').count,4)
assert.equal(get('BBS counter · continuous stone cabinet').count,2)
assert.equal(get('BBS counter · polished solid worktop').count,2)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const k of INTERCITY_TICKET_KIOSKS){
 assert.equal(privateTerminalSurface(k.x,k.z,.24,.24),null)
 assert.equal(privateTerminalSurface(k.approach.x,k.approach.z,.24,.24),.24)
 ray.set(new THREE.Vector3(k.x,.30,k.approach.z),down);ray.far=.15
 assert(ray.intersectObject(yard.root,true).some(h=>Math.abs(h.point.y-.24)<.005),'real solid hall flooring')
 assert(intercityTicketNearby(k.x,k.z+k.d/2+2.25,.24,true,'BBS'))
 if(k.x>0)assert(!intercityTicketNearby(k.x,k.z-1,.24,true,'BBS'))
 assert(!intercityTicketNearby(k.x,k.z+k.d/2+2.55,.24,true,'BBS'))
 assert(!intercityTicketNearby(k.x,k.z+k.d/2+2.25,.24,true,'NAND'),'old terminal reach stays unchanged')
}
for(const d of INTERCITY_HALL_COUNTERS){assert.equal(privateTerminalSurface(d.x,d.z,.24,.24),null);assert.equal(privateTerminalSurface(d.x+(d.x<0?-2:2),d.z+d.d/2+1,.24,.24),.24)}
const visit=createPrivateTerminalVisit({x:0,z:RAIL_GATE_INNER_Z})
// Start on the paid platform with an arriving private service. Walk out via
// the actual scanner, purchase at each self-service kiosk, and re-enter.
const tick=(n=100)=>{for(let i=0;i<n;i++)visit.update(.05)}
assert(visit.scan());tick();assert(!visit.access.paid)
function walk(x,z){
 const path=findGroundRoute([visit.foot.x,visit.foot.z],[x,z],(a,b)=>visit.canWalk(a,b),.35)
 assert(path.length,'walkable route to ticket/gate')
 assert(visit.guideWaypoints(path.map(([x,z])=>({x,z}))))
 for(let i=0;i<500&&Math.hypot(visit.foot.x-x,visit.foot.z-z)>.15;i++)tick(1)
 assert(Math.hypot(visit.foot.x-x,visit.foot.z-z)<.2,'arrived on real connected floor')
}
for(const k of INTERCITY_TICKET_KIOSKS){
 walk(k.approach.x,k.approach.z)
 assert(visit.status().intercityNearTicket);assert(visit.buyPlatformTicket())
 walk(0,RAIL_GATE_OUTER_Z);assert(visit.scan());tick()
 assert(visit.access.paid);assert(!canBoardRailAccess(visit.access),'platform ticket never boards');assert(visit.scan());tick();assert(!visit.access.paid)
}
walk(-19,-23.4);assert(visit.status().intercityNearTicket);assert(visit.buyPlatformTicket())
const nand=makeIntercityRailYard({name:'Nandankanan Park Access',terminal:true,parked:false})
assert(!nand.root.getObjectByName('BBS kiosk · continuous solid cabinet'));assert(nand.root.getObjectByName('Ticket vending machine · brushed metal body'))
yard.release();nand.release()
console.log('PASS: four actual solid BBS kiosks, two staffed desks, floor contact, contextual front-only practical range, real walking/scan entry and exit for all four platform tickets; NAND unchanged.')
