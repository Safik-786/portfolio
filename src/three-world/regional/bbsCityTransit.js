import * as THREE from 'three'
import {makeTrain,METRO_TRAIN_FLOOR} from '../metroGeometry.js'
import {PASSENGER_CAR_OFFSETS,passengerCarAt,movePassenger,passengerSeatLocations,recoverPassengerPosition} from '../metroPassengerSpace.js'
import {stationSeatRoot} from '../stationSeatPose.js'
import {createBbsCityRoadScene,bbsCityRoadGround} from './bbsCityRoadScene.js'
import {regionalDestination} from './regionalDestinations.js'
import {openFootClearance,locateOpenRoad,closestVisitorStop} from './openRoadLayout.js'
import {BBS_METRO_STATIONS,BBS_BUS_STOPS,BBS_METRO_LENGTH,BBS_METRO_RAIL_Y,BBS_METRO_PLATFORM_Y,bbsMetroPoint,bbsBusRoute,nearestBbsMetro,nearestBbsBus,bbsTransitWalkable} from './bbsCityTransitLayout.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ease=t=>t*t*(3-2*t)
const stationById=id=>BBS_METRO_STATIONS.find(s=>s.id===id)
const busById=id=>BBS_BUS_STOPS.find(s=>s.id===id)
const C=220
function box(parent,geo,mat,x,y,z,w,h,d,angle=0,name=''){const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=angle;parent.add(mesh);return mesh}
function sign(parent,geo,mat,station,x,y,z,w=8){const o=box(parent,geo,mat,x,y,z,w,1.25,.12,0,station.name+' sign');if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=640;canvas.height=100;const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#122a24';ctx.fillRect(0,0,640,100);ctx.fillStyle='#f4dfb5';ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.fillText(station.name,320,61,610);const texture=new THREE.CanvasTexture(canvas);const material=new THREE.MeshBasicMaterial({map:texture});const face=new THREE.Mesh(geo,material);face.name=station.name+' label';face.position.set(x,y,z+.071);face.scale.set(w,1.25,.02);parent.add(face);o.userData.signTexture=texture;o.userData.signMaterial=material}}return o}
function makeInfrastructure(parent){
 const root=new THREE.Group();root.name='Connected Bhubaneswar · 15-station elevated city metro & Mo Bus stops';parent.add(root)
 const geo=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,10)
 const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.83}),concrete=mat(0xa3a8a2),rail=mat(0xb9bfbd),dark=mat(0x353e42),gold=mat(0xdab46e),stone=mat(0xe3d8bd),green=mat(0x315650),wood=mat(0x635749),glass=new THREE.MeshStandardMaterial({color:0xabc8cc,roughness:.30,transparent:true,opacity:.45}),mats=[concrete,rail,dark,gold,stone,green,wood,glass]
 const groups=new Map(),tmp=new THREE.Object3D()
 function tile(x,z){const a=Math.floor(x/C),b=Math.floor(z/C),key=a+':'+b;let t=groups.get(key);if(!t){const root=new THREE.Group();root.name='Metro structural tile '+key;root.position.set(a*C,0,b*C);groups.set(key,t={root,x:a*C,z:b*C,instances:new Map()});root.visible=false;parent.add(root)}return t}
 function batch(t,g,m,x,y,z,w,h,d,angle=0){let set=t.instances.get(g.id+':'+m.id);if(!set)t.instances.set(g.id+':'+m.id,set={geo:g,mat:m,matrices:[]});tmp.position.set(x-t.x,y,z-t.z);tmp.scale.set(w,h,d);tmp.rotation.set(0,angle,0);tmp.updateMatrix();set.matrices.push(tmp.matrix.clone())}
 for(let d=0;d<BBS_METRO_LENGTH;d+=15){
  const e=Math.min(BBS_METRO_LENGTH,d+15),c=bbsMetroPoint((d+e)/2,2),t=tile(c.x,c.z)
  for(const track of [0,1]){const a=bbsMetroPoint(d,track),b=bbsMetroPoint(e,track),len=dist(a,b),angle=Math.atan2(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2
   batch(t,geo,concrete,x,BBS_METRO_RAIL_Y-.45,z,3.85,.7,len+.20,angle)
   for(const side of [-1,1])batch(t,geo,rail,x+Math.cos(angle)*side*.78,BBS_METRO_RAIL_Y-.04,z-Math.sin(angle)*side*.78,.085,.10,len+.12,angle)
   for(let p=d;p<e;p+=1.8){const s=bbsMetroPoint(p,track);batch(t,geo,wood,s.x,BBS_METRO_RAIL_Y-.16,s.z,2.22,.16,.30,s.heading)}
  }
  if(Math.round(d/15)%4===0){batch(t,round,concrete,c.x,(BBS_METRO_RAIL_Y-.8)/2,c.z,1.15,BBS_METRO_RAIL_Y-.8,1.15);batch(t,geo,concrete,c.x,BBS_METRO_RAIL_Y-.92,c.z,13.4,.9,2.75,c.heading)}
 }
 for(const t of groups.values())for(const set of t.instances.values()){const o=new THREE.InstancedMesh(set.geo,set.mat,set.matrices.length);set.matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();t.root.add(o)}
 const stations=[]
 for(const s of BBS_METRO_STATIONS){
  const g=new THREE.Group();g.name=s.name+' · twin-track metro station with public access lift';g.position.set(s.center.x,0,s.center.z);g.rotation.y=s.heading;root.add(g)
  const y=BBS_METRO_PLATFORM_Y
  box(g,geo,stone,0,y-.17,0,6.18,.34,78,0,'Solid island platform')
  for(const side of [-1,1]){box(g,geo,gold,side*2.94,y+.025,0,.25,.06,77,0,'Platform tactile edge');for(const z of [-34,-17,0,17,34])box(g,geo,rail,side*2.5,y+1.7,z,.17,3.4,.17,0,'Canopy pillar')}
  box(g,geo,stone,0,y+3.58,0,7.1,.36,79,0,'Weatherproof platform canopy')
  for(const z of [-34,-17,0,17,34])box(g,geo,rail,0,y+3.4,z,6.5,.16,.22,0,'Canopy support')
  for(const z of [-28,22]){box(g,geo,green,0,y+.47,z,1.0,.16,3.7,0,'Waiting bench');box(g,geo,green,0,y+.85,z,.16,.60,3.7,0,'Waiting bench back')}
  for(const side of [-1,1])for(const z of [-35,-14,2,18,35]){box(g,geo,glass,side*3.08,y+.71,z,.08,1.4,7.5,0,'Platform screen') ;box(g,geo,rail,side*3.08,y+1.43,z,.12,.08,7.5,0,'Screen rail')}
  box(g,geo,concrete,0,.15,0,11,.3,11,0,'Metro public entrance plinth')
  for(const side of [-1,1])for(const z of [-2,2])box(g,geo,rail,side*2.05,y/2,z,.18,y,.18,0,'Lift tower column')
  box(g,geo,glass,-2.07,y/2,0,.10,y,4,0,'Lift shaft glazing');box(g,geo,glass,2.07,y/2,0,.10,y,4,0,'Lift shaft glazing')
  const lift=new THREE.Group();lift.name='Operational enclosed station elevator';g.add(lift)
  box(lift,geo,stone,0,.08,0,3.7,.16,3.7);box(lift,geo,stone,0,2.9,0,3.7,.16,3.7);for(const side of [-1,1])box(lift,geo,glass,side*1.82,1.49,0,.08,2.85,3.68);box(lift,geo,glass,0,1.5,-1.82,3.68,2.85,.08)
  box(g,geo,dark,-4.7,1.12,1.5,.68,2.1,.75,0,'Ticket validator')
  box(g,geo,green,-4.7,1.65,1.95,.56,.64,.08,0,'Ticket screen')
  sign(g,geo,green,s,0,3.7,3.4,9.4);sign(g,geo,green,s,0,y+2.35,9,9.4)
  // Actual access path, from game road/forecourt to the station footprint.
  const ax=s.anchor.x-s.center.x,az=s.anchor.z-s.center.z,c=Math.cos(s.heading),si=Math.sin(s.heading),lx=ax*c-az*si,lz=ax*si+az*c
  box(g,geo,stone,lx/2,.02,lz/2,4.9,.14,Math.hypot(lx,lz)+1,Math.atan2(lx,lz),'Connected station pedestrian walkway')
  const bus=busById(s.id),bg=new THREE.Group();bg.name=s.name+' · Mo Bus stop';bg.position.set(bus.point.x,0,bus.point.z);root.add(bg)
  // Shelter is set back beside the mapped roadway, not across a lane.
  const tangent=s.direction,bx=Math.cos(s.heading)*6,bz=-Math.sin(s.heading)*6
  box(bg,geo,stone,bx,.08,bz,6.4,.16,4.2,s.heading,'Bus stop passenger shelter pad')
  box(bg,geo,green,bx,2.6,bz,6.2,.15,3.4,s.heading,'Mo Bus shelter roof')
  for(const n of [-1,1])box(bg,geo,rail,bx+tangent.x*n*2.4,1.3,bz+tangent.z*n*2.4,.13,2.6,.13)
  box(bg,geo,glass,bx,1.4,bz,5.8,2,.10,s.heading,'Shelter glass back wall')
  sign(bg,geo,green,{name:'MO BUS · '+s.name},bx,2.85,bz,7)
  stations.push({s,g,bg,lift})
 }
 function updateOrigin(origin,observer){root.position.set(-origin.x,0,-origin.z);for(const t of groups.values()){t.root.position.set(t.x-origin.x,0,t.z-origin.z);t.root.visible=!!observer&&Math.abs(observer.x-t.x-C*.5)<850&&Math.abs(observer.z-t.z-C*.5)<850}
  for(const n of stations){const visible=!!observer&&dist(observer,n.s.center)<750;n.g.visible=visible;n.bg.visible=visible}}
 function lift(id,y){const s=stations.find(v=>v.s.id===id);if(s)s.lift.position.y=y}
 function release(){for(const t of groups.values())t.root.removeFromParent();root.traverse(o=>{o.userData.signMaterial?.dispose();o.userData.signTexture?.dispose()});root.removeFromParent();geo.dispose();round.dispose();mats.forEach(m=>m.dispose())}
 return{root,updateOrigin,lift,release}
}
export const BBS_BUS_ROWS=Object.freeze([-2.8,-1.3,.2,1.7,3.2,4.7])
export const BBS_BUS_FLOOR=.66,BBS_BUS_UPPER=3.32
const BUS_X=1.72,BUS_Z=7.3,STAIR_BEGIN=-6.8,STAIR_END=-3.8
export const BBS_BUS_SEATS=Object.freeze([0,1].flatMap(deck=>BBS_BUS_ROWS.flatMap((z,row)=>[-1,1].map(side=>({id:deck+':'+row+':'+side,deck,x:side*1.12,z,heading:0,approach:{x:side*.51,z},level:deck===1?BBS_BUS_UPPER:BBS_BUS_FLOOR})))))
export function busCabinHeight(p){return p.deck==='stairs'?BBS_BUS_FLOOR+(BBS_BUS_UPPER-BBS_BUS_FLOOR)*clamp((p.z-STAIR_BEGIN)/(STAIR_END-STAIR_BEGIN),0,1):p.deck===1?BBS_BUS_UPPER:BBS_BUS_FLOOR}
export function moveBbsBusPassenger(local,dx,dz){
 let p={...local},n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));const valid=(x,z,deck)=>Math.abs(x)<BUS_X-.26&&Math.abs(z)<BUS_Z-.26&&(deck==='stairs'?Math.abs(x)<.61: !BBS_BUS_ROWS.some(q=>Math.abs(z-q)<.39)&&z<5.65||Math.abs(x)<.59||z<STAIR_END-.1)
 const step=(x,z)=>{
  let deck=p.deck
  if(deck==='stairs'){
   if(Math.abs(x)>.60||z<STAIR_BEGIN-.24)return false
   if(z>=STAIR_END)deck=1
   else if(z<=STAIR_BEGIN+.02&&dz<0)deck=0
  }else if(deck===0&&Math.abs(x)<.58&&p.z<STAIR_BEGIN+.28&&z>STAIR_BEGIN&&z<STAIR_END){deck='stairs'}
  else if(deck===1&&Math.abs(x)<.58&&p.z>=STAIR_END&&z<STAIR_END){deck='stairs'}
  else if(z<STAIR_END&&z>STAIR_BEGIN&&Math.abs(x)<.63)return false
  if(!valid(x,z,deck))return false
  p={x,z,deck};return true
 }
 for(let i=0;i<n;i++)if(!step(p.x+dx/n,p.z+dz/n)){step(p.x+dx/n,p.z);step(p.x,p.z+dz/n)}
 return p
}
function createBus(parent){
 const root=new THREE.Group();root.name='Mo Bus inspired double-decker city service · walkable lower and upper decks';parent.add(root)
 const shell=new THREE.BoxGeometry(),wheel=new THREE.CylinderGeometry(.50,.50,.35,12),mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.67}),green=mat(0x41764d),white=mat(0xe5e9de),black=mat(0x242d30),blue=mat(0x315c7b),gold=mat(0xe6be73),glass=new THREE.MeshStandardMaterial({color:0x7aaab8,roughness:.3,transparent:true,opacity:.35}),mats=[green,white,black,blue,gold,glass]
 const put=(m,x,y,z,w,h,d,name='')=>box(root,shell,m,x,y,z,w,h,d,0,name)
 put(black,0,.42,0,3.36,.46,14.6,'Chassis')
 put(white,0,BBS_BUS_FLOOR-.08,0,3.36,.16,14.6,'Lower passenger floor')
 // Upper deck has a real stairwell opening, not a full overlapping slab.
 put(white,0,BBS_BUS_UPPER-.08,(-3.8+7.3)/2,3.36,.16,11.1,'Upper passenger floor')
 for(const side of [-1,1])put(white,side*1.17,BBS_BUS_UPPER-.08,-5.55,1,.16,3.5,'Upper rear walkway beside stairwell')
 put(white,0,5.94,0,3.55,.22,14.7,'Roof with full-height upper cabin')
 for(const side of [-1,1]){
  for(const base of [BBS_BUS_FLOOR,BBS_BUS_UPPER]){
   // Right-hand front boarding aperture in the entire lower side.
   const spans=side===-1&&base===BBS_BUS_FLOOR?[[-7.3,4.7],[6.45,7.3]]:[[-7.3,7.3]]
   for(const [a,b] of spans){const z=(a+b)/2,len=b-a;put(green,side*1.7,base+.38,z,.115,.76,len,'Mo Bus green lower body');put(glass,side*1.7,base+1.63,z,.075,1.65,len,'Continuous large passenger windows');put(white,side*1.70,base+2.48,z,.12,.30,len,'Cream window fascia');for(let x=a+.2;x<b-.15;x+=1.45)put(white,side*1.70,base+1.60,x,.12,1.75,.09,'Window mullion')}
   const s=base===BBS_BUS_FLOOR?'Lower':'Upper';for(const seat of BBS_BUS_SEATS.filter(v=>v.deck===(base===BBS_BUS_FLOOR?0:1)&&Math.sign(v.x)===side)){
    const z=seat.z;put(blue,seat.x,base+.38,z,.94,.16,.62,s+' upholstered seat cushion');put(blue,seat.x,base+.79,z-.31,.94,.66,.12,s+' seat back');put(black,seat.x,base+.17,z,.12,.34,.48,'Bolted seat support')
   }
  }
  for(const z of [-4.6,4.6]){const o=new THREE.Mesh(wheel,black);o.position.set(side*1.52,.5,z);o.rotation.z=Math.PI/2;root.add(o)}
  for(let z=STAIR_BEGIN+.15;z<STAIR_END;z+=.35)put(railColor(),side*.71,BBS_BUS_FLOOR+(BBS_BUS_UPPER-BBS_BUS_FLOOR)*clamp((z-STAIR_BEGIN)/(STAIR_END-STAIR_BEGIN),0,1)+.55,z,.065,1.1,.065,'Continuous stair balustrade')
 }
 function railColor(){return gold}
 for(let i=0;i<14;i++){const z=STAIR_BEGIN+(STAIR_END-STAIR_BEGIN)*(i+.5)/14,y=BBS_BUS_FLOOR+(BBS_BUS_UPPER-BBS_BUS_FLOOR)*(i+.5)/14;put(gold,0,y-.09,z,1.24,.18,(STAIR_END-STAIR_BEGIN)/14+.01,'Solid bus stair tread')}
 for(const z of [-7.3,7.3]){put(green,0,1.22,z,3.35,1.1,.14,'Lower body cap');put(glass,0,2.34,z,3.0,1.4,.07,'Wide windshield');put(green,0,3.70,z,3.35,.62,.14,'Upper body cap');put(glass,0,4.75,z,3.0,1.50,.07,'Upper panoramic window')}
 for(const x of [-1.18,1.18])put(gold,x,.92,7.38,.40,.24,.09,'Headlamp')
 const doors=[-1,1].map(side=>({side,mesh:put(glass,-1.7,1.84,5.57+side*.43,.09,2.25,.84,'Glazed sliding bus entry door')}))
 sign(root,shell,green,{name:'MO BUS • CITY SERVICE'},0,3.08,7.45,3.0)
 root.visible=false
 return{root,setDoors(open){for(const d of doors)d.mesh.position.z=5.57+d.side*(.43+.83*open)},release(){root.removeFromParent();root.traverse(o=>{o.userData.signTexture?.dispose();o.userData.signMaterial?.dispose()});shell.dispose();wheel.dispose();mats.forEach(m=>m.dispose())}}
}
// Autonomous background service: road-graph itineraries, bidirectional
// loops and station dwell. Separate from the boardable passenger coach.
export function makeBbsBusTimetable(){
 const hub='bhubaneswar-station',lines=[]
 for(const stop of BBS_BUS_STOPS){
  if(stop.id===hub)continue
  const routes=[bbsBusRoute(hub,stop.id),bbsBusRoute(stop.id,hub)];if(routes.some(r=>!r))continue
  const trips=[];let clock=0
  for(const route of routes){let start=0
   for(const q of route.stops){const duration=Math.max(6,(q.distance-start)/16);trips.push({route,start,end:q.distance,t0:clock,t1:clock+duration,t2:clock+duration+7,stop:q.id});clock+=duration+7;start=q.distance}
  }
  if(clock>0)lines.push({id:stop.id,period:clock,trips})
 }
 return lines
}
export function bbsServiceBusAt(line,time){const t=((time%line.period)+line.period)%line.period,part=line.trips.find(p=>t<p.t2)??line.trips.at(-1),d=part.start+(part.end-part.start)*ease(clamp((t-part.t0)/(part.t1-part.t0),0,1)),q=part.route.at(d)
 return {...q,doors:t>=part.t1,stop:t>=part.t1?part.stop:null}
}
function createAmbientBusFleet(root,busRise=()=>0){
 const lines=makeBbsBusTimetable(),pool=[]
 function update(time,origin,observer,activeBus){
  if(!observer){for(const b of pool)b.root.visible=false;return}
  const points=[]
  for(const [i,line] of lines.entries())for(const phase of [0,.5]){
   const p=bbsServiceBusAt(line,time+line.period*phase+i*17),q={...p,x:p.x-Math.cos(p.heading)*2.1,z:p.z+Math.sin(p.heading)*2.1},distance=dist(q,observer)
   if(distance<240&&(!activeBus||dist(q,activeBus)>17))points.push({...q,distance})
  }
  points.sort((a,b)=>a.distance-b.distance)
  // The interiors of the playable coach are reserved for the boardable
  // service. A small near-player pool keeps traffic rendering bounded.
  const selected=[]
  for(const p of points){if(selected.length>=3)break;if(!selected.some(q=>dist(p,q)<16))selected.push(p)}
  for(let i=0;i<selected.length;i++){
   if(!pool[i])pool.push(createBus(root))
   const p=selected[i],b=pool[i];b.root.name='Autonomous Mo Bus service traffic';b.root.visible=true;b.root.position.set(p.x-origin.x,.04+Math.max(busRise(p.x,p.z),p.rise??0),p.z-origin.z);b.root.rotation.set(-(p.grade??0),p.heading,0,'YXZ');b.setDoors(+p.doors)
  }
  for(let i=selected.length;i<pool.length;i++)pool[i].root.visible=false
 }
 return {update,release(){pool.forEach(b=>b.release())}}
}
export function createBbsCityTransit(parent,{districts=false,roadGroundOverride=null,busRise=()=>0}={}){
 const root=new THREE.Group();root.name='Bhubaneswar citywide transit service';parent.add(root)
 const infra=makeInfrastructure(root),bus=createBus(root),fleet=createAmbientBusFleet(root,busRise),cityRoads=districts?createBbsCityRoadScene(root):null
 let origin={x:0,z:0},observer=null,train=null,ride=null,ticket=null,lastMode='metro',lastArrival=null,worldPose=null,selected=null,elapsed=0
 const metroSeats=passengerSeatLocations()
 let districtScene=null,activeDistrict=null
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
 function surface(x,z,r=.25){
  const override=roadGroundOverride?.(x,z,r);if(override!==null&&override!==undefined)return override
  if(bbsTransitWalkable(x,z,r))return .16
  const loc=districtAt({x,z}),d=regionalDestination(loc?.district),s=d?.stops?.find(s=>s.id===loc.stop)
  if(s?.walkable?.(x,z,r,0))return s.walkHeight?.(x,z,0)??.08
  if(!s?.inside?.(x,z)){const terrain=bbsCityRoadGround(x,z,r);if(terrain!==null)return terrain;if(openFootClearance(x,z,0)>=r)return .08}
  return null
 }
 const pointTrain=d=>{const track=ride?.track??0,p=bbsMetroPoint(d,track);return {...p,x:p.x-origin.x,z:p.z-origin.z}}
 function nearest(p){if(!p)return null;const m=nearestBbsMetro(p,20),b=nearestBbsBus(p,14);return {metro:m?.station??null,bus:b?.station??null}}
 function prepare(mode,targetId,p){if(ride||!['metro','bus'].includes(mode))return false;const n=nearest(p),from=n?.[mode],to=stationById(targetId);if(!from||!to||from.id===to.id)return false;const route=mode==='bus'?bbsBusRoute(from.id,to.id):null;if(mode==='bus'&&!route)return false;ticket={mode,from:from.id,to:to.id,scanned:false,route};selected=targetId;lastMode=mode;return true}
 function scan(p){if(!ticket||ride)return false;const n=nearest(p);if(n?.[ticket.mode]?.id!==ticket.from)return false;ticket.scanned=true;return true}
 function board(p){if(!ticket?.scanned||ride||nearest(p)?.[ticket.mode]?.id!==ticket.from)return false
  const from=stationById(ticket.from),to=stationById(ticket.to),direction=Math.sign(to.index-from.index)
  ride={mode:ticket.mode,from,to,direction,track:direction>0?0:1,index:from.index,phase:ticket.mode==='metro'?'lift-up':'boarding',time:0,distance:from.distance,busDistance:0,route:ticket.route,speed:0,doors:1,local:ticket.mode==='metro'?{x:0,z:-6}:{x:0,z:4.8,deck:0},seat:null,busStart:0,busStop:0}
  if(ride.mode==='metro'&&!train)train=makeTrain(root,pointTrain);lastArrival=null;worldPose={x:from.center.x,z:from.center.z,y:.16,heading:from.heading};return true}
 function exit(){if(ride?.phase!=='arrived'||ride.seat||ride.mode==='bus'&&ride.local.deck!==0)return false;ride.phase=ride.mode==='metro'?'lift-down':'disembark';ride.time=0;return true}
 function transform(p,x,z,y,heading=p.heading){return {...p,x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z,y,heading}}
 function poseOnMetro(y=null){const r=ride,car=passengerCarAt(r.local.z),off=PASSENGER_CAR_OFFSETS[car],p=bbsMetroPoint(r.distance+off,r.track),seat=metroSeats.find(s=>s.id===r.seat),pose=transform(p,r.local.x,r.local.z-off,y??BBS_METRO_PLATFORM_Y,p.heading+(seat?.heading??0))
  if(seat)return {...stationSeatRoot({...pose,floorY:BBS_METRO_PLATFORM_Y}),seated:true,physicalSeat:pose};return pose}
 function poseOnBus(){const r=ride,p=r.route.at(r.busDistance),s=BBS_BUS_SEATS.find(s=>s.id===r.seat),pose=transform(p,r.local.x,r.local.z,busCabinHeight(r.local)+Math.max(busRise(p.x,p.z),p.rise??0),p.heading)
  if(s)return {...stationSeatRoot({...pose,floorY:s.level+Math.max(busRise(p.x,p.z),p.rise??0)}),seated:true,physicalSeat:pose};return pose}
 function seatNearby(){if(!ride||!['moving','stop','arrived'].includes(ride.phase))return null;const list=ride.mode==='metro'?metroSeats:BBS_BUS_SEATS.filter(s=>s.deck===ride.local.deck)
  return ride.seat?list.find(s=>s.id===ride.seat):list.reduce((best,s)=>{const d=Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z);return d<.85&&(!best||d<best.d)?{...s,d}:best},null)}
 function seat(){const s=seatNearby();if(!s)return false;if(ride.seat){ride.local={...s.approach,...(ride.mode==='bus'?{deck:s.deck}:{})};ride.seat=null}else{ride.local={x:s.x,z:s.z,...(ride.mode==='bus'?{deck:s.deck}:{})};ride.seat=s.id}return true}
 function walkCabin(input,dt){if(!ride||ride.seat||!['moving','stop','arrived'].includes(ride.phase))return;const p=ride.mode==='metro'?bbsMetroPoint(ride.distance,ride.track):ride.route.at(ride.busDistance),x=input?.x??0,z=input?.z??0,n=Math.max(1,Math.hypot(x,z)),dx=(Math.cos(p.heading)*x-Math.sin(p.heading)*z)*dt*2.6/n,dz=(Math.sin(p.heading)*x+Math.cos(p.heading)*z)*dt*2.6/n
  if(ride.mode==='metro')ride.local=movePassenger(ride.local,dx,dz,{doorOpen:false});else ride.local=moveBbsBusPassenger(ride.local,dx,dz)}
 function camera(yaw,pitch){if(!ride||!worldPose)return null;const p=ride.mode==='metro'?bbsMetroPoint(ride.distance,ride.track):ride.route.at(ride.busDistance),l=ride.local,angle=yaw-p.heading,x=clamp(l.x+Math.sin(angle)*.65,-.55,.55),z=clamp(l.z+Math.cos(angle)*.65,ride.mode==='metro'?-25:-6.4,ride.mode==='metro'?12:6.4),y=ride.mode==='metro'?BBS_METRO_PLATFORM_Y+1.5:busCabinHeight(l)+1.5+Math.max(busRise(p.x,p.z),p.rise??0),a=transform(p,x,z,y),target={x:worldPose.x,y:worldPose.y+(worldPose.seated?.9:1.3),z:worldPose.z};return {position:{x:a.x,y:a.y+clamp(pitch,-.2,.2),z:a.z},target}}

 function transition(dt){
  const r=ride;r.time+=dt
  if(r.phase==='lift-up'){const f=ease(clamp(r.time/2.5,0,1));infra.lift(r.from.id,f*BBS_METRO_PLATFORM_Y);worldPose={...r.from.center,y:.16+f*BBS_METRO_PLATFORM_Y,heading:r.from.heading};if(f===1){r.phase='boarding';r.time=0;infra.lift(r.from.id,BBS_METRO_PLATFORM_Y)}}
  else if(r.phase==='boarding'){const f=ease(clamp(r.time/2,0,1));if(r.mode==='metro'){const p=poseOnMetro();worldPose={x:r.from.center.x+(p.x-r.from.center.x)*f,z:r.from.center.z+(p.z-r.from.center.z)*f,y:BBS_METRO_PLATFORM_Y,heading:p.heading}}else{const p=r.route.at(0);worldPose={...transform(p,0,4.8,.18+f*.48)}}
   if(f===1){r.phase='moving';r.time=0;r.doors=0}}
  else if(r.phase==='moving'){
   if(r.mode==='metro'){
    const a=BBS_METRO_STATIONS[r.index],b=BBS_METRO_STATIONS[r.index+r.direction],len=Math.abs(b.distance-a.distance),duration=Math.max(9,len/105),u=clamp(r.time/duration,0,1)
    r.distance=a.distance+(b.distance-a.distance)*ease(u);r.speed=Math.round(Math.min(100,len/duration*6*u*(1-u)*.9));worldPose=poseOnMetro()
    if(u===1){r.index=b.index;r.time=0;r.doors=1;r.speed=0;r.phase=b.id===r.to.id?'arrived':'stop'}
   }else{const stop=r.route.stops[r.busStop]??{id:r.to.id,distance:r.route.length},length=stop.distance-r.busStart,duration=Math.max(6,length/42),u=clamp(r.time/duration,0,1),d=r.busStart+length*ease(u);r.busDistance=d;r.speed=Math.round(Math.min(55,length/duration*6*u*(1-u)*.9));worldPose=poseOnBus()
    if(u===1){r.phase=stop.id===r.to.id?'arrived':'stop';r.stopName=stop.name;r.time=0;r.speed=0;r.doors=1}}
  }else if(r.phase==='stop'){if(r.time>=3.5){if(r.mode==='bus'){r.busStart=r.busDistance;r.busStop++}r.phase='moving';r.time=0;r.doors=0}worldPose=r.mode==='metro'?poseOnMetro():poseOnBus()}
  else if(r.phase==='arrived'){worldPose=r.mode==='metro'?poseOnMetro():poseOnBus()}
  else if(r.phase==='lift-down'){const f=ease(clamp(r.time/2.8,0,1)),p=poseOnMetro()
   if(f<.28){const t=f/.28;worldPose={x:p.x+(r.to.center.x-p.x)*t,z:p.z+(r.to.center.z-p.z)*t,y:BBS_METRO_PLATFORM_Y,heading:r.to.heading};infra.lift(r.to.id,BBS_METRO_PLATFORM_Y)}
   else {const v=(1-(f-.28)/.72)*BBS_METRO_PLATFORM_Y;infra.lift(r.to.id,v);worldPose={...r.to.center,y:v+.16,heading:r.to.heading}}
   if(f===1)finish({...r.to.center,y:.16,heading:r.to.heading},r.to)
  }else if(r.phase==='disembark'){const f=ease(clamp(r.time/1.5,0,1)),s=busById(r.to.id),p=r.route.at(r.route.length);worldPose={x:p.x+(s.point.x-p.x)*f,z:p.z+(s.point.z-p.z)*f,y:.65-.49*f,heading:r.to.heading};if(f===1)finish({...s.point,y:.16,heading:r.to.heading},r.to)}
 }
 function finish(p,s){lastArrival={...p,stationId:s.id,district:s.district};ride=null;ticket=null;worldPose=null}
 function update(dt,nextOrigin,p,input={}){
  origin=nextOrigin??origin;observer=p??observer;dt=clamp(Number(dt)||0,0,.15);elapsed+=dt
  if(ride){walkCabin(input,dt);transition(dt)}
  const active=worldPose??observer;infra.updateOrigin(origin,active);cityRoads?.update(origin,active);renderDistrict(active)
  if(train){train.root.visible=ride?.mode==='metro';if(train.root.visible)train.update({distance:ride.distance,speed:ride.speed/3.6,doors:ride.doors,doorSide:ride.track===0?1:-1,station:ride.index,phase:ride.phase})}
  bus.root.visible=ride?.mode==='bus';if(bus.root.visible){const p=ride.route.at(ride.busDistance);bus.root.position.set(p.x-origin.x,.04+Math.max(busRise(p.x,p.z),p.rise??0),p.z-origin.z);bus.root.rotation.set(-(p.grade??0),p.heading,0,'YXZ');bus.setDoors(ride.doors)}
  fleet.update(elapsed,origin,active,ride?.mode==='bus'?ride.route.at(ride.busDistance):null)
  return worldPose?{...worldPose}:null
 }
 function status(p){const n=nearest(p);if(!ride&&!ticket&&!n?.metro&&!n?.bus)return null;return {metro:n?.metro?.id??null,bus:n?.bus?.id??null,metroName:n?.metro?.name??null,busName:n?.bus?.name??null,mode:ride?.mode??ticket?.mode??lastMode,selected:selected??null,ticket:ticket?{mode:ticket.mode,from:ticket.from,to:ticket.to,scanned:ticket.scanned}:null,riding:!!ride,phase:ride?.phase??null,speed:ride?.speed??0,station:ride?ride.mode==='bus'?ride.stopName??ride.from.name:BBS_METRO_STATIONS[ride.index]?.name??ride.from.name:null,destination:ride?.to.name??(ticket?stationById(ticket.to)?.name:null),canExit:ride?.phase==='arrived'&&!ride.seat&&(ride.mode!=='bus'||ride.local.deck===0),seat:!!seatNearby(),seated:!!ride?.seat,deck:ride?.local?.deck??null,canBoard:!!ticket?.scanned&&!ride&&n?.[ticket.mode]?.id===ticket.from,canScan:!!ticket&&!ticket.scanned&&!ride&&n?.[ticket.mode]?.id===ticket.from}}
 return{root,update,status,buy:prepare,scan,board,exit,seat,camera,get riding(){return !!ride},get pose(){return worldPose},takeArrival(){const a=lastArrival;lastArrival=null;return a},walkable:(x,z,r)=>surface(x,z,r)!==null,groundHeight:(x,z)=>surface(x,z)??.16,districtAt,release(){districtScene?.release();train?.release();bus.release();fleet.release();cityRoads?.release();infra.release();root.removeFromParent()}}
}
