import assert from 'node:assert/strict'
import {mapCenter,mapTranslation,mapTargetOffset,LOCAL_MAP_WIDTH,LOCAL_MAP_HEIGHT} from '../src/three-world/mapTracking.js'
import {ROAD_DESTINATIONS,planDrivingRoute,followDrivingRoute} from '../src/three-world/cityDirections.js'
import {PURI_HIGHWAY_GATE,atPuriHighwayGate} from '../src/three-world/regional/regionalGateway.js'
import {REGIONAL_MAP_ENTRIES,REGIONAL_CITY_CHOICES,cityChoiceForRegion,searchMapDestinations} from '../src/three-world/regional/mapDestinations.js'
import {planRegionalNavigation} from '../src/three-world/regional/regionalNavigation.js'
import {HIGHWAY_LENGTH} from '../src/three-world/regional/regionalRoute.js'
for(const p of [{x:0,z:30},{x:500,z:-700},{x:1300,z:-1450}]){
 const v=mapCenter(p.x,p.z)
 assert.equal(v.x+p.x,LOCAL_MAP_WIDTH/2);assert.equal(v.z+p.z,LOCAL_MAP_HEIGHT/2)
 assert.match(mapTranslation(p.x,p.z),/^translate\(/)
}
assert.equal(mapTargetOffset(0,0,{x:10,z:20}),null)
const arrow=mapTargetOffset(0,0,{x:0,z:-900});assert(arrow&&arrow.z===32&&arrow.rotation===0)
const gate=ROAD_DESTINATIONS.find(d=>d.id==='nh316')
assert(atPuriHighwayGate(gate.x,gate.z,Math.PI),'route target is actual drive-through gateway')
for(const id of ['bhubaneswar','lingaraj','ravi-talkies','kalpana','state-museum','bhubaneswar-station','esplanade','rasulgarh','baramunda','nandankanan','biju-patnaik-airport','cave-hills']){
 const d=cityChoiceForRegion(id);assert(d,id);assert.equal(d.regionalId,id);assert.equal(d.x,PURI_HIGHWAY_GATE.x);assert.equal(d.z,PURI_HIGHWAY_GATE.z)
}
assert(searchMapDestinations(REGIONAL_CITY_CHOICES,'Bhubaneswar').some(d=>d.regionalId==='nandankanan'))
assert(REGIONAL_MAP_ENTRIES.find(d=>d.id==='bhubaneswar').exit>9500&&REGIONAL_MAP_ENTRIES.find(d=>d.id==='bhubaneswar').exit<11000)
const choice=cityChoiceForRegion('bhubaneswar-station'),r=planDrivingRoute({x:34,z:48},choice)
assert(r&&r.points.length>=2);assert.deepEqual(r.points.at(-1),{x:gate.x,z:gate.z})
const next=r.points[1],remain=followDrivingRoute(next,r);assert(remain&&remain.length<r.length);assert.deepEqual(remain.points.at(-1),r.points.at(-1))
assert.equal(followDrivingRoute({x:12000,z:11000},r),null)
console.log('Centered wide minimap, directional target indicator, all 12 matching regional map options, actual NH316 gateway and route reuse PASS')

const all=planRegionalNavigation({highwayDistance:0},'bhubaneswar-station')
assert.deepEqual(all.segments.map(s=>s.id),['highway','old-town'])
const forward=planRegionalNavigation({highwayDistance:2000},'bhubaneswar-station')
assert(Math.abs(all.length-forward.length-2000)<.001)
const esplanade=planRegionalNavigation({},'esplanade')
assert.deepEqual(esplanade.segments.map(s=>s.id),['highway','old-town','rasulgarh-district'])
const alternative=planRegionalNavigation({highwayDistance:15000},'esplanade')
assert.deepEqual(alternative.segments.map(s=>s.id),['highway','rasulgarh-gateway'])
const connected=planRegionalNavigation({routeId:'old-town',branchDistance:3000},'nandankanan')
assert.deepEqual(connected.segments.map(s=>s.id),['old-town','nandankanan-district'])
assert.equal(planRegionalNavigation({highwayDistance:15000},'baramunda'),null,'no fabricated U-turn')
assert.equal(planRegionalNavigation({routeId:'old-town',branchDistance:4000},'lingaraj'),null,'passed stop cannot be routed backwards')
console.log('Regional shortest available directed journey from actual position, connected city roads, alternate routes and passed turnoff handling PASS')
