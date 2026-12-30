// Public, game-authored rental parking aprons at map-anchored visitor stops.
// These are simulation facilities, not claims of actual rental operators.
import {PURI_TEMPLE_FLEET} from '../puriFleetLayout.js'
import {puriToOdisha} from '../odishaMapCoordinates.js'
import {OLD_TOWN_STOPS,oldTownAt} from './oldTownRoute.js'
import {RASULGARH_STOPS,rasulgarhAt} from './rasulgarhRoute.js'
import {BARAMUNDA_STOPS,baramundaAt} from './baramundaRoute.js'
import {BBI_AIRPORT_STOPS,bbiAirportAt} from './bbiAirportRoute.js'
import {NAND_STOPS,NAND_PATHS,NAND_PARK,NAND_ENTRY} from './nandankananRoute.js'
import {SAKHIGOPAL_PARK,SAKHIGOPAL_CENTER,SAKHIGOPAL_LENGTH,sakhigopalAt,sakhigopalInside} from './sakhigopalRoute.js'
import {DASIA_PARK,DASIA_CENTER,DASIA_LENGTH,dasiaAt,dasiaInside} from './dasiaRoute.js'
import {PIPILI_PARK,PIPILI_CENTER,PIPILI_LENGTH,pipiliAt,pipiliInside} from './pipiliRoute.js'
import {DHAULI_PARK,DHAULI_CENTER,DHAULI_LENGTH,dhauliAt,dhauliInside,DHAULI_PARK_HEIGHT} from './dhauliRoute.js'
import {bbsTerminalWorld,BBS_ACCESS_Y} from '../intercity/bbsStationRoad.js'
const HALF_X=17.2,HALF_Z=7.4,DRIVE_HALF=3.75
const rect=(x,z,w,d)=>Math.min(w-Math.abs(x),d-Math.abs(z))
const segment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
const point=(h,x,z)=>({x:h.x+Math.cos(h.heading)*x+Math.sin(h.heading)*z,z:h.z-Math.sin(h.heading)*x+Math.cos(h.heading)*z})
const local=(h,x,z)=>({x:(x-h.x)*Math.cos(h.heading)-(z-h.z)*Math.sin(h.heading),z:(x-h.x)*Math.sin(h.heading)+(z-h.z)*Math.cos(h.heading)})
const stallX=[-13,-8.4,-3.8,.8,5.4,8.8,11.9,15.0]
function finalize(h){
 const entry=point(h,0,HALF_Z-.4);h.apronEntry=entry
 h.homes=stallX.map((x,index)=>({...point(h,x,-3.2),heading:h.heading,y:h.surfaceY,index,id:h.id+':'+index,hubId:h.id}))
 h.local=(x,z)=>local(h,x,z);h.point=(x,z)=>point(h,x,z)
 return h
}
function atStop(id,name,routeId,stop,at,inside=()=>false,surfaceY=.08){
 const anchor=stop.park??stop,road=at(stop.distance??0),hd=road.heading??0,c=Math.cos(hd),s=Math.sin(hd),idealCenter=stop.center??{x:anchor.x-c*100,z:anchor.z+s*100}
 // Choose the side of the public approach facing away from the monument.
 // Parking is set back from the road, not a row occupying a traffic lane.
 const choices=[-1,1].map(side=>{
  const heading=hd-side*Math.PI/2
  const position={x:anchor.x+c*side*22,z:anchor.z-s*side*22,heading}
  const roadPoint={x:anchor.x,z:anchor.z}
  let invalid=0
  for(const x of [-HALF_X,0,HALF_X])for(const z of [-HALF_Z,0,HALF_Z]){const q=point(position,x,z);if(inside(q.x,q.z))invalid++}
  return {...position,roadPoint,side,score:Math.hypot(position.x-idealCenter.x,position.z-idealCenter.z)-invalid*1e6}
 }).sort((a,b)=>b.score-a.score)
 return finalize({id,name,routeId,stopId:stop.id??id,chain:stop.distance??0,surfaceY,roadLevel:0,...choices[0]})
}
const stop=(list,id)=>list.find(s=>s.id===id)
const temple=(id,name,park,center,length,at,inside,y)=>atStop(id,name,id,{park,center,distance:length,id},at,inside,y)
const station=finalize({id:'bbs-railway',name:'Bhubaneswar Railway Station parking',routeId:'old-town',stopId:'bhubaneswar-station',chain:stop(OLD_TOWN_STOPS,'bhubaneswar-station').distance,...bbsTerminalWorld(-21,25),heading:Math.PI,surfaceY:BBS_ACCESS_Y+.018,roadLevel:BBS_ACCESS_Y-.085,roadPoint:bbsTerminalWorld(0,25)})
export const FLEET_HUBS=Object.freeze([
 station,
 finalize({...puriToOdisha(PURI_TEMPLE_FLEET),roadPoint:puriToOdisha(PURI_TEMPLE_FLEET.roadPoint),routeId:'puri',stopId:'jagannath',chain:0,surfaceY:.085,roadLevel:0,localPuri:true}),
 atStop('esplanade','Esplanade One visitor parking','rasulgarh-district',stop(RASULGARH_STOPS,'esplanade'),rasulgarhAt),
 atStop('baramunda','Baramunda terminal parking','baramunda-district',stop(BARAMUNDA_STOPS,'baramunda'),baramundaAt),
 atStop('airport','Biju Patnaik Airport public parking','bbi-airport-district',stop(BBI_AIRPORT_STOPS,'biju-patnaik-airport'),bbiAirportAt),
 atStop('nandankanan','Nandankanan public visitor parking','nandankanan-district',{...stop(NAND_STOPS['zoo-tour'],'nandankanan'),park:NAND_PARK,center:NAND_ENTRY},NAND_PATHS['zoo-tour'].at),
 atStop('lingaraj','Lingaraj public visitor parking','old-town',stop(OLD_TOWN_STOPS,'lingaraj'),oldTownAt),
 atStop('museum','Odisha State Museum parking','old-town',stop(OLD_TOWN_STOPS,'state-museum'),oldTownAt),
 atStop('cave-hills','Khandagiri visitor parking','baramunda-district',BARAMUNDA_STOPS[1],baramundaAt),
 temple('sakhigopal','Sakhigopal public visitor parking',SAKHIGOPAL_PARK,SAKHIGOPAL_CENTER,SAKHIGOPAL_LENGTH,sakhigopalAt,sakhigopalInside),
 temple('dasia','Dasia Bauri Pitha visitor parking',DASIA_PARK,DASIA_CENTER,DASIA_LENGTH,dasiaAt,dasiaInside),
 temple('pipili','Pipili market visitor parking',PIPILI_PARK,PIPILI_CENTER,PIPILI_LENGTH,pipiliAt,pipiliInside),
 temple('dhauli','Dhauli Peace Pagoda visitor parking',DHAULI_PARK,DHAULI_CENTER,DHAULI_LENGTH,dhauliAt,dhauliInside,DHAULI_PARK_HEIGHT+.045)
])
export const FLEET_BAY_DIMENSIONS={halfWidth:HALF_X,halfLength:HALF_Z,connectorHalf:DRIVE_HALF}
function clearance(h,x,z,foot=false){const p=local(h,x,z),extra=foot?1.1:0;return Math.max(rect(p.x,p.z,HALF_X+extra,HALF_Z+extra),DRIVE_HALF+extra-segment(x,z,h.roadPoint,h.apronEntry))}
export function fleetRoadAt(x,z,height=null,foot=false){
 let best=null
 for(const h of FLEET_HUBS){if(h.localPuri||Math.abs(x-h.x)>50||Math.abs(z-h.z)>50)continue
  if(height!==null&&Math.abs(h.roadLevel-height)>.95)continue
  const c=clearance(h,x,z,foot);if(c>-.01&&(!best||c>best.clearance))best={hub:h,id:h.routeId,along:h.chain,distance:0,x,z,y:h.roadLevel,surfaceY:h.surfaceY,grade:0,heading:h.heading,returnPath:false,mapped:true,half:HALF_X,clearance:c}
 }return best
}
export function fleetClearance(x,z,height=null,foot=false){let best=-Infinity;for(const h of FLEET_HUBS){if(h.localPuri||Math.abs(x-h.x)>50||Math.abs(z-h.z)>50||height!==null&&Math.abs(h.roadLevel-height)>.95)continue;best=Math.max(best,clearance(h,x,z,foot))}return best}
export const fleetReserved=(x,z,margin=0)=>fleetClearance(x,z,null,true)>-margin
export const fleetGroundAt=(x,z,r=.25)=>{const a=fleetRoadAt(x,z,null,true);return a&&a.clearance>=r?a.surfaceY:null}
