import {toSourceMeters} from './regionalRoute.js'
import {compactCoordinate} from './compactCorridor.js'
import {REGIONAL_RAIL_REFERENCE,REGIONAL_RAIL_REFERENCE_STATIONS,REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS,REGIONAL_RAIL_OFFICIAL_LENGTH_KM} from './regionalRailwayRoute.js'
import {extendedRailPose} from '../intercity/intercityJourney.js'

/**
 * Independent long, map-derived line. The existing compact line is unchanged.
 * The preserved OSM trace is projected into the existing compressed world;
 * authored connectors replace only the relocated Puri/BBS terminal throats.
 * Geographic source anchors are approximate in gameplay and are not claims
 * about actual railway switches, platforms, or bridge structures.
 */
export const MAPPED_RAIL_FORK=900
export const MAPPED_RAIL_COMMON_BBS=180
const start=extendedRailPose(MAPPED_RAIL_FORK,1),end=extendedRailPose(REGIONAL_RAIL_LENGTH-MAPPED_RAIL_COMMON_BBS,1)
// The compact-world coordinate transform squeezes the Khurda Road railway
// bend into a near U-turn. Restore local north/south separation around the
// source bend, fading back to the common projection outside that valley.
function project(p){const q=compactCoordinate(p.x,p.z),n=-p.z-36500;return {...q,z:q.z-.72*n*Math.exp(-Math.pow(n/3400,2))}}
const raw=REGIONAL_RAIL_REFERENCE.map(project)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function sampleLine(points,step=36){
 const out=[points[0]];let leftover=0
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=dist(a,b);if(len<.01)continue
  for(let s=step-leftover;s<=len;s+=step)out.push({x:a.x+(b.x-a.x)*s/len,z:a.z+(b.z-a.z)*s/len})
  leftover=(leftover+len)%step
 }
 if(dist(out.at(-1),points.at(-1))>.01)out.push(points.at(-1))
 return out
}
function round(points){const out=[points[0]];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];out.push({x:.75*a.x+.25*b.x,z:.75*a.z+.25*b.z},{x:.25*a.x+.75*b.x,z:.25*a.z+.75*b.z})}return [...out,points.at(-1)]}
function unit(a,b){const n=dist(a,b)||1;return {x:(b.x-a.x)/n,z:(b.z-a.z)/n}}
function bezier(a,b,c,d,step=8){const n=Math.ceil((dist(a,b)+dist(b,c)+dist(c,d))/step);return Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,z:u*u*u*a.z+3*u*u*t*b.z+3*u*t*t*c.z+t*t*t*d.z}})}
// Route joins the original mapped line north of Puri's relocated game
// terminal: do not bend the entire geographic corridor to fake a match.
const mapped=round(round(round(round(sampleLine(raw.slice(116,425),240)))))
const first=mapped[0],last=mapped.at(-1),t0=unit(mapped[0],mapped[Math.min(mapped.length-1,20)]),t1=unit(mapped.at(-21),last)
const joinStart=bezier(start,{x:start.x+start.tx*150,z:start.z+start.tz*150},{x:first.x-t0.x*300,z:first.z-t0.z*300},first)
const joinEnd=bezier(last,{x:last.x+t1.x*120,z:last.z+t1.z*120},{x:end.x-end.tx*110,z:end.z-end.tz*110},end)
const branch=[...joinStart,...mapped.slice(1),...joinEnd.slice(1)].filter((p,i,a)=>i===0||dist(p,a[i-1])>.02)
const chain=[MAPPED_RAIL_FORK];for(let i=1;i<branch.length;i++)chain.push(chain.at(-1)+dist(branch[i-1],branch[i]))
export const MAPPED_RAIL_MERGE=chain.at(-1)
export const MAPPED_RAIL_LENGTH=MAPPED_RAIL_MERGE+MAPPED_RAIL_COMMON_BBS
function rawAt(d){
 let lo=0,hi=chain.length-1;d=clamp(d,MAPPED_RAIL_FORK,MAPPED_RAIL_MERGE)
 while(hi-lo>1){const mid=(lo+hi)>>>1;if(chain[mid]<=d)lo=mid;else hi=mid}
 const a=branch[lo],b=branch[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1)
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
}
export function mappedRailAt(d,track=1,direction=1){
 if(d<=MAPPED_RAIL_FORK)return {...extendedRailPose(d,track,direction),distance:d}
 if(d>=MAPPED_RAIL_MERGE)return {...extendedRailPose(REGIONAL_RAIL_LENGTH-MAPPED_RAIL_LENGTH+d,track,direction),distance:d}
 const p=rawAt(d),a=d-18<MAPPED_RAIL_FORK?extendedRailPose(d-18,1):rawAt(d-18),b=d+18>MAPPED_RAIL_MERGE?extendedRailPose(REGIONAL_RAIL_LENGTH-MAPPED_RAIL_LENGTH+d+18,1):rawAt(d+18),t=unit(a,b),nx=-t.z,nz=t.x
 const f=clamp(1-(MAPPED_RAIL_LENGTH-d-75)/145,0,1),offset=(track-1)*(6+6*f*f*(3-2*f))
 return {x:p.x+nx*offset,z:p.z+nz*offset,tx:t.x*direction,tz:t.z*direction,nx,nz,heading:Math.atan2(t.x*direction,t.z*direction),distance:d,trackIndex:track,direction}
}
export const MAPPED_RAIL_CENTERLINE=Object.freeze([...Array.from({length:Math.ceil(MAPPED_RAIL_FORK/12)},(_,i)=>mappedRailAt(i*12)),...branch,...Array.from({length:Math.ceil(MAPPED_RAIL_COMMON_BBS/12)},(_,i)=>mappedRailAt(Math.min(MAPPED_RAIL_LENGTH,MAPPED_RAIL_MERGE+(i+1)*12))),mappedRailAt(MAPPED_RAIL_LENGTH)])
function nearest(p){let best={distance:0,error:Infinity}
 for(let i=1;i<branch.length;i++){const a=branch[i-1],b=branch[i],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1),error=Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t);if(error<best.error)best={distance:chain[i-1]+t*(chain[i]-chain[i-1]),error}}
 return best
}
// Real station names on the alternate route, selected as express stops.
const real=['SIL','DEG','KUR','RTN','LGTR'].map(code=>{
 const s=REGIONAL_RAIL_REFERENCE_STATIONS.find(p=>p.code===code),near=nearest(project(toSourceMeters(s.lat,s.lon))),p=mappedRailAt(near.distance)
 return Object.freeze({...s,...p,distance:near.distance,name:code==='SIL'?'Sakhigopal':s.name,passenger:true,officialDistanceKm:s.officialDistanceKm})
}).sort((a,b)=>a.distance-b.distance)
export const MAPPED_RAIL_STATIONS=Object.freeze([
 {...REGIONAL_RAIL_STATIONS[0],officialDistanceKm:0},
 ...real,
 {...REGIONAL_RAIL_STATIONS.at(-1),distance:MAPPED_RAIL_LENGTH,officialDistanceKm:REGIONAL_RAIL_OFFICIAL_LENGTH_KM}
].map(Object.freeze))
export function mappedRailDisplayChainage(distance){
 const d=clamp(distance,0,MAPPED_RAIL_LENGTH)
 for(let i=1;i<MAPPED_RAIL_STATIONS.length;i++){const a=MAPPED_RAIL_STATIONS[i-1],b=MAPPED_RAIL_STATIONS[i];if(d<=b.distance)return 1000*(a.officialDistanceKm+(b.officialDistanceKm-a.officialDistanceKm)*(d-a.distance)/(b.distance-a.distance))}
 return REGIONAL_RAIL_OFFICIAL_LENGTH_KM*1000
}
const TILE=512
export const MAPPED_RAIL_TILE_COUNT=Math.ceil(MAPPED_RAIL_LENGTH/TILE)
export const mappedRailTileRange=index=>({index,start:index*TILE,end:Math.min(MAPPED_RAIL_LENGTH,(index+1)*TILE)})
export const mappedRailOrigin=d=>{const p=mappedRailAt(clamp(d,0,MAPPED_RAIL_LENGTH),1);return {x:Math.round(p.x/TILE)*TILE,z:Math.round(p.z/TILE)*TILE}}
export function desiredMappedRailTiles(d,{ahead=5,behind=2,direction=1}={}){
 const center=Math.min(MAPPED_RAIL_TILE_COUNT-1,Math.floor(clamp(d,0,MAPPED_RAIL_LENGTH)/TILE)),lo=center-(direction>0?behind:ahead),hi=center+(direction>0?ahead:behind)
 return Array.from({length:hi-lo+1},(_,i)=>lo+i).filter(i=>i>=0&&i<MAPPED_RAIL_TILE_COUNT)
}
// Game-authored bridge scenes on the mapped corridor, not surveyed river
// dimensions; preserve the long deck and the same audio profile.
function byDisplay(m){
 let lo=0,hi=MAPPED_RAIL_LENGTH;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(mappedRailDisplayChainage(mid)<m)lo=mid;else hi=mid}return (lo+hi)/2
}
export const MAPPED_RAIL_BRIDGES=Object.freeze([byDisplay(23000),byDisplay(48000)].map((d,i)=>Object.freeze({id:'mapped-river-'+i,start:d-500,end:d+500,waterY:-3.2})))
export const mappedRailBridgeAt=d=>MAPPED_RAIL_BRIDGES.find(b=>d>=b.start&&d<=b.end)??null
export function mappedRailBridgeSegments(start,end){const cuts=[start,...MAPPED_RAIL_BRIDGES.flatMap(b=>[b.start,b.end]).filter(d=>d>start&&d<end),end].sort((a,b)=>a-b);return cuts.slice(1).map((b,i)=>({start:cuts[i],end:b,bridge:mappedRailBridgeAt((cuts[i]+b)/2)}))}
