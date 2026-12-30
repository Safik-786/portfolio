import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS,regionalRailwayTrip,regionalRailwayAt} from '../regional/regionalRailwayRoute.js'
import {TRAIN_TYPES,INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,trainCarAt,trainWalkable,trainFurniture,trainDoorAt,INTERCITY_FLOOR,recoverTrainPosition} from './intercityTrainLayout.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export function extendedRailPose(distance,track,direction=1){
 const d=clamp(distance,0,REGIONAL_RAIL_LENGTH),p=regionalRailwayAt(d,track,direction)
 // Author a straight terminal throat over the first/last 75m; ease back
 // to the real mapped alignment through the following 145m.
 const edge=Math.min(d,REGIONAL_RAIL_LENGTH-d),endpoint=d<REGIONAL_RAIL_LENGTH/2?0:REGIONAL_RAIL_LENGTH
 if(edge<220){const e=regionalRailwayAt(endpoint,track,direction),t=clamp((edge-75)/145,0,1),blend=t*t*(3-2*t),along=d-endpoint
  const ex=e.x+e.tx*direction*along,ez=e.z+e.tz*direction*along;p.x=ex*(1-blend)+p.x*blend;p.z=ez*(1-blend)+p.z*blend
  if(edge<=75){p.heading=e.heading;p.tx=e.tx;p.tz=e.tz;p.nx=e.nx;p.nz=e.nz}
 }
 // Sakhigopal's larger station has a straight throat and two full-size
 // passenger platforms. Keep curvature outside the train's complete length.
 const sil=REGIONAL_RAIL_STATIONS.find(s=>s.code==='SIL').distance,silDelta=d-sil,silEdge=Math.abs(silDelta)
 if(silEdge<185){
  const e=regionalRailwayAt(sil,1,direction),t=clamp((silEdge-75)/110,0,1),blend=t*t*(3-2*t)
  const x=e.x+e.tx*direction*silDelta+e.nx*(track-1)*12,z=e.z+e.tz*direction*silDelta+e.nz*(track-1)*12
  const turn=Math.atan2(Math.sin(p.heading-e.heading),Math.cos(p.heading-e.heading))
  p.x=x*(1-blend)+p.x*blend;p.z=z*(1-blend)+p.z*blend;p.heading=e.heading+turn*blend
  p.tx=Math.sin(p.heading);p.tz=Math.cos(p.heading);p.nx=-p.tz*direction;p.nz=p.tx*direction
 }
 // Fan out from the 6m open corridor to 12m platform centres at termini.
 const f=clamp(1-(Math.min(d,REGIONAL_RAIL_LENGTH-d)-75)/145,0,1),extra=(track-1)*6*f*f*(3-2*f)
 return {...p,distance,x:p.x+p.nx*extra+(distance-d)*p.tx*direction,z:p.z+p.nz*extra+(distance-d)*p.tz*direction}
}
export function createIntercityJourney(type,origin='PURI',destination='BBS'){
 const spec=TRAIN_TYPES[type];if(!spec)throw Error('Invalid train')
 const trip=regionalRailwayTrip(origin,destination,{service:type==='vande'?'express':'local'})
 // Game travel intentionally compresses distance-time while rail geometry
 // uses the shortened shared virtual map. Physical traction audio uses speed/scale.
 const scale=type==='vande'?10:9,peak=spec.speed*scale,accel=type==='vande'?90:65,brake=type==='vande'?105:70
 let stopIndex=0,elapsed=0,held=false
 const state={type,trip,distance:trip.from.distance,speed:0,physicalSpeed:0,doors:1,phase:'boarding',station:trip.from,stationStops:0,arrivalSerial:0,dwell:10,role:'passenger',walkHeading:0,local:{x:-.85,z:INTERCITY_DOORS[0]},furniture:null,finished:false,departureRequested:false}
 const seats=trainFurniture(type),byCar=INTERCITY_CAR_OFFSETS.map((_,i)=>seats.filter(s=>s.car===i)),nearCar=()=>byCar[trainCarAt(state.local.z)]
 function start(){if(state.phase==='boarding'){state.departureRequested=true;state.dwell=Math.min(state.dwell,1.2);return true}return false}
 function holdAtStation(){if(state.station?.code!=='SIL'||state.phase!=='dwell'||state.speed!==0||state.doors<.999)return false;held=true;return true}
 function resumeFromStation(){if(!held)return false;held=false;state.dwell=Math.max(state.dwell,2.5);return true}
 function update(dt){
  dt=clamp(dt,0,.15);if(held)return state;elapsed+=dt
  if(state.phase==='boarding'){
   state.dwell=Math.max(0,state.dwell-dt);if(state.dwell===0)state.phase='closing'
  }else if(state.phase==='closing'){
   state.doors=Math.max(0,state.doors-dt/.9);if(!state.furniture)state.local=recoverTrainPosition(type,state.local,{doors:false,side:-1});if(state.doors===0){state.phase='moving';state.station=null;stopIndex++}
  }else if(state.phase==='moving'){
   const target=trip.stops[stopIndex],remaining=Math.max(0,Math.abs(target.distance-state.distance)),old=state.speed
   const vmax=Math.min(peak,Math.sqrt(2*brake*remaining))
   state.speed=old<vmax?Math.min(vmax,old+accel*dt):Math.max(vmax,old-brake*dt)
   const ds=(old+state.speed)*.5*dt
   if(remaining<=ds+.03){state.distance=target.distance;state.speed=0;state.station=target;state.stationStops++;state.arrivalSerial++;state.phase='opening'}
   else state.distance+=trip.direction*ds
  }else if(state.phase==='opening'){
   state.doors=Math.min(1,state.doors+dt/.9)
   if(state.doors===1){state.finished=stopIndex===trip.stops.length-1;state.phase=state.finished?'arrived':'dwell';state.dwell=state.finished?Infinity:7.5}
  }else if(state.phase==='dwell'){
   state.dwell=Math.max(0,state.dwell-dt);if(state.dwell===0)state.phase='closing'
  }
  state.physicalSpeed=state.speed/scale;return state
 }
 function move(dx,dz){
  if(state.furniture)return false
  state.local=recoverTrainPosition(type,state.local,{doors:state.doors>=.999,side:-1});
  const before={...state.local};
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.05))
  for(let i=0;i<n;i++){
   const p=state.local,x=p.x+dx/n,z=p.z+dz/n,opts={doors:state.doors>=.999,side:-1}
   if(trainWalkable(type,x,z,.24,opts)){p.x=x;p.z=z}
   else if(trainWalkable(type,x,p.z,.24,opts)&&Math.abs(dx)>1e-8)p.x=x
   else if(trainWalkable(type,p.x,z,.24,opts))p.z=z
   else if(Math.abs(dz)>1e-8){
    // Walking longitudinally at the vestibule edge naturally follows its
    // taper instead of freezing until the player discovers the exact axis.
    const next=recoverTrainPosition(type,{x:p.x,z},opts)
    if(Math.abs(next.z-z)<.001&&Math.abs(next.x-p.x)<=Math.abs(dz/n)*2+.035&&trainWalkable(type,next.x,next.z,.24,opts)){p.x=next.x;p.z=next.z}
    else if(Math.abs(next.z-z)<.001){const toward=p.x+Math.sign(next.x-p.x)*Math.min(Math.abs(next.x-p.x),Math.abs(dz/n)*1.6);if(trainWalkable(type,toward,p.z,.24,opts))p.x=toward}
   }
  }
  if(Math.hypot(state.local.x-before.x,state.local.z-before.z)>1e-5)state.walkHeading=Math.atan2(state.local.x-before.x,state.local.z-before.z)
  return true
 }
 function distanceTo(s){return Math.hypot(s.approach.x-state.local.x,s.approach.z-state.local.z)}
 function nearFurniture(){return state.furniture??nearCar().reduce((best,s)=>distanceTo(s)<.82&&(!best||distanceTo(s)<distanceTo(best))?s:best,null)}
 function nearbyFurniture(){
  const f=nearFurniture();if(!f)return []
  return byCar[f.car].filter(s=>s.bay===f.bay)
 }
 function choose(kind='seat',id=null){
  if(state.furniture){if(id)return false;state.local={...state.furniture.approach};state.furniture=null;return true}
  const p=id?nearbyFurniture().find(s=>s.id===id&&s.kind===kind):nearCar().reduce((best,s)=>s.kind===kind&&(!best||distanceTo(s)<distanceTo(best))?s:best,null)
  if(!p||(!id&&distanceTo(p)>=.82))return false
  state.furniture=p;state.local={x:p.x,z:p.z};return true
 }
 function localWorld(x,z){
  const car=trainCarAt(z),last=type==='blue'?3:4
  const sample=index=>{const rel=z-INTERCITY_CAR_OFFSETS[index],p=extendedRailPose(state.distance+trip.direction*INTERCITY_CAR_OFFSETS[index],trip.trackIndex,trip.direction)
   return {x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*rel,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*rel,heading:p.heading}}
  let p=sample(car)
  // A continuous interpolated gangway pose follows both adjoining coach
  // floors on a bend. Avoid a visible avatar snap at the car-number change.
  for(let i=0;i<last;i++){const seam=(INTERCITY_CAR_OFFSETS[i]+INTERCITY_CAR_OFFSETS[i+1])/2
   if(Math.abs(z-seam)<1){const a=sample(i),b=sample(i+1),t=(z-seam+1)/2,w=t*t*(3-2*t),angle=Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading));p={x:a.x+(b.x-a.x)*w,z:a.z+(b.z-a.z)*w,heading:a.heading+angle*w};break}
  }
  return p
 }
 function position(){const p=localWorld(state.local.x,state.local.z);return {x:p.x,z:p.z,y:INTERCITY_FLOOR+(state.furniture?.level??0),heading:p.heading+(state.furniture?.heading??state.walkHeading),controlHeading:p.heading}
 }
 const canExit=()=>state.station!==null&&state.speed===0&&state.doors>=.999&&!state.furniture&&trainDoorAt(state.local.z,.24)&&state.local.x<-1.30
 return {state,update,start,holdAtStation,resumeFromStation,get held(){return held},move,nearFurniture,nearbyFurniture,choose,position,localWorld,canExit,get elapsed(){return elapsed},get destination(){return trip.to.name},get next(){return trip.stops[Math.min(stopIndex+1,trip.stops.length-1)]}}
}
