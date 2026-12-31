import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_METRO_STATIONS,bbsBusRoute} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {createBbsCityRoadScene,bbsCityRoadGround} from '../src/three-world/regional/bbsCityRoadScene.js'
import {mappedRouteElevation} from '../src/three-world/regional/bbsRoadCorridors.js'
import {FLYOVER_JUNCTIONS,highwayElevation} from '../src/three-world/regional/highwayFlyovers.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {makeBbsStationRoad,bbsStationRoadContains,bbsForecourtContains} from '../src/three-world/intercity/bbsStationRoad.js'
const scene=new THREE.Group(),roads=createBbsCityRoadScene(scene),stationRoad=makeBbsStationRoad(scene,{northExtension:true}),transit=createBbsCityTransit(scene,{districts:false}),hub=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station')
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const station of BBS_METRO_STATIONS){
 if(station===hub)continue
 const route=bbsBusRoute(hub.id,station.id)
 for(let i=0;i<=10;i++){
  const p=route.at(route.length*i/10),origin={x:p.x-120,z:p.z+40}
  roads.update(origin,p);stationRoad.setOrigin(origin,true,p);transit.prepareAt(origin,p);scene.updateMatrixWorld(true);assert.equal(roads.activeTiles,25)
  const carriageways=[],onStation=bbsStationRoadContains(p.x,p.z)||bbsForecourtContains(p.x,p.z)
  // Current public routes launch on the real railway forecourt / approach,
  // rendered by the separate station chunk, not by fallback city roads.
  scene.traverseVisible(o=>{if(o.isMesh&&(o.name==='Connected mapped transit carriageway'||o.name.includes('Solid grounded bus pull-off asphalt')||onStation&&['continuous connected public road','Continuous BBS station public forecourt extension'].includes(o.name)))carriageways.push(o)})
  ray.set(new THREE.Vector3(120,15,-40),down);ray.far=20
  assert(ray.intersectObjects(carriageways).length>0,station.name+' continuous roadway')
  if(mappedRouteElevation(p).y<.5)assert(bbsCityRoadGround(p.x,p.z)!==null||transit.surface(p.x,p.z)!==null,station.name+' physical ground')
 }
}
const f=FLYOVER_JUNCTIONS.at(-1),p=highwayAt(f.center),origin={x:p.x,z:p.z}
roads.update(origin,p);scene.updateMatrixWorld(true)
assert(highwayElevation(f.center)>6)
const deck=[],crossing=[];scene.traverse(o=>{if(o.name==='Supported NH316 flyover and parapets')deck.push(o);if(o.name==='Local crossroad underneath flyover')crossing.push(o)})
assert(deck.length&&crossing.length)
ray.set(new THREE.Vector3(0,15,0),down);ray.far=20
const above=ray.intersectObjects(deck).find(a=>a.point.y>5),below=ray.intersectObjects(crossing).find(a=>a.point.y<.2)
assert(above&&below&&above.point.y-below.point.y>5)
roads.release();stationRoad.release();transit.release();assert.equal(scene.children.length,0)
console.log('PASS: streamed city road graph at every district route, float-origin terrain, walkable pavement and existing physically separated NH flyover/crossing')
