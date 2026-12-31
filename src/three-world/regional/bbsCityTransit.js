import {bbiPublicInteriorConstraint,bbiPublicSurface} from './bbiAirportVisit.js'
import {bbsStationExteriorBlocks} from '../intercity/bbsStationExterior.js'
import {bbsTerminalLocal,bbsStationBarrierAt} from '../intercity/bbsStationRoad.js'
import * as THREE from 'three'
import {createBbsBusGround} from './bbsBusGround.js'
import {buildBbsDoubleDecker} from './bbsDoubleDeckerGeometry.js'
import {makeBbsMetroFleet,bbsMetroArrival,bbsMetroServiceAt,BBS_METRO_TIMETABLE,bbsMetroRunDistance,bbsMetroServicePoint} from './bbsMetroFleet.js'
import {linearMetroTicketPlan} from '../metroRouteChoice.js'
import {makeMetroDirectionalGuide} from '../metroDirectionalGuide.js'
import {metroStationLocal} from '../metroLayout.js'
import {FARE_GATE_CENTER,FARE_GATE_APPROACH} from '../metroFareGate.js'
import {makeBbsMetroStations,createBbsStationVisit,bbsStationStreetHeight,bbsStationStreetBlocked,bbsStationRamp,bbsStationBoard,bbsStationTemplate,bbsStationPoint,bbsPlatformWalkable,bbsStationAccessPath,BBS_STATION_APPROACH_HALF} from './bbsMetroStation.js'
import {makeTrain,METRO_TRAIN_FLOOR} from '../metroGeometry.js'
import {PASSENGER_CAR_OFFSETS,passengerCarAt,movePassenger,passengerSeatLocations,recoverPassengerPosition} from '../metroPassengerSpace.js'
import {stationSeatRoot} from '../stationSeatPose.js'
import {createBbsCityRoadScene,bbsCityRoadGround} from './bbsCityRoadScene.js'
import {regionalDestination} from './regionalDestinations.js'
import {openFootClearance,locateOpenRoad,closestVisitorStop} from './openRoadLayout.js'
import {BBI_PUBLIC_LOBBIES} from './bbiAirportVisit.js'
import {ESPLANADE_WALK} from './rasulgarhVisit.js'
import {SQUARE_METRO_WALK} from './rasulgarhMetro.js'
import {BBS_METRO_STATIONS,BBS_BUS_STOPS,BBS_METRO_LENGTH,BBS_METRO_RAIL_Y,BBS_METRO_PLATFORM_Y,bbsMetroPoint,bbsBusRoute,bbsBusVehiclePose,bbsBusDispatchPose,bbsBusTurnaroundRoute,bbsBusBayForHeading,nearestBbsMetro,nearestBbsBus,bbsTransitWalkable} from './bbsCityTransitLayout.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ease=t=>t*t*(3-2*t)
const stationById=id=>BBS_METRO_STATIONS.find(s=>s.id===id)
const busById=id=>BBS_BUS_STOPS.find(s=>s.id===id)
const C=220,PIER_OFFSETS=[0,...Array.from({length:13},(_,i)=>[3+i*1.2,-3-i*1.2]).flat()],pierCache=new Map()
// The open pedestrian graph describes streets, but not the private-venue
// public approaches rendered by the respective visitor scenes. Reserve
// their real drawn full-width pavement and lift paths when positioning
// structural supports; a footing and its matching foot collision are
// moved together, rather than making an obstructing pier non-solid.
const protectedPierPaths=[
 ...BBI_PUBLIC_LOBBIES.map(l=>({points:l.path,half:5.2,arrivalRadius:6.4})),
 {points:ESPLANADE_WALK,half:3.1},{points:SQUARE_METRO_WALK,half:3.0},
 ...BBS_METRO_STATIONS.map(s=>({points:bbsStationAccessPath(s),half:BBS_STATION_APPROACH_HALF}))
].flatMap(({points,half,arrivalRadius})=>[
 ...points.slice(1).map((b,i)=>({a:points[i],b,half})),
 ...(arrivalRadius?[{a:points[0],b:points[0],half:arrivalRadius}]:[])
])
function visitorPierClear(x,z,r){
 for(const {a,b,half} of protectedPierPaths){
  const pad=half+r+.12
  if(x<Math.min(a.x,b.x)-pad||x>Math.max(a.x,b.x)+pad||z<Math.min(a.z,b.z)-pad||z>Math.max(a.z,b.z)+pad)continue
  const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  if(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<pad)return false
 }
 return true
}
function box(parent,geo,mat,x,y,z,w,h,d,angle=0,name=''){const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=angle;parent.add(mesh);return mesh}
function sign(parent,geo,mat,station,x,y,z,w=8){const o=box(parent,geo,mat,x,y,z,w,1.25,.12,0,station.name+' sign');if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=640;canvas.height=100;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#122a24';ctx.fillRect(0,0,640,100);ctx.fillStyle='#f4dfb5';ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillText(station.name,320,61,610);const texture=new THREE.CanvasTexture(canvas);const material=new THREE.MeshBasicMaterial({map:texture});const face=new THREE.Mesh(geo,material);face.name=station.name+' label';face.position.set(x,y,z+.071);face.scale.set(w,1.25,.02);parent.add(face);o.userData.signTexture=texture;o.userData.signMaterial=material}}return o}
function makeInfrastructure(parent,{heightAt=()=>.16,busGround}={}){
 const root=new THREE.Group();root.name='Connected Bhubaneswar · 15-station elevated city metro & Mo Bus stops';parent.add(root)
 const geo=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,10)
 const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.83}),concrete=mat(0xa3a8a2),rail=mat(0xb9bfbd),dark=mat(0x353e42),gold=mat(0xdab46e),stone=mat(0xe3d8bd),green=mat(0x315650),wood=mat(0x635749),shelterRed=mat(0xb92b32),shelterGreen=mat(0x27714c),shelterSilver=mat(0xbcc7c8),shelterGrey=mat(0xc9c7c3),glass=new THREE.MeshStandardMaterial({color:0xabc8cc,roughness:.30,transparent:true,opacity:.45}),mats=[concrete,rail,dark,gold,stone,green,wood,glass,shelterRed,shelterGreen,shelterSilver,shelterGrey]
 const portraitGeo=new THREE.PlaneGeometry(.82,.82),portraitMat=typeof window!=='undefined'?new THREE.MeshBasicMaterial({map:new THREE.TextureLoader().load(new URL('../assets/naveen-patnaik-portrait.webp',import.meta.url).href)}):null
 if(portraitMat)portraitMat.map.colorSpace=THREE.SRGBColorSpace
 const groups=new Map(),tmp=new THREE.Object3D(),linePiers=[]
 function batchShelter(group){const sets=new Map()
  for(const o of group.children.slice())if(o.isMesh&&(o.geometry===geo||o.geometry===round)){
   const key=o.geometry.id+':'+o.material.id;if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)
  }
  for(const pieces of sets.values()){if(pieces.length<2)continue;const o=pieces[0],mesh=new THREE.InstancedMesh(o.geometry,o.material,pieces.length);mesh.name='Batched curb shelter · '+[...new Set(pieces.map(v=>v.name))].join(' / ')
   pieces.forEach((v,i)=>{v.updateMatrix();mesh.setMatrixAt(i,v.matrix);group.remove(v)});mesh.computeBoundingSphere();group.add(mesh)
  }
 }

 function tile(x,z){const a=Math.floor(x/C),b=Math.floor(z/C),key=a+':'+b;let t=groups.get(key);if(!t){const root=new THREE.Group();root.name='Metro structural tile '+key;root.position.set(a*C,0,b*C);groups.set(key,t={root,x:a*C,z:b*C,instances:new Map()});root.visible=false;parent.add(root)}return t}
 function batch(t,g,m,x,y,z,w,h,d,angle=0){let set=t.instances.get(g.id+':'+m.id);if(!set)t.instances.set(g.id+':'+m.id,set={geo:g,mat:m,matrices:[]});tmp.position.set(x-t.x,y,z-t.z);tmp.scale.set(w,h,d);tmp.rotation.set(0,angle,0);tmp.updateMatrix();set.matrices.push(tmp.matrix.clone())}
 for(let d=0;d<BBS_METRO_LENGTH;d+=15){
  const e=Math.min(BBS_METRO_LENGTH,d+15),c=bbsMetroPoint((d+e)/2,2),t=tile(c.x,c.z)
  for(const track of [0,1]){const a=bbsMetroPoint(d,track),b=bbsMetroPoint(e,track),len=dist(a,b),angle=Math.atan2(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2
   batch(t,geo,concrete,x,BBS_METRO_RAIL_Y-.45,z,3.85,.7,len+.20,angle)
   for(const side of [-1,1])batch(t,geo,rail,x+Math.cos(angle)*side*.78,BBS_METRO_RAIL_Y-.04,z-Math.sin(angle)*side*.78,.085,.10,len+.12,angle)
   for(let p=d;p<e;p+=1.8){const s=bbsMetroPoint(p,track);batch(t,geo,wood,s.x,BBS_METRO_RAIL_Y-.16,s.z,2.22,.16,.30,s.heading)}
  }
  if(Math.round(d/15)%4===0){
   // Keep the actual rounded pier off road/sidewalk lanes. Widen the
   // structural crosshead to a real roadside footing, never leave a random
   // pillar in the middle of the only public road approach.
   const nx=Math.cos(c.heading),nz=-Math.sin(c.heading),clear=o=>{const x=c.x+nx*o,z=c.z+nz*o;return openFootClearance(x,z,0)<-1.65&&visitorPierClear(x,z,1.45)}
   const pierKey=Math.round(d/15);if(!pierCache.has(pierKey))pierCache.set(pierKey,PIER_OFFSETS.find(clear));const o=pierCache.get(pierKey)
   if(o!==undefined){const x=c.x+nx*o,z=c.z+nz*o,base=heightAt(x,z),h=BBS_METRO_RAIL_Y-.8-base,lo=Math.min(-6.7,o-1.5),hi=Math.max(6.7,o+1.5),mid=(lo+hi)/2;batch(t,round,concrete,x,base+h/2,z,1.15,h,1.15);batch(t,round,concrete,x,base+.10,z,1.45,.20,1.45);batch(t,geo,concrete,c.x+nx*mid,BBS_METRO_RAIL_Y-.92,c.z+nz*mid,hi-lo,.9,2.75,c.heading);linePiers.push({x,z,r:1.45})}
  }
 }
 let activeTrack=new Set(),lastTrackCell=null,lastTrackOrigin=null
 function activate(t){for(const set of t.instances.values()){const o=new THREE.InstancedMesh(set.geo,set.mat,set.matrices.length);set.matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();t.root.add(o)}t.root.visible=true}
 function deactivate(t){for(const o of t.root.children.slice()){o.dispose?.();o.removeFromParent()}t.root.visible=false}

 const metroStations=makeBbsMetroStations(root,{heightAt,pierClear:(x,z,r)=>openFootClearance(x,z,0)<-r&&visitorPierClear(x,z,r)})
 const stations=new Map()
 function ensureShelter(s){
  if(stations.has(s.id))return stations.get(s.id)
  const bus=busById(s.id),bg=new THREE.Group();bg.name=s.name+' · Mo Bus curbside bays';bg.position.set(bus.roadPoint.x,0,bus.roadPoint.z);root.add(bg)
  for(const bay of bus.bays){
   const curb=new THREE.Group();curb.name='Curbside bus pull-off and passenger shelter';curb.position.set(bay.center.x-bus.roadPoint.x,busGround.bayTop(bay)-.05,bay.center.z-bus.roadPoint.z);curb.rotation.y=bay.heading;bg.add(curb)
   // Bus bay is physically beyond the 4.8m road half-width (6.95m center).
   // Dark pull-off, border, tactile boarding strip and a separate pavement.
   box(curb,geo,dark,0,-.13,0,4.15,.36,24,0,'Solid grounded bus pull-off asphalt')
   box(curb,geo,shelterGrey,-3.60,-.04,0,3.05,.38,24,0,'Solid continuous passenger pavement')
   const ext=bay.pavementExtension
   if(ext)box(curb,geo,shelterGrey,(ext.minX+ext.maxX)/2,-.04,(ext.minZ+ext.maxZ)/2,ext.maxX-ext.minX,.38,ext.maxZ-ext.minZ,0,'Solid connected relocated shelter pavement extension')
   for(let z=-11;z<12;z+=2)box(curb,geo,(Math.floor((z+11)/2)%2)?dark:stone,-2.13,.10,z,.15,.20,2,0,'Black and white curb blocks')
   box(curb,geo,shelterRed,-2.43,.16,0,.38,.035,18,0,'Tactile stop edge')
   const frame=new THREE.Group();frame.name='Grounded bus shelter superstructure';frame.position.set(bay.shelterShift.x,0,bay.shelterShift.z);curb.add(frame)
   box(frame,geo,shelterGrey,-4.9,-.05,0,2.1,.42,13,0,'Grounded shelter plinth')
   box(frame,geo,shelterSilver,-4.86,2.7,0,2.35,.17,10.5,0,'Weatherproof shelter roof')
   for(const z of [-4.7,4.7])for(const x of [-5.8,-3.9])box(frame,geo,shelterSilver,x,1.35,z,.12,2.7,.12,0,'Shelter columns')
   box(frame,geo,shelterGreen,-5.82,1.55,0,.08,2.05,9.4,0,'Green heritage shelter backdrop')
   // Original medallions use concentric rings and spokes; no image copied.
   for(const z of [-3.5,0,3.5]){
    const emblem=box(frame,round,gold,-5.75,1.62,z,.60,.045,.60,0,'Round heritage medallion');emblem.rotation.z=Math.PI/2
    const inside=box(frame,round,shelterGreen,-5.718,1.62,z,.48,.045,.48,0,'Heritage wheel center');inside.rotation.z=Math.PI/2
    for(let i=0;i<8;i++){const a=i*Math.PI/4,o=box(frame,geo,gold,-5.68,1.62+Math.sin(a)*.26,z+Math.cos(a)*.26,.055,.075,.075,0,'Heritage wheel detail');o.rotation.x=a}
   }
   for(const z of [-3.8,-2.45,-1.1,.25,1.6]){
    box(frame,geo,shelterSilver,-5.25,.52,z,.72,.10,.97,0,'Individual metal waiting seat')
    box(frame,geo,shelterSilver,-5.57,.83,z,.10,.58,.97,0,'Individual metal seat back')
    box(frame,geo,rail,-5.25,.30,z,.11,.46,.11,0,'Seat pedestal')
   }
   box(frame,geo,shelterGreen,-5.28,.57,4.0,.68,.87,.66,0,'Waste bin')
   box(frame,geo,shelterSilver,-5.28,1.05,4,.72,.13,.70,0,'Waste bin lid')
   if(portraitMat){const picture=new THREE.Mesh(portraitGeo,portraitMat);picture.name='Naveen Patnaik historical portrait, 2019 • CC BY 4.0';picture.position.set(-5.65,1.78,-2.05);picture.rotation.y=Math.PI/2;frame.add(picture)}
   const routePanel=box(frame,geo,stone,-5.63,1.7,2.9,.09,.82,.95,0,'Route map information panel')
   for(let j=0;j<4;j++)box(frame,geo,shelterRed,-5.57,1.42+j*.15,2.9,.018,.035,.69-j*.09,0,'Route diagram detail')
   for(const z of [-4.75,4.75]){const emblem=box(frame,round,shelterRed,-3.75,2.44,z,.28,.05,.28,0,'Red city service roundel');emblem.rotation.z=Math.PI/2}
   const label=new THREE.Group();label.position.set(-3.8,2.4,0);label.rotation.y=Math.PI/2;frame.add(label);sign(label,geo,green,{name:'ମୋ ବସ · MO BUS · '+s.name},0,0,0,6.4);batchShelter(frame);batchShelter(curb)
  }
  const row={s,bg};stations.set(s.id,row);return row
 }
 function dropShelter(row){row.bg.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.userData.signMaterial?.dispose();o.userData.signTexture?.dispose()});row.bg.removeFromParent();stations.delete(row.s.id)}
 function updateOrigin(origin,observer){
  const changed=!lastTrackOrigin||lastTrackOrigin.x!==origin.x||lastTrackOrigin.z!==origin.z
  if(changed){root.position.set(-origin.x,0,-origin.z);lastTrackOrigin={...origin}}
  const cx=observer?Math.floor(observer.x/C):null,cz=observer?Math.floor(observer.z/C):null,k=observer?Math.floor(observer.x/64)+':'+Math.floor(observer.z/64):'none'
  if(k!==lastTrackCell){
   const wanted=new Set()
   if(observer)for(let a=cx-4;a<=cx+4;a++)for(let b=cz-4;b<=cz+4;b++){const t=groups.get(a+':'+b);if(t&&Math.abs(observer.x-t.x-C*.5)<900&&Math.abs(observer.z-t.z-C*.5)<900){wanted.add(t);if(!activeTrack.has(t))activate(t);t.root.position.set(t.x-origin.x,0,t.z-origin.z)}}
   for(const t of activeTrack)if(!wanted.has(t))deactivate(t)
   activeTrack=wanted;lastTrackCell=k
  }else if(changed)for(const t of activeTrack)t.root.position.set(t.x-origin.x,0,t.z-origin.z)
  metroStations.update(observer);if(observer)for(const s of BBS_METRO_STATIONS){const d=dist(observer,s.center);if(d<750){ensureShelter(s).bg.visible=true}else if(stations.has(s.id)){const row=stations.get(s.id);row.bg.visible=false;if(d>950)dropShelter(row)}}
 }
 function lift(id,y){metroStations.setLift(id,y/BBS_METRO_PLATFORM_Y,0)}
 function release(){metroStations.release();for(const row of [...stations.values()])dropShelter(row);for(const t of activeTrack)deactivate(t);activeTrack.clear();for(const t of groups.values())t.root.removeFromParent();groups.clear();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.userData.signMaterial?.dispose();o.userData.signTexture?.dispose()});root.removeFromParent();geo.dispose();round.dispose();portraitGeo.dispose();portraitMat?.map?.dispose();portraitMat?.dispose();mats.forEach(m=>m.dispose())}
 return{root,updateOrigin,lift,release,metroStations,groundBlocked:(x,z,r)=>linePiers.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r)||metroStations.groundBlocked(x,z,r)}
}
export const BBS_BUS_ROWS=Object.freeze([-2.8,-1.3,.2,1.7,3.2,4.7])
export const BBS_BUS_FLOOR=.66,BBS_BUS_UPPER=3.32
const BUS_X=1.72,BUS_Z=7.3,STAIR_BEGIN=-6.8,STAIR_END=-3.8
export const BBS_BUS_SEATS=Object.freeze([0,1].flatMap(deck=>BBS_BUS_ROWS.flatMap((z,row)=>[-1,1].map(side=>({id:deck+':'+row+':'+side,deck,x:side*1.12,z,heading:0,approach:{x:side*.51,z},level:deck===1?BBS_BUS_UPPER:BBS_BUS_FLOOR})))))
export function busCabinHeight(p){return p.deck==='stairs'?BBS_BUS_FLOOR+(BBS_BUS_UPPER-BBS_BUS_FLOOR)*clamp((p.z-STAIR_BEGIN)/(STAIR_END-STAIR_BEGIN),0,1):p.deck===1?BBS_BUS_UPPER:BBS_BUS_FLOOR}
export function moveBbsBusPassenger(local,dx,dz){
 let p={...local},n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));const valid=(x,z,deck)=>Math.abs(x)<BUS_X-.26&&Math.abs(z)<BUS_Z-.26&&(deck==='stairs'?Math.abs(x)<.61: (deck!==1||z>=STAIR_END||Math.abs(x)>.81)&&(!BBS_BUS_ROWS.some(q=>Math.abs(z-q)<.39)&&z<5.65||Math.abs(x)<.59||z<STAIR_END-.1))
 const step=(x,z)=>{
  let deck=p.deck
  if(deck==='stairs'){
   if(Math.abs(x)>.60||z<STAIR_BEGIN-.24)return false
   if(z>=STAIR_END)deck=1
   else if(z<=STAIR_BEGIN+.02&&dz<0)deck=0
  }else if(deck===0&&Math.abs(x)<.58&&p.z<STAIR_BEGIN+.28&&z>STAIR_BEGIN&&z<STAIR_END){deck='stairs'}
  else if(deck===1&&Math.abs(x)<.58&&p.z>=STAIR_END&&z<STAIR_END){deck='stairs'}
  else if(z<STAIR_END&&z>STAIR_BEGIN&&Math.abs(x)<.81)return false
  if(!valid(x,z,deck))return false
  p={x,z,deck};return true
 }
 for(let i=0;i<n;i++)if(!step(p.x+dx/n,p.z+dz/n)){step(p.x+dx/n,p.z);step(p.x,p.z+dz/n)}
 return p
}
function createBus(parent,traffic=false){return buildBbsDoubleDecker(parent,{floor:BBS_BUS_FLOOR,upper:BBS_BUS_UPPER,seats:BBS_BUS_SEATS,stairBegin:STAIR_BEGIN,stairEnd:STAIR_END,traffic})}
// Autonomous background service: road-graph itineraries, bidirectional
// loops and station dwell. Separate from the boardable passenger coach.
let cachedBusTimetable=null
export function makeBbsBusTimetable(){
 if(cachedBusTimetable)return cachedBusTimetable
 const hub='bhubaneswar-station',lines=[]
 for(const stop of BBS_BUS_STOPS){
  if(stop.id===hub)continue
  const routes=[bbsBusRoute(hub,stop.id),bbsBusRoute(stop.id,hub)];if(routes.some(r=>!r))continue
  const trips=[];let clock=0
  for(const [direction,route] of routes.entries()){let start=0,first=true
   for(const q of route.stops){const duration=Math.max(6,route.travelSeconds(start,q.distance)*1.36),prior=routes[1-direction],turnRoute=first?bbsBusTurnaroundRoute(prior,route):null,turn=turnRoute&&turnRoute.length>.01?Math.max(6,turnRoute.travelSeconds(0,turnRoute.length)*1.30):0
    trips.push({route,start,end:q.distance,t0:clock,moveAt:clock+turn,t1:clock+turn+duration,t2:clock+turn+duration+7,stop:q.id,turnRoute})
    clock+=turn+duration+7;start=q.distance;first=false}
  }
  if(clock>0){const period=Math.ceil(clock/60)*60;trips.at(-1).t2=period;lines.push({id:stop.id,period,trips})}
 }
 cachedBusTimetable=lines;return lines
}
export function bbsServiceBusAt(line,time){const t=((time%line.period)+line.period)%line.period,part=line.trips.find(p=>t<p.t2)??line.trips.at(-1)
 if(part.turnRoute&&t<part.moveAt){const u=clamp((t-part.t0)/(part.moveAt-part.t0),0,1),d=part.turnRoute.distanceAtTime(part.turnRoute.timeAt(part.turnRoute.length)*u);return {...bbsBusVehiclePose(part.turnRoute,d),doors:false,stop:null}}
 const u=clamp((t-part.moveAt)/(part.t1-part.moveAt),0,1),startTime=part.route.timeAt(part.start),d=part.route.distanceAtTime(startTime+part.route.travelSeconds(part.start,part.end)*u),q=bbsBusVehiclePose(part.route,d)
 return {...q,doors:t>=part.t1,stop:t>=part.t1?part.stop:null}
}
// Oriented physical shell clearance, including the camera mirrors and
// safe longitudinal headway. Parallel opposite lanes may coexist, but
// two buses cannot overlap sideways or queue nose-to-tail inside a bay.
export function bbsBusesOverlap(a,b,margin=0){
 if(!a||!b||dist(a,b)>20+2*margin)return false
 const dx=b.x-a.x,dz=b.z-a.z,axes=p=>[[Math.cos(p.heading),-Math.sin(p.heading)],[Math.sin(p.heading),Math.cos(p.heading)]],aa=axes(a),bb=axes(b),half=[2.12+margin*.4,7.46+margin]
 for(const axis of [...aa,...bb]){
  const dot=(x,y)=>x[0]*y[0]+x[1]*y[1],reach=frames=>Math.abs(dot(axis,frames[0]))*half[0]+Math.abs(dot(axis,frames[1]))*half[1]
  if(Math.abs(dx*axis[0]+dz*axis[1])>=reach(aa)+reach(bb))return false
 }
 return true
}
function footInBus(p,x,z,r=.25){const dx=x-p.x,dz=z-p.z,c=Math.cos(p.heading),si=Math.sin(p.heading);// The wide camera mirrors are at head/roof height and do not create an
 // invisible full-length wall along the real body. Foot collision follows
 // the 3.55m coach shell, with a small skin tolerance.
 return Math.abs(dx*c-dz*si)<1.90+r&&Math.abs(dx*si+dz*c)<7.40+r}
