import source from './data/nh316.json' with {type:'json'}
import {compactCoordinate,sourceCoordinate,compactHighwayPoints} from './compactCorridor.js'

// OSM geographic input is isolated from authored gameplay rules. Units: metres.
// East +x, south +z (same orientation as the existing Puri world).
const R=6371008.8,rad=Math.PI/180
export const REGIONAL_ORIGIN=Object.freeze(source.origin)
export const HIGHWAY_TILE_LENGTH=512
export const HIGHWAY_CROSS_SECTION=Object.freeze({laneWidth:3.1,lanesPerSide:3,medianHalf:.8,shoulder:1.2,halfWidth:11.3,northboundOffset:4.7})
export const ROAD_ATTRIBUTION='© OpenStreetMap contributors · ODbL 1.0'
export function toSourceMeters(lat,lon){
 const [a,b]=REGIONAL_ORIGIN
 return {x:(lon-b)*rad*R*Math.cos(a*rad),z:-(lat-a)*rad*R}
}
export function toRegionalMeters(lat,lon){const p=toSourceMeters(lat,lon);return compactCoordinate(p.x,p.z)}
export function toLatLon(x,z){
 ({x,z}=sourceCoordinate(x,z))
 const [a,b]=REGIONAL_ORIGIN
 return {lat:a-z/(rad*R),lon:b+x/(rad*R*Math.cos(a*rad))}
}
const points=compactHighwayPoints(source.points.map(([lat,lon])=>toSourceMeters(lat,lon)))
const chain=[0]
for(let i=1;i<points.length;i++)chain.push(chain[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
export const HIGHWAY_LENGTH=chain.at(-1)
export const HIGHWAY_TILE_COUNT=Math.ceil(HIGHWAY_LENGTH/HIGHWAY_TILE_LENGTH)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function rawAt(distance){
 const d=clamp(distance,0,HIGHWAY_LENGTH)
 let low=0,high=chain.length-1
 while(high-low>1){const mid=(high+low)>>>1;if(chain[mid]<=d)low=mid;else high=mid}
 const a=points[low],b=points[high],t=(d-chain[low])/(chain[high]-chain[low]||1)
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
}
// The OSM source is the northbound carriageway. Offset toward the median,
// then build three traffic lanes each side rather than duplicating real lanes.
export function highwayAt(distance,offset=0){
 const d=clamp(distance,0,HIGHWAY_LENGTH),p=rawAt(d),a=rawAt(d-7),b=rawAt(d+7)
 const l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l
 const nx=-tz,nz=tx,shift=HIGHWAY_CROSS_SECTION.northboundOffset+offset
 return {distance:d,x:p.x+nx*shift,z:p.z+nz*shift,tx,tz,nx,nz,heading:Math.atan2(tx,tz)}
}
export function highwayMapSegment(start,end){
 const a=clamp(start,0,HIGHWAY_LENGTH),b=clamp(end,a,HIGHWAY_LENGTH)
 return [highwayAt(a),...chain.filter(d=>d>a&&d<b).map(d=>highwayAt(d)),highwayAt(b)]
}
export function highwayTileRange(index){
 if(!Number.isInteger(index)||index<0||index>=HIGHWAY_TILE_COUNT)throw new RangeError('Invalid highway tile')
 return {index,start:index*HIGHWAY_TILE_LENGTH,end:Math.min(HIGHWAY_LENGTH,(index+1)*HIGHWAY_TILE_LENGTH)}
}
export function nearestHighway(x,z){
 let best={distance:0,error:Infinity}
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(len||1),0,1),xx=a.x+t*dx,zz=a.z+t*dz,err=(x-xx)**2+(z-zz)**2
  if(err<best.error)best={distance:chain[i-1]+t*(chain[i]-chain[i-1]),error:err}
 }
 const center=highwayAt(best.distance)
 return {distance:best.distance,lateral:(x-center.x)*center.nx+(z-center.z)*center.nz,error:Math.sqrt(best.error),x:center.x,z:center.z}
}
// Shift world coordinates around the current tile origin, keeping GPU
// transforms near zero even when driving the full 61 km alignment.
export function floatingOrigin(distance){
 const p=highwayAt(distance),quantum=HIGHWAY_TILE_LENGTH
 return {x:Math.round(p.x/quantum)*quantum,z:Math.round(p.z/quantum)*quantum}
}
export function desiredHighwayTiles(distance,{behind=2,ahead=4,direction=1}={}){
 const center=Math.min(HIGHWAY_TILE_COUNT-1,Math.floor(clamp(distance,0,HIGHWAY_LENGTH)/HIGHWAY_TILE_LENGTH)),ids=[]
 const lo=center-(direction>=0?behind:ahead),hi=center+(direction>=0?ahead:behind)
 for(let i=Math.max(0,lo);i<=Math.min(HIGHWAY_TILE_COUNT-1,hi);i++)ids.push(i)
 return ids
}
