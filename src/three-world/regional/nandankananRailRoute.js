// Optional fictional airport-style park shuttle extension, not a replacement
// for the original Puri–Bhubaneswar passenger timetable or its terminal.
import {toRegionalMeters} from './regionalRoute.js'
import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from './regionalRailwayRoute.js'
import {extendedRailPose} from '../intercity/intercityJourney.js'
import {NAND_PARK,NAND_PATHS} from './nandankananRoute.js'

export const BBS_NAND_RAIL_START=REGIONAL_RAIL_LENGTH
export const BBS_NAND_RAIL_SOURCES=Object.freeze([
 'https://khordha.odisha.gov.in/sites/default/files/2023-06/District%20Disaster%20Management%20Plan%20%28DDMP%29%20for%20the%20year%202021.pdf',
 'https://cms.bhubaneswarone.in/uploadDocuments/content/City_Disaster_Management_Plan_BMC_2024.pdf',
 'https://nandankanan.org/mobile/locate-us.php',
 'https://www.nandankanan.org/pages.php?pid=zoological-park'
])
const bbs=extendedRailPose(BBS_NAND_RAIL_START,1)
const real=[
 ['BNBH','Vani Vihar',20.2929,85.8532],
 ['MCS','Mancheswar',20.32231,85.8449],
 ['PTAB','Patia',20.348973,85.841074],
 ['BBSN','Bhubaneswar New',20.3830,85.8356]
].map(([code,name,lat,lon])=>({code,name,...toRegionalMeters(lat,lon),reference:[lat,lon],fictional:false}))
// The named railway stations above are real geographical references; this
// compressed game alignment is approximate, not surveyed rail data. The park
// has no real rail stop of its own, so the fictional terminal is outside it.
const terminal={code:'NAND',name:'Nandankanan Park Access',x:-2080,z:NAND_PARK.z,fictional:true}
const controls=[bbs,{x:bbs.x,z:bbs.z-220},...real,{x:terminal.x,z:terminal.z+220},terminal]
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const ease=t=>t*t*(3-2*t)
const secants=controls.slice(1).map((p,i)=>(p.x-controls[i].x)/(controls[i].z-p.z))
const slopes=controls.map((p,i)=>{
 if(i===0||i===controls.length-1)return 0
 const a=secants[i-1],b=secants[i];return a*b<=0?0:2*a*b/(a+b)
})
const samples=[],chain=[],stationDistance=new Map()
for(let i=0;i<controls.length-1;i++){
 const a=controls[i],b=controls[i+1],h=a.z-b.z,n=Math.ceil(h/8)
 for(let j=0;j<=n;j++){
  if(i&&j===0)continue
  const t=j/n,t2=t*t,t3=t2*t,x=(2*t3-3*t2+1)*a.x+(t3-2*t2+t)*h*slopes[i]+(-2*t3+3*t2)*b.x+(t3-t2)*h*slopes[i+1]
  const z=a.z-h*t,p=Object.freeze({x,z})
  chain.push(samples.length?chain.at(-1)+Math.hypot(x-samples.at(-1).x,z-samples.at(-1).z):0)
  samples.push(p)
  if(j===n&&b.code)stationDistance.set(b.code,chain.at(-1))
 }
}
export const BBS_NAND_RAIL_CENTERLINE=Object.freeze(samples)
export const BBS_NAND_RAIL_LENGTH=chain.at(-1)
export const BBS_NAND_RAIL_END=BBS_NAND_RAIL_START+BBS_NAND_RAIL_LENGTH
export const BBS_NAND_RAIL_VISIBLE_START=BBS_NAND_RAIL_START+120
export const BBS_NAND_RAIL_VISIBLE_END=BBS_NAND_RAIL_END+120
function raw(d){
 d=clamp(d,0,BBS_NAND_RAIL_LENGTH);let lo=0,hi=chain.length-1
 while(hi-lo>1){const mid=(hi+lo)>>>1;if(chain[mid]<=d)lo=mid;else hi=mid}
 const a=samples[lo],b=samples[hi],t=(d-chain[lo])/(chain[hi]-chain[lo])
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
}
// Accept global chainage throughout; existing trains can pass the old BBS
// seam with no coordinate reset, and reverse heading keeps track assignment.
export function bbsNandRailAt(distance,trackIndex=1,direction=1){
 if(!Number.isFinite(distance))throw new TypeError('Rail distance must be finite')
 if(![0,1,2].includes(trackIndex)||![1,-1].includes(direction))throw new RangeError('Invalid track or direction')
 if(distance<=BBS_NAND_RAIL_START)return extendedRailPose(distance,trackIndex,direction)
 const local=distance-BBS_NAND_RAIL_START,d=clamp(local,0,BBS_NAND_RAIL_LENGTH),p=raw(d),a=raw(d-14),b=raw(d+14),n=Math.hypot(b.x-a.x,b.z-a.z)
 const tx=(b.x-a.x)/n,tz=(b.z-a.z)/n,nx=-tz,nz=tx
 // The old yard uses 12 m track centres and its old +120m geometry stays
 // straight at that spacing. Keep exactly that tangent and gauge at the seam.
 const distanceFromYard=Math.min(d,BBS_NAND_RAIL_LENGTH-d)
 const yardExtra=6*(1-ease(clamp((distanceFromYard-120)/100,0,1)))
 const off=(trackIndex-1)*(6+yardExtra)
 return {x:p.x+nx*off+tx*(local-d),z:p.z+nz*off+tz*(local-d),tx:tx*direction,tz:tz*direction,nx,nz,heading:Math.atan2(tx*direction,tz*direction),distance,trackIndex,direction}
}
export const BBS_NAND_RAIL_STATIONS=Object.freeze([
 {...REGIONAL_RAIL_STATIONS.at(-1),fictional:false},
 ...[...real,terminal].map(s=>Object.freeze({...s,distance:BBS_NAND_RAIL_START+stationDistance.get(s.code),referenceOnly:!s.fictional}))
].map(Object.freeze))
// The park-access terminal is the only additional boardable stop in this
// initial extension. Intermediate real locations are map references only.
export const NAND_RAIL_TERMINAL=BBS_NAND_RAIL_STATIONS.at(-1)
const p=bbsNandRailAt(BBS_NAND_RAIL_END,1)
export const NAND_RAIL_FRAME=Object.freeze({x:p.x-57,z:p.z,yaw:-Math.PI/2})
export function nandRailLocalToWorld(x,z){return {x:NAND_RAIL_FRAME.x-z,z:NAND_RAIL_FRAME.z+x}}
export function nandRailWorldToLocal(x,z){return {x:z-NAND_RAIL_FRAME.z,z:NAND_RAIL_FRAME.x-x}}
// Link to the existing mapped Nandan Kaanan Square approach and parking
// access, not into animal enclosures or across the lake.
const road=NAND_PATHS['zoo-tour'].points.slice(-7)
export const NAND_RAIL_PARK_APPROACH=Object.freeze([nandRailLocalToWorld(0,16),{x:-2380,z:NAND_PARK.z},...road].map(Object.freeze))
export const BBS_NAND_RAIL_TILE_LENGTH=512
export const BBS_NAND_RAIL_TILE_COUNT=Math.ceil((BBS_NAND_RAIL_VISIBLE_END-BBS_NAND_RAIL_VISIBLE_START)/BBS_NAND_RAIL_TILE_LENGTH)
export function bbsNandRailTileRange(index){
 if(!Number.isInteger(index)||index<0||index>=BBS_NAND_RAIL_TILE_COUNT)throw new RangeError('Invalid extension tile')
 const start=BBS_NAND_RAIL_VISIBLE_START+index*BBS_NAND_RAIL_TILE_LENGTH
 return {start,end:Math.min(start+BBS_NAND_RAIL_TILE_LENGTH,BBS_NAND_RAIL_VISIBLE_END)}
}
export function desiredBbsNandRailTiles(distance,radius=2){
 const tile=Math.floor((distance-BBS_NAND_RAIL_VISIBLE_START)/BBS_NAND_RAIL_TILE_LENGTH)
 return Array.from({length:2*radius+1},(_,i)=>tile-radius+i).filter(i=>i>=0&&i<BBS_NAND_RAIL_TILE_COUNT)
}
