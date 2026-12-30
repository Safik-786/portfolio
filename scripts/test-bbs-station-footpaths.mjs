import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_STATION_PROTECTION as F,BBS_STATION_PARKING as P,bbsTerminalWorld,bbsStationBarrierAt,bbsStationBarrierClearance,bbsStationParkingSurface,bbsStationParkingGrade,bbsPublicRailTerminalSurface,bbsNorthBridgeGround,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {openRoadClearance,openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
import {bbsCityRoadGround} from '../src/three-world/regional/bbsCityRoadScene.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
const root=new THREE.Group(),r=makeBbsStationRoad(root,{northExtension:true,connectorOnly:true});r.setOrigin({x:0,z:0});root.updateMatrixWorld(true)
const court=r.root.getObjectByName('Dedicated BBS visitor pickup and parking'),rail=court.getObjectByName('Connected continuous low pedestrian guard rails'),median=court.getObjectByName('Raised pedestrian refuge median · solid round curb'),walk=court.getObjectByName('pedestrian pavement · protected station parking promenade'),studs=court.getObjectByName('Raised tactile guide and curb crossing warning studs')
assert(rail.isInstancedMesh&&studs.isInstancedMesh&&studs.count>400&&median&&walk)
const ray=new THREE.Raycaster(),solid=(mesh,x,z,y,t=.025)=>{const p=bbsTerminalWorld(x,z);ray.set(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));return ray.intersectObject(mesh,true).some(h=>Math.abs(h.point.y-y)<t)}
const city=createBbsCityTransit(root,{districts:false,roadGroundOverride:bbsNorthBridgeGround});city.update(0,{x:0,z:0},bbsTerminalWorld(55,23.4))
for(const k of [...F.medians,...F.rails]){
 const x=(k.a[0]+k.b[0])/2,z=(k.a[1]+k.b[1])/2,p=bbsTerminalWorld(x,z)
 assert(bbsStationBarrierAt(p.x,p.z,.24)&&bbsStationBarrierClearance(p.x,p.z)<0,'actual barrier has signed collision')
 assert(openRoadClearance(p.x,p.z,.155)<0&&openFootClearance(p.x,p.z,.155)<0,'no driving or walking through physical barrier, including fallback roads')
 assert.equal(bbsNorthBridgeGround(p.x,p.z,.24),null);assert.equal(bbsCityRoadGround(p.x,p.z,.24,.24),null);assert.equal(bbsPublicRailTerminalSurface(p.x,p.z,.24),null);assert(city.blocksFoot(p.x,p.z,.24,.24))
 if(F.medians.includes(k))assert(solid(median,x,z,.38),'visible fully solid curb refuge')
 else{
  const a=bbsTerminalWorld(x,z),b=bbsTerminalWorld(x+(k.b[1]-k.a[1])*.08,z-(k.b[0]-k.a[0])*.08),v=new THREE.Vector3(a.x-b.x,0,a.z-b.z).normalize()
  const base=k.median?.38:(Math.abs(x-29.85)<.1?.24:bbsStationParkingGrade(a.x,a.z))
  ray.set(new THREE.Vector3(b.x,base+.43,b.z),v);ray.far=10
  assert(ray.intersectObject(rail,true).some(h=>Math.hypot(h.point.x-a.x,h.point.z-a.z)<.15),'actual low steel guard horizontal beam')
  ray.far=Infinity
 }
}
let last=null
// Accessible ramp: walking from a flush driveway onto a raised path.
// Actual path floor and physics share the continuous 6cm height function.
for(let x=45.7;x<=49.4;x+=.1){
 const p=bbsTerminalWorld(x,23.4),y=bbsStationParkingSurface(p.x,p.z,.24)
 assert(y!==null&&solid(walk,x,23.4,y),'actual continuous ramp and pedestrian surface')
 if(last!==null)assert(Math.abs(y-last)<=.009,'maximum 7.5% gradient on accessible route');last=y
}
const raised=bbsTerminalWorld(52,23.65),flush=bbsTerminalWorld(43.25,23.4);assert(Math.abs(bbsStationParkingSurface(raised.x,raised.z)-.30)<.001);assert.equal(bbsStationParkingSurface(flush.x,flush.z),.24)
for(const m of P.mouths){const x=(m.x0+m.x1)/2,p=bbsTerminalWorld(x,23.4);assert(!bbsStationBarrierAt(p.x,p.z,.35)&&openRoadClearance(p.x,p.z,.155)>1&&openFootClearance(p.x,p.z,.155)>.25,'actual open driveway and pedestrian crossing')}
const v=createPrivateTerminalVisit({x:52,z:23.4,accessSurface:bbsNorthBridgeGround,externalBlocked:(x,z,r,y)=>city.blocksFoot(x,z,r,y)});v.access.paid=false;v.foot.y=.30
// User can freely walk along the promenade, but cannot cross the actual
// low guard. No invisible floating floor or ghost-through behavior.
for(let i=0;i<50;i++)v.update(.05,{forward:1,orbit:0,pace:3})
assert(v.foot.z<24.4,'physical median blocks a real walking avatar approaching from its promenade')
city.release();r.release();assert.equal(root.children.length,0)
console.log('PASS BBS continuous ramp grade, solid median/railing raycasts, all foot/car collision entry points, accessible crossings and tactile details.')
