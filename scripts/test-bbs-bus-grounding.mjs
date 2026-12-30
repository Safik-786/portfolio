import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_BUS_STOPS,bbsBusRoute,bbsBusBayForHeading,bbsBusVehiclePose} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {createBbsCityTransit,makeBbsBusTimetable,bbsServiceBusAt,bbsBusesOverlap} from '../src/three-world/regional/bbsCityTransit.js'
import {createBbsBusGround} from '../src/three-world/regional/bbsBusGround.js'
import {bbsNorthBridgeGround,bbsNorthBridgeBusRise,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
const s=BBS_BUS_STOPS.find(s=>s.id==='bhubaneswar-station'),route=bbsBusRoute(s.id,'nandankanan'),bay=bbsBusBayForHeading(s.id,route.at(0).heading)
const scene=new THREE.Group(),origin={...s.roadPoint},observer={...s.anchor,y:.24},road=makeBbsStationRoad(scene,{northExtension:true}),transit=createBbsCityTransit(scene,{districts:true,roadGroundOverride:bbsNorthBridgeGround,busRise:bbsNorthBridgeBusRise})
road.setOrigin(origin)
const ground=createBbsBusGround({roadGroundOverride:bbsNorthBridgeGround,busRise:bbsNorthBridgeBusRise})
assert(ground.bayTop(bay)>.24,'raised bay deck above actual station pavement')
const ray=new THREE.Raycaster(),supportMeshes=[]
let forecourtHits=0
function support(x,z,ceiling){ray.set(new THREE.Vector3(x-origin.x,ceiling,z-origin.z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObjects(supportMeshes,false)[0];if(hit?.object.name==='Continuous BBS station public forecourt extension')forecourtHits++;return hit?.point.y??null}
function wheels(bus){const points=[];for(const w of bus.children.filter(o=>o.name==='Rolling wheel')){const tire=w.children.find(o=>o.name==='Tire');assert(tire);const bounds=new THREE.Box3().setFromObject(tire,true);const c=w.getWorldPosition(new THREE.Vector3());const h=support(c.x+origin.x,c.z+origin.z,c.y+.12);if(h!==null)points.push({error:bounds.min.y-h,height:h})}return points}
let maxGap=0,lowest=Infinity,checked=0,stableSteps=0,old=new Map(),maxSpeed=0,maxVisible=0
for(let i=0;i<800;i++){
 transit.update(.15,origin,observer)
 const poses=transit.busTraffic(),next=new Map(poses.map(p=>[p.id,p]));maxVisible=Math.max(maxVisible,poses.length)
 for(const p of poses){assert(!poses.some(q=>q!==p&&bbsBusesOverlap(p,q)),'no actual shell overlap among autonomous buses');const before=old.get(p.id);if(before){const d=Math.hypot(before.x-p.x,before.z-p.z);maxSpeed=Math.max(maxSpeed,d/.15);assert(d<2.8,'persistent identity never teleports between adjacent bays');stableSteps++}}
 old=next;if(i%15||i<1)continue
 scene.updateMatrixWorld(true);supportMeshes.length=0
 scene.traverseVisible(o=>{if(o.isMesh&&/^(continuous connected public road|Continuous BBS station public forecourt extension|pedestrian pavement|landscaped access road verge|Connected mapped transit carriageway|Walkable transit pavement|Continuous streamed city terrain)|Solid grounded bus pull-off asphalt|Solid continuous passenger pavement/.test(o.name))supportMeshes.push(o)})
 scene.traverseVisible(o=>{if(o.name.startsWith('Autonomous Mo Bus service '))for(const q of wheels(o)){checked++;maxGap=Math.max(maxGap,q.error);lowest=Math.min(lowest,q.error)}})
}
console.log({checked,forecourtHits,maxGap,lowest,maxSpeed,maxVisible,stableSteps})
assert(forecourtHits>0,'actual rendered raised station forecourt participates in tyre support raycasts')
assert(maxVisible>=2&&stableSteps>400,'real scheduled vehicles remain visible across updates')
assert(checked>100,'sample actual rendered wheel/ground pairs')
assert(lowest>-.09,'no wheel sinks materially into rendered support')
assert(maxGap<.10,'no wheel visibly levitates over rendered support')
// Timetable remains 60s staggered and route boundaries are physically continuous.
for(const line of makeBbsBusTimetable()){assert.equal(line.period%60,0);for(const p of line.trips){const a=bbsServiceBusAt(line,p.t0-.002),b=bbsServiceBusAt(line,p.t0+.002);assert(Math.hypot(a.x-b.x,a.z-b.z)<.11,'turnaround never teleports');assert(bbsServiceBusAt(line,p.t1+1).doors)}}
assert(transit.surface(bay.waiting.x,bay.waiting.z,.25)!==null,'shelter waiting point supported')
assert(!transit.blocksFoot(bay.waiting.x,bay.waiting.z,.25),'no hidden shelter collision on passenger approach')
transit.release();road.release();assert.equal(scene.children.length,0)
console.log('PASS grounded station fleet, persistent schedules, safe headway, continuous turnarounds, solid bay surfaces and shelter access')
