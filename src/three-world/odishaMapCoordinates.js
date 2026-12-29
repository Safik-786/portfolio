import {compactCoordinate} from './regional/compactCorridor.js'
import {highwayAt} from './regional/regionalRoute.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
// Both worlds use east +x and south +z. Translate the authored Puri map
// into the regional map at the exact drive-through gateway, in metres.
const start=highwayAt(0)
export const PURI_MAP_OFFSET={x:start.x-PURI_HIGHWAY_GATE.x,z:start.z-PURI_HIGHWAY_GATE.z}
export const puriToOdisha=p=>({...p,x:p.x+PURI_MAP_OFFSET.x,z:p.z+PURI_MAP_OFFSET.z})

export const odishaToPuri=p=>({...p,x:p.x-PURI_MAP_OFFSET.x,z:p.z-PURI_MAP_OFFSET.z})

// Rail retains its original physical route and station geometry; only its
// map projection shares the shortened virtual road-world coordinates.
export function railToOdisha(p){
 const q=compactCoordinate(p.x,p.z),h=p.heading??0
 const next=compactCoordinate(p.x+Math.sin(h),p.z+Math.cos(h))
 return {...p,...q,heading:Math.atan2(next.x-q.x,next.z-q.z)}
}
