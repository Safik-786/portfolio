import {REGIONAL_AIRFIELDS} from './regional/regionalFlight.js'
import {GAME_AIRPORT_TOWERS} from './regional/gameAirportTower.js'
const finite=(v,d=0)=>Number.isFinite(v)?v:d
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const FLIGHT_MAP_ASPECT=4/3
// The chart consumes only the authored fictional game runway layout. When
// more playable strips are added, the same definitions render automatically.
export function gameFlightMapAirfields(){
 return Object.values(REGIONAL_AIRFIELDS).map(a=>({...a,tower:GAME_AIRPORT_TOWERS[a.id],runways:(a.runways?.length?a.runways:[{id:a.id+'-1',x:a.runwayX,minZ:a.minZ,maxZ:a.maxZ,halfWidth:a.halfWidth}]).map((r,i)=>({...r,id:r.id??a.id+'-'+(i+1),x:r.x??r.runwayX,number:i+1})),turns:a.turns??[]}))
}
export const gameRunwayDistance=(p,r)=>Math.hypot(Math.max(0,Math.abs(p.x-r.x)-r.halfWidth),Math.max(0,r.minZ-p.z,p.z-r.maxZ))
export function flightMapNearestRunway(p,airfields=gameFlightMapAirfields()){
 let nearest=null
 for(const a of airfields)for(const r of a.runways){const distance=gameRunwayDistance(p,r);if(!nearest||distance<nearest.distance)nearest={airport:a,runway:r,distance}}
 if(!nearest)return null
 const {runway:r}=nearest,south=Math.cos(finite(p.heading))>=0
 return {...nearest,directionEnd:south?'S':'N',endDistance:Math.round(Math.max(0,south?r.maxZ-p.z:p.z-r.minZ)),aligned:Math.abs(Math.cos(finite(p.heading)))>.7}
}
const fieldPoints=a=>a.runways.flatMap(r=>[{x:r.x-r.halfWidth,z:r.minZ},{x:r.x+r.halfWidth,z:r.maxZ}]).concat(a.tower?[a.tower]:[],a.turns.flatMap(t=>t.points))
function fit(points,pad=1.17){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const p of points){if(Number.isFinite(p?.x)&&Number.isFinite(p?.z)){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}}
 if(!Number.isFinite(x0))return {cx:0,cz:0,w:3200,h:2400}
 const cx=(x0+x1)/2,cz=(z0+z1)/2,h=Math.max(1800,(z1-z0+220)*pad,(x1-x0+220)*pad/FLIGHT_MAP_ASPECT)
 return {cx,cz,h,w:h*FLIGHT_MAP_ASPECT}
}
export function flightMapGoal(position,target,{localFocus=true,airfields=gameFlightMapAirfields()}={}){
 const p={x:finite(position?.x),z:finite(position?.z),heading:finite(position?.heading)}
 const near=flightMapNearestRunway(p,airfields),dest=airfields.find(a=>a.id===target?.code)
 // At the airport, show BOTH physical ends of every runway; on the long
 // game route fit the aircraft and the actual remote destination together.
 // Expanded overview still permits a full route view even during taxi.
 const local=localFocus&&near&&near.distance<1700,field=local?near.airport:dest
 const points=[p,...(field?fieldPoints(field):[]),...(!local&&target?[target]:[])]
 const view=fit(points)
 return {...p,...view,nearAirport:local?near.airport.id:null,runwayId:local?near.runway.id:null}
}
export const flightMapViewBox=p=>[p.cx-p.w/2,p.cz-p.h/2,p.w,p.h]
export function interpolateFlightMapPose(from,to,elapsed){
 if(!from)return {...to}
 const t=1-Math.exp(-Math.max(0,Math.min(.10,finite(elapsed)))*14)
 const lerp=(a,b)=>a+(b-a)*t
 const out={...to}
 for(const k of ['x','z','cx','cz','w','h'])out[k]=lerp(finite(from[k],to[k]),to[k])
 out.heading=finite(from.heading)+angle(to.heading-finite(from.heading))*t
 return out
}
export function flightMapSettled(p,q){
 return ['x','z','cx','cz','w','h'].every(k=>Math.abs(p[k]-q[k])<.15)&&Math.abs(angle(p.heading-q.heading))<.002
}
export function flightMapEdgePoint(view,target,margin=.075){
 if(!target)return null
 const dx=target.x-view.cx,dz=target.z-view.cz,hw=view.w*(.5-margin),hh=view.h*(.5-margin)
 const f=Math.min(1,hw/Math.max(.001,Math.abs(dx)),hh/Math.max(.001,Math.abs(dz)))
 return {x:view.cx+dx*f,z:view.cz+dz*f,offscreen:f<1,heading:Math.atan2(dx,dz)}
}
export function flightMapDisplayRunway(position,field){
 const r=flightMapNearestRunway(position,[field]);if(!r)return null
 return {title:field.name+' · RWY '+r.runway.number,detail:r.distance<150&&r.aligned?'End '+r.directionEnd+' · '+r.endDistance+' m':null}
}
