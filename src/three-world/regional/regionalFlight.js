// Fictional, compressed Odisha game flight. This is a virtual airfield and
// arcade simulation, not operational guidance or a real navigational chart.
import {puriToOdisha,odishaToPuri} from '../odishaMapCoordinates.js'
import {AIRPORT_HOME,AIRPORT_Y,RUNWAY,PURI_RUNWAYS,PURI_RUNWAY_TURNS,taxiSurface} from '../airportLayout.js'
import {virtualRunway,taxiRunwayJoin,roundedTaxiPath,runwayContains,runwayRectangle,connectedPavementContains} from '../virtualRunwayLayout.js'
import {BBI_AIRPORT_T1} from './bbiAirportRoute.js'

const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),approach=(v,to,delta)=>v+clamp(to-v,-delta,delta)
const smooth=t=>t*t*(3-2*t)
export const REGIONAL_FLIGHT_MAX_SPEED=105
export const REGIONAL_FLIGHT_CEILING=460
export const PURI_REGIONAL_CHARTER_HOME=Object.freeze(puriToOdisha({x:-873,z:-590,heading:PI}))
const home=puriToOdisha(AIRPORT_HOME),north=puriToOdisha({x:RUNWAY.x,z:RUNWAY.minZ}),south=puriToOdisha({x:RUNWAY.x,z:RUNWAY.maxZ})
export const BBI_RUNWAYS=Object.freeze([
 virtualRunway('BBS-1','BBS',-4030,-13420,-11700,22,.16),
 // Keep the mapped diagonal public road entirely south of these strips.
 virtualRunway('BBS-2','BBS',-4650,-14050,-12900,22,.16),
 virtualRunway('BBS-3','BBS',-4850,-14050,-12900,22,.16)
])
export const BBI_RUNWAY_TURNS=Object.freeze([
 taxiRunwayJoin('bbi-north-primary',BBI_RUNWAYS[0],BBI_RUNWAYS[1],-13445,-1),
 taxiRunwayJoin('bbi-north-west',BBI_RUNWAYS[1],BBI_RUNWAYS[2],-14075,-1),
 taxiRunwayJoin('bbi-south-primary',BBI_RUNWAYS[0],BBI_RUNWAYS[1],-12875,1),
 taxiRunwayJoin('bbi-south-west',BBI_RUNWAYS[1],BBI_RUNWAYS[2],-12875,1),
 // The original south threshold has its own small rounded turnaround;
 // eastward passenger apron and real mapped public road are untouched.
 roundedTaxiPath('bbi-primary-south-turnaround',[{x:-4030,z:-11785},{x:-4030,z:-11675},{x:-4076,z:-11675},{x:-4076,z:-11820},{x:-4030,z:-11820}],{radius:22,halfWidth:11.5})
])
const regionalPuriRunways=Object.freeze(PURI_RUNWAYS.map(r=>{const a=puriToOdisha({x:r.x,z:r.minZ}),b=puriToOdisha({x:r.x,z:r.maxZ});return virtualRunway(r.id,r.airportId,a.x,a.z,b.z,r.halfWidth,r.ground)}))
const regionalPuriTurns=Object.freeze(PURI_RUNWAY_TURNS.map(t=>{const points=Object.freeze(t.points.map(p=>Object.freeze(puriToOdisha(p))));return Object.freeze({...t,points,minX:points.reduce((a,p)=>Math.min(a,p.x),Infinity),maxX:points.reduce((a,p)=>Math.max(a,p.x),-Infinity),minZ:points.reduce((a,p)=>Math.min(a,p.z),Infinity),maxZ:points.reduce((a,p)=>Math.max(a,p.z),-Infinity)})}))
// The BBI terminal and public road coordinates are existing game map data.
// The adjacent north/south runway and apron are invented game infrastructure.
export const BBI_GAME_AIRFIELD=Object.freeze({
 id:'BBS',name:'Bhubaneswar Airport',ground:.16,runwayX:-4030,minZ:-13420,maxZ:-11700,halfWidth:22,runways:BBI_RUNWAYS,turns:BBI_RUNWAY_TURNS,
 home:{x:-3790,z:-12540,heading:PI/2},apron:{minX:-4048,maxX:-3742,minZ:-12660,maxZ:-12485},
 publicAccess:BBI_AIRPORT_T1.publicApproach,
 // A fenced pedestrian connection skirts the mapped terminal footprint.
 walkPath:Object.freeze([{x:-3790,z:-12537},{x:-3748,z:-12537},{x:-3748,z:-12640},{x:-3490,z:-12640},{x:-3490,z:-12528.424316425167},BBI_AIRPORT_T1.publicApproach])
})
// Fictional public airside hall: tall roof and independently supported
// walking floor, with open west and north portals aligned to the old route.
export const BBI_ARRIVAL_HALL=Object.freeze({x:BBI_GAME_AIRFIELD.home.x+47,z:BBI_GAME_AIRFIELD.home.z-12,w:44,d:52,height:22,doorWestZ:BBI_GAME_AIRFIELD.walkPath[0].z,doorNorthX:BBI_GAME_AIRFIELD.walkPath[1].x})
export const BBI_ARRIVAL_SEATING=Object.freeze([-1,1].flatMap(side=>[-9,0,9].map(dz=>Object.freeze({x:BBI_ARRIVAL_HALL.x+side*14,z:BBI_ARRIVAL_HALL.z+dz,w:5.5,d:1.55}))))
export const PURI_GAME_AIRFIELD=Object.freeze({id:'PURI',name:'Puri Executive Airport',ground:AIRPORT_Y,runwayX:north.x,minZ:north.z,maxZ:south.z,halfWidth:RUNWAY.halfWidth,runways:regionalPuriRunways,turns:regionalPuriTurns,home:{...home,heading:AIRPORT_HOME.heading}})
export const REGIONAL_AIRFIELDS=Object.freeze({PURI:PURI_GAME_AIRFIELD,BBS:BBI_GAME_AIRFIELD})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const allRunways=Object.freeze(Object.values(REGIONAL_AIRFIELDS).flatMap(a=>a.runways))
export function regionalRunwayAt(x,z,margin=0){return allRunways.find(r=>runwayContains(r,x,z,margin))??null}
const BBI_PAVED_RECTS=Object.freeze([...BBI_RUNWAYS.map(runwayRectangle),BBI_GAME_AIRFIELD.apron])
export function regionalTaxiAt(x,z,margin=0){
 const puri=odishaToPuri({x,z})
 if(taxiSurface(puri.x,puri.z,margin))return PURI_GAME_AIRFIELD
 return connectedPavementContains(BBI_PAVED_RECTS,BBI_RUNWAY_TURNS,x,z,margin)?BBI_GAME_AIRFIELD:null
}
const lineDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
// The old airside walkway ends at the mapped public T1 exterior road.
// Grade smoothly from the airfield datum onto the existing public pavement
// instead of snapping the avatar 8cm at an unrendered rounded endpoint.
export const BBI_PUBLIC_PAVEMENT_Y=.08
export function bbiFlightPathHeight(x,z){
 const path=BBI_GAME_AIRFIELD.walkPath,a=path.at(-2),b=path.at(-1),dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a.x-t*dx,z-a.z-t*dz),remaining=(1-t)*Math.hypot(dx,dz)
 return d<=4.5?mix(BBI_PUBLIC_PAVEMENT_Y,BBI_GAME_AIRFIELD.ground,clamp(remaining/7,0,1)):BBI_GAME_AIRFIELD.ground
}
export function bbiFlightWalkSurface(x,z,r=.25){
 const path=BBI_GAME_AIRFIELD.walkPath
 const h=BBI_ARRIVAL_HALL,inside=Math.abs(x-h.x)<h.w/2-r&&Math.abs(z-h.z)<h.d/2-r
 const seat=BBI_ARRIVAL_SEATING.some(s=>Math.abs(x-s.x)<s.w/2+r&&Math.abs(z-s.z)<s.d/2+r)
 if(seat)return null
 if(inside)return BBI_GAME_AIRFIELD.ground
 // The connected physical corridor opens only at the two real doorways.
 return path.slice(1).some((b,i)=>lineDistance(x,z,path[i],b)<3.5-r)?bbiFlightPathHeight(x,z):null
}
export function regionalSafeHeight(x,z){
 let height=138
 for(const a of allRunways){
  const d=Math.hypot(Math.max(0,Math.abs(x-a.x)-a.halfWidth-15),Math.max(0,a.minZ-450-z,z-a.maxZ-450))
  if(d<150)height=Math.min(height,a.ground+mix(1.5,130,smooth(d/150)))
 }
 return height
}
export const regionalFlightCanExit=s=>{const a=regionalTaxiAt(s.x,s.z,.4);return !!a&&!s.autopilot&&s.landed&&s.speed<.4&&Math.abs(s.verticalSpeed)<.05&&distance(s,a.id==='PURI'&&s.mode==='passenger'?PURI_REGIONAL_CHARTER_HOME:a.home)<8}
export const regionalFlightAirfield=s=>regionalTaxiAt(s.x,s.z,.5)?.id??null
const pt=(x,z,y)=>({x,z,y})
const headingOf=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)

