import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRailAccess,RAIL_GATE_Z,RAIL_GATE_LANES,RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z,buyRailAccess,requestRailGate,stepRailAccess,railAccessWalkable,completeRailCrossing,canBoardRailAccess} from '../src/three-world/intercity/intercityFareAccess.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createTransportController} from '../src/three-world/transportController.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const access=createRailAccess()
assert(!requestRailGate(access,0,RAIL_GATE_OUTER_Z),'no ticket cannot scan')
for(let x=-59;x<60;x+=.5)assert(!railAccessWalkable(access,x,-40),'entire paid area blocked without valid scan')
assert(!buyRailAccess(access,'invalid'))
assert(buyRailAccess(access,'platform'));assert(!railAccessWalkable(access,0,-40),'purchase alone never admits')
assert(!requestRailGate(access,18,RAIL_GATE_OUTER_Z),'must be at reader')
assert(requestRailGate(access,0,RAIL_GATE_OUTER_Z));assert(!railAccessWalkable(access,0,RAIL_GATE_Z))
assert(stepRailAccess(access,.6));assert(railAccessWalkable(access,0,RAIL_GATE_Z));assert(!railAccessWalkable(access,6.25,RAIL_GATE_Z));assert(!railAccessWalkable(access,0,-40),'cannot enter paid area before crossing')
assert.equal(completeRailCrossing(access,0,RAIL_GATE_INNER_Z),'entry')
assert(access.paid&&!canBoardRailAccess(access));assert(railAccessWalkable(access,15,-40))
stepRailAccess(access,.6);assert(requestRailGate(access,0,RAIL_GATE_INNER_Z));stepRailAccess(access,.6);assert.equal(completeRailCrossing(access,0,RAIL_GATE_OUTER_Z),'exit')
assert(!access.paid&&!access.ticket)
const yard=makeIntercityRailYard();yard.root.updateMatrixWorld(true);assert.equal(yard.platforms.length,4);assert.equal(yard.trains.length,3)
const privateTrain=yard.trains.find(t=>t.type==='private');assert(privateTrain&&privateTrain.track===2&&privateTrain.model.root.position.z===-69);assert.equal(privateTrain.model.cars.length,5)
assert.equal(yard.fareGates.length,6);for(const x of RAIL_GATE_LANES)assert.equal(yard.fareGates.filter(g=>g.lane===x).length,2)
const gates=yard.fareGates.filter(g=>g.lane===0),before=gates.map(o=>o.leaf.position.x);yard.setFareGate(0,1);assert(gates[0].leaf.position.x<before[0]&&gates[1].leaf.position.x>before[1]);assert.equal(yard.fareGates.find(g=>g.lane===6.25&&g.side===-1).led.material.color.getHex(),0xe24539);yard.release()
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};scene.add(avatar.root)
let ui={},boarded=null
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,onIntercityBoard:type=>{boarded=type;return true},walkTo(end){assert(t.walkable(...end),'reachable actual gate waypoint');player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
const world=(x,z)=>[-360-x,-796.5-z]
assert(t.teleportTo('landmark:central'))
for(const ax of [-47,47]){assert(t.walkable(...world(ax,23)),'annex entry');assert(t.walkable(...world(ax,13)),'annex interior')}
assert(!t.walkable(...world(0,-39)));assert(!t.outdoorWalkable(...world(0,-39)))
t.intercityBoard();assert(!boarded)
t.goIntercityTickets();t.buyIntercityTicket('private');assert.equal(ui.intercityTicket,'private');t.goIntercityPlatform();assert(ui.intercityNearGate);assert(!ui.intercityGatePaid)
assert(!t.walkable(...world(0,-60)));assert(t.scanIntercityTicket());for(let k=0;k<12;k++){t.step(.05,{throttle:0,brake:0,steer:0},k);t.afterWalk()}
assert(ui.intercityGatePaid)
t.goIntercityPlatform();for(let k=0;k<30;k++){t.step(.05,{throttle:0,brake:0,steer:0},20+k);t.afterWalk()}assert(ui.intercityNearTrain);assert.equal(ui.intercityPlatform,3)
t.intercityBoard();for(let k=0;k<30&&!boarded;k++){t.step(.05,{},100+k);t.afterWalk()}assert.equal(boarded,'private');assert.equal(t.zone,null)
assert(t.teleportTo('landmark:central'));assert(t.arrivePrivateRailPlatform());assert(ui.intercityGatePaid,'private driver returns to paid platform');assert(!t.walkable(...world(0,RAIL_GATE_Z)),'returning driver cannot bypass ticket scan');t.goIntercityGate();for(let k=0;k<30;k++){t.step(.05,{},130+k);t.afterWalk()}assert(t.scanIntercityTicket());for(let k=0;k<12;k++){t.step(.05,{throttle:0,brake:0,steer:0},30+k);t.afterWalk()}assert(!ui.intercityGatePaid,'driver scans valid ticket before leaving station');
t.release();console.log('PASS: valid scanned travel/platform ticket only; animated gate, no side bypass, platform-only boarding exclusion, annex entries, and physical P3 private drive boarding')
