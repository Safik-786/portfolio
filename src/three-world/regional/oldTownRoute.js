import data from './data/bhubaneswar-old-town.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,REGIONAL_ORIGIN} from './regionalRoute.js'

// All route vertices derive from publicly mapped, connected OSM road edges.
// Separate the road approach from the public/heritage landmark geometry.
export const OLD_TOWN_ATTRIBUTION='© OpenStreetMap contributors · ODbL 1.0'
export const OLD_TOWN_ROUTE_SOURCE=data.sourceUrl
const meters=p=>Object.freeze(toRegionalMeters(...p))
if(REGIONAL_ORIGIN[0]!==data.origin[0]||REGIONAL_ORIGIN[1]!==data.origin[1])throw new Error('Old Town and NH316 coordinate origins differ')
const ring=r=>Object.freeze(r.points.map(meters))
const centroid=points=>{
 const pts=points.slice(0,-1);let area=0,x=0,z=0
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],k=a.x*b.z-b.x*a.z;area+=k;x+=(a.x+b.x)*k;z+=(a.z+b.z)*k}
 if(Math.abs(area)<1e-9)return meters(data.landmarks.lingaraj.mainSanctumEstimate.coordinates)
 return Object.freeze({x:x/(3*area),z:z/(3*area)})
}
const bounds=pts=>Object.freeze({minX:Math.min(...pts.map(p=>p.x)),maxX:Math.max(...pts.map(p=>p.x)),minZ:Math.min(...pts.map(p=>p.z)),maxZ:Math.max(...pts.map(p=>p.z))})
const references=Object.fromEntries(data.stops.map(s=>[s.id,s]))
const approach=id=>meters(references[id].coordinates)
const l=data.landmarks.lingaraj,b=data.landmarks.binduSagar,m=data.landmarks.museum
const templePrecinct=ring(l.precinct),templeBuilding=ring(l.worshipBuilding),lakeOuter=ring(b.outer),museumPrecinct=ring(m.precinct)
export const OLD_TOWN_LINGARAJ=Object.freeze({
 precinct:templePrecinct,precinctBounds:bounds(templePrecinct),precinctWayId:l.precinct.wayId,
 worshipBuilding:templeBuilding,worshipBuildingWayId:l.worshipBuilding.wayId,
 mainSanctum:meters(l.mainSanctumEstimate.coordinates),mainSanctumIsEstimate:true,
 eastGateReference:meters(l.eastGateReference.coordinates),mainApproach:approach('lingaraj'),
 publicViewpoint:meters(l.publicViewpoint.coordinates),viewpointApproach:approach('lingaraj-view'),
 viewpointNodeId:l.publicViewpoint.nodeId,viewpointRoadWayId:l.publicViewpoint.accessRoadWayId,
 viewpointRoad:Object.freeze([meters([20.2392684,85.8340949]),approach('lingaraj-view')]),
 accessNote:l.accessNote
})
export const OLD_TOWN_BINDU_SAGAR=Object.freeze({
 outer:lakeOuter,innerIslands:Object.freeze(b.innerIslands.map(ring)),center:centroid(lakeOuter),bounds:bounds(lakeOuter),
 relationId:b.relationId,outerWayId:b.outer.wayId,shoreApproach:approach('bindu-sagar'),accessNote:b.accessNote
})
export const OLD_TOWN_STATE_MUSEUM=Object.freeze({
 precinct:museumPrecinct,center:centroid(museumPrecinct),bounds:bounds(museumPrecinct),wayId:m.precinct.wayId,
 publicApproach:approach('state-museum'),accessNote:m.accessNote
})
export const OLD_TOWN_RAVI_TALKIES=Object.freeze({center:meters(data.landmarks.raviTalkies.coordinates),publicApproach:approach('ravi-talkies')})
export const OLD_TOWN_KALPANA=Object.freeze({center:meters(data.landmarks.kalpana.coordinates),publicApproach:approach('kalpana'),artwork:meters(data.landmarks.kalpana.artworkCoordinates)})
export const OLD_TOWN_BBS=Object.freeze({center:meters(data.landmarks.bhubaneswarStation.stationCoordinates),publicApproach:approach('bhubaneswar-station'),entrancePhotoReference:meters(data.landmarks.bhubaneswarStation.entrancePhotoReference),accessNote:data.landmarks.bhubaneswarStation.note})
const centers={
 lingaraj:OLD_TOWN_LINGARAJ.mainSanctum,'lingaraj-view':OLD_TOWN_LINGARAJ.publicViewpoint,
 'bindu-sagar':OLD_TOWN_BINDU_SAGAR.center,'state-museum':OLD_TOWN_STATE_MUSEUM.center,
 'ravi-talkies':OLD_TOWN_RAVI_TALKIES.center,kalpana:OLD_TOWN_KALPANA.center,'bhubaneswar-station':OLD_TOWN_BBS.center
}
function prepare(path){
 const points=Object.freeze(path.points.map(meters)),chain=[0]
 for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
 const length=chain.at(-1)
 function rawAt(d){
  if(!Number.isFinite(d))throw new TypeError('Old Town road distance must be finite')
  d=Math.max(0,Math.min(length,d));let lo=0,hi=chain.length-1
  while(hi-lo>1){const m=(hi+lo)>>>1;if(chain[m]<=d)lo=m;else hi=m}
  const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1)
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,distance:d,segment:lo}
 }
 function at(distance,offset=0){
  if(!Number.isFinite(offset))throw new TypeError('Road offset must be finite')
  const p=rawAt(distance),a=rawAt(p.distance-3),b=rawAt(p.distance+3)
  let dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)
  // Cul-de-sac stops can legitimately turn around along the same mapped
  // road; use its outgoing segment heading if the centered sample cancels.
  if(n<.5){const from=points[p.segment],to=points[p.segment+1];dx=to.x-from.x;dz=to.z-from.z;n=Math.hypot(dx,dz)||1}
  const tx=dx/n,tz=dz/n,nx=-tz,nz=tx
  return {x:p.x+nx*offset,z:p.z+nz*offset,tx,tz,nx,nz,heading:Math.atan2(tx,tz),distance:p.distance}
 }
 return Object.freeze({points,length,at,chain:Object.freeze(chain),source:path})
}
export const OLD_TOWN_PATHS=Object.freeze(Object.fromEntries(Object.entries(data.paths).map(([id,path])=>[id,prepare(path)])))
const scenic=OLD_TOWN_PATHS['heritage-tour'],returnRoad=OLD_TOWN_PATHS['return-to-highway']
export const OLD_TOWN_POINTS=scenic.points
export const OLD_TOWN_LENGTH=scenic.length
export const oldTownAt=scenic.at
export const OLD_TOWN_GATE=approach('nh316')
export const OLD_TOWN_EXIT=nearestHighway(OLD_TOWN_GATE.x,OLD_TOWN_GATE.z).distance
export const OLD_TOWN_GATE_LATERAL=nearestHighway(OLD_TOWN_GATE.x,OLD_TOWN_GATE.z).lateral
export const OLD_TOWN_RETURN_POINTS=returnRoad.points
export const OLD_TOWN_RETURN_LENGTH=returnRoad.length
export const oldTownReturnAt=returnRoad.at
export const OLD_TOWN_RETURN_GATE=approach('nh316-return')
export const OLD_TOWN_RETURN_MERGE=nearestHighway(OLD_TOWN_RETURN_GATE.x,OLD_TOWN_RETURN_GATE.z).distance
// Actual road stop position (park/approach): a mapped, accessible road
// endpoint, NOT a verified car park. A game-authored parking arrangement
// must be distinguished from OSM geographic truth.
export const OLD_TOWN_STOPS=Object.freeze(scenic.source.stops.slice(1).map(stop=>{
 const ref=references[stop.id],park=meters(ref.coordinates)
 return Object.freeze({id:stop.id,name:ref.name,distance:stop.distanceMeters,park,approach:park,center:centers[stop.id]??park,
  sourceNodeId:ref.nodeId,sourceCoordinates:Object.freeze(ref.coordinates),parkingVerified:false})
}))
export const OLD_TOWN_ROAD_NETWORK=Object.freeze(data.roadNetwork.map(edge=>Object.freeze({...edge,points:Object.freeze(edge.points.map(meters))})))
