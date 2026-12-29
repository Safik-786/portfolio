import {highwayAt} from './regional/regionalRoute.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
// Both worlds use east +x and south +z. Translate the authored Puri map
// into the regional map at the exact drive-through gateway, in metres.
const start=highwayAt(0)
export const PURI_MAP_OFFSET={x:start.x-PURI_HIGHWAY_GATE.x,z:start.z-PURI_HIGHWAY_GATE.z}
export const puriToOdisha=p=>({...p,x:p.x+PURI_MAP_OFFSET.x,z:p.z+PURI_MAP_OFFSET.z})

export const odishaToPuri=p=>({...p,x:p.x-PURI_MAP_OFFSET.x,z:p.z-PURI_MAP_OFFSET.z})

// Road and intercity rail now use identical compact regional coordinates.
export const railToOdisha=p=>({...p})
