import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_HALL_SEATS,intercityWaitingSeats,intercityTicketNearby} from '../src/three-world/intercity/intercityStationLayout.js'
import {createPrivateTerminalVisit,privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {stationSeatRoot,stationSeatAvailable,STATION_SEAT} from '../src/three-world/stationSeatPose.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from '../src/three-world/intercity/intercityFareAccess.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false})
yard.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),get=n=>yard.root.getObjectByName(n)
const cushion=get('BBS lounge · rounded upholstery seat'),back=get('BBS lounge · rounded back cushion'),foot=get('BBS lounge · bolted steel foot'),pan=get('BBS lounge · formed seat pan'),pedestal=get('BBS lounge · grounded chassis pedestal')
for(const m of [cushion,back,foot,pan,pedestal])assert(m.isInstancedMesh&&m.count===12)
let batches=0,triangles=0
yard.root.traverse(m=>{if(m.isMesh&&m.name.startsWith('BBS lounge ·')){batches++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.count??1)}})
assert(batches<18&&triangles<30000,'bounded static detail')
const seatPoints=intercityWaitingSeats().filter(s=>s.id.startsWith('rail-concourse-'))
assert.equal(seatPoints.length,12)
for(const s of seatPoints){
 const [x,z]=s.approach,walk=(a,b)=>privateTerminalSurface(a,b,.24,.24,'BBS')!==null
 assert(walk(x,z));assert(!walk(s.x,s.z));assert(stationSeatAvailable(s,{x,y:.24,z},walk))
 ray.set(new THREE.Vector3(s.x,.24+STATION_SEAT.top+.04,s.z),down);ray.far=.08
 assert(ray.intersectObject(cushion).some(h=>Math.abs(h.point.y-(.24+STATION_SEAT.top))<.002),'actual seat top at avatar pelvis datum')
 ray.set(new THREE.Vector3(s.x,.48,s.z+STATION_SEAT.behind),down);ray.far=.25
 assert(ray.intersectObject(foot).some(h=>Math.abs(h.point.y-(.24+.07))<.002),'real bolted support')
 ray.set(new THREE.Vector3(x,.3,z),down);ray.far=.12
 assert(ray.intersectObject(yard.root,true).some(h=>Math.abs(h.point.y-.24)<.005),'solid floor beneath approach')
}
const visit=createPrivateTerminalVisit({x:0,z:RAIL_GATE_INNER_Z})
const tick=(n=100)=>{for(let i=0;i<n;i++)visit.update(.05)}
assert(visit.scan());tick();assert(!visit.access.paid)
function walk(x,z){
 const path=findGroundRoute([visit.foot.x,visit.foot.z],[x,z],(a,b)=>visit.canWalk(a,b),.35)
 assert(path.length);assert(visit.guideWaypoints(path.map(([x,z])=>({x,z}))))
 for(let i=0;i<600&&Math.hypot(visit.foot.x-x,visit.foot.z-z)>.11;i++)tick(1)
 assert(Math.hypot(visit.foot.x-x,visit.foot.z-z)<.16,'circulation physically reaches seat')
}
for(const s of seatPoints){
 walk(...s.approach);assert(visit.status().intercityWaitingSeat)
 assert(visit.toggleSeat());assert(visit.seated);const expected=stationSeatRoot(s)
 assert(Math.hypot(visit.foot.x-expected.x,visit.foot.z-expected.z)<.001)
 assert(Math.abs(visit.foot.y-expected.y)<.001)
 tick(5);assert(visit.toggleSeat());assert(!visit.seated)
 assert(Math.hypot(visit.foot.x-s.approach[0],visit.foot.z-s.approach[1])<.001)
}
walk(-19,-23.4);assert(visit.buyPlatformTicket());walk(0,RAIL_GATE_OUTER_Z);assert(visit.scan());tick();assert(visit.access.paid)
const nand=makeIntercityRailYard({name:'Nandankanan Park Access',terminal:true,parked:false})
assert(!nand.root.getObjectByName('BBS lounge · rounded upholstery seat'));assert(nand.root.getObjectByName('Waiting seat · upholstered sitting plane'))
yard.release();nand.release()
console.log('PASS: '+seatPoints.length+' real BBS lounge cushions, grounded pedestals, solid floor, physical arrival-to-waiting circulation, all sit/stand poses, nearby staffed ticket purchase and gate re-entry; '+batches+' instanced batches / '+triangles+' triangles; NAND unchanged.')
