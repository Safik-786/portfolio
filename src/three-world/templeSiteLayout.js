// One source of truth for the enlarged central heritage precinct. The
// historic temple stays at human scale; only the district moves.
export const TEMPLE_SITE=Object.freeze({x:155,z:-335,yaw:0,width:184,depth:176,halfWidth:84,halfDepth:82})
export const TEMPLE_DROP_OFF=Object.freeze({x:TEMPLE_SITE.x,z:-239})
export const TEMPLE_FRONT_GATE=Object.freeze({x:TEMPLE_SITE.x,z:TEMPLE_SITE.z+TEMPLE_SITE.halfDepth})
export const TEMPLE_METRO=Object.freeze({x:270,z:-335,y:58,heading:Math.PI,side:1})
export const TEMPLE_METRO_DROP_OFF=Object.freeze({x:293,z:-355})
export const TEMPLE_METRO_RAMP=Object.freeze({x:TEMPLE_METRO.x-13,z:TEMPLE_METRO.z-20})
export const TEMPLE_EAST_GATE=Object.freeze({x:TEMPLE_SITE.x+TEMPLE_SITE.halfWidth,z:TEMPLE_SITE.z})
export function templeFrontApproach(x,z,margin=0){return Math.abs(x-TEMPLE_SITE.x)<5+margin&&z>=TEMPLE_FRONT_GATE.z-margin&&z<=-230+margin}
