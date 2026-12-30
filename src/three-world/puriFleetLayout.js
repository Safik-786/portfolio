// Jagannath temple visitors' vehicle parking, on the PUBLIC south side of
// the main avenue. All eight bays remain outside the temple's entrance.
// Golden Beach is already served by the original Saffix Tower garage.
import {TEMPLE_DROP_OFF,TEMPLE_FRONT_GATE} from './templeSiteLayout.js'
export const PURI_TEMPLE_FLEET=Object.freeze({id:'puri-jagannath',name:'Jagannath Temple public visitor parking',x:TEMPLE_DROP_OFF.x,z:-208,heading:Math.PI,roadPoint:{x:TEMPLE_DROP_OFF.x,z:-230},gate:TEMPLE_FRONT_GATE})
export function puriFleetClearance(x,z,foot=false){
 const h=PURI_TEMPLE_FLEET,extra=foot?1.1:0
 const lot=Math.min(16.3+extra-Math.abs(x-h.x),7.4+extra-Math.abs(z-h.z))
 const zz=Math.max(-230,Math.min(-215,z))
 return Math.max(lot,3.75+extra-Math.hypot(x-h.x,z-zz))
}
