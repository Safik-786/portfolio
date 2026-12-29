// Original Puri game-city northern exit, aligned to the existing central
// avenue. This is a game-world connector, not a claim of exact Puri streets.
export const PURI_HIGHWAY_GATE=Object.freeze({x:0,z:-721,returnX:-2.2,returnZ:-708,returnHeading:0,name:'NH316 · Bhubaneswar',id:'nh316'})
export function atPuriHighwayGate(x,z,heading){
 return Math.abs(x-PURI_HIGHWAY_GATE.x)<4.1&&z<=PURI_HIGHWAY_GATE.z+3&&z>=PURI_HIGHWAY_GATE.z-7&&Math.cos(heading)<-.65
}
