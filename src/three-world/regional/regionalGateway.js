// Continue north from the northeast boulevard junction beside Innovation
// City (map landmark 7). The city approach reaches the terrain boundary.
export const PURI_HIGHWAY_JUNCTION=Object.freeze({x:602,z:-685})
export const PURI_HIGHWAY_GATE=Object.freeze({x:602,z:-1340,returnX:606.7,returnZ:-1327,returnHeading:0,name:'NH316 · Bhubaneswar',id:'nh316'})
export function atPuriHighwayGate(x,z,heading){
 return Math.abs(x-PURI_HIGHWAY_GATE.x)<8.4&&z<=PURI_HIGHWAY_GATE.z+3&&z>=PURI_HIGHWAY_GATE.z-7&&Math.cos(heading)<-.65
}
