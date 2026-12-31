import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
import {bbsTerminalWorld} from '../src/three-world/intercity/bbsStationRoad.js'
import {footSimulationDelta} from '../src/three-world/mobileMovement.js'
const name='Bhubaneswar citywide transit service'
let count=0
for(const privateRide of [true,false]){
 const scene=new THREE.Group(),r=privateRide?createPrivateRailRide(scene):createRegionalRailRide(scene,{type:'vande',local:{x:-.85,z:-9.15}})
 assert(!r.root.getObjectByName(name),'prepared city detached during rail trip')
 if(privateRide){Object.assign(r.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});r.update(0);assert(r.disembark())}
 else{r.start();for(let i=0;i<2500&&!r.journey.state.finished;i++)r.journey.update(.15);r.update(.01);assert(r.requestExit());for(let i=0;i<2000&&!r.foot;i++)r.update(.15)}
 assert.equal(r.foot.code,'BBS')
 assert(!r.root.getObjectByName(name),'city hidden on paid platform')
 assert(r.guideRailExit());for(let n=0;n<2400&&!r.status().intercityTerminalGateNearby;n++)r.update(.1)
 assert(r.status().intercityTerminalGateNearby);assert(r.scanTerminalGate())
 for(let i=0;i<150;i++){r.update(.1);if(!r.status().intercityTerminalGatePaid&&!r.status().intercityTerminalGateMoving)break}
 assert(!r.status().intercityTerminalGatePaid)
 // The public scanner-to-hall lanes are verified solid and unobstructed.
 // Run away from the closed scanner and back, not into the metro pillars.
 let runs=0;for(let i=0;i<90;i++){const a={...r.foot},direction=i<45?0:Math.PI;r.update(1/30,{forward:1,orbit:direction,pace:3.6,running:true});if(Math.hypot(r.foot.x-a.x,r.foot.z-a.z)>.001)runs++}
 assert(runs>=85,'manual clear hall walk should not repeatedly stall '+runs)
 // Real scanner exit and public center guide. Compare bounded continuous
 // movement through the exact hall entry where transit used to allocate.
 assert(r.guideRailExit())
 let attached=null,prev={...r.foot},walked=0,freeze=0,last=null
 for(let i=0;i<2000&&r.status().stationGuide;i++){
  const dt=footSimulationDelta(i%5===0?.075:1/30,true);r.update(dt)
  const p=r.foot,d=Math.hypot(p.x-prev.x,p.z-prev.z),root=r.root.getObjectByName(name)
  if(d>.0001){walked+=d;count++}
  else if(r.status().stationGuide)freeze++
  assert(d<.58,'no teleport during moderate slow frames')
  if(root){if(attached)assert.equal(root,attached,'live city identity stable during walking');else{attached=root;const rd=root.getObjectByName('Streamed connected public city roads and terrain');assert(rd&&rd.children.filter(q=>q.name.startsWith('City road tile')).length>=25,'all nearby roads already built at first attach');assert(root.children.some(q=>q.name.startsWith('Odisha heritage electric double-decker')),'prewarmed bus pool attached')}} 
  prev={...p};last=r.status()
 }
 assert(attached&&walked>45);assert(!last.stationGuide,'continuous guided hall traversal completes '+JSON.stringify({privateRide,foot:r.foot,guide:last.stationGuide,freeze,walked}))
 assert(freeze<=25,'public obstruction recovery must remain bounded '+freeze)
 r.release();assert.equal(scene.children.length,0)
 console.log(privateRide?'private':'express',{walked,freeze,manualFramesMoving:runs,attached:true})
}
const root=new THREE.Group(),city=createBbsCityRoadScene(root,{incremental:true,includeHighway:false}),p=bbsTerminalWorld(0,-5),o={x:0,z:0}
city.update(o,p,true);assert.equal(city.activeTiles,25);assert.equal(city.pendingTiles,0)
const tileIdentity=()=>new Set(city.root.children.filter(x=>x.name.startsWith('City road tile'))),first=tileIdentity(),x=(Math.floor(p.x/384)+1)*384,z=p.z
// Walk back and forth on an arbitrary tile boundary: no teardown thrash.
for(let i=0;i<22;i++)city.update(o,{x:x+(i%2?1:-1),z})
const a=tileIdentity();assert.equal(a.size,25);for(const g of first)assert(a.has(g),'retained exact tile identity in border margin')
// Move beyond margin; at most one newly allocated road tile per update;
// old tile ring remains until all five entering tiles finish.
let prior=tileIdentity();for(let i=0;i<8;i++){city.update(o,{x:x+60,z});const next=tileIdentity(),newNodes=[...next].filter(n=>!prior.has(n));assert(newNodes.length<=1);prior=next}
assert.equal(city.activeTiles,25);assert.equal(city.pendingTiles,0)
city.release();assert.equal(root.children.length,0);assert(count>400)
console.log('PASS stationary station geometry and prepared city, physical rail scanner, manual movement, bounded frame delta and incremental hysteresis tile streaming')
