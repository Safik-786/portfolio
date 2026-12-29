import data from './data/puri-bhubaneswar-rail.json' with {type:'json'}
import {toSourceMeters as toRegionalMeters,REGIONAL_ORIGIN} from './regionalRoute.js'

// One connected, OSM-derived reference alignment in the very same local
// metre coordinates as NH316. All three track offsets and services below
// belong to Explore Odisha's fictional simulation, not the real railway.
export const REGIONAL_RAIL_ATTRIBUTION='© OpenStreetMap contributors · ODbL 1.0'
export const REGIONAL_RAIL_SOURCE=data.sourceUrl
export const REGIONAL_RAIL_MAP_SOURCE=data.railMap
export const REGIONAL_RAIL_OFFICIAL_LENGTH_KM=data.officialLengthKm
export const REGIONAL_RAIL_TRACK_SPACING=6
export const REGIONAL_RAIL_GAUGE=1.676
export const REGIONAL_RAIL_TILE_LENGTH=512
export const REGIONAL_RAIL_TRACKS=Object.freeze([
 Object.freeze({index:0,id:'northbound',offset:-REGIONAL_RAIL_TRACK_SPACING,direction:1,name:'Northbound · Bhubaneswar'}),
 Object.freeze({index:1,id:'shared',offset:0,direction:0,name:'Shared passing/express track'}),
 Object.freeze({index:2,id:'southbound',offset:REGIONAL_RAIL_TRACK_SPACING,direction:-1,name:'Southbound · Puri'})
])
// The centre track is reversible by the game dispatcher's reservation
// rules, never two opposing movements on one track at the same time.
if(data.origin[0]!==REGIONAL_ORIGIN[0]||data.origin[1]!==REGIONAL_ORIGIN[1])throw new Error('Rail and highway reference origins differ')
const points=data.points.map(([lat,lon])=>Object.freeze(toRegionalMeters(lat,lon)))
export const REGIONAL_RAIL_CENTERLINE=Object.freeze(points)
const chain=[0]
for(let i=1;i<points.length;i++)chain.push(chain[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
export const REGIONAL_RAIL_CHAINAGE=Object.freeze(chain)
export const REGIONAL_RAIL_LENGTH=chain.at(-1)
export const REGIONAL_RAIL_TILE_COUNT=Math.ceil(REGIONAL_RAIL_LENGTH/REGIONAL_RAIL_TILE_LENGTH)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function distanceClamp(distance){if(!Number.isFinite(distance))throw new TypeError('Rail distance must be finite');return clamp(distance,0,REGIONAL_RAIL_LENGTH)}
function rawAt(distance){
 const d=distanceClamp(distance)
 let lo=0,hi=chain.length-1
 while(hi-lo>1){const m=(hi+lo)>>>1;if(chain[m]<=d)lo=m;else hi=m}
 const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1)
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,distance:d}
}
function centreFrame(distance){
 const point=rawAt(distance)
 // A wider heading window removes mapped turnout kinks without shifting
 // the track-centre source geometry or creating gaps in the chainage.
 const a=rawAt(point.distance-18),b=rawAt(point.distance+18),l=Math.hypot(b.x-a.x,b.z-a.z)||1
 const tx=(b.x-a.x)/l,tz=(b.z-a.z)/l
 return {...point,tx,tz,nx:-tz,nz:tx,heading:Math.atan2(tx,tz)}
}
export function regionalRailwayAt(distance,trackIndex=1,direction=1){
 const track=REGIONAL_RAIL_TRACKS[trackIndex]
 if(!track)throw new RangeError('Invalid regional railway track')
 if(direction!==1&&direction!==-1)throw new RangeError('Direction must be +1 or -1')
 const p=centreFrame(distance),x=p.x+p.nx*track.offset,z=p.z+p.nz*track.offset,tx=p.tx*direction,tz=p.tz*direction
 return {x,z,distance:p.distance,trackIndex,direction,tx,tz,nx:p.nx,nz:p.nz,heading:Math.atan2(tx,tz)}
}
export const regionalRailStationPoint=(code,trackIndex=1,direction=1)=>{
 const station=REGIONAL_RAIL_STATIONS.find(s=>s.code===code)
 if(!station)throw new RangeError('Unknown station code')
 return regionalRailwayAt(station.distance,trackIndex,direction)
}
export const REGIONAL_RAIL_STATIONS=Object.freeze(data.stations.map(s=>{
 const d=s.code==='PURI'?0:s.code==='BBS'?REGIONAL_RAIL_LENGTH:distanceClamp(s.distanceMeters),p=regionalRailwayAt(d)
 return Object.freeze({...s,distance:d,x:p.x,z:p.z,heading:p.heading,passenger:s.type!=='blockHalt'})
}))
export const REGIONAL_RAIL_PASSENGER_STATIONS=Object.freeze(REGIONAL_RAIL_STATIONS.filter(s=>s.passenger))
export function regionalRailwayTrip(originCode,destinationCode,{service='local'}={}){
 const from=REGIONAL_RAIL_PASSENGER_STATIONS.find(s=>s.code===originCode),to=REGIONAL_RAIL_PASSENGER_STATIONS.find(s=>s.code===destinationCode)
 if(!from||!to||from===to)throw new RangeError('Choose two different passenger stations')
 if(service!=='express'&&service!=='local')throw new RangeError('Unknown railway service')
 const direction=to.distance>from.distance?1:-1,trackIndex=direction===1?0:2
 const selected=REGIONAL_RAIL_PASSENGER_STATIONS.filter(s=>direction===1?s.distance>=from.distance&&s.distance<=to.distance:s.distance<=from.distance&&s.distance>=to.distance)
 return Object.freeze({from,to,direction,trackIndex,length:Math.abs(to.distance-from.distance),service,
  stops:Object.freeze(service==='express'?[from,to]:direction===1?selected:[...selected].reverse())})
}
export function regionalRailwayNearest(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('Rail position must be finite')
 let best={distance:0,error:Infinity}
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  const xx=a.x+t*dx,zz=a.z+t*dz,error=Math.hypot(x-xx,z-zz)
  if(error<best.error)best={distance:chain[i-1]+t*(chain[i]-chain[i-1]),error}
 }
 const p=centreFrame(best.distance)
 return {...best,x:p.x,z:p.z,lateral:(x-p.x)*p.nx+(z-p.z)*p.nz}
}
export function regionalRailwayTileRange(index){
 if(!Number.isInteger(index)||index<0||index>=REGIONAL_RAIL_TILE_COUNT)throw new RangeError('Invalid railway tile')
 return {index,start:index*REGIONAL_RAIL_TILE_LENGTH,end:Math.min(REGIONAL_RAIL_LENGTH,(index+1)*REGIONAL_RAIL_TILE_LENGTH)}
}
export function regionalRailwayFloatingOrigin(distance){
 const p=regionalRailwayAt(distance)
 return {x:Math.round(p.x/REGIONAL_RAIL_TILE_LENGTH)*REGIONAL_RAIL_TILE_LENGTH,z:Math.round(p.z/REGIONAL_RAIL_TILE_LENGTH)*REGIONAL_RAIL_TILE_LENGTH}
}
export function desiredRegionalRailwayTiles(distance,{behind=2,ahead=4,direction=1}={}){
 if(!Number.isInteger(behind)||behind<0||!Number.isInteger(ahead)||ahead<0||![-1,1].includes(direction))throw new RangeError('Invalid railway streaming window')
 const center=Math.min(REGIONAL_RAIL_TILE_COUNT-1,Math.floor(distanceClamp(distance)/REGIONAL_RAIL_TILE_LENGTH))
 const lo=center-(direction>=0?behind:ahead),hi=center+(direction>=0?ahead:behind),result=[]
 for(let i=Math.max(0,lo);i<=Math.min(REGIONAL_RAIL_TILE_COUNT-1,hi);i++)result.push(i)
 return result
}
