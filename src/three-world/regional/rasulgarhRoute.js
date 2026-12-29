import data from './data/rasulgarh.json' with {type:'json'}
import {toRegionalMeters,nearestHighway,REGIONAL_ORIGIN} from './regionalRoute.js'

export const RASULGARH_ATTRIBUTION='© OpenStreetMap contributors · ODbL 1.0'
export const RASULGARH_ROUTE_SOURCE=data.sourceUrl
const meters=p=>Object.freeze(toRegionalMeters(...p))
if(REGIONAL_ORIGIN.some((v,i)=>v!==data.origin[i]))throw new Error('Rasulgarh coordinate origin mismatch')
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
const m=data.landmarks.mall,footprint=line(m.footprint)
export const RASULGARH_MALL=Object.freeze({
 footprint,footprintWayId:m.footprint.wayId,center:centroid(footprint),bounds:bounds(footprint),
 entranceApproach:point('esplanade'),exitApproach:point('esplanade-exit'),northApproach:point('esplanade-north'),
 privateEntrance:line(m.eastEntranceDriveway),privateExit:line(m.eastExitDriveway),privateNorthDriveway:line(m.northDriveway),
 accessNote:m.accessNote,operatorReferences:Object.freeze(m.operatorReferences)
})
const roundabout=Object.freeze(data.landmarks.square.roundabout.map(line))
const squareBounds=bounds(roundabout.flat())
export const RASULGARH_SQUARE=Object.freeze({roundabout,center:Object.freeze({x:(squareBounds.minX+squareBounds.maxX)/2,z:(squareBounds.minZ+squareBounds.maxZ)/2}),approach:point('rasulgarh'),flyover:Object.freeze(data.landmarks.square.flyover.map(line)),bounds:squareBounds})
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
export const RASULGARH_PATHS=Object.freeze(Object.fromEntries(Object.entries(data.paths).map(([id,p])=>[id,prepare(p)])))
const main=RASULGARH_PATHS['mall-tour']
export const RASULGARH_POINTS=main.points
export const RASULGARH_LENGTH=main.length
export const rasulgarhAt=main.at
export const RASULGARH_GATE=point('bhubaneswar-station')
export const RASULGARH_HIGHWAY_GATE=point('nh316-end')
export const RASULGARH_HIGHWAY_EXIT=nearestHighway(RASULGARH_HIGHWAY_GATE.x,RASULGARH_HIGHWAY_GATE.z).distance
export const RASULGARH_HIGHWAY_LATERAL=nearestHighway(RASULGARH_HIGHWAY_GATE.x,RASULGARH_HIGHWAY_GATE.z).lateral
const centers={esplanade:RASULGARH_MALL.center,'esplanade-exit':RASULGARH_MALL.center,rasulgarh:RASULGARH_SQUARE.center,'esplanade-north':RASULGARH_MALL.center}
export const RASULGARH_STOPS=Object.freeze(main.source.stops.filter(s=>['esplanade','rasulgarh'].includes(s.id)).map(s=>{
 const ref=refs[s.id],park=point(s.id)
 return Object.freeze({id:s.id,name:ref.name,distance:s.distanceMeters,park,approach:park,center:centers[s.id]??park,sourceNodeId:ref.nodeId,sourceCoordinates:Object.freeze(ref.coordinates),parkingVerified:false})
}))
export const RASULGARH_ROAD_NETWORK=Object.freeze(data.roadNetwork.map(e=>Object.freeze({...e,points:line(e)})))
