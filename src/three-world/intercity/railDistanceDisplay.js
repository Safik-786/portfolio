import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS,REGIONAL_RAIL_REFERENCE_STATIONS,REGIONAL_RAIL_OFFICIAL_LENGTH_KM} from '../regional/regionalRailwayRoute.js'

// Game geometry is compressed. The Puri–BBS UI instead reports equivalent
// official railway distance using the source's real Puri/Sakhigopal/BBS
// anchors; fictional intermediate platforms are interpolated, not real
// station chainages. The fictional Nandankanan extension uses game metres.
const anchors=['PURI','SIL','BBS'].map(code=>({game:REGIONAL_RAIL_STATIONS.find(s=>s.code===code).distance,real:REGIONAL_RAIL_REFERENCE_STATIONS.find(s=>s.code===code).officialDistanceKm*1000}))
export const PURI_BBS_REAL_ROUTE_METRES=REGIONAL_RAIL_OFFICIAL_LENGTH_KM*1000
export function railDisplayChainage(distance){
 const d=Math.max(0,Math.min(REGIONAL_RAIL_LENGTH,distance))
 for(let i=1;i<anchors.length;i++){const a=anchors[i-1],b=anchors[i];if(d<=b.game)return a.real+(b.real-a.real)*(d-a.game)/(b.game-a.game)}
 return PURI_BBS_REAL_ROUTE_METRES
}
export function railDisplayLeg(from,to,at=from){
 const equivalent=Math.max(from,to)<=REGIONAL_RAIL_LENGTH+.001
 const measure=equivalent?railDisplayChainage:x=>x
 return {distance:Math.abs(measure(at)-measure(from)),total:Math.abs(measure(to)-measure(from)),kind:equivalent?'route-equivalent':'game-distance'}
}
export function railDisplayRemaining(from,to){return railDisplayLeg(from,to).total}
