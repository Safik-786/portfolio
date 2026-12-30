import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_STATION_PARKING as P,bbsTerminalWorld,bbsTerminalLocal,bbsStationParkingClearance,bbsStationParkingSurface,bbsStationConnectorAt,bbsNorthBridgeGround,BBS_ACCESS_Y,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {openRoadClearance,locateOpenRoad} from '../src/three-world/regional/openRoadLayout.js'
import {BBS_BUS_STOPS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {newCar,stepCar} from '../src/three-world/roadLayout.js'
const scene=new THREE.Group(),road=makeBbsStationRoad(scene,{northExtension:true,connectorOnly:true});road.setOrigin({x:0,z:0});scene.updateMatrixWorld(true)
const model=road.root.getObjectByName('Dedicated BBS visitor pickup and parking'),asphalt=model.getObjectByName('continuous connected public road · off-street pickup and parking court'),walk=model.getObjectByName('pedestrian pavement · protected station parking promenade')
assert(model&&asphalt&&walk)
const ray=new THREE.Raycaster()
function actual(mesh,x,z,y=BBS_ACCESS_Y){const p=bbsTerminalWorld(x,z);ray.set(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));return ray.intersectObject(mesh,true).some(h=>Math.abs(h.point.y-y)<.025)}
for(const r of [...P.stalls,...P.dropoffs,P.accessible]){
 const x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2,p=bbsTerminalWorld(x,z)
 assert(r.x1-r.x0>=3.05-.001&&r.z1-r.z0>=3.25-.001,'full-sized usable bay')
 assert(actual(asphalt,x,z)&&bbsStationParkingSurface(p.x,p.z)===BBS_ACCESS_Y&&openRoadClearance(p.x,p.z,.155)>1.1,'every painted bay is really supported and driveable')
 assert(locateOpenRoad(p.x,p.z,null,.155)?.parking,'actual regional driving projection recognizes parking')
 assert(!fleetReserved(p.x,p.z,3),'no overlap with existing rental fleet')
 assert(BBS_BUS_STOPS.flatMap(s=>s.bays).every(b=>Math.hypot(b.center.x-p.x,b.center.z-p.z)>17),'visitor court outside scheduled bus bays')
}
assert.equal(P.stalls.length,9);assert.equal(P.dropoffs.length,3)
function sweep(points,mode){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.2);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,p=bbsTerminalWorld(x,z)
 const floor=bbsNorthBridgeGround(p.x,p.z,.24);assert(floor!==null&&floor>=BBS_ACCESS_Y&&floor<=BBS_ACCESS_Y+.061,'continuous grounded route '+x+','+z)
 if(mode==='car')assert(openRoadClearance(p.x,p.z,.155)>1.0,'vehicle clearance through curb and aisle')
 assert(actual(road.root,x,z,floor),'real geometry under route')
}}}
sweep([[43.25,31],[43.25,15.6],[52,15.6],[82.75,15.6],[82.75,31]],'car')
sweep([[52,20.7],[52,23.4],[29,23.4],[22,23.4],[6,23.4]],'foot')
sweep([[55,9],[55,5.3],[38.4,5.3],[38.4,23.4],[29,23.4]],'foot')
for(const [x,z] of [[38.4,12.5],[60,5.3],[32,23.4]]){const p=bbsTerminalWorld(x,z);assert(actual(walk,x,z,bbsStationParkingSurface(p.x,p.z))&&bbsStationParkingClearance(p.x,p.z)<0&&openRoadClearance(p.x,p.z,.155)<0,'protected footway is not drivable asphalt')}
// Actual car dynamics through the inbound throat into the parking court.
const a=bbsTerminalWorld(43.25,31),b=bbsTerminalWorld(43.25,15.6),car=newCar({...a,heading:Math.atan2(b.x-a.x,b.z-a.z)});car.index=0;car.roadClearance=(x,z)=>openRoadClearance(x,z,.155)
for(let i=0;i<300&&bbsTerminalLocal(car.x,car.z).z>15.6;i++)stepCar(car,.36,0,1/60)
const p=bbsTerminalLocal(car.x,car.z);assert(p.z<18.4&&p.z>6.5&&Math.abs(p.x-43.25)<.6,'actual car enters lot from boulevard')
// Unpaid visitor traverses the real station access solver without teleport,
// including the dedicated promenade and driveway crossing. Active city
// infrastructure uses the actual pier/body collision checks.
const city=createBbsCityTransit(scene,{districts:false,roadGroundOverride:bbsNorthBridgeGround}),visitor=createPrivateTerminalVisit({x:29,z:23.4,accessSurface:bbsNorthBridgeGround,externalBlocked:(x,z,r,y)=>city.blocksFoot(x,z,r,y)})
visitor.access.paid=false;visitor.foot.y=BBS_ACCESS_Y
function go(x,z){for(let i=0;i<1000;i++){const dx=x-visitor.foot.x,dz=z-visitor.foot.z,d=Math.hypot(dx,dz);if(d<.09)return;city.update(0,{x:0,z:0},bbsTerminalWorld(visitor.foot.x,visitor.foot.z));visitor.update(Math.min(.05,d/3),{forward:1,orbit:Math.atan2(dx,dz),pace:3})}assert.fail('actual visitor route blocked '+JSON.stringify({x,z,foot:visitor.foot}))}
for(const p of [[38.4,23.4],[52,23.4],[52,20.4],[52,23.4],[38.4,23.4],[29,23.4]])go(...p)
city.release()
road.release();assert.equal(scene.children.length,0)
console.log('PASS dedicated BBS pickup + 10 parking bays, full-size supported spaces, physically protected pedestrian approaches, real vehicle movement and no bus/fleet overlap')
