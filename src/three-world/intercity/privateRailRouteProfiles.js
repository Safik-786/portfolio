import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from '../regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_LENGTH,BBS_NAND_RAIL_STATIONS,bbsNandRailAt} from '../regional/nandankananRailRoute.js'
import {MAPPED_RAIL_LENGTH,MAPPED_RAIL_STATIONS,mappedRailAt,mappedRailDisplayChainage,mappedRailBridgeAt,MAPPED_RAIL_FORK,MAPPED_RAIL_COMMON_BBS} from '../regional/mappedRailwayRoute.js'
import {railBridgeAt} from './railBridgeLayout.js'
import {railDisplayChainage} from './railDistanceDisplay.js'

export const PRIVATE_RAIL_ROUTE_OPTIONS=Object.freeze([{id:'compact',name:'Short route'},{id:'mapped',name:'Long · map-derived route'}])
function profile(id,length,stations,pose,measure,bridgeAt){
 const north=BBS_NAND_RAIL_STATIONS.slice(1).filter(s=>!s.referenceOnly).map(s=>({...s,distance:s.distance-REGIONAL_RAIL_LENGTH+length}))
 const terminals=[{code:'PURI',distance:0},{code:'BBS',distance:length},{code:'NAND',distance:length+BBS_NAND_RAIL_LENGTH}]
 const display=(from,to,at)=>{const south=Math.max(from,to)<=length+.001,m=south?measure:x=>x;return {distance:Math.abs(m(at)-m(from)),total:Math.abs(m(to)-m(from)),kind:south?'route-equivalent':'game-distance'}}
 return Object.freeze({id,length,end:length+BBS_NAND_RAIL_LENGTH,stations:[...stations,...north],optional:stations.filter(s=>!['PURI','BBS'].includes(s.code)),terminals,pose,display,remaining:(a,b)=>display(a,b,a).total,
  northChainage:d=>REGIONAL_RAIL_LENGTH+d-length,
  bridgeMix:d=>{const b=bridgeAt(d);return b?Math.max(0,Math.min(1,(d-b.start)/12,(b.end-d)/12)):0}})
}
export const PRIVATE_RAIL_PROFILES=Object.freeze({
 compact:profile('compact',REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS,bbsNandRailAt,railDisplayChainage,railBridgeAt),
 mapped:profile('mapped',MAPPED_RAIL_LENGTH,MAPPED_RAIL_STATIONS,(d,t=1,dir=1)=>d<=MAPPED_RAIL_LENGTH?mappedRailAt(d,t,dir):{...bbsNandRailAt(REGIONAL_RAIL_LENGTH+d-MAPPED_RAIL_LENGTH,t,dir),distance:d},mappedRailDisplayChainage,mappedRailBridgeAt)
})
// Both profiles share these exact terminal throats, so a live change is
// possible only while the whole train is still within shared track.
export const RAIL_SWITCH_PURI_CLEARANCE=MAPPED_RAIL_FORK-140
export const RAIL_SWITCH_BBS_CLEARANCE=Math.max(0,MAPPED_RAIL_COMMON_BBS-140)
