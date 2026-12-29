import assert from 'node:assert/strict'
import * as THREE from 'three'
import {PURI_HIGHWAY_GATE,PURI_HIGHWAY_JUNCTION,atPuriHighwayGate} from '../src/three-world/regional/regionalGateway.js'
import {CITY_STREETS,canDrive} from '../src/three-world/roadLayout.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {planDrivingRoute,ROAD_DESTINATIONS} from '../src/three-world/cityDirections.js'
import {HIGHWAY_LENGTH,HIGHWAY_CROSS_SECTION,highwayAt,highwayTileRange,highwayMapSegment,toRegionalMeters,toLatLon} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS,regionalDestination} from '../src/three-world/regional/regionalDestinations.js'
import {planRegionalNavigation} from '../src/three-world/regional/regionalNavigation.js'
import {REGIONAL_MAP_ENTRIES} from '../src/three-world/regional/mapDestinations.js'
import {puriToOdisha,odishaToPuri,railToOdisha} from '../src/three-world/odishaMapCoordinates.js'
import {makeHighwayTile,createRegionalMaterials} from '../src/three-world/regional/regionalHighwayGeometry.js'
import {REGIONAL_RAIL_STATIONS,REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {compactCoordinate,sourceCoordinate} from '../src/three-world/regional/compactCorridor.js'
const gate=PURI_HIGHWAY_GATE,connector=CITY_STREETS.find(s=>s.access==='regional')
assert.equal(connector.x0,PURI_HIGHWAY_JUNCTION.x);assert.equal(connector.z1,PURI_HIGHWAY_JUNCTION.z)
const rails=makeGuardrailLayout()
for(let z=PURI_HIGHWAY_JUNCTION.z;z>=gate.z;z-=1){
 assert(canDrive(gate.x-2,z,Math.PI),'drivable connector '+z)
 assert(!rails.contains(gate.x-2,z,.8),'unblocked connector '+z)
}
assert(atPuriHighwayGate(gate.x,gate.z,Math.PI))
const route=planDrivingRoute({x:34,z:48},ROAD_DESTINATIONS.find(d=>d.id==='nh316'))
assert.deepEqual(route.points.at(-1),{x:gate.x,z:gate.z})
const p=highwayAt(0),q=puriToOdisha(gate)
assert(Math.hypot(p.x-q.x,p.z-q.z)<1e-8,'continuous city road/map seam')
const r=odishaToPuri(p);assert(Math.hypot(r.x-gate.x,r.z-gate.z)<1e-8)
const ids=['sakhigopal','dasia','pipili','dhauli','old-town'],stops=ids.map(regionalDestination)
for(let i=1;i<stops.length;i++)assert(stops[i].exit>stops[i-1].exit+250,'correct town order')
assert(stops.at(-1).exit>9500&&stops.at(-1).exit<10500,'approximately ten game kilometres to Bhubaneswar')
assert.equal(REGIONAL_MAP_ENTRIES.find(e=>e.id==='bhubaneswar').exit,stops.at(-1).exit)
assert.equal(planRegionalNavigation({},'bhubaneswar').length,stops.at(-1).exit)
for(const d of stops){
 const guide=planRegionalNavigation({},d.id==='old-town'?'lingaraj':d.id)
 assert(guide&&guide.firstBranch===d.id)
 const start=highwayAt(d.exit,d.entryLateral??-5.7)
 assert(Math.hypot(start.x-d.points[0].x,start.z-d.points[0].z)<.15,d.id+' road joins highway')
}
assert(HIGHWAY_LENGTH>stops.at(-1).exit,'urban approaches remain reachable beyond Bhubaneswar entry')
assert.equal(HIGHWAY_CROSS_SECTION.lanesPerSide,3)
for(const [x,z] of [[0,-100],[500,-15000],[1000,-23900],[4300,-34000],[4500,-44500],[6600,-54600]]){
 const p=compactCoordinate(x,z),s=sourceCoordinate(p.x,p.z);assert(Math.hypot(s.x-x,s.z-z)<1e-6)
}
for(const d of stops){
 const sign={id:d.id,name:d.name,exit:d.exit},tile=Math.floor((d.exit-85)/512)
 const materials=createRegionalMaterials(),model=makeHighwayTile(tile,materials,[sign])
 const board=model.getObjectByName('NH316 approach · '+d.name)
 assert(board&&board.children.length>=3,'physical approach sign '+d.name)
 model.traverse(o=>{o.geometry?.dispose();if(o.userData.ownedMaterial)o.material.dispose()});Object.values(materials).forEach(m=>m.dispose())
}
assert(REGIONAL_RAIL_LENGTH>10000&&REGIONAL_RAIL_LENGTH<19000,'rail journey uses compact parallel corridor')
assert.equal(REGIONAL_RAIL_STATIONS.length,5)
assert(REGIONAL_RAIL_STATIONS.every(s=>Number.isFinite(railToOdisha(s).x)))
console.log('PASS: NE junction, physical highway and map seam, five ordered corridor turnoffs, all signs, 10.2 km city gateway, shared compact rail gameplay')
