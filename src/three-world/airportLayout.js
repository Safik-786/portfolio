// One world-space airport reservation shared by scenery, walking, metro and
// the arcade flight game. Dimensions are intentionally game-scale.
export const AIRPORT_Y=2.25
export const AIRPORT_BOUNDS={minX:-910,maxX:-735,minZ:-1090,maxZ:-470}
export const RUNWAY={x:-850,minZ:-1060,maxZ:-500,halfWidth:14,y:AIRPORT_Y,width:28,length:560}
export const AIRPORT_HOME={x:-850,z:-535,heading:Math.PI}
export const AIRPORT_TERMINAL={x:-796,z:-540,w:44,d:28}
export const AIRPORT_STATION={x:-769,z:-540,spawn:[-760.5,-520]}
export const AIRPORT_HANGAR={x:-795,z:-600,w:40,d:34}
const between=(v,a,b,r=0)=>v>=a+r&&v<=b-r
export function airportReserved(x,z,margin=0){
 return x>=AIRPORT_BOUNDS.minX-margin&&x<=AIRPORT_BOUNDS.maxX+margin&&z>=AIRPORT_BOUNDS.minZ-margin&&z<=AIRPORT_BOUNDS.maxZ+margin
}
export const onRunway=(x,z,margin=0)=>Math.abs(x-RUNWAY.x)<=RUNWAY.halfWidth+margin&&z>=RUNWAY.minZ-margin&&z<=RUNWAY.maxZ+margin
export const taxiSurface=(x,z,margin=0)=>onRunway(x,z,margin)||x>=-880-margin&&x<=-819+margin&&z>=-620-margin&&z<=-497+margin
export function canWalkAirport(x,z,obstacles=[],r=.25){
 if(!between(x,AIRPORT_BOUNDS.minX,AIRPORT_BOUNDS.maxX,r)||!between(z,AIRPORT_BOUNDS.minZ,AIRPORT_BOUNDS.maxZ,r))return false
 return !obstacles.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r)
}
export const airportGroundY=()=>AIRPORT_Y

// Shared pedestrian approach grades into the airport plateau rather than
// stepping directly from coastal terrain onto the raised slab.
export const airportApproach=(x,z,r=0)=>x>=-735-r&&x<=-725+r&&Math.abs(z+520)<=2.4+r
export function airportApproachY(x,z,terrain){const u=Math.max(0,Math.min(1,(-725-x)/10));return terrain+(AIRPORT_Y-terrain)*u}
