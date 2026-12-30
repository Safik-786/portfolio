import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailDrive} from '../src/three-world/intercity/privateRailDrive.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_END,BBS_NAND_RAIL_LENGTH,bbsNandRailAt,nandRailLocalToWorld} from '../src/three-world/regional/nandankananRailRoute.js'
import {NAND_ENTRY} from '../src/three-world/regional/nandankananRoute.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {keyAction} from '../src/three-world/keyboardControls.js'
const train=createPrivateRailDrive(),s=train.state
const driveTo=code=>{for(let i=0;i<15000&&s.phase!=='arrived';i++)train.update(.15,{throttle:1});assert.equal(s.station,code);assert.equal(s.speed,0)}
assert.equal(train.destination,'BBS');assert(!train.canContinue());driveTo('BBS')
assert.equal(s.distance,REGIONAL_RAIL_LENGTH);assert(train.canDisembark());assert(train.canContinue())
assert(train.continueJourney());assert.equal(train.destination,'NAND');assert.ok(Math.abs(train.legLength-BBS_NAND_RAIL_LENGTH)<1e-8)
driveTo('NAND');assert.equal(s.distance,BBS_NAND_RAIL_END);assert(train.canDisembark());assert(!train.canContinue())
assert(train.turnAround());driveTo('BBS');assert(train.continueJourney());driveTo('PURI');assert.equal(s.stationStops,4)
assert.equal(keyAction('n','privateRail'),'continueTrain')
// Jump to the exact arrival for expensive Three.js scene checks. Physical
// stop progression was tested above without per-frame mesh construction.
const scene=new THREE.Group(),ride=createPrivateRailRide(scene),state=ride.drive.state
Object.assign(state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0})
assert(ride.continueJourney());assert.equal(ride.status().intercityDestination,'NAND')
Object.assign(state,{distance:BBS_NAND_RAIL_END,phase:'arrived',station:'NAND',speed:0,physicalSpeed:0})
assert(ride.disembark());assert.equal(ride.status().intercityTerminal,'NAND');assert.equal(ride.foot.code,'NAND')
assert(ride.status().intercityTerminalGatePaid);assert(ride.boardReturn());for(let k=0;k<160&&ride.foot;k++)ride.update(.05);assert(!ride.foot);assert(ride.disembark())
assert(ride.guideExit())
for(let i=0;i<16000&&!ride.status().intercityTerminalGateNearby;i++)ride.update(.1)
assert(ride.status().intercityTerminalGateNearby)
assert(ride.scanTerminalGate())
for(let i=0;i<200&&!(!ride.status().intercityTerminalGatePaid);i++)ride.update(.1)
assert(!ride.status().intercityTerminalGatePaid)
assert(ride.guidePark())
for(let i=0;i<16000&&ride.status().privateRailGuiding;i++)ride.update(.1)
const p=nandRailLocalToWorld(ride.foot.x,ride.foot.z)
assert.ok(Math.hypot(p.x-NAND_ENTRY.x,p.z-NAND_ENTRY.z)<8,JSON.stringify({p,entry:NAND_ENTRY}))
const marker=ride.status().intercityMap;assert.equal(marker.x,p.x);assert.equal(marker.z,p.z)
assert(ride.guideParkReturn())
for(let i=0;i<16000&&ride.status().privateRailGuiding;i++)ride.update(.1)
assert(ride.status().intercityTerminalGateNearby)
assert(ride.scanTerminalGate())
for(let i=0;i<200&&(!ride.status().intercityTerminalGatePaid||ride.status().intercityTerminalGateMoving);i++)ride.update(.1)
assert(ride.status().intercityTerminalGatePaid)
assert(ride.guideParkReturn())
for(let i=0;i<2000&&ride.status().privateRailGuiding;i++)ride.update(.1)
for(let k=0;k<30&&!ride.status().intercityCanReturn;k++)ride.update(.05);assert(ride.boardReturn());for(let k=0;k<160&&ride.foot;k++)ride.update(.05);assert(!ride.foot)
assert(ride.turnAround());assert.equal(ride.status().intercityDestination,'BBS')
ride.release();assert.equal(scene.children.length,0)
console.log('PASS Puri-BBS unchanged, explicit private northbound continuation, return legs, Nandankanan platform exit, paid gate scan, walk to public zoo entrance, live marker and release')
