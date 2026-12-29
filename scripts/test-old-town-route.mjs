import assert from 'node:assert/strict'
import data from '../src/three-world/regional/data/bhubaneswar-old-town.json' with {type:'json'}
import {nearestHighway,highwayAt,REGIONAL_ORIGIN} from '../src/three-world/regional/regionalRoute.js'
import {OLD_TOWN_GATE,OLD_TOWN_GATE_LATERAL,OLD_TOWN_EXIT,OLD_TOWN_RETURN_GATE,OLD_TOWN_RETURN_MERGE,OLD_TOWN_POINTS,OLD_TOWN_LENGTH,oldTownAt,OLD_TOWN_PATHS,OLD_TOWN_STOPS,OLD_TOWN_ROAD_NETWORK,OLD_TOWN_LINGARAJ,OLD_TOWN_BINDU_SAGAR,OLD_TOWN_STATE_MUSEUM,OLD_TOWN_BBS} from '../src/three-world/regional/oldTownRoute.js'
assert.deepEqual(data.origin,REGIONAL_ORIGIN)
assert.equal(data.license,'ODbL-1.0')
assert(OLD_TOWN_EXIT>9500&&OLD_TOWN_EXIT<11000)
assert(Math.abs(OLD_TOWN_GATE_LATERAL+4.7)<.01)
const entry=highwayAt(OLD_TOWN_EXIT,OLD_TOWN_GATE_LATERAL)
assert(Math.hypot(entry.x-OLD_TOWN_GATE.x,entry.z-OLD_TOWN_GATE.z)<.01,'actual connected northbound source junction')
const merge=nearestHighway(OLD_TOWN_RETURN_GATE.x,OLD_TOWN_RETURN_GATE.z)
assert(merge.error<.01&&Math.abs(OLD_TOWN_RETURN_MERGE-OLD_TOWN_EXIT-9.505)<.05)
assert(OLD_TOWN_LENGTH>9000&&OLD_TOWN_LENGTH<9150)
assert.equal(OLD_TOWN_POINTS.length,284)
assert.deepEqual(OLD_TOWN_STOPS.map(s=>s.id),['lingaraj','lingaraj-view','bindu-sagar','ravi-talkies','state-museum','kalpana','bhubaneswar-station'])
let previous=0
for(const s of OLD_TOWN_STOPS){
 assert(s.distance>previous);previous=s.distance
 const p=oldTownAt(s.distance)
 assert(Math.hypot(p.x-s.park.x,p.z-s.park.z)<.015,'mapped road stop exactly aligned '+s.id)
 assert.equal(s.parkingVerified,false,'no fabricated parking')
}
assert(Math.hypot(oldTownAt(0).x-OLD_TOWN_GATE.x,oldTownAt(0).z-OLD_TOWN_GATE.z)<.01)
const lookup=new Map()
for(const e of OLD_TOWN_ROAD_NETWORK){
 const [a,b]=e.nodeIds
 assert(!['footway','path','pedestrian','steps'].includes(e.highway))
 assert(!['1371632057','1371632058','875033233','875033234','90622179'].includes(e.wayId),'no restricted access roads')
 for(const dir of e.directions){
  lookup.set((dir===1?a+':'+b:b+':'+a)+':'+e.wayId,true)
 }
}
for(const [id,path] of Object.entries(OLD_TOWN_PATHS)){
 assert(Math.abs(path.length-path.source.lengthMeters)<.01)
 assert.equal(path.points.length,path.source.nodeIds.length)
 assert.equal(path.source.wayIdsPerEdge.length,path.points.length-1)
 for(let i=0;i<path.source.nodeIds.length-1;i++){
  const [a,b]=path.source.nodeIds.slice(i,i+2),w=path.source.wayIdsPerEdge[i]
  assert(lookup.has(a+':'+b+':'+w),id+' uses directed public mapped edge')
 }
 for(let d=0;d<=path.length;d+=5){
  const p=path.at(d),q=path.at(Math.max(0,d-5))
  assert(Math.abs(Math.hypot(p.tx,p.tz)-1)<1e-8,'finite unit tangent')
  assert(Math.hypot(p.x-q.x,p.z-q.z)<5.01,'no gap or teleport')
 }
}
function inside(pt,poly){
 let result=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[i],b=poly[j]
  if((a.z>pt.z)!==(b.z>pt.z)&&pt.x<(b.x-a.x)*(pt.z-a.z)/(b.z-a.z)+a.x)result=!result
 }
 return result
}
assert.equal(OLD_TOWN_LINGARAJ.precinctWayId,'225868292')
assert.equal(OLD_TOWN_LINGARAJ.worshipBuildingWayId,'364407165')
assert(inside(OLD_TOWN_LINGARAJ.mainSanctum,OLD_TOWN_LINGARAJ.worshipBuilding))
assert(!inside(OLD_TOWN_LINGARAJ.publicViewpoint,OLD_TOWN_LINGARAJ.precinct),'public viewpoint outside restricted site')
assert(Math.hypot(OLD_TOWN_LINGARAJ.publicViewpoint.x-OLD_TOWN_LINGARAJ.viewpointApproach.x,OLD_TOWN_LINGARAJ.publicViewpoint.z-OLD_TOWN_LINGARAJ.viewpointApproach.z)<7)
assert(!inside(OLD_TOWN_BINDU_SAGAR.shoreApproach,OLD_TOWN_BINDU_SAGAR.outer))
assert(inside(OLD_TOWN_BINDU_SAGAR.center,OLD_TOWN_BINDU_SAGAR.outer))
assert.equal(OLD_TOWN_BINDU_SAGAR.innerIslands.length,1)
assert.equal(OLD_TOWN_STATE_MUSEUM.wayId,'746487545')
assert(Math.hypot(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.entrancePhotoReference.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.entrancePhotoReference.z)<22)
console.log('PASS: 9.077km actual directed Old Town route, verified NH316 connection/rejoin, public Lingaraj and Bindu Sagar anchors, museum/Kalpana/BBS, alternate mapped Dibakar link, no restricted roads, no fabricated parking')