function createAmbientBusFleet(root,busGround){
 const lines=makeBbsBusTimetable(),pool=[],slots=[],cooldowns=new Map(),delays=new Map();let lastScan=-Infinity,lastObserver=null,lastTime=null
 const schedules=lines.flatMap((line,i)=>Array.from({length:line.period/60},(_,j)=>({id:i+':'+j,line,phase:j*60+i*3.7})))
 const sample=(schedule,time)=>bbsServiceBusAt(schedule.line,time+schedule.phase)
 const clear=(p,others,active)=>(!active||dist(p,active)>18)&&!bbsBusesOverlap(p,active,1.2)&&others.every(q=>!bbsBusesOverlap(p,q,1.4))
 function remove(slot,time,delay=12){slot.bus.root.visible=false;slots.splice(slots.indexOf(slot),1);delays.set(slot.v.id,slot.clock-time);cooldowns.set(slot.v.id,time+delay)}
 function update(time,origin,observer,activeBus,reservation=null){
  if(!observer){for(const slot of slots.slice())remove(slot,time);lastTime=time;return}
  const dt=lastTime===null?0:clamp(time-lastTime,0,.15);lastTime=time
  // Persistent identity and pose: the old nearest-three list reassigned
  // mesh slots every .24 seconds and could pop a stopped bus to another
  // line. Only retire once beyond a hysteresis radius or reserve a bay.
  for(const slot of slots.slice())if(dist(slot.p,observer)>280||activeBus&&dist(slot.p,activeBus)<17.5||bbsBusesOverlap(slot.p,activeBus,.35))remove(slot,time,22)
  function footGap(p){
   const dx=observer.x-p.x,dz=observer.z-p.z,c=Math.cos(p.heading),si=Math.sin(p.heading),l=Math.abs(dx*c-dz*si)-1.90,along=dx*si+dz*c,a=Math.abs(along)-7.40
   // Longitudinal approach has a larger stop margin, but the body-side
   // safety clearance must not create a 0.9m invisible wall trapping the
   // pedestrian and the bus beside each other at a terminal entrance.
   return {gap:Math.max(l,a),front:along>0&&l<.25}
  }
  function footBlocked(slot,p){
   const y=observer.y??0;if(y>=slot.supportY+5.9||y<=slot.supportY-1)return false
   const next=footGap(p),old=footGap(slot.p),margin=next.front?.85:.32
   return next.gap<margin&&next.gap<=old.gap+.008
  }
  function moveSlot(slot,p,clock,reverse=false){slot.roll+=(reverse?-1:1)*dist(p,slot.p);slot.p=p;slot.clock=clock;slot.blockedBy=null;slot.wait=0}
  for(const slot of slots){
   const other=slots.find(q=>q.v.id===slot.yieldTo)
   if(slot.yieldTo&&(!other||dist(slot.p,other.p)>27))slot.yieldTo=null
   // A pedestrian stopped at a coach's front corner can otherwise wait
   // forever for the coach, which is simultaneously waiting for them.
   // After a short measured hold make a slow, physically swept retreat
   // along the already travelled lane, then wait clear of the crossing.
   // This retains the real bus hull and never walks through a vehicle.
   const forwardPose=sample(slot.v,slot.clock+dt),wouldBlockFoot=footBlocked(slot,forwardPose)
   if(slot.yieldFoot&&(dist(observer,slot.yieldFoot)>2.8||(observer.y??0)>slot.supportY+5.9))slot.yieldFoot=null
   if(!slot.yieldFoot){slot.footWait=wouldBlockFoot?(slot.footWait??0)+dt:0;if(slot.footWait>=1.2)slot.yieldFoot={x:observer.x,z:observer.z}}
   if(slot.yieldFoot&&footGap(slot.p).gap>1.65){slot.blockedBy=null;slot.wait=0;continue}
   // On a curved lane, reversing can rotate the front corner *towards*
   // the pedestrian even though following the lane forward opens space.
   // Prefer the separating forward sweep in that case instead of locking
   // both the coach and player indefinitely into a retreat-only state.
   const footYield=!!slot.yieldFoot,oldGap=footYield?footGap(slot.p).gap:0
   const opensForward=footYield&&!wouldBlockFoot&&footGap(forwardPose).gap>oldGap+.008&&
    [.25,.5,.75].every(f=>{const q=sample(slot.v,slot.clock+dt*f);return !footBlocked(slot,q)&&footGap(q).gap>=oldGap-.004})
   const retreat=!!(slot.yieldTo||footYield&&!opensForward),clock=slot.clock+dt*(retreat?-0.80:1)
   const p=retreat?sample(slot.v,clock):forwardPose,others=slots.filter(q=>q!==slot),blocker=others.find(q=>bbsBusesOverlap(p,q.p,retreat?.30:1.4))
   const stationary=dist(p,slot.p)<.002&&Math.abs(Math.atan2(Math.sin(p.heading-slot.p.heading),Math.cos(p.heading-slot.p.heading)))<.003
   const reserved=reservation?.point&&bbsBusesOverlap(p,reservation.point,1)&&!bbsBusesOverlap(slot.p,reservation.point,1)
   if(stationary){
    // Advancing a stationary dwell/door timer does not move a collision
    // hull. A nearby stopped coach cannot freeze that timer forever.
    moveSlot(slot,{...p,doors:retreat?false:p.doors},clock,retreat)
   }else if(!footBlocked(slot,p)&&!reserved&&!blocker&&(!activeBus||dist(p,activeBus)>18)&&!bbsBusesOverlap(p,activeBus,1.2)){
    moveSlot(slot,retreat?{...p,doors:false}:p,clock,retreat)
   }else{slot.blockedBy=blocker?.v.id??null;slot.wait=(slot.wait??0)+dt}
  }
  // Junction/one-lane deadlock: two scheduled vehicles can request the
  // same swept space from opposing directions. Keep both collision hulls
  // and let one deterministically yield by backing along its already
  // travelled route, slowly, until the other has passed. A rear coach
  // yields first when both are facing the same direction.
  for(const a of slots){
   if(a.yieldTo||a.wait<1.4||!a.blockedBy)continue
   const b=slots.find(q=>q.v.id===a.blockedBy)
   if(!b||b.yieldTo||b.wait<1.4||b.blockedBy!==a.v.id)continue
   const aligned=Math.cos(a.p.heading-b.p.heading)>.7,front=(b.p.x-a.p.x)*Math.sin(a.p.heading)+(b.p.z-a.p.z)*Math.cos(a.p.heading)
   const yielding=aligned?(front>0?a:b):(a.v.id.localeCompare(b.v.id)>0?a:b),priority=yielding===a?b:a
   yielding.yieldTo=priority.v.id
  }
  if(time-lastScan>=.24||!lastObserver||dist(observer,lastObserver)>12){
   lastScan=time;lastObserver={...observer}
   for(const [id,until] of cooldowns)if(time>=until)cooldowns.delete(id)
   if(slots.length<3){
    let points=schedules.filter(v=>!cooldowns.has(v.id)&&!slots.some(s=>s.v.id===v.id)).map(v=>({v,clock:time+(delays.get(v.id)??0),p:sample(v,time+(delays.get(v.id)??0))}))
    const duplicate=reservation?.lineId?points.filter(q=>q.v.line.id===reservation.lineId&&dist(q.p,reservation.point)<90).sort((a,b)=>dist(a.p,reservation.point)-dist(b.p,reservation.point))[0]:null
    if(duplicate)points=points.filter(q=>q.v.id!==duplicate.v.id)
    points=points.filter(q=>dist(q.p,observer)>28&&dist(q.p,observer)<240&&(!reservation||!bbsBusesOverlap(q.p,reservation.point,1.4))).sort((a,b)=>dist(a.p,observer)-dist(b.p,observer))
    for(const q of points){if(slots.length>=3)break;if(!clear(q.p,slots.map(s=>s.p),activeBus))continue
     let b=pool.find(v=>!slots.some(s=>s.bus===v));if(!b){b=createBus(root,true);pool.push(b)}
     const grounded=busGround.pose(q.p);slots.push({v:q.v,p:q.p,clock:q.clock,roll:0,bus:b,supportY:grounded.y,grounded})
    }
   }
  }
  for(const s of slots){
   const p=s.p,b=s.bus
   if(!s.grounded||s.grounded.x!==p.x||s.grounded.z!==p.z||s.grounded.heading!==p.heading)s.grounded=busGround.pose(p)
   const q=s.grounded;s.supportY=q.y
   b.root.name='Autonomous Mo Bus service '+s.v.id;b.root.visible=true
   b.root.position.set(p.x-origin.x,q.y,p.z-origin.z);b.root.rotation.set(-q.pitch,p.heading,q.roll,'YXZ');b.setWheelSupport(q.wheels);b.setDoors(+p.doors);b.setRoll(s.roll)
  }
 }
 return {update,prepare(){while(pool.length<3){const b=createBus(root,true);b.root.visible=false;pool.push(b)}},blocksFoot(x,z,r,y){return slots.some(s=>(y===null||y===undefined||y>=s.supportY-.3&&y<s.supportY+5.9)&&footInBus(s.p,x,z,r))},poses:()=>slots.map(s=>({...s.p,id:s.v.id,y:s.supportY})),release(){pool.forEach(b=>b.release());slots.length=0}}
}
export function createBbsCityTransit(parent,{districts=false,roadGroundOverride=null,busRise=()=>0,legacyStationRoad=true,railwayStreaming=false}={}){
 const root=new THREE.Group();root.name='Bhubaneswar citywide transit service';parent.add(root)
 const heightAt=(x,z)=>roadGroundOverride?.(x,z,.25)??bbsCityRoadGround(x,z,.25,null,legacyStationRoad)??.16
 const busGround=createBbsBusGround({roadGroundOverride,busRise,legacyStationRoad})
 const infra=makeInfrastructure(root,{heightAt,busGround}),metroFleet=makeBbsMetroFleet(root),bus=createBus(root),fleet=createAmbientBusFleet(root,busGround),cityRoads=districts?createBbsCityRoadScene(root,{incremental:railwayStreaming}):null
 let origin={x:0,z:0},observer=null,train=null,ride=null,ticket=null,lastMode='metro',lastArrival=null,worldPose=null,selected=null,elapsed=0,stationVisit=null
 const metroSeats=passengerSeatLocations()
 let districtScene=null,activeDistrict=null,reservedPose=null
 function districtAt(p){
  const near=nearestBbsMetro(p,600)?.station
  if(near)return {district:near.district,stop:near.id}
  const road=locateOpenRoad(p.x,p.z);if(!road)return null
  const d=regionalDestination(road.id);if(!d?.stops)return null
  const q=closestVisitorStop(d.id,p.x,p.z)
  return {district:d.id,stop:q?.stopId}
 }
 function renderDistrict(p){
  if(!districts||!p)return
  const loc=districtAt(p),rail=stationById('bhubaneswar-station')
  // The parent already renders the physical railway terminal; don't stack
  // a duplicate city district terminal at this same location.
  const id=dist(p,rail.anchor)<380?null:loc?.district
  if(id!==activeDistrict){districtScene?.release();districtScene=null;activeDistrict=id;if(id)districtScene=regionalDestination(id)?.makeScene(root)??null}
  districtScene?.setOrigin(origin)
 }
 function blocksFoot(x,z,r=.25,y=null){
  if((y===null||y<.8)&&(bbsStationBarrierAt(x,z,r)||infra.groundBlocked(x,z,r)))return true
  if(fleet.blocksFoot(x,z,r,y))return true
  if(!ride&&reservedPose){const h=groundContact(reservedPose).y;if((y===null||y>=h-.30&&y<h+5.9)&&footInBus(reservedPose,x,z,r))return true}
  return BBS_BUS_STOPS.some(s=>s.bays.some(b=>{if(y!==null&&(y<busGround.bayTop(b)-.35||y>busGround.bayTop(b)+2.7))return false;const dx=x-b.center.x,dz=z-b.center.z,l=dx*Math.cos(b.heading)-dz*Math.sin(b.heading)-b.shelterShift.x,a=dx*Math.sin(b.heading)+dz*Math.cos(b.heading)-b.shelterShift.z;return (l<-4.88+r&&l>-5.94-r&&a>-4.8-r&&a<4.8+r)||(Math.abs(l+3.9)<.12+r&&Math.abs(Math.abs(a)-4.7)<.12+r)}))
 }
 function surface(x,z,r=.25,previousY=null){
  if(previousY===null||previousY<.8){const q=bbsTerminalLocal(x,z);if(bbsStationExteriorBlocks(q.x,q.z,r))return null}
  if(blocksFoot(x,z,r,previousY))return null
  const terminal=bbiPublicInteriorConstraint(x,z,r);if(terminal!==null)return terminal?bbiPublicSurface(x,z,r):null
  const bay=busGround.baySurface(x,z,r);if(bay!==null&&(previousY===null||Math.abs(bay-previousY)<=.245))return bay
  if(previousY!==null&&previousY>.35){
   const h=roadGroundOverride?.(x,z,r)
   if(h!==null&&h!==undefined&&Math.abs(h-previousY)<=.245)return h
   const road=bbsCityRoadGround(x,z,r,previousY,legacyStationRoad);if(road!==null)return road
   // Access ramp may be on a raised street landing; do not mistake its
   // height for an unrelated flyover deck or permit a step into thin air.
   const s=nearestBbsMetro({x,z},58)?.station,stationY=s?bbsStationStreetHeight(s,x,z,heightAt):null
   if(stationY!==null&&!bbsStationStreetBlocked(s,x,z,r)&&Math.abs(stationY-previousY)<=.245)return stationY
   const loc=districtAt({x,z}),stop=regionalDestination(loc?.district)?.stops?.find(q=>q.id===loc.stop),hy=stop?.walkable?.(x,z,r,0)?stop.walkHeight?.(x,z,0):null
   return hy!==null&&hy!==undefined&&Math.abs(hy-previousY)<=.245?hy:null
  }
  const nearStation=nearestBbsMetro({x,z},58)?.station
  if(nearStation&&bbsStationStreetBlocked(nearStation,x,z,r))return null
  const stationHeight=nearStation?bbsStationStreetHeight(nearStation,x,z,heightAt):null
  if(stationHeight!==null)return stationHeight
  const override=roadGroundOverride?.(x,z,r);if(override!==null&&override!==undefined)return override
  if(legacyStationRoad&&bbsTransitWalkable(x,z,r))return .16

  const loc=districtAt({x,z}),d=regionalDestination(loc?.district),s=d?.stops?.find(s=>s.id===loc.stop)
  if(s?.walkable?.(x,z,r,0))return s.walkHeight?.(x,z,0)??.08
  if(!s?.inside?.(x,z)){const terrain=bbsCityRoadGround(x,z,r,previousY,legacyStationRoad);if(terrain!==null)return terrain;if(legacyStationRoad&&openFootClearance(x,z,0)>=r)return .08}
  return null
 }
 const metroGuide=makeMetroDirectionalGuide(root,(x,z,r)=>{const v=stationVisit;if(!v)return false;const p=metroStationLocal(bbsStationTemplate(v.station),x,z);return bbsPlatformWalkable({x:p.lateral,z:p.along},{paid:v.paid,gate:v.gate,r})},()=>BBS_METRO_PLATFORM_Y)
 function syncMetroGuide(dt){const v=stationVisit
  metroGuide.root.position.set(-origin.x,0,-origin.z)
  if(!v||ticket?.mode!=='metro'||!ticket.plan||ride){metroGuide.clear();return}
  const scan=!v.paid,track=ticket.plan.track,point=scan?bbsStationPoint(v.station,FARE_GATE_CENTER,FARE_GATE_APPROACH):bbsStationBoard(v.station,track)
  metroGuide.update({id:(scan?'bbs-metro-scan-':'bbs-metro-board-')+v.station.id+'-'+track,point:[point.x,point.z],radius:.8},v.pose(),dt)
 }
 const pointTrain=d=>{const track=ride?.track??0,p=bbsMetroServicePoint(d,track);return {...p,x:p.x-origin.x,z:p.z-origin.z}}
 function nearest(p){if(!p)return null;let m=nearestBbsMetro(p,20);for(const s of BBS_METRO_STATIONS){const d=dist(p,bbsStationRamp(s));if(d<8&&(!m||d<m.distance))m={station:s,distance:d}}const b=nearestBbsBus(p,14);return {metro:m?.station??null,bus:b?.station??null}}
 function prepare(mode,targetId,p){
  if(ride||!['metro','bus'].includes(mode))return false
  const to=stationById(targetId)
  if(mode==='metro'){
   const from=stationVisit?.station
   if(!from||!stationVisit.ready||ticket||!to||from.id===to.id)return false
   const plan=linearMetroTicketPlan(BBS_METRO_TIMETABLE,from.id,to.id);if(!plan)return false
   return stationVisit.buy(()=>{ticket={mode,from:from.id,to:to.id,scanned:false,route:null,plan};selected=targetId;lastMode=mode})
  }
  if(stationVisit)return false
  const from=nearest(p)?.bus;if(!from||!to||from.id===to.id)return false;const route=bbsBusRoute(from.id,to.id);if(!route)return false
  ticket={mode,from:from.id,to:to.id,scanned:false,route,readyAt:Math.ceil(elapsed/60)*60};selected=targetId;lastMode=mode;return true
 }
 function scan(p){
  if(!ticket||ride||ticket.scanned)return false
  if(ticket.mode==='metro')return !!stationVisit?.scan(()=>{ticket.scanned=true;stationVisit?.guideBoard(ticket.plan.track)})
  const n=nearest(p);if(n?.bus?.id!==ticket.from)return false;ticket.scanned=true;return true
 }
 function pickup(){if(ticket?.mode!=='bus')return null;const p=ticket.route.at(0);return bbsBusBayForHeading(ticket.from,p.heading)}
 function busReady(p){const bay=pickup();if(!bay||!p||elapsed+1e-5<ticket.readyAt||dist(p,bay.waiting)>=3.2)return false
  const dx=p.x-bay.center.x,dz=p.z-bay.center.z,l=dx*Math.cos(bay.heading)-dz*Math.sin(bay.heading)
  return l<-2.35&&l>-5.15
 }
 function board(p){
  if(ride)return false
  if(!ticket&&!stationVisit){
   const from=nearest(p)?.metro;if(!from)return false
   stationVisit=createBbsStationVisit(from,{...p,y:heightAt(p.x,p.z)},infra.metroStations,{heightAt});lastMode='metro';worldPose=stationVisit.pose();return true
  }
  if(!ticket?.scanned)return false
  const from=stationById(ticket.from),to=stationById(ticket.to),direction=Math.sign(to.index-from.index)
  if(ticket.mode==='metro'){
   if(!stationVisit?.paid||stationVisit.station.id!==from.id)return false
   const track=ticket.plan.track
   // Walk to the correct physical platform first. Only after arrival at
   // its actual open door may the current timetable train be assigned.
   if(!stationVisit.atBoard(track)){stationVisit.guideBoard(track);return false}
   const service=bbsMetroArrival(from.id,track,elapsed)?.train;if(!service)return false
   const entry=stationVisit.pose()
   if(!stationVisit.board(track))return false
   stationVisit=null
   ride={mode:'metro',from,to,direction,track,index:from.index,phase:'metro-board',time:0,distance:from.distance,speed:0,doors:1,service,entry,local:{x:0,z:-6},seat:null}
   if(!train)train=makeTrain(root,pointTrain);lastArrival=null;return true
  }
  if(nearest(p)?.bus?.id!==ticket.from||!busReady(p))return false
  ride={mode:ticket.mode,from,to,direction,track:direction>0?0:1,index:from.index,phase:'boarding',time:0,distance:from.distance,busDistance:0,route:ticket.route,speed:0,doors:1,local:{x:0,z:4.8,deck:0},seat:null,busStart:0,busStop:0,boardFrom:{...p},hold:null}
  lastArrival=null;worldPose={x:p.x,z:p.z,y:p.y??surface(p.x,p.z)??.16,heading:bbsBusVehiclePose(ride.route,0).heading};return true
 }
 function exit(){
  if(stationVisit?.ready&&!ride){stationVisit.stand();const q=stationVisit.pose();stationVisit=createBbsStationVisit(stationVisit.station,q,infra.metroStations,{heightAt,exitFromPlatform:true,exitPaid:stationVisit.paid});ticket=null;return true}
  if(ride?.phase!=='arrived'||ride.seat||ride.mode==='bus'&&ride.local.deck!==0)return false
  if(ride.mode==='metro'){ride.phase='metro-alight';ride.time=0;ride.exitLocal={...ride.local}}
  else{ride.phase='disembark';ride.time=0}
  return true
 }
 function transform(p,x,z,y,heading=p.heading){return {...p,x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z,y,heading}}
 function poseOnMetro(y=null){const r=ride,car=passengerCarAt(r.local.z),off=PASSENGER_CAR_OFFSETS[car],p=bbsMetroServicePoint(bbsMetroRunDistance(r.distance,r.track)+off,r.track),seat=metroSeats.find(s=>s.id===r.seat),pose=transform(p,r.local.x,r.local.z-off,y??BBS_METRO_PLATFORM_Y,p.heading+(seat?.heading??0))
  if(seat)return {...stationSeatRoot({...pose,floorY:BBS_METRO_PLATFORM_Y}),seated:true,physicalSeat:pose};return pose}
 let contactKey=null,contactPose=null
 function groundContact(p){if(!contactKey||contactKey.x!==p.x||contactKey.z!==p.z||contactKey.heading!==p.heading){contactKey=p;contactPose=busGround.pose(p)}return contactPose}
 function busBase(p){return groundContact(p).y}
 const localBus=new THREE.Vector3(),busEuler=new THREE.Euler()
 function busPose(p,x,z,y){const q=groundContact(p);localBus.set(x,y,z).applyEuler(busEuler.set(-q.pitch,p.heading,q.roll,'YXZ'));return {...p,x:p.x+localBus.x,z:p.z+localBus.z,y:q.y+localBus.y,heading:p.heading}}
 function poseOnBus(){const r=ride,p=bbsBusVehiclePose(r.route,r.busDistance),s=BBS_BUS_SEATS.find(s=>s.id===r.seat),pose=busPose(p,r.local.x,r.local.z,busCabinHeight(r.local))
  if(s)return {...stationSeatRoot({...pose,floorY:pose.y}),seated:true,physicalSeat:pose};return pose}
 function seatNearby(){if(!ride||!['moving','stop','arrived','closing'].includes(ride.phase))return null;const list=ride.mode==='metro'?metroSeats:BBS_BUS_SEATS.filter(s=>s.deck===ride.local.deck)
  return ride.seat?list.find(s=>s.id===ride.seat):list.reduce((best,s)=>{const d=Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z);return d<.85&&(!best||d<best.d)?{...s,d}:best},null)}
 function seat(){if(stationVisit)return stationVisit.toggleSeat();const s=seatNearby();if(!s)return false;if(ride.seat){ride.local={...s.approach,...(ride.mode==='bus'?{deck:s.deck}:{})};ride.seat=null}else{ride.local={x:s.x,z:s.z,...(ride.mode==='bus'?{deck:s.deck}:{})};ride.seat=s.id}return true}
 function walkCabin(input,dt){if(!ride||ride.seat||!['moving','stop','arrived','closing'].includes(ride.phase))return;const p=ride.mode==='metro'?bbsMetroServicePoint(bbsMetroRunDistance(ride.distance,ride.track),ride.track):bbsBusVehiclePose(ride.route,ride.busDistance),x=input?.x??0,z=input?.z??0,n=Math.max(1,Math.hypot(x,z)),dx=(Math.cos(p.heading)*x-Math.sin(p.heading)*z)*dt*2.6/n,dz=(Math.sin(p.heading)*x+Math.cos(p.heading)*z)*dt*2.6/n
  if(ride.mode==='metro')ride.local=movePassenger(ride.local,dx,dz,{doorOpen:false});else ride.local=moveBbsBusPassenger(ride.local,dx,dz)}
 function camera(yaw,pitch){if(stationVisit)return stationVisit.camera(yaw,pitch);
  if(!ride||!worldPose){
   if(!reservedPose||!observer||dist(observer,reservedPose)>16)return null
   const p=reservedPose,dx=observer.x-p.x,dz=observer.z-p.z,c=Math.cos(p.heading),si=Math.sin(p.heading),localX=dx*c-dz*si
   const target={x:observer.x,y:(observer.y??surface(observer.x,observer.z)??.16)+1.35,z:observer.z}
   const side=localX<0?-1:1,boom=side<0?1.1:2.6
   return {position:{x:target.x+side*c*boom,y:target.y+1.05,z:target.z-side*si*boom},target}
  }
  const p=ride.mode==='metro'?bbsMetroServicePoint(bbsMetroRunDistance(ride.distance,ride.track),ride.track):bbsBusVehiclePose(ride.route,ride.busDistance),l=ride.local
  if(ride.mode==='bus'&&['boarding','disembark'].includes(ride.phase)){
   const target={x:worldPose.x,y:worldPose.y+1.22,z:worldPose.z},a=transform(p,-5.5,5.5,busBase(p)+2.4)
   return {position:{x:a.x,y:a.y,z:a.z},target}
  }
  const angle=yaw-p.heading,x=clamp(l.x+Math.sin(angle)*.65,-.55,.55),z=ride.mode==='bus'&&l.deck==='stairs'?l.z:clamp(l.z+Math.cos(angle)*.65,ride.mode==='metro'?-25:-6.4,ride.mode==='metro'?12:6.4),y=ride.mode==='metro'?BBS_METRO_PLATFORM_Y+1.5:busCabinHeight(l)+1.5+busBase(p),a=transform(p,x,z,y),target={x:worldPose.x,y:worldPose.y+(worldPose.seated?.9:1.3),z:worldPose.z}
  return {position:{x:a.x,y:a.y+clamp(pitch,-.2,.2),z:a.z},target}
 }


 function transition(dt){
  const r=ride;r.time+=dt
  if(r.phase==='platform-board')return
  if(r.phase==='metro-board'){
   const f=ease(clamp(r.time/1.4,0,1)),p=poseOnMetro();worldPose={x:r.entry.x+(p.x-r.entry.x)*f,z:r.entry.z+(p.z-r.entry.z)*f,y:BBS_METRO_PLATFORM_Y,heading:p.heading}
   if(f===1){r.phase='stop';r.time=0}
  }
  else if(r.phase==='boarding'){const f=ease(clamp(r.time/2,0,1));{const p=bbsBusVehiclePose(r.route,0),bay=bbsBusBayForHeading(r.from.id,p.heading),outside={...bay.waiting,y:surface(bay.waiting.x,bay.waiting.z)??.16},edge=busPose(p,-1.85,5.58,.20),aisle=busPose(p,0,5.58,BBS_BUS_FLOOR),end=busPose(p,0,4.8,BBS_BUS_FLOOR),points=[r.boardFrom,outside,edge,aisle,end],t=f*(points.length-1),i=Math.min(points.length-2,Math.floor(t)),a=points[i],b=points[i+1],v=t-i
    worldPose={x:a.x+(b.x-a.x)*v,z:a.z+(b.z-a.z)*v,y:(a.y??.16)+((b.y??.16)-(a.y??.16))*v,heading:p.heading}
   }
   if(f===1){r.phase='closing';r.initialClose=true;r.time=0}}
  else if(r.mode==='metro'&&['moving','stop'].includes(r.phase)){
   const service=bbsMetroServiceAt(r.track,r.service.start,elapsed)
   if(!service){r.phase='arrived';r.index=r.to.index;r.distance=r.to.distance;r.doors=1;r.speed=0}
   else {r.distance=service.distance;r.index=service.index;r.doors=service.doors;r.speed=Math.round(service.speed*3.6);r.phase=service.phase
    if(service.stationId===r.to.id&&service.doors>.95){r.phase='arrived';r.time=0;r.arrivalRemaining=service.remaining}
   }
   worldPose=poseOnMetro()
  }else if(r.phase==='moving'){
   const stop=r.route.stops[r.busStop]??{id:r.to.id,distance:r.route.length},travel=r.route.travelSeconds(r.busStart,stop.distance),duration=Math.max(6,travel*.82),u=clamp(r.time/duration,0,1),d=r.route.distanceAtTime(r.route.timeAt(r.busStart)+travel*u);r.busDistance=d;r.speed=Math.round(Math.min(65,r.route.speedAt(d)*3.6));worldPose=poseOnBus()
    if(u===1){r.phase=stop.id===r.to.id?'arrived':'stop';r.stopName=stop.name;r.time=0;r.speed=0;r.doors=1}
  }else if(r.phase==='stop'){
   const unsafe=!r.seat&&(r.local.deck==='stairs'||r.local.deck===0&&r.local.z>5.0&&r.local.x<-.55)
   r.hold=unsafe?'Clear staircase or door threshold':null
   if(r.time>=3.5&&!unsafe){r.phase='closing';r.time=0}
   worldPose=poseOnBus()
  }else if(r.phase==='closing'){
   const unsafe=!r.seat&&(r.local.deck==='stairs'||r.local.deck===0&&r.local.z>5&&r.local.x<-.55)
   if(unsafe){r.phase='stop';r.hold='Clear staircase or door threshold';r.doors=1;r.time=3.5}
   else{r.doors=1-clamp(r.time/.7,0,1);if(r.doors===0){if(!r.initialClose){r.busStart=r.busDistance;r.busStop++}r.initialClose=false;r.phase='moving';r.time=0}}
   worldPose=poseOnBus()
  }
  else if(r.phase==='arrived'){worldPose=r.mode==='metro'?poseOnMetro():poseOnBus();if(r.mode==='metro'&&r.time>(r.arrivalRemaining??22)-10){if(r.seat){const s=metroSeats.find(v=>v.id===r.seat);r.local={...s.approach};r.seat=null}exit()}}
  else if(r.phase==='metro-alight'){
   // Move down the real central aisle before crossing the open middle-coach door.
   const a=r.exitLocal,d=Math.abs(a.x)/2.6,along=Math.abs(a.z+6)/2.7,cross=1.2
   if(r.time<d){r.local={x:a.x*(1-r.time/Math.max(d,.01)),z:a.z};worldPose=poseOnMetro()}
   else if(r.time<d+along){r.local={x:0,z:a.z+(-6-a.z)*clamp((r.time-d)/Math.max(along,.01),0,1)};worldPose=poseOnMetro()}
   else{r.local={x:0,z:-6};const src=poseOnMetro(),dst=bbsStationBoard(r.to,r.track),f=ease(clamp((r.time-d-along)/cross,0,1));worldPose={x:src.x+(dst.x-src.x)*f,z:src.z+(dst.z-src.z)*f,y:BBS_METRO_PLATFORM_Y,heading:r.to.heading}
    if(f===1){stationVisit=createBbsStationVisit(r.to,worldPose,infra.metroStations,{heightAt,exitTrack:r.track});infra.metroStations.setScreen(r.to.id,r.track,0);ride=null}
   }
  }else if(r.phase==='disembark'){
   const f=ease(clamp(r.time/3.0,0,1)),p=bbsBusVehiclePose(r.route,r.route.length),bay=bbsBusBayForHeading(r.to.id,p.heading),a=busPose(p,r.local.x,r.local.z,BBS_BUS_FLOOR),b=busPose(p,0,r.local.z,BBS_BUS_FLOOR),c=busPose(p,0,5.58,BBS_BUS_FLOOR),d=busPose(p,-1.85,5.58,.20),e={...bay.waiting,y:surface(bay.waiting.x,bay.waiting.z)??.16},points=[a,b,c,d,e],t=f*4,i=Math.min(3,Math.floor(t)),u=t-i
   worldPose={x:points[i].x+(points[i+1].x-points[i].x)*u,z:points[i].z+(points[i+1].z-points[i].z)*u,y:points[i].y+(points[i+1].y-points[i].y)*u,heading:p.heading}
   if(f===1)finish({...e,heading:p.heading},r.to)
  }
 }
 function finish(p,s){lastArrival={...p,stationId:s.id,district:s.district};ride=null;ticket=null;worldPose=null}
 // Rail boarding/setup prepares static scenery and reusable vehicle meshes.
 // No timetable ticks, tickets, service reservations or passenger pose are
 // changed here; the prepared root can stay detached until public entry.
 function prepareAt(nextOrigin,p){origin=nextOrigin;infra.updateOrigin(origin,p);cityRoads?.update(origin,p,true);metroFleet.prepare();fleet.prepare()}
 function update(dt,nextOrigin,p,input={}){
  origin=nextOrigin??origin;observer=p??observer;dt=clamp(Number(dt)||0,0,.15);elapsed+=dt
  if(stationVisit){const v=stationVisit;v.update(dt,input);worldPose=v.pose();if(v.finished){stationVisit=null;finish(worldPose,v.station)}}
  if(ride&&!stationVisit){walkCabin(input,dt);transition(dt)}
  const active=worldPose??observer;syncMetroGuide(dt);infra.updateOrigin(origin,active);cityRoads?.update(origin,active);renderDistrict(active)
  metroFleet.update(elapsed,origin,active,ride?.mode==='metro'?ride.service?.id:null,infra.metroStations)
  // Both screen sides track the matching train doors and stay locked
  // on the other track. Close the previous station screen before departure.
  if(ride?.mode==='metro'){
   const s=BBS_METRO_STATIONS[ride.index],opening=['platform-board','metro-board','metro-close','stop','arrived','metro-alight'].includes(ride.phase)?ride.doors:0
   infra.metroStations.setScreen(s.id,ride.track,opening)
  }
  if(train){train.root.visible=ride?.mode==='metro';if(train.root.visible)train.update({distance:bbsMetroRunDistance(ride.distance,ride.track),speed:ride.speed/3.6,doors:ride.doors,doorSide:1,station:ride.index,phase:ride.phase})}
  const reserved=ticket?.mode==='bus'&&ticket.scanned&&elapsed>=ticket.readyAt-7&&!ride&&pickup()&&dist(active,pickup().waiting)<65
  const ready=reserved&&elapsed>=ticket.readyAt,approach=reserved?clamp(1-(ticket.readyAt-elapsed)/7,0,1):0
  let busPoint=ride?.mode==='bus'?bbsBusVehiclePose(ride.route,ride.busDistance):reserved?bbsBusDispatchPose(ticket.route,approach):null
  if(!ride&&busPoint){const dx=active.x-busPoint.x,dz=active.z-busPoint.z,c=Math.cos(busPoint.heading),si=Math.sin(busPoint.heading);if(Math.abs(dx*c-dz*si)<2.35&&Math.abs(dx*si+dz*c)<7.9)busPoint=null}
  reservedPose=!ride?busPoint:null
  bus.root.visible=!!busPoint
  if(busPoint){const p=busPoint;const q=groundContact(p);bus.root.position.set(p.x-origin.x,q.y,p.z-origin.z);bus.root.rotation.set(-q.pitch,p.heading,q.roll,'YXZ');bus.setWheelSupport(q.wheels);bus.setDoors(ride?.doors??(ready?1:0));bus.setRoll(ride?.busDistance??(busPoint.approachLength??0)*approach)}
  const hub='bhubaneswar-station',lineId=ticket?.mode==='bus'?(ticket.from===hub?ticket.to:ticket.to===hub?ticket.from:null):null
  const planned=ticket?.mode==='bus'&&ticket.scanned&&!ride?pickup():null,plannedPoint=planned&&dist(active,planned.waiting)<90?{...planned.center,heading:planned.heading}:null
  fleet.update(elapsed,origin,active,busPoint,lineId&&(busPoint||plannedPoint)?{lineId,point:busPoint??plannedPoint}:null)
  return worldPose?{...worldPose}:null
 }
 function status(p){
  const n=nearest(p),v=stationVisit,station=v?.station,s=ride?BBS_METRO_STATIONS[ride.index]:station,next=ride?.mode==='bus'?ride.route.stops[ride.busStop]:ride?.mode==='metro'&&!['arrived','metro-alight'].includes(ride.phase)?BBS_METRO_STATIONS[ride.index+(ride.track===0?1:-1)]:null,arrivalSeconds=ride?.mode==='bus'&&ride.phase==='moving'&&next?Math.max(0,Math.ceil(Math.max(6,ride.route.travelSeconds(ride.busStart,next.distance)*.82)-ride.time)):null
  if(!ride&&!v&&!ticket&&!n?.metro&&!n?.bus)return null
  const mode=ride?.mode??(v?'metro':ticket?.mode??lastMode),phase=ride?.phase??v?.phase??null
  const track=ticket?.mode==='metro'?ticket.plan.track:0,arrival=ticket?.mode==='metro'&&v?.paid?bbsMetroArrival(ticket.from,track,elapsed):null
  return {metro:station?.id??n?.metro?.id??null,bus:n?.bus?.id??null,metroName:station?.name??n?.metro?.name??null,busName:n?.bus?.name??null,mode,selected:selected??null,ticket:ticket?{mode:ticket.mode,from:ticket.from,to:ticket.to,scanned:ticket.scanned,plan:ticket.plan??null}:null,
   riding:!!ride||!!v,stationVisit:!!v,platformReady:!!v?.ready&&!ride,callLift:!v&&!ride&&!ticket&&!!n?.metro,phase,liftCountdown:v?.countdown??null,metroCountdown:arrival?.countdown??null,metroTrack:track+1,metroDirection:ticket?.plan?stationById(ticket.plan.nextId)?.name:null,metroWaitingAtPlatform:!!v?.atBoard(track),speed:ride?.speed??0,
   station:ride?.mode==='bus'?ride.stopName??ride.from.name:s?.name??null,destination:ride?.to.name??(ticket?stationById(ticket.to)?.name:null),
   canExit:v?.ready&&!ride||ride?.phase==='arrived'&&!ride.seat&&(ride.mode!=='bus'||ride.local.deck===0),seat:!!v?.seatNearby()||!!seatNearby(),seated:!!v?.seated||!!ride?.seat,deck:ride?.local?.deck??null,hold:ride?.hold??null,nextStop:next?.name??null,arrivalSeconds,departureSeconds:ticket?.mode==='bus'&&!ride?Math.max(0,Math.ceil(ticket.readyAt-elapsed)):ride?.mode==='bus'&&ride.phase==='stop'&&!ride.hold?Math.max(0,Math.ceil(4.2-ride.time)):null,boardingBay:pickup()?.waiting??null,boardingDistance:ticket?.mode==='bus'&&!ride&&p?Math.round(dist(p,pickup().waiting)):null,
   canBoard:ticket?.mode==='metro'?!!(ticket.scanned&&v?.paid&&v.ready&&!ride&&v.atBoard(track)&&arrival?.train):!!ticket?.scanned&&!ride&&n?.bus?.id===ticket.from&&busReady(p),
   canScan:ticket?.mode==='metro'?!!(!ticket.scanned&&v?.ready&&!ride):!!ticket&&!ticket.scanned&&!ride&&n?.bus?.id===ticket.from}
 }
 return{root,update,prepareAt,status,metroWayfindingStatus:()=>metroGuide.status(),busTraffic:()=>fleet.poses(),buy:prepare,scan,board,exit,seat,camera,get riding(){return !!ride||!!stationVisit},get pose(){return worldPose},takeArrival(){const a=lastArrival;lastArrival=null;return a},blocksFoot,infrastructureBlocked:(x,z,r=.25)=>infra.groundBlocked(x,z,r),walkable:(x,z,r,y=null)=>surface(x,z,r,y)!==null,groundHeight:(x,z,y=null)=>surface(x,z,.25,y)??.16,surface,districtAt,release(){metroGuide.release();districtScene?.release();train?.release();metroFleet.release();bus.release();fleet.release();cityRoads?.release();infra.release();root.removeFromParent()}}
}
