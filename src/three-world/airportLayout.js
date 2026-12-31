import {virtualRunway,taxiRunwayJoin,runwayContains,runwayRectangle,connectedPavementContains} from './virtualRunwayLayout.js'
// Fictional 999.27-acre gameplay airport campus. Preserve the original
// terminal and rail/road approaches; extend the safe airfield west/north.
export const AIRPORT_Y=2.25
export const AIRPORT_CAMPUS=Object.freeze([
 Object.freeze({id:'airfield',minX:-2600,maxX:-820,minZ:-2728,maxZ:-470}),
 Object.freeze({id:'terminal',minX:-820,maxX:-735,minZ:-760,maxZ:-470})
])
export const AIRPORT_OUTLINE=Object.freeze([[-2600,-2728],[-820,-2728],[-820,-760],[-735,-760],[-735,-470],[-2600,-470]].map(Object.freeze))
export const AIRPORT_BOUNDS=Object.freeze({minX:-2600,maxX:-735,minZ:-2728,maxZ:-470}) // broad-phase only; use airportReserved for precise union
export const AIRPORT_AREA_M2=AIRPORT_CAMPUS.reduce((a,b)=>a+(b.maxX-b.minX)*(b.maxZ-b.minZ),0)
export const AIRPORT_AREA_ACRES=AIRPORT_AREA_M2/4046.8564224
export const AIRPORT_FLIGHT_TERRAIN=Object.freeze([
 Object.freeze({minX:-4200,maxX:-1320,minZ:-1345,maxZ:165}),
 Object.freeze({minX:-4200,maxX:2640,minZ:-4300,maxZ:-1345})
])
export const RUNWAY=virtualRunway('PURI-1','PURI',-850,-2530,-500,18,AIRPORT_Y)
export const PURI_RUNWAYS=Object.freeze([RUNWAY,virtualRunway('PURI-2','PURI',-1530,-2530,-500,18,AIRPORT_Y),virtualRunway('PURI-3','PURI',-2180,-2530,-500,18,AIRPORT_Y)])
export const PURI_RUNWAY_TURNS=Object.freeze(PURI_RUNWAYS.slice(1).flatMap((b,i)=>[
 taxiRunwayJoin('puri-north-'+(i+1),PURI_RUNWAYS[i],b,-2555,-1),
 taxiRunwayJoin('puri-south-'+(i+1),PURI_RUNWAYS[i],b,-486,1)
]))
export const AIRPORT_HOME={x:-850,z:-535,heading:Math.PI}
export const AIRPORT_TERMINAL={x:-796,z:-540,w:44,d:28}
export const AIRPORT_STATION={x:-769,z:-540,spawn:[-760.5,-520]}
// The original 44×28m terminal anchor stays unchanged for all check-in,
// pilot and baggage interactions. New architecture connects both existing
// halls and a 44m northern gallery under one continuous weatherproof roof.
export const AIRPORT_TERMINAL_ENVELOPE=Object.freeze({minX:-818,maxX:-774,minZ:-624,maxZ:-526,centerX:-796,centerZ:-575,width:44,length:98,roofMinX:-824,roofMaxX:-768,roofMinZ:-628,roofMaxZ:-517})
export const AIRPORT_HANGAR={x:-1265,z:-850,w:40,d:34}
const within=(x,z,b,margin=0)=>x>=b.minX-margin&&x<=b.maxX+margin&&z>=b.minZ-margin&&z<=b.maxZ+margin
const rect=(id,minX,maxX,minZ,maxZ)=>Object.freeze({id,minX,maxX,minZ,maxZ})
// Existing apron and taxi road preserved exactly. Add a broad west terminal
// apron, parallel taxi lane and four fully paved cross-links; no taxi route
// intersects a building or extends outside the physical main campus.
export const ORIGINAL_TAXI_APRON=rect('executive-apron',-880,-819,-620,-497)
export const AIRPORT_WEST_APRON=rect('west-apron',-1150,-955,-780,-560)
export const AIRPORT_TAXIWAYS=Object.freeze([
 rect('parallel',-955,-937,-2452,-550),AIRPORT_WEST_APRON,
 ...[-610,-1160,-1780,-2440].map((z,i)=>rect('connector-'+(i+1),-937,i===0?-880:RUNWAY.x-RUNWAY.halfWidth,z-10,z+10))
])
export const AIRPORT_WEST_SERVICE=Object.freeze([
 Object.freeze({id:'west-maintenance',x:-1210,z:-720,w:68,d:48,h:10}),
 Object.freeze({id:'west-service',x:-1210,z:-610,w:68,d:42,h:9}),
 Object.freeze({id:'west-observation',x:-1182,z:-520,w:15,d:15,h:27})
])
export const AIRPORT_WEST_PLAZA=rect('west-service-forecourt',-1255,-1154,-795,-501)
export function airportTerrainExtension(x,z){return AIRPORT_FLIGHT_TERRAIN.some(b=>within(x,z,b))}
function edgeDistance(x,z){let d=Infinity;for(let i=0;i<AIRPORT_OUTLINE.length;i++){const a=AIRPORT_OUTLINE[i],b=AIRPORT_OUTLINE[(i+1)%AIRPORT_OUTLINE.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return d}
export function airportReserved(x,z,margin=0){
 const inside=AIRPORT_CAMPUS.some(b=>within(x,z,b))
 if(!margin)return inside
 if(margin>0)return inside||within(x,z,AIRPORT_BOUNDS,margin)&&edgeDistance(x,z)<=margin
 return inside&&edgeDistance(x,z)>=-margin
}
export const airportRunwayAt=(x,z,margin=0)=>PURI_RUNWAYS.find(r=>runwayContains(r,x,z,margin))??null
export const onRunway=(x,z,margin=0)=>!!airportRunwayAt(x,z,margin)
const PAVED_RECTS=Object.freeze([...PURI_RUNWAYS.map(runwayRectangle),ORIGINAL_TAXI_APRON,...AIRPORT_TAXIWAYS])
export function taxiSurface(x,z,margin=0){return connectedPavementContains(PAVED_RECTS,PURI_RUNWAY_TURNS,x,z,margin)}
export function canWalkAirport(x,z,obstacles=[],r=.25){
 if(!airportReserved(x,z,-r))return false
 return !obstacles.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r)
}
export const airportGroundY=()=>AIRPORT_Y
// Connected raised pedestrian ramp down to the public road. The same
// measured profile drives mesh vertices, player support and vehicle stop.
export const AIRPORT_APPROACH=Object.freeze({minX:-735,maxX:-725,z:-520,halfWidth:2.4,railEnd:-726.15})
export const airportApproach=(x,z,r=0)=>x>=AIRPORT_APPROACH.minX-r&&x<=AIRPORT_APPROACH.maxX+r&&Math.abs(z-AIRPORT_APPROACH.z)<=AIRPORT_APPROACH.halfWidth+r
export function airportApproachY(x,z,terrain){const u=Math.max(0,Math.min(1,(-725-x)/10));return terrain+(AIRPORT_Y-terrain)*u}
// End grade is the real road surface, not the bare terrain beneath it.
export const airportApproachSurfaceY=(x,z,heightAt)=>airportApproachY(x,z,heightAt(AIRPORT_APPROACH.maxX,z)+.085)
export function airportApproachBarrier(x,z,r=.25){return x>=AIRPORT_APPROACH.minX-r&&x<=AIRPORT_APPROACH.railEnd+r&&Math.abs(Math.abs(z-AIRPORT_APPROACH.z)-AIRPORT_APPROACH.halfWidth)<.105+r}
// Allow the radius-wide join between the two coplanar physical solids.
export function airportApproachFoot(x,z,r=.25){return airportApproach(x,z,-r)||Math.abs(x-AIRPORT_APPROACH.minX)<=r+.03&&Math.abs(z-AIRPORT_APPROACH.z)<=AIRPORT_APPROACH.halfWidth-r}
// Car wheels remain on the approach road, not the higher pedestrian ramp.
export function airportApproachVehicleClearance(x,z){const dx=Math.max(AIRPORT_APPROACH.minX-x,x-(AIRPORT_APPROACH.maxX-.4)),dz=Math.abs(z-AIRPORT_APPROACH.z)-AIRPORT_APPROACH.halfWidth;return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))}
