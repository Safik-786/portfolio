import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {extendedRailPose} from '../src/three-world/intercity/intercityJourney.js'
import {SAKHI_STATION_STOP,SAKHI_STATION_FRAME,SAKHI_PLATFORM_HEIGHT,SAKHI_BRIDGE_HEIGHT,SAKHI_STATION_SPURS,SAKHI_STATION_TEMPLE_POINT,SAKHI_STATION_HIGHWAY_POINT,sakhiStationGuide,sakhiStationSurface,sakhiStationWorld,sakhiStationLocal,sakhiStationRoadClearance} from '../src/three-world/regional/sakhigopalStationLayout.js'
import {openRoadClearance} from '../src/three-world/regional/openRoadLayout.js'
import {makeSakhigopalStationScene} from '../src/three-world/regional/sakhigopalStationGeometry.js'
import {sakhigopalInside} from '../src/three-world/regional/sakhigopalRoute.js'
for(const d of [-55,0,55])for(const tr of [0,1,2]){
 const p=extendedRailPose(SAKHI_STATION_STOP.distance+d,tr),q=sakhiStationLocal(p.x,p.z)
 assert(Math.abs(q.x-(1-tr)*12)<.001);assert(Math.abs(q.z-d)<.001)
}
for(const spur of SAKHI_STATION_SPURS){for(let i=1;i<spur.points.length;i++){const a=spur.points[i-1],b=spur.points[i];for(let j=0;j<=8;j++){const t=j/8,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(sakhiStationRoadClearance(x,z)>4.7);assert(openRoadClearance(x,z)>4.7,'driveable road geometry shares collision network')}}}
assert.equal(sakhiStationSurface(0,0,.92),null,'No pedestrian shortcut across tracks')
assert.equal(sakhiStationSurface(0,45,SAKHI_BRIDGE_HEIGHT),SAKHI_BRIDGE_HEIGHT,'Continuous high footbridge')
const root=new THREE.Group(),station=makeSakhigopalStationScene(root);station.setOrigin({x:SAKHI_STATION_FRAME.x,z:SAKHI_STATION_FRAME.z});root.updateMatrixWorld(true)
let draws=0,instances=0;root.traverse(o=>{if(o.isMesh)draws++;if(o.isInstancedMesh)instances+=o.count});assert(draws<75&&instances>900,'mobile batched station and village')
const vertical=new THREE.Raycaster()
for(const [x,z,height] of [[8.7,0,.92],[-8.7,0,.92],[0,45,SAKHI_BRIDGE_HEIGHT],[4.45,-53,.92],[4.45,0,.92+(SAKHI_BRIDGE_HEIGHT-.92)*53/98],[24.5,-53,.08]]){
 const p=sakhiStationWorld(x,z);vertical.set(new THREE.Vector3(p.x-SAKHI_STATION_FRAME.x,height+.18,p.z-SAKHI_STATION_FRAME.z),new THREE.Vector3(0,-1,0));vertical.far=.38;assert(vertical.intersectObject(root,true).some(v=>Math.abs(v.point.y-height)<.025),'solid station surface at '+[x,z,height])
}
station.release()
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
for(const [type,from,to] of [['blue','PURI','BBS'],['vande','BBS','PURI']]){
 const scene=new THREE.Group(),ride=createRegionalRailRide(scene,{type,from,to});const j=ride.journey;j.start()
 for(let i=0;i<2500&&!(j.state.station?.code==='SIL'&&j.state.phase==='dwell');i++)j.update(.15)
 assert.equal(j.state.station?.code,'SIL');assert(ride.status().intercityCanExit);assert(ride.requestExit());assert(j.held)
 for(let i=0;i<1000&&!ride.foot;i++)ride.update(.1)
 assert.equal(ride.foot?.code,'SIL');assert(ride.status().intercityVisitAvailable)
 const start=ride.status().intercityMap,boarding={...ride.foot}
 assert(ride.visitTemple())
 let visitedBridge=false
 for(let i=0;i<2500&&ride.status().intercityVisitTarget;i++){ride.update(.15);if(ride.foot.y>7.8)visitedBridge=true}
 assert(visitedBridge,'Grade-separated temple route physically walked bridge')
 assert(!ride.status().intercityVisitTarget,'Guide finished');assert(ride.status().intercityVisitorInsideTemple)
 const temple=ride.status().intercityMap
 assert(sakhigopalInside(temple.x,temple.z));assert(dist(start,temple)>800,'Map follows visitor rather than stationary train')
 assert(ride.returnToStation());for(let i=0;i<2500&&ride.status().intercityVisitTarget;i++)ride.update(.15)
 assert(ride.status().intercityCanReturn);assert(dist(ride.foot,boarding)<2)
 assert(ride.visitHighway());for(let i=0;i<2500&&ride.status().intercityVisitTarget;i++)ride.update(.15)
 assert(dist(ride.foot,SAKHI_STATION_HIGHWAY_POINT)<.25)
 assert(ride.returnToStation());for(let i=0;i<2500&&ride.status().intercityVisitTarget;i++)ride.update(.15)
 assert(ride.boardReturn());assert(!ride.foot&&!j.held);assert.equal(j.state.station.code,'SIL')
 for(let i=0;i<1000&&j.state.station?.code==='SIL';i++)j.update(.15)
 assert.equal(j.state.phase,'moving','Same original held train continues journey');ride.release()
}
console.log('PASS: Both-direction Sakhigopal exit, safe station footbridge and connected driveable Temple Road spurs, temple/NH316 guided walk, live map, return to held train, numbered platform solid floors and batched village')
