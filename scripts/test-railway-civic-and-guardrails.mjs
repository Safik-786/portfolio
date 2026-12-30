import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeNationalFlagTexture,makeNationalFlag} from '../src/three-world/intercity/railwayCivicLandmark.js'
import {INDIA_FLAG,GRAND_CENTRAL_CIVIC,TERMINAL_CIVIC,SAKHI_CIVIC,civicFootprints} from '../src/three-world/intercity/railwayCivicLayout.js'
import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS,intercityYardHeight,intercityYardSurface,intercityYardWalkable,intercityWaitingSeats} from '../src/three-world/intercity/intercityStationLayout.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createRegionalRailStreamer} from '../src/three-world/intercity/regionalRailGeometry.js'
import {REGIONAL_RAIL_STATIONS} from '../src/three-world/regional/regionalRailwayRoute.js'
import {makeSakhigopalStationScene} from '../src/three-world/regional/sakhigopalStationGeometry.js'
import {SAKHI_STATION_FRAME,SAKHI_PLATFORM,SAKHI_BRIDGE,SAKHI_BRIDGE_HEIGHT,sakhiStationSurface} from '../src/three-world/regional/sakhigopalStationLayout.js'
import {sweepFootMovement} from '../src/three-world/mobileMovement.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {createTransportController} from '../src/three-world/transportController.js'
// Accurate documented colour bands, 3:2 proportions, 24 actual radial spokes.
const tex=makeNationalFlagTexture(),{data,width,height}=tex.image
assert.equal(INDIA_FLAG.width/INDIA_FLAG.height,1.5);assert.equal(width/height,1.5)
const pixel=(x,y)=>Array.from(data.slice((y*width+x)*4,(y*width+x)*4+3))
assert.deepEqual(pixel(3,3),[19,136,8]);assert.deepEqual(pixel(3,height-3),[255,153,51]);assert.deepEqual(pixel(3,height/2),[255,255,255]);assert.deepEqual(pixel(width/2,height/2),[0,0,128]);let runs=0,was=null
for(let i=0;i<=1440;i++){const a=(i+.5)/1440*Math.PI*2,r=29,n=pixel(Math.floor(width/2+Math.cos(a)*r),Math.floor(height/2+Math.sin(a)*r))[2]===128;if(n&&!was)runs++;was=n}
assert(runs===24||runs===25,`24 spokes on cloth; sample count ${runs}`);tex.dispose()
const waving=makeNationalFlag(),pos=waving.mesh.geometry.attributes.position,uv=waving.mesh.geometry.attributes.uv,old=pos.array.slice();waving.updateFlag(2.5)
let changes=0
for(let i=0;i<pos.count;i++){if(uv.getX(i)===0){assert.equal(pos.getX(i),0);assert.equal(pos.getY(i),old[i*3+1]);assert.equal(pos.getZ(i),0)}else if(Math.abs(pos.getZ(i)-old[i*3+2])>.001)changes++}
assert(changes>300,'cloth fly edge visibly moves while hoist remains fixed');waving.release()
for(const terminal of [false,true]){
 const yard=makeIntercityRailYard({parked:false,terminal}),site=terminal?TERMINAL_CIVIC:GRAND_CENTRAL_CIVIC
 assert.equal(yard.civic.root.position.x,site.x);assert.equal(yard.civic.root.position.z,site.z)
 assert(yard.civic.flag.mesh.material.side===THREE.DoubleSide);assert(yard.civic.flag.mesh.position.y>30)
 assert(yard.root.getObjectByName('Tall flagpole and India silhouette monument'));assert.equal(yard.civic.root.children.length,3)
 if(terminal){for(const o of civicFootprints(TERMINAL_CIVIC))assert(!intercityYardWalkable(o.x,o.z),'foundation is not walkable');assert(intercityYardWalkable(0,13),'terminal forecourt open');assert.equal(intercityYardSurface(0,13,.24),.24);assert(intercityYardWalkable(0,-4),'central entrance clear')}
 yard.release()
}
const station=makeSakhigopalStationScene(new THREE.Group());station.setOrigin(SAKHI_STATION_FRAME)
assert(station.root.getObjectByName('Indian national flag · flying tricolour'));assert.equal(station.civic.root.position.x,SAKHI_CIVIC.x)
for(const o of civicFootprints(SAKHI_CIVIC))assert.equal(sakhiStationSurface(o.x,o.z,.08),null)
assert.equal(sakhiStationSurface(SAKHI_CIVIC.x,SAKHI_CIVIC.z+4,.08),.08);station.release()
const streamer=createRegionalRailStreamer(new THREE.Group());for(const q of REGIONAL_RAIL_STATIONS.filter(s=>['PIPILI','DHAULI'].includes(s.code))){for(let i=0;i<3;i++)streamer.update(q.distance);assert(streamer.group.getObjectByName(q.name+' railway national flag plaza'),'flag outside every mapped railway stop')}streamer.release()
// The actual swept movement helper uses the supported height on every
// substep. A long boosted frame may follow the stair, but never a guardrail.
function sweep(p,dx,dz){sweepFootMovement(p,dx,dz,(x,z)=>intercityYardSurface(x,z,p.y)!==null,()=>{p.y=intercityYardHeight(p.x,p.z)})}
for(const p of INTERCITY_PLATFORMS){
 const avatar={x:B.stairStart-.6,z:p.z,y:p.height}
 sweep(avatar,15,0);assert(avatar.x>B.x-.2);assert.equal(avatar.y,B.height)
 sweep(avatar,-15,0);assert(avatar.x<B.stairStart);assert.equal(avatar.y,p.height)
 const midway={x:B.stairStart+6,z:p.z,y:intercityYardHeight(B.stairStart+6,p.z)};const above=midway.y
 sweep(midway,0,8);assert(midway.z<=p.z+B.stairHalf-.25+.001);assert.equal(midway.y,above,'stair side rail cannot drop to platform')
}
for(const [dx,dz] of [[8,0],[-8,0],[0,60],[0,-60]]){
 const p={x:B.x,z:-45,y:B.height};sweep(p,dx,dz);assert.equal(p.y,B.height);assert(Math.abs(p.x-B.x)<=B.halfWidth-.25+.001);assert(p.z>=B.back+.25-.001&&p.z<=B.front-.25+.001)
}
const crossing={x:B.x,z:INTERCITY_PLATFORMS[0].z,y:B.height};sweep(crossing,0,-36);assert.equal(crossing.y,B.height);sweep(crossing,-15,0);assert.equal(crossing.y,INTERCITY_PLATFORMS[3].height)
for(const side of [-1,1])for(const axis of [SAKHI_PLATFORM.rampX,SAKHI_BRIDGE.outerX]){
 const z=10,base=axis===SAKHI_PLATFORM.rampX?.92:.08,y=base+(SAKHI_BRIDGE_HEIGHT-base)*(z-SAKHI_BRIDGE.startZ)/(SAKHI_BRIDGE.endZ-SAKHI_BRIDGE.startZ),x=side*axis
 assert(Math.abs(sakhiStationSurface(x,z,y)-y)<.001)
 assert.equal(sakhiStationSurface(x+side*SAKHI_PLATFORM.rampHalf,z,y),null,'real ramp side boundary')
}
assert.equal(sakhiStationSurface(0,SAKHI_BRIDGE.z+SAKHI_BRIDGE.half+.3,SAKHI_BRIDGE_HEIGHT),null)
// Game's actual Grand Central controller with purchased/scanned platform
// ticket, real walk-sweep through the planned fourth-platform footbridge.
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};let ui={}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
const world=(x,z)=>[-360-x,-796.5-z];assert(t.teleportTo('landmark:central'));t.goIntercityTickets();t.buyIntercityTicket('platform');t.goIntercityGate();assert(t.scanIntercityTicket());for(let i=0;i<12;i++){t.step(.05,{throttle:0,brake:0,steer:0},i);t.afterWalk()};assert(ui.intercityGatePaid)
const start=world(30,INTERCITY_PLATFORMS[0].z),end=world(29,INTERCITY_PLATFORMS[3].z);player.set(start[0],t.onFootHeight(...start),start[1]);const route=findGroundRoute(start,end,t.walkable,.45);assert(route.length>0,'railway controller finds a real route via the bridge')
function moveTo(end){for(let i=0;i<3000;i++){const dx=end[0]-player.x,dz=end[1]-player.z,d=Math.hypot(dx,dz);if(d<.03)return true;const f=Math.min(1,.59/d);sweepFootMovement(player,dx*f,dz*f,t.walkableRailMovement,()=>{player.y=t.onFootHeight(player.x,player.z)})}return false}
for(const q of route)assert(moveTo(q),'actual boosted controller sweep follows route to fourth platform')
assert(Math.hypot(player.x-end[0],player.z-end[1])<.05)
const high=world(B.x,-45);player.set(high[0],t.onFootHeight(...high),high[1]);const highY=player.y
sweepFootMovement(player,-7,0,t.walkableRailMovement,()=>{player.y=t.onFootHeight(player.x,player.z)});assert.equal(player.y,highY,'controller does not fall from footbridge even on boost');assert(Math.abs(player.x-high[0])<1.4)
for(const seat of intercityWaitingSeats().filter(s=>s.id.startsWith('rail-concourse-'))){assert(t.walkable(...world(...seat.approach)),'real concourse seat approach')}
t.release()
console.log('PASS: correct tricolour/24 spokes and animated attached flag; three-draw civic plaza and grounded map; safe collision-aware footbridge/stairs, protected ramp edges, unobstructed terminal and seat approaches; scanned-ticket controller follows a real route with boost.')
