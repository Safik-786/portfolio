import data from './data/baramunda.json' with {type:'json'}
import {toRegionalMeters,REGIONAL_ORIGIN} from './regionalRoute.js'

export const BARAMUNDA_ATTRIBUTION='© OpenStreetMap contributors · ODbL 1.0'
export const BARAMUNDA_ROUTE_SOURCE=data.sourceUrl
const meters=p=>Object.freeze(toRegionalMeters(...p))
if(REGIONAL_ORIGIN.some((v,i)=>v!==data.origin[i]))throw new Error('Baramunda coordinate origin mismatch')
const refs=Object.fromEntries(data.stops.map(s=>[s.id,s]))
const point=id=>meters(refs[id].coordinates)
const line=p=>Object.freeze(p.points.map(meters))
function centroid(r){
 let area=0,x=0,z=0
 // Shift local origin for precision on small polygons far from Puri.
 const o=r[0]
 for(let i=0;i<r.length-1;i++){const a={x:r[i].x-o.x,z:r[i].z-o.z},b={x:r[i+1].x-o.x,z:r[i+1].z-o.z},k=a.x*b.z-b.x*a.z;area+=k;x+=(a.x+b.x)*k;z+=(a.z+b.z)*k}
 return Object.freeze({x:o.x+x/(3*area),z:o.z+z/(3*area)})
}
const bounds=p=>Object.freeze({minX:Math.min(...p.map(a=>a.x)),maxX:Math.max(...p.map(a=>a.x)),minZ:Math.min(...p.map(a=>a.z)),maxZ:Math.max(...p.map(a=>a.z))})
const land=data.landmarks,t=land.terminal,a=land.caveAccess
const terminalPrecinct=line(t.precinct),terminalBuilding=line(t.building)
const anchor=n=>meters(n.coordinates)
const trails=rows=>Object.freeze(rows.map(r=>Object.freeze({wayId:r.wayId,points:line(r),kind:r.tags.highway,stepCount:r.tags.step_count?Number(r.tags.step_count):null,incline:r.tags.incline??null,tags:Object.freeze(r.tags)})))
export const BARAMUNDA_TERMINAL=Object.freeze({
 precinct:terminalPrecinct,precinctWayId:t.precinct.wayId,building:terminalBuilding,buildingWayId:t.building.wayId,center:centroid(terminalBuilding),bounds:bounds(terminalPrecinct),
 publicApproach:point('baramunda'),frontageRoad:line(t.frontageRoad),frontageAccess:line(t.frontageAccess),busOnlyRoad:line(t.busOnlyRoad),
 accessNote:t.accessNote,operatorReferences:Object.freeze(t.operatorReferences)
})
export const CAVE_PUBLIC_ACCESS=Object.freeze({
 southApproach:anchor(a.southApproach),northApproach:anchor(a.northApproach),southBarrier:anchor(a.southBarrier),
 roadAlignment:Object.freeze(a.roadAlignment.map(line)),khandagiriRoadGate:anchor(a.khandagiriRoadGate),udayagiriRoadGate:anchor(a.udayagiriRoadGate),accessNote:a.accessNote
})
function caveSite(g,id){
 const precinct=line(g.precinct)
 return Object.freeze({precinct,precinctWayId:g.precinct.wayId,center:centroid(precinct),bounds:bounds(precinct),gate:anchor(g.gate),publicApproach:point(id),
  publicRoadGate:id==='khandagiri'?CAVE_PUBLIC_ACCESS.khandagiriRoadGate:CAVE_PUBLIC_ACCESS.udayagiriRoadGate,
  trails:trails(g.trails),caves:Object.freeze((g.caves??[]).map(n=>Object.freeze({id:n.nodeId,name:n.tags.name,center:anchor(n),coordinates:Object.freeze(n.coordinates)}))),
  temple:g.temple?line(g.temple):null,ticketCounter:g.ticketCounter?anchor(g.ticketCounter):null,accessNote:g.accessNote,terrainSurveyed:false})
}
export const KHANDAGIRI_CAVES=caveSite(land.khandagiri,'khandagiri')
export const UDAYAGIRI_CAVES=caveSite(land.udayagiri,'udayagiri')
function prepare(p){
 const points=line(p),chain=[0]
 for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
 const length=chain.at(-1)
 function raw(d){
  if(!Number.isFinite(d))throw new TypeError('distance must be finite')
  d=Math.max(0,Math.min(length,d));let lo=0,hi=chain.length-1
  while(hi-lo>1){let m=(lo+hi)>>>1;if(chain[m]<=d)lo=m;else hi=m}
  const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1)
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,distance:d,segment:lo}
 }
 function at(d,offset=0){
  if(!Number.isFinite(offset))throw new TypeError('offset must be finite')
  const v=raw(d),a=raw(v.distance-3),b=raw(v.distance+3)
  let dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)
  if(n<.5){const a=points[v.segment],b=points[v.segment+1];dx=b.x-a.x;dz=b.z-a.z;n=Math.hypot(dx,dz)||1}
  const tx=dx/n,tz=dz/n,nx=-tz,nz=tx
  return {x:v.x+nx*offset,z:v.z+nz*offset,tx,tz,nx,nz,distance:v.distance,heading:Math.atan2(tx,tz)}
 }
 return Object.freeze({points,length,at,chain:Object.freeze(chain),source:p})
}

export const BARAMUNDA_PATHS=Object.freeze(Object.fromEntries(Object.entries(data.paths).map(([id,p])=>[id,prepare(p)])))
const main=BARAMUNDA_PATHS['west-heritage-tour'],ret=BARAMUNDA_PATHS['caves-to-station']
export const BARAMUNDA_POINTS=main.points
export const BARAMUNDA_LENGTH=main.length
export const baramundaAt=main.at
export const BARAMUNDA_GATE=point('bhubaneswar-station')
export const BARAMUNDA_RETURN_POINTS=ret.points
export const BARAMUNDA_RETURN_LENGTH=ret.length
export const baramundaReturnAt=ret.at
export const BARAMUNDA_NH16_GATE=point('nh16')
// Two distinct archaeological destinations share a mapped roadside stop
// outside the wedge barrier. Their gates are separately walkable.
const centers={baramunda:BARAMUNDA_TERMINAL.center,khandagiri:KHANDAGIRI_CAVES.center,udayagiri:UDAYAGIRI_CAVES.center}
export const BARAMUNDA_STOPS=Object.freeze(main.source.stops.filter(s=>s.id!=='bhubaneswar-station').map(s=>{
 const ref=refs[s.id],park=point(s.id)
 return Object.freeze({id:s.id,name:ref.name,distance:s.distanceMeters,park,approach:park,center:centers[s.id],sourceNodeId:ref.nodeId,sourceCoordinates:Object.freeze(ref.coordinates),parkingVerified:false})
}))
export const BARAMUNDA_ROAD_NETWORK=Object.freeze(data.roadNetwork.map(e=>Object.freeze({...e,points:line(e)})))