// Author one continuous spline of ground and air legs. Arc-length samples
// allow bounded metric motion with no per-phase position snaps.
function pathBuilder(start){
 const samples=[{...start,d:0,stage:'taxi',limit:12,landed:true}]
 function curve(end,c1,c2,{stage,limit,landed=false,altitude='smooth'}){
  const a=samples.at(-1),estimate=distance(a,c1)+distance(c1,c2)+distance(c2,end),n=Math.max(5,Math.ceil(estimate/4))
  for(let i=1;i<=n;i++){
   const t=i/n,u=1-t,x=u*u*u*a.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*end.x,z=u*u*u*a.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t*t*t*end.z
   const y=mix(a.y,end.y,altitude==='linear'?t:altitude==='flare'?1-Math.pow(1-t,1.55):smooth(t)),p=samples.at(-1)
   samples.push({x,z,y,d:p.d+Math.hypot(x-p.x,z-p.z,y-p.y),stage,limit,landed})
  }
 }
 function straight(end,options){
  const a=samples.at(-1);curve(end,{x:mix(a.x,end.x,1/3),z:mix(a.z,end.z,1/3)},{x:mix(a.x,end.x,2/3),z:mix(a.z,end.z,2/3)},options)
 }
 // Follow existing rounded virtual taxiway centerlines without generating
 // a fresh spline across their paved corners.
 function polyline(points,y,options){
  for(const end of points){
   const a=samples.at(-1),len=distance(a,end);if(len<.001)continue
   const n=Math.max(1,Math.ceil(len/3))
   for(let i=1;i<=n;i++){
    const x=mix(a.x,end.x,i/n),z=mix(a.z,end.z,i/n),prev=samples.at(-1)
    samples.push({x,z,y,d:prev.d+Math.hypot(x-prev.x,z-prev.z,y-prev.y),...options})
   }
  }
 }
 return {samples,curve,straight,polyline}
}
function finishRoute(samples){
 // Anticipate slow taxi bends, touchdown and final parking, rather than
 // demanding abrupt speed changes when a segment begins.
 const length=samples.at(-1).d
 for(let i=1;i<samples.length-1;i++){
  const a=samples[i-1],b=samples[i],c=samples[i+1],span=(c.d-a.d)/2,h=angle(headingOf(b,c)-headingOf(a,b)),k=Math.abs(h)/Math.max(span,.001)
  if(k>1e-5)b.limit=Math.min(b.limit,Math.sqrt((b.landed?1.65:5.8)/k))
 }
 samples.at(-1).limit=0
 for(let i=samples.length-2;i>=0;i--){
  const a=samples[i],b=samples[i+1],brake=a.landed?3.6:4.2
  a.limit=Math.min(a.limit,Math.sqrt(b.limit*b.limit+2*brake*(b.d-a.d)))
 }
 function at(d){
  d=clamp(d,0,length);let lo=0,hi=samples.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(samples[m].d<=d)lo=m;else hi=m}
  const a=samples[lo],b=samples[hi],t=(d-a.d)/(b.d-a.d||1)
  const prev=samples[Math.max(0,lo-1)],next=samples[Math.min(samples.length-1,hi+1)],h1=headingOf(prev,b),h2=headingOf(a,next)
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),heading:angle(h1+angle(h2-h1)*t),limit:mix(a.limit,b.limit,t),stage:t<.001?a.stage:b.stage,landed:t<.001?a.landed:b.landed,d}
 }
 return {length,samples,at}
}
function approachBbi(path){
 const b=BBI_GAME_AIRFIELD,x=b.runwayX,g=b.ground
 path.straight(pt(x,-11380,132),{stage:'cruise',limit:94})
 path.straight(pt(x,-11770,55),{stage:'descent',limit:50,altitude:'linear'})
 path.straight(pt(x,-12140,g),{stage:'approach',limit:33,altitude:'flare'})
 path.straight(pt(x,-12490,g),{stage:'rollout',limit:26,landed:true})
 path.curve(pt(x+43,-12540,g),{x,z:-12520},{x:x+16,z:-12540},{stage:'taxi-in',limit:8,landed:true})
 path.straight(pt(b.home.x,b.home.z,g),{stage:'taxi-in',limit:13,landed:true})
}
function approachPuri(path,passenger=false){
 const a=PURI_GAME_AIRFIELD,x=a.runwayX,g=a.ground,end=a.maxZ
 path.straight(pt(x,a.minZ-580,108),{stage:'cruise',limit:94})
 path.straight(pt(x,a.minZ-180,38),{stage:'descent',limit:45,altitude:'linear'})
 path.straight(pt(x,a.minZ+65,g),{stage:'approach',limit:31,altitude:'flare'})
 const stop=passenger?PURI_REGIONAL_CHARTER_HOME.z-20:Math.min(end-65,a.home.z)
 path.straight(pt(x,stop,g),{stage:'rollout',limit:28,landed:true})
 if(passenger){
  const h=PURI_REGIONAL_CHARTER_HOME
  path.curve(pt(h.x,h.z+24,g),{x,z:h.z+38},{x:h.x,z:h.z+42},{stage:'taxi-in',limit:6,landed:true})
  path.straight(pt(h.x,h.z,g),{stage:'taxi-in',limit:7,landed:true})
 }else if(distance(path.samples.at(-1),a.home)>1)path.straight(pt(a.home.x,a.home.z,g),{stage:'taxi-in',limit:9,landed:true})
}
// These paths are original, compressed game motions. They reuse the
// rendered virtual taxi links and terminate at the same playable stands.
const arrivalRunway=(a,id)=>a.runways.find(r=>r.id===id)??a.runways[0]
const taxiOptions={stage:'taxi-in',limit:11,landed:true}
const secondaryGate=(a,r)=>a.id==='BBS'?pt(r.x,r.maxZ+420,132):pt(r.x,r.minZ-580,108)
function followLink(path,a,id,{park=null}={}){
 const link=a.turns.find(t=>t.id===id),last=path.samples.at(-1)
 const points=distance(last,link.points[0])<=distance(last,link.points.at(-1))?link.points:[...link.points].reverse()
 if(distance(last,points[0])>.001)path.straight(pt(points[0].x,points[0].z,a.ground),taxiOptions)
 if(park){
  const cut=points.length-1
  path.polyline([...points.slice(1,cut),park],a.ground,taxiOptions)
 }else path.polyline(points.slice(1),a.ground,taxiOptions)
}
function reverseGameStrip(path,r){
 const {x}=r,g=r.ground,z=path.samples.at(-1).z,rad=Math.min(8,r.halfWidth*.36),c=rad*.552
 // Rounded game-only low-speed turn entirely inside the rendered strip.
 // The incoming motion is northward and the outgoing motion southward.
 path.curve(pt(x+rad,z-rad,g),{x,z:z-c},{x:x+rad-c,z:z-rad},{...taxiOptions,limit:4})
 path.curve(pt(x+2*rad,z,g),{x:x+rad+c,z:z-rad},{x:x+2*rad,z:z-c},{...taxiOptions,limit:4})
 path.curve(pt(x,z+52,g),{x:x+2*rad,z:z+17},{x,z:z+35},taxiOptions)
}
function secondaryArrival(path,a,r){
 const g=a.ground,north=a.id==='BBS',x=r.x,index=a.runways.indexOf(r)
 // Same stylized arrival animation as primary; the selected game strip
 // stays authoritative from the first ground contact onward.
 if(north){
  path.straight(secondaryGate(a,r),{stage:'cruise',limit:94})
  path.straight(pt(x,r.maxZ+160,38),{stage:'descent',limit:45,altitude:'linear'})
  path.straight(pt(x,r.maxZ-65,g),{stage:'approach',limit:31,altitude:'flare'})
  path.straight(pt(x,index===1?-13375:-13295,g),{stage:'rollout',limit:22,landed:true})
  if(index===2){
   reverseGameStrip(path,r)
   followLink(path,a,'bbi-south-west')
  }
  followLink(path,a,'bbi-north-primary')
  const p=a.runwayX
  path.straight(pt(p,-12590,g),taxiOptions)
  path.curve(pt(p+43,-12540,g),{x:p,z:-12560},{x:p+16,z:-12540},{...taxiOptions,limit:8})
  path.straight(pt(a.home.x,a.home.z,g),taxiOptions)
 }else{
  path.straight(secondaryGate(a,r),{stage:'cruise',limit:94})
  path.straight(pt(x,r.minZ-180,38),{stage:'descent',limit:45,altitude:'linear'})
  path.straight(pt(x,r.minZ+65,g),{stage:'approach',limit:31,altitude:'flare'})
  path.straight(pt(x,r.maxZ-56,g),{stage:'rollout',limit:28,landed:true})
  if(index===1)followLink(path,a,'puri-south-1',{park:a.home})
  else{
   followLink(path,a,'puri-south-2')
   const second=a.runways[1]
   path.straight(pt(second.x,second.maxZ-150,g),taxiOptions)
   reverseGameStrip(path,second)
   followLink(path,a,'puri-south-1',{park:a.home})
  }
 }
}
export function makeRegionalFlightRoute(from,to,{start=null,heading=null,airborne=false,mode='private',arrivalRunwayId=null}={}){
 if(from===to||!REGIONAL_AIRFIELDS[from]||!REGIONAL_AIRFIELDS[to])throw Error('Unknown game flight route')
 const a=REGIONAL_AIRFIELDS[from],b=REGIONAL_AIRFIELDS[to],r=arrivalRunway(b,mode==='passenger'?null:arrivalRunwayId)
 const p0=start?{x:start.x,y:start.y,z:start.z}:{...a.home,y:a.ground}
 const p=pathBuilder(p0);p.samples[0].landed=!airborne;p.samples[0].stage=airborne?'cruise':'takeoff'
 const direction=to==='BBS'?-1:1
 if(!airborne){
  const runway=start?a.runways.find(r=>runwayContains(r,start.x,start.z,-1)):null
  if(runway&&runway!==a.runways[0]){
   // The private jet may depart a secondary virtual strip it has already
   // taxied onto. Keep its real start pose and the declared runway datum.
   const rollZ=direction<0?Math.max(runway.minZ+85,p0.z-265):Math.min(runway.maxZ-85,p0.z+265)
   if(Math.abs(rollZ-p0.z)<110)throw Error('Virtual runway departure has insufficient ground path')
   p.straight(pt(runway.x,rollZ,a.ground),{stage:'takeoff',limit:44,landed:true})
   p.straight(pt(runway.x,direction<0?runway.minZ-520:runway.maxZ+520,182),{stage:'climb',limit:74,altitude:'linear'})
  }else if(from==='BBS'){
   const x=a.runwayX,g=a.ground
   // Apron loop and taxi to runway heading south; all turns remain on
   // the declared apron and runway surfaces.
   p.curve(pt(a.home.x-38,a.home.z-76,g),{x:a.home.x+38,z:a.home.z},{x:a.home.x+24,z:a.home.z-76},{stage:'taxi',limit:8,landed:true})
   p.straight(pt(x+48,a.home.z-76,g),{stage:'taxi',limit:12,landed:true})
   p.curve(pt(x,a.home.z-28,g),{x:x+20,z:a.home.z-76},{x,z:a.home.z-55},{stage:'taxi',limit:8,landed:true})
   p.straight(pt(x,a.maxZ-350,g),{stage:'takeoff',limit:43,landed:true})
   p.straight(pt(x,a.maxZ+520,180),{stage:'climb',limit:72,altitude:'linear'})
  }else{
   const x=a.runwayX,g=a.ground
   let startZ=p0.z
   if(Math.abs(p0.x-x)>1.1){
    const alignZ=Math.max(a.minZ+120,p0.z-28)
    p.curve(pt(x,alignZ,g),{x:p0.x,z:p0.z-9},{x,z:alignZ+10},{stage:'taxi',limit:7,landed:true});startZ=alignZ
   }else if(distance(p0,a.home)<8&&Number.isFinite(heading)&&Math.abs(angle(heading-PI))>.30){
    p.curve(pt(x-20,a.home.z-20,g),{x:p0.x+Math.sin(heading)*17,z:p0.z+Math.cos(heading)*20},{x:x-20,z:a.home.z+2},{stage:'taxi',limit:6,landed:true})
    p.curve(pt(x,a.home.z-45,g),{x:x-20,z:a.home.z-38},{x,z:a.home.z-29},{stage:'taxi',limit:6,landed:true})
    startZ=a.home.z-45
   }
   p.straight(pt(x,Math.max(a.minZ+85,startZ-265),g),{stage:'takeoff',limit:44,landed:true})
   p.straight(pt(x,a.minZ-620,182),{stage:'climb',limit:74,altitude:'linear'})
  }
 }
 const last=p.samples.at(-1)
 const gate=r===b.runways[0]?(to==='BBS'?pt(b.runwayX,-11380,132):pt(b.runwayX,b.minZ-580,108)):secondaryGate(b,r)
 // Preserve heading at an airborne autopilot rejoin. Main turn is a
 // single long cubic, followed by a straight, aligned runway approach.
 const href=Number.isFinite(heading)&&airborne?heading:direction===-1?PI:0
 const end=pt(gate.x,gate.z-direction*1100,210)
 const d=Math.max(100,distance(last,end)),len=Math.min(1750,d*.33)
 p.curve(end,{x:last.x+Math.sin(href)*len,z:last.z+Math.cos(href)*len},{x:end.x,z:end.z-direction*len},{stage:'cruise',limit:REGIONAL_FLIGHT_MAX_SPEED})
 if(r!==b.runways[0])secondaryArrival(p,b,r);else if(to==='BBS')approachBbi(p);else approachPuri(p,mode==='passenger')
 return {...finishRoute(p.samples),arrivalRunwayId:r.id}
}
export function createRegionalFlightState({mode='private',from='PURI',localFlight=null,autopilot=true,arrivalRunwayId=null}={}){
 const a=REGIONAL_AIRFIELDS[from],raw=localFlight&&from==='PURI'?puriToOdisha(localFlight):{...a.home,y:a.ground}
 const s={mode:mode==='passenger'?'passenger':'private',aircraftStyle:localFlight?.aircraftStyle==='sport'?'sport':'executive',from,to:from==='PURI'?'BBS':'PURI',x:raw.x,z:raw.z,y:raw.y??a.ground,heading:raw.heading??a.home.heading,
  speed:Math.max(0,raw.speed??0),verticalSpeed:raw.verticalSpeed??0,landed:raw.landed??true,throttle:raw.throttle??0,bank:raw.bank??0,pitch:raw.pitch??0,gear:raw.gear??1,wheelSpin:raw.wheelSpin??0,noseSteer:0,
  stage:'taxi',autopilot:false,distance:0,total:0,route:null,trip:0,notice:'Ready at '+a.name}
 s.arrivalRunwayId=arrivalRunway(REGIONAL_AIRFIELDS[s.to],s.mode==='private'?arrivalRunwayId:null).id
 if(autopilot||s.mode==='passenger')engageRegionalAutopilot(s)
 return s
}
export function engageRegionalAutopilot(s,to=s.to){
 if(!REGIONAL_AIRFIELDS[to])return false
 if(s.landed){
  const at=regionalFlightAirfield(s);if(!at||at===to)return false
  // At a terminal, the game route starts from the actual parked position;
  // elsewhere require a runway-aligned departure before engaging.
  const a=REGIONAL_AIRFIELDS[at],nearHome=distance(s,a.home)<8||s.mode==='passenger'&&at==='PURI'&&!!regionalTaxiAt(s.x,s.z,0)
  if(!nearHome){
   const runway=regionalRunwayAt(s.x,s.z,-1),north=to==='BBS'
   const remaining=runway?(north?s.z-runway.minZ:runway.maxZ-s.z):0
   if(!runway||Math.abs(angle(s.heading-(north?PI:0)))>.28||remaining<195||at==='BBS'&&runway===a.runways[0]){s.notice='Line up at the airport departure stand to engage autopilot';return false}
  }
  s.from=at
 }
 s.to=to;s.arrivalRunwayId=arrivalRunway(REGIONAL_AIRFIELDS[to],s.mode==='private'?s.arrivalRunwayId:null).id;s.route=makeRegionalFlightRoute(s.from,to,{start:s,heading:s.heading,airborne:!s.landed,mode:s.mode,arrivalRunwayId:s.arrivalRunwayId})
 s.distance=0;s.total=s.route.length;s.autopilot=true;s.stage=s.landed?'takeoff':'cruise';s.notice='Autopilot engaged · '+REGIONAL_AIRFIELDS[to].name;return true
}
// Selection is an optional game UI choice. Lock it once the aircraft is
// near the destination so the existing arrival never jumps or restarts.
export function canSelectRegionalArrival(s){
 if(s.mode!=='private'||!REGIONAL_AIRFIELDS[s.to]||s.stage==='arrived')return false
 const a=REGIONAL_AIRFIELDS[s.to]
 if(s.landed)return regionalFlightAirfield(s)!==s.to&&(!s.autopilot||s.distance<.01&&s.speed<.01)
 return Math.min(...a.runways.map(r=>Math.hypot(s.x-r.x,s.z-(r.minZ+r.maxZ)/2)))>3600&&(!s.autopilot||s.stage==='cruise')
}
export function selectRegionalArrival(s,id){
 const a=REGIONAL_AIRFIELDS[s.to],r=a?.runways.find(r=>r.id===id)
 if(!r||!canSelectRegionalArrival(s))return false
 if(s.arrivalRunwayId===id)return true
 const previous=s.arrivalRunwayId
 s.arrivalRunwayId=id
 if(s.autopilot&&!engageRegionalAutopilot(s,s.to)){s.arrivalRunwayId=previous;return false}
 s.notice='Game arrival runway '+(a.runways.indexOf(r)+1)
 return true
}
export function cancelRegionalAutopilot(s){
 if(s.mode==='passenger'||!s.autopilot)return false
 s.autopilot=false;s.route=null;s.notice='Manual flight controls';s.stage=s.landed?'taxi':'flight';return true
}
export function startRegionalReturn(s){
 if(!regionalFlightCanExit(s)||s.stage!=='arrived')return false
 const at=regionalFlightAirfield(s);if(!at)return false
 s.from=at;s.to=at==='PURI'?'BBS':'PURI';s.trip++;return engageRegionalAutopilot(s,s.to)
}
function manual(s,dt,input){
 const throttle=clamp(Number(input.throttle??0)-Number(input.brake??0),-1,1),turn=clamp(Number(input.steer??0),-1,1),vertical=clamp(Number(input.vertical??0),-1,1)
 s.throttle=clamp(s.throttle+throttle*dt*.56,0,1)
 let wanted=s.throttle*(s.landed?57:REGIONAL_FLIGHT_MAX_SPEED)
 if(input.handbrake&&s.landed)wanted=0
 if(!s.landed)wanted=Math.max(28,wanted)
 s.speed=approach(s.speed,wanted,dt*(wanted<s.speed?8:s.landed?7:4))
 const rate=s.landed?Math.min(.42,s.speed*.10):Math.min(.30,16/Math.max(30,s.speed))
 s.heading=angle(s.heading-turn*rate*dt)
 const runway=regionalRunwayAt(s.x,s.z,-1)
 if(s.landed&&runway&&s.speed>=32&&Math.abs(Math.cos(s.heading))>.91&&vertical>.12){s.landed=false;s.verticalSpeed=2;s.stage='flight'}
 if(s.landed){s.y=regionalTaxiAt(s.x,s.z,1)?.ground??s.y;s.verticalSpeed=0}
 else{
  s.verticalSpeed=approach(s.verticalSpeed,vertical*(vertical>=0?12:9),dt*6)
  const touchdown=runway&&s.speed<36&&Math.abs(Math.cos(s.heading))>.91&&s.verticalSpeed<=0
  const min=touchdown?runway.ground:Math.max(runway?runway.ground+3:regionalSafeHeight(s.x,s.z),0)
  s.y=clamp(Math.max(s.y+s.verticalSpeed*dt,Math.min(s.y,min)),0,REGIONAL_FLIGHT_CEILING)
  if(touchdown&&s.y<=runway.ground+.03){s.y=runway.ground;s.landed=true;s.verticalSpeed=0;s.stage='rollout';s.throttle=0}
 }
 const x=s.x+Math.sin(s.heading)*s.speed*dt,z=s.z+Math.cos(s.heading)*s.speed*dt
 const covered=x>-7000&&x<5200&&z>-14700&&z<2100&&(s.landed?regionalTaxiAt(x,z,-1):regionalSafeHeight(x,z)<=s.y+.22||regionalSafeHeight(x,z)<=regionalSafeHeight(s.x,s.z)+.02)
 if(covered){s.x=x;s.z=z}else {s.speed=approach(s.speed,s.landed?0:28,dt*10);if(s.landed)s.throttle=0}
 s.bank=approach(s.bank,s.landed?0:turn*.28,dt*.9);s.pitch=approach(s.pitch,s.landed?0:-vertical*.15,dt*.45);s.gear=approach(s.gear,s.landed||s.y<20?1:0,dt*.48)
 if(s.landed&&s.speed<.4&&wanted<.4){s.stage='arrived';s.speed=0}
 else if(s.landed)s.stage='taxi'
 s.wheelSpin+=s.speed*dt
}
function automatic(s,dt){
 const route=s.route,p=route.at(s.distance)
 const remaining=route.length-s.distance,target=Math.min(p.limit,Math.sqrt(Math.max(0,2*3.6*remaining)))
 const before=s.speed
 // At a stationary departure a non-zero forward look-ahead avoids a
 // zero-speed endpoint deadlock. Braking remains rate bounded.
 const ahead=route.at(Math.min(route.length,s.distance+6)),wanted=remaining>2?Math.max(Math.min(ahead.limit,5),target):target
 s.speed=approach(s.speed,wanted,dt*(wanted<before?(s.landed?3.6:4.2):s.landed?6.5:4.3))
 const ds=Math.min(remaining,(before+s.speed)*dt*.5),next=route.at(s.distance+ds)
 const oldY=s.y,oldH=s.heading
 s.distance+=ds;s.x=next.x;s.z=next.z;s.y=next.y;s.heading=next.heading;s.verticalSpeed=(s.y-oldY)/dt
 s.stage=next.stage;s.landed=next.landed
 const tangentTurn=angle(s.heading-oldH)/dt
 s.bank=approach(s.bank,s.landed?0:clamp(-tangentTurn*s.speed*.035,-.30,.30),dt*.8)
 s.pitch=approach(s.pitch,s.landed?0:clamp(-Math.atan2(s.verticalSpeed,Math.max(s.speed,1)),-.22,.18),dt*.7)
 s.gear=approach(s.gear,s.landed||next.stage==='approach'||next.stage==='takeoff'?1:0,dt*.48)
 s.wheelSpin+=s.speed*dt;s.throttle=clamp(s.speed/REGIONAL_FLIGHT_MAX_SPEED,0,1)
 if(remaining<=ds+.012){s.speed=0;s.verticalSpeed=0;s.landed=true;s.autopilot=false;s.stage='arrived';s.route=null;s.notice='Parked at '+REGIONAL_AIRFIELDS[s.to].name;s.bank=0;s.pitch=0;s.gear=1}
}
export function stepRegionalFlight(s,dt,input={}){
 let t=clamp(Number.isFinite(dt)?dt:0,0,.2)
 // Explicit pilot override only; passenger charter stays fully automatic.
 if(s.mode==='private'&&s.autopilot&&(Math.abs(Number(input.steer??0))>.25||Math.abs(Number(input.vertical??0))>.25||Number(input.brake??0)>.25||input.handbrake))cancelRegionalAutopilot(s)
 while(t>1e-8){const q=Math.min(t,1/60);if(s.autopilot&&s.route)automatic(s,q);else if(s.mode==='private'&&(s.stage!=='arrived'||input.throttle>0))manual(s,q,input);t-=q}
 return s
}
export function regionalFlightStatus(s){
 return {mode:s.mode,stage:s.stage,autopilot:s.autopilot,from:s.from,to:s.to,speedKmh:Math.round(s.speed*3.6),altitude:Math.round(s.y),distance:Math.round(s.distance),total:Math.round(s.total),remaining:Math.round(Math.max(0,s.total-s.distance)),canExit:regionalFlightCanExit(s),arrivalRunwayId:s.arrivalRunwayId,canSelectArrival:canSelectRegionalArrival(s),airport:regionalFlightAirfield(s),notice:s.notice}
}
