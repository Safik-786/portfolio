import {fleetRoadAt,fleetClearance} from './fleetHubLayout.js'
import {bbsStationConnectorAt,bbsStationBarrierClearance} from '../intercity/bbsStationRoad.js'
import {SAKHI_STATION_SPURS,SAKHI_STATION_ROAD_HALF} from './sakhigopalStationLayout.js'
import {medianOpenings} from './medianLayout.js'
// A single freely drivable road network in the same metric coordinate
// system as the original Puri city. The geographic models and existing
// road surfaces are reused, not scaled or rebuilt into a separate game.
import {HIGHWAY_LENGTH,highwayAt,HIGHWAY_CROSS_SECTION} from './regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {odishaToPuri,puriToOdisha} from '../odishaMapCoordinates.js'
import {roadClearance as cityRoadClearance} from '../roadLayout.js'
import {highwayElevation,FLYOVER_JUNCTIONS,SERVICE_HALF,serviceRoadPoint,SERVICE_OFFSET} from './highwayFlyovers.js'
import {mappedRoadAt,mappedRoadClearance,mappedBridgeAt} from './bbsRoadCorridors.js'
import {PURI_HIGHWAY_GATE} from './regionalGateway.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const CELL=64
export const OPEN_MEDIAN_INTERVALS=medianOpenings(REGIONAL_DESTINATIONS.filter(d=>!d.connectedOnly))
const grid=new Map(),segments=[],key=(x,z)=>x+':'+z
function add(a,b,half,id,d0,d1,returnPath=false){
 const seg={a,b,half,id,d0,d1,returnPath};segments.push(seg)
 for(let x=Math.floor((Math.min(a.x,b.x)-half-14)/CELL);x<=Math.floor((Math.max(a.x,b.x)+half+14)/CELL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-half-14)/CELL);z<=Math.floor((Math.max(a.z,b.z)+half+14)/CELL);z++){const k=key(x,z);let list=grid.get(k);if(!list)grid.set(k,list=[]);list.push(seg)}
}
function highwayStrip(start,end,offset,half,id='highway'){
 const n=Math.max(1,Math.ceil((end-start)/5))
 for(let i=1;i<=n;i++){const d0=start+(end-start)*(i-1)/n,d1=start+(end-start)*i/n;add(highwayAt(d0,offset),highwayAt(d1,offset),half,id,d0,d1)}
}
// Each carriageway is independently traversable in either direction.
// Crossovers are real asphalt gaps in the raised, planted median.
for(const sign of [-1,1])highwayStrip(0,HIGHWAY_LENGTH,sign*(HIGHWAY_CROSS_SECTION.halfWidth+HIGHWAY_CROSS_SECTION.medianHalf)/2,(HIGHWAY_CROSS_SECTION.halfWidth-HIGHWAY_CROSS_SECTION.medianHalf)/2)
for(const [a,b] of OPEN_MEDIAN_INTERVALS)highwayStrip(a,b,0,HIGHWAY_CROSS_SECTION.halfWidth)
const halfWidths={sakhigopal:5.3,dasia:4.7,pipili:4.6,dhauli:5.1,'old-town':4.8,'rasulgarh-district':4.8,'rasulgarh-gateway':4.8,'baramunda-district':4.8,'bbi-airport-district':4.8,'nandankanan-district':4.8,'nandankanan-rasulgarh':4.8}
const parks=[]
for(const d of REGIONAL_DESTINATIONS){
 for(const [points,isReturn] of [[d.points,false],[d.returnPoints,true]]){
  if(!points?.length)continue
  let length=0
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l>.001){add(a,b,halfWidths[d.id]??4,d.id,length,length+l,isReturn);length+=l}}
 }
 for(const s of d.stops??[d])if(s.park)parks.push({id:d.id,stopId:s.id,...s.park,stop:s})
}
// Sakhigopal railway approach roads are genuine driveable branches of
// the Temple Road network; they share its location and floating origin.
for(const spur of SAKHI_STATION_SPURS){let d=spur.join;for(let i=spur.points.length-1;i>0;i--){const a=spur.points[i],b=spur.points[i-1],len=Math.hypot(b.x-a.x,b.z-a.z);add(a,b,SAKHI_STATION_ROAD_HALF,'sakhigopal',d,d+len);d+=len}}
// Service streets stay at ground level; the main carriageways climb above
// them. They rejoin at ground-level tapers on both sides of each flyover.
for(const f of FLYOVER_JUNCTIONS){
 for(const side of [-1,1]){
  for(let d=f.serviceStart;d<f.serviceEnd;d+=4){const e=Math.min(d+4,f.serviceEnd);add(serviceRoadPoint(f,d,side),serviceRoadPoint(f,e,side),SERVICE_HALF,'highway-service',d,e)}
 }
 add(highwayAt(f.center,-SERVICE_OFFSET),highwayAt(f.center,SERVICE_OFFSET),SERVICE_HALF,'highway-service',f.center,f.center)
}
function nearestOnSegment(x,z,s){const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=clamp(((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz||1),0,1),px=s.a.x+t*dx,pz=s.a.z+t*dz;return {distance:Math.hypot(x-px,z-pz),along:s.d0+(s.d1-s.d0)*t,x:px,z:pz}}
const localSegments=(x,z)=>grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]
export function openRoadClearance(x,z,height=null){
 let best=Math.max(mappedRoadClearance(x,z,height),fleetClearance(x,z,height),bbsStationConnectorAt(x,z,height)?.clearance??-Infinity)
 const city=odishaToPuri({x,z})
 if(Math.abs(city.x-PURI_HIGHWAY_GATE.x)<40&&city.z>PURI_HIGHWAY_GATE.z-20&&city.z<PURI_HIGHWAY_GATE.z+130)best=cityRoadClearance(city.x,city.z)
 for(const s of localSegments(x,z)){if(s.half<=best)continue;const p=nearestOnSegment(x,z,s),value=s.half-p.distance
  if(value<=best||height!=null&&Math.abs((s.id==='highway'?highwayElevation(p.along):0)-height)>.9)continue
  if(s.id!=='highway'&&mappedBridgeAt(p.x,p.z)?.y>.3)continue
  // Round segment endpoints are necessary at junctions, but not across
  // the planted strip. Actual median geometry and physics agree.
  best=Math.max(best,value)
 }
 // Visitor bays provide room to turn around at the end of each public road.
 for(const p of parks){const d=Math.hypot(x-p.x,z-p.z);if(d<9&&!p.stop.inside?.(x,z))best=Math.max(best,5.5-d)}
 return height===null||height<.8?Math.min(best,bbsStationBarrierClearance(x,z)):best
}
export function locateOpenRoad(x,z,preferred=null,height=null){
 const hub=fleetRoadAt(x,z,height);if(hub)return hub
 const bbs=bbsStationConnectorAt(x,z,height);if(bbs&&bbs.clearance>=0){const s=parks.find(p=>p.stopId==='bhubaneswar-station');return {...bbs,along:s?.stop.distance??0}}
 let best=null,bestScore=Infinity
 for(const s of localSegments(x,z)){const p=nearestOnSegment(x,z,s);if(s.id!=='highway'&&mappedBridgeAt(p.x,p.z)?.y>.3)continue;if(p.distance>s.half+2.2)continue
  const y=s.id==='highway'?highwayElevation(p.along):0
  if(height!=null&&Math.abs(y-height)>.9)continue
  const score=p.distance+(preferred&&s.id!==preferred?0.5:0)
  if(score<bestScore){bestScore=score;best={...p,id:s.id,returnPath:s.returnPath,half:s.half,y}}}
 const mapped=mappedRoadAt(x,z,height,1.2)
 if(mapped&&(!best||mapped.y>.05||mapped.distance<=best.distance+.3)){
  const near=parks.reduce((a,b)=>!a||Math.hypot(x-b.x,z-b.z)<Math.hypot(x-a.x,z-a.z)?b:a,null)
  const district=best?.id&&!best.id.startsWith('highway')?best.id:near?.id??'rasulgarh-district'
  best={...mapped,id:district,along:best?.along??near?.stop.distance??0,returnPath:best?.returnPath??false,half:mapped.s.half,mapped:true}
 }
 if(!best){const nearest=parks.reduce((a,b)=>Math.hypot(x-b.x,z-b.z)<(a?Math.hypot(x-a.x,z-a.z):Infinity)?b:a,null);if(nearest&&Math.hypot(x-nearest.x,z-nearest.z)<8)best={id:nearest.id,along:nearest.stop.distance??REGIONAL_DESTINATIONS.find(d=>d.id===nearest.id).length,returnPath:false,distance:Math.hypot(x-nearest.x,z-nearest.z),x:nearest.x,z:nearest.z}}
 return best
}
export function openFootClearance(x,z,height=null){
 let best=Math.max(mappedRoadClearance(x,z,height,true),fleetClearance(x,z,height,true),bbsStationConnectorAt(x,z,height,true)?.clearance??-Infinity)
 for(const s of localSegments(x,z)){
  const p=nearestOnSegment(x,z,s);if(s.id!=='highway'&&mappedBridgeAt(p.x,p.z)?.y>.3)continue;const y=s.id==='highway'?highwayElevation(p.along):0
  if(height!=null&&Math.abs(y-height)>.65)continue
  // Elevated decks are bounded by parapets; on the ground the shoulders
  // and footpath are walkable even when outside the car collision mesh.
  const extra=y>.4?0:s.id==='highway'?5:2.8
  best=Math.max(best,s.half+extra-p.distance)
 }
 const c=Math.max(best,openRoadClearance(x,z,height));return height===null||height<.8?Math.min(c,bbsStationBarrierClearance(x,z)):c
}
export function closestVisitorStop(id,x,z){let best=null,distance=Infinity;for(const p of parks)if(p.id===id){const d=Math.hypot(x-p.x,z-p.z);if(d<distance){distance=d;best={...p,distance}}}return best}
export function freeRoadInitialPose(vehicle){
 const p=puriToOdisha({x:vehicle.x,z:vehicle.z}),target=highwayAt(0,vehicle.x<PURI_HIGHWAY_GATE.x?-4.7:4.7)
 return {...p,x:openRoadClearance(p.x,p.z)>2?p.x:target.x,z:openRoadClearance(p.x,p.z)>2?p.z:target.z,heading:vehicle.heading}
}
