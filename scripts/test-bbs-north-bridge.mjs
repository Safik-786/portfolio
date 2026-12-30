import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_STATION_CONNECTOR_POINTS,bbsNorthBridgeGround,bbsNorthBridgeBusRise,makeBbsStationRoad,bbsTerminalWorld} from '../src/three-world/intercity/bbsStationRoad.js'
import {BBS_NAND_RAIL_START,bbsNandRailAt} from '../src/three-world/regional/nandankananRailRoute.js'
const q=bbsNandRailAt(BBS_NAND_RAIL_START+150)
assert.ok(bbsNorthBridgeGround(q.x,q.z)>8)
for(const track of [0,1,2]){
 const p=bbsNandRailAt(BBS_NAND_RAIL_START+150,track)
 assert.ok(bbsNorthBridgeGround(p.x,p.z)>7.5,'all running tracks have clearance for 6.65 m overhead masts and deck')
}
const first=bbsTerminalWorld(0,16);assert.equal(bbsNorthBridgeGround(first.x,first.z),.24)
let prev=.24,high=false
for(let i=1;i<BBS_STATION_CONNECTOR_POINTS.length;i++){
 const a=BBS_STATION_CONNECTOR_POINTS[i-1],b=BBS_STATION_CONNECTOR_POINTS[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.05)
 for(let j=1;j<=steps;j++){const t=j/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=bbsNorthBridgeGround(x,z)
  assert.ok(y!==null&&Math.abs(y-prev)<.025,'continuous walking ramp')
  assert.ok(Math.abs(y-(.24+bbsNorthBridgeBusRise(x,z)))<1e-8,'bus and walking surfaces remain aligned')
  high||=y>8;prev=y
 }
}
assert(high);assert.equal(prev,.24)
const root=new THREE.Group(),road=makeBbsStationRoad(root,{northExtension:true})
assert(road.root.children.some(o=>o.name==='Grade-separated BBS north connector bridge'))
road.release();assert.equal(root.children.length,0)
console.log('PASS BBS north connector elevated deck clears all three railway tracks, matching smooth walking/bus elevation and release')
