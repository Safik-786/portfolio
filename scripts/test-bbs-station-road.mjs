import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
import {BBS_STATION_ACCESS_POINTS,BBS_STATION_CONNECTOR_POINTS,bbsTerminalWorld,bbsStationRoadContains,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {OLD_TOWN_BBS,OLD_TOWN_RETURN_POINTS,OLD_TOWN_RETURN_GATE} from '../src/three-world/regional/oldTownRoute.js'
import {REGIONAL_RAIL_LENGTH,regionalRailwayAt} from '../src/three-world/regional/regionalRailwayRoute.js'
const p=regionalRailwayAt(REGIONAL_RAIL_LENGTH)
assert.deepEqual(BBS_STATION_CONNECTOR_POINTS.at(-1),OLD_TOWN_BBS.publicApproach)
assert.deepEqual(BBS_STATION_ACCESS_POINTS.at(-1),OLD_TOWN_RETURN_POINTS.at(-1))
assert(Math.hypot(BBS_STATION_ACCESS_POINTS.at(-1).x-OLD_TOWN_RETURN_GATE.x,BBS_STATION_ACCESS_POINTS.at(-1).z-OLD_TOWN_RETURN_GATE.z)<.01)
for(let i=1;i<BBS_STATION_CONNECTOR_POINTS.length;i++){
 const a=BBS_STATION_CONNECTOR_POINTS[i-1],b=BBS_STATION_CONNECTOR_POINTS[i]
 if((a.x-p.x)*(b.x-p.x)<=0)assert(Math.max(a.z,b.z)<p.z-130,'road passes beyond extended track buffer')
 assert(bbsStationRoadContains((a.x+b.x)/2,(a.z+b.z)/2))
}
const forecourt=bbsTerminalWorld(0,16);assert(bbsStationRoadContains(forecourt.x,forecourt.z))
assert(!bbsStationRoadContains(p.x,p.z),'road does not permit walking on tracks')
const scene=new THREE.Group(),road=makeBbsStationRoad(scene)
assert(road.root.children.length<=9);assert(!road.root.getObjectByName('Bhubaneswar roadside houses and buildings'),'legacy mapped-city buildings suppressed to prevent duplicates');const streets=createBbsCityRoadScene(scene,{includeHighway:false});streets.update(forecourt,forecourt);assert(streets.frontageStats.buildings>80,'actual new streamed station frontage');streets.release();road.setOrigin({x:10,z:20},false);assert.equal(road.root.visible,false);road.release();assert(!scene.children.includes(road.root))
console.log('PASS BBS station forecourt connected to mapped NH316 return road with a track-end clearance and matching walkable surface')
