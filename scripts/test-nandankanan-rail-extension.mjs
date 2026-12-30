import assert from 'node:assert/strict'
import * as THREE from 'three'
import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS,regionalRailwayTrip} from '../src/three-world/regional/regionalRailwayRoute.js'
import {extendedRailPose} from '../src/three-world/intercity/intercityJourney.js'
import {NAND_PARK,NAND_BOUNDARY} from '../src/three-world/regional/nandankananRoute.js'
import {BBS_NAND_RAIL_START,BBS_NAND_RAIL_END,BBS_NAND_RAIL_CENTERLINE,BBS_NAND_RAIL_STATIONS,BBS_NAND_RAIL_VISIBLE_START,BBS_NAND_RAIL_TILE_COUNT,BBS_NAND_RAIL_VISIBLE_END,NAND_RAIL_PARK_APPROACH,bbsNandRailAt,bbsNandRailTileRange,nandRailLocalToWorld,nandRailWorldToLocal} from '../src/three-world/regional/nandankananRailRoute.js'
import {makeNandRailTerminal,createNandRailStreamer,nandRailTerminalSurface} from '../src/three-world/intercity/nandankananRailGeometry.js'
const near=(a,b,t=.0001)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`)
assert.equal(BBS_NAND_RAIL_START,REGIONAL_RAIL_LENGTH)
assert.equal(regionalRailwayTrip('PURI','BBS').to,REGIONAL_RAIL_STATIONS.at(-1))
assert.equal(BBS_NAND_RAIL_STATIONS[0].code,'BBS')
assert.equal(BBS_NAND_RAIL_STATIONS.at(-1).fictional,true)
assert.ok(BBS_NAND_RAIL_END-BBS_NAND_RAIL_START>14000)
assert.ok(BBS_NAND_RAIL_CENTERLINE.every((p,i,a)=>!i||p.z<a[i-1].z))
for(const tr of [0,1,2])for(const direction of [1,-1]){
 for(const d of [0,40,120]){
  const old=extendedRailPose(BBS_NAND_RAIL_START+d,tr,direction),p=bbsNandRailAt(BBS_NAND_RAIL_START+d,tr,direction)
  near(old.x,p.x);near(old.z,p.z);near(old.tx,p.tx);near(old.tz,p.tz)
 }
 const end=bbsNandRailAt(BBS_NAND_RAIL_END,tr,direction),local=nandRailWorldToLocal(end.x,end.z)
 near(local.x,0);near(local.z,-45-12*tr)
}
let last=bbsNandRailAt(BBS_NAND_RAIL_START,1)
for(let d=BBS_NAND_RAIL_START+8;d<BBS_NAND_RAIL_END;d+=8){
 const p=bbsNandRailAt(d,1)
 assert.ok(Math.abs(Math.atan2(Math.sin(p.heading-last.heading),Math.cos(p.heading-last.heading)))<.06)
 near(Math.hypot(p.x-last.x,p.z-last.z),8,.06);last=p
}
assert.ok(BBS_NAND_RAIL_STATIONS.at(-1).x>Math.max(...NAND_BOUNDARY.map(p=>p.x)))
assert.deepEqual(NAND_RAIL_PARK_APPROACH.at(-1),NAND_PARK)
assert.equal(bbsNandRailTileRange(0).start,BBS_NAND_RAIL_VISIBLE_START)
assert.equal(bbsNandRailTileRange(BBS_NAND_RAIL_TILE_COUNT-1).end,BBS_NAND_RAIL_VISIBLE_END)
const world=new THREE.Group(),stream=createNandRailStreamer(world)
stream.update(BBS_NAND_RAIL_START+720,{x:100,z:300});assert.ok(stream.loaded.length<=5)
stream.update(BBS_NAND_RAIL_END,{x:-2000,z:-28000});assert.ok(stream.loaded.length<=5)
assert.equal(world.children.length,stream.loaded.length);stream.release();assert.equal(world.children.length,0)
const terminal=makeNandRailTerminal(world)
assert.ok(terminal.yard.signs.some(s=>s.name.includes('Park access')))
assert.ok(!terminal.yard.signs.some(s=>s.name.includes('PURI–BBS')))
const local=nandRailLocalToWorld(1,-39);near(nandRailTerminalSurface(local.x,local.z,.92),.92)
let y=.24
for(let i=1;i<NAND_RAIL_PARK_APPROACH.length;i++){
 const a=NAND_RAIL_PARK_APPROACH[i-1],b=NAND_RAIL_PARK_APPROACH[i]
 for(let j=0;j<=100;j++){const t=j/100;y=nandRailTerminalSurface(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,y);assert.notEqual(y,null)}
}
near(y,.08);terminal.release();assert.equal(world.children.length,0)
console.log('Nandankanan extension: original route preserved; seam, curves, yard alignment, approach, and bounded streamer verified')
