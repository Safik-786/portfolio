import * as THREE from 'three'
import {makeTrain,METRO_TRAIN_FLOOR} from '../metroGeometry.js'
import {PASSENGER_CAR_OFFSETS,passengerCarAt,movePassenger,passengerSeatLocations,PASSENGER_ENTRY_X,recoverPassengerPosition} from '../metroPassengerSpace.js'
import {RASULGARH_MALL as M,RASULGARH_SQUARE as S} from './rasulgarhRoute.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const METRO_RAIL_Y=10.33,METRO_PLATFORM_Y=11.28
const start=M.center,end={x:S.approach.x-55,z:S.approach.z-8}
const points=[start,{x:start.x,z:start.z-82}]
for(let i=1;i<=100;i++){const t=i/100,u=1-t,a=points[1],b={x:a.x,z:a.z-110},c={x:end.x,z:end.z+105};points.push({x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*end.x,z:u*u*u*a.z+3*u*u*t*b.z+3*u*t*t*c.z+t*t*t*end.z})}
const chain=[0];for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z))
export const RASULGARH_METRO_LENGTH=chain.at(-1)
function raw(d){if(d<0)return{x:start.x,z:start.z-d};if(d>RASULGARH_METRO_LENGTH)return{x:end.x,z:end.z-(d-RASULGARH_METRO_LENGTH)}
 let lo=0,hi=chain.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(chain[mid]<=d)lo=mid;else hi=mid}const a=points[lo],b=points[hi],t=(d-chain[lo])/(chain[hi]-chain[lo]||1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
export function shuttlePoint(d,track=0){const p=raw(d),a=raw(d-1),b=raw(d+1),heading=Math.atan2(b.x-a.x,b.z-a.z),offset=track===0?-5.05:track===1?5.05:0;return {x:p.x+Math.cos(heading)*offset,z:p.z-Math.sin(heading)*offset,y:METRO_RAIL_Y,heading,pitch:0}}
export const SQUARE_METRO_LIFT={x:end.x,z:end.z-27}
export const SQUARE_METRO_WALK=[S.approach,{x:SQUARE_METRO_LIFT.x+7,z:SQUARE_METRO_LIFT.z},SQUARE_METRO_LIFT]
export const SQUARE_METRO_PLATFORM=end
const DWELL=10,TRAVEL=30,CYCLE=2*(DWELL+TRAVEL)
export function shuttleSnapshot(elapsed){return [0,1].map(track=>{
 const t=((elapsed+track*(DWELL+TRAVEL))%CYCLE+CYCLE)%CYCLE
 const half=t<DWELL+TRAVEL?0:1,local=t-half*(DWELL+TRAVEL),station=local<DWELL?half:-1,direction=half===0?1:-1
 if(station>=0)return {track,station,distance:station*RASULGARH_METRO_LENGTH,speed:0,doors:clamp(Math.min(local,DWELL-local),0,1),phase:local<1?'opening':local>DWELL-1?'closing':'dwelling',doorSide:track===0?1:-1}
 const u=clamp((local-DWELL)/TRAVEL,0,1),f=u*u*(3-2*u),speed=RASULGARH_METRO_LENGTH*6*u*(1-u)/TRAVEL
 return {track,station:-1,distance:(half===0?f:1-f)*RASULGARH_METRO_LENGTH,speed,doors:0,phase:'moving',doorSide:track===0?1:-1,direction}
})}
function toLocal(p,x,z){const dx=x-p.x,dz=z-p.z;return {x:dx*Math.cos(p.heading)-dz*Math.sin(p.heading),z:dx*Math.sin(p.heading)+dz*Math.cos(p.heading)}}
const seats=passengerSeatLocations();let shuttleSessionCounter=0
export function createRasulgarhShuttle(){
 const sessionId=++shuttleSessionCounter;let elapsed=2,ticket=false,purchased=false,ride=null,lastStation=null,stopCount=0
 const snapshot=()=>shuttleSnapshot(elapsed)
 const live=()=>ride?snapshot()[ride.track]:null
 function boardingDoor(station,x,z){
  if(!ticket||ride)return null
  for(const train of snapshot()){
   if(train.station!==station||train.doors<.99)continue
   for(const offset of PASSENGER_CAR_OFFSETS){
    const p=shuttlePoint(train.distance+offset,train.track),l=toLocal(p,x,z)
    if(Math.abs(l.x-train.doorSide*1.8)<.80&&Math.abs(l.z)<.85)return {track:train.track,offset,doorSide:train.doorSide}
   }
  }return null
 }
 function board(station,x,z){const d=boardingDoor(station,x,z);if(!d)return false;ride={track:d.track,local:{x:d.doorSide*PASSENGER_ENTRY_X,z:d.offset},seat:null,from:station};lastStation=station;return true}
 function walk(dx,dz,dt){
  if(!ride||ride.seat)return
  const t=live(),p=shuttlePoint(t.distance,t.track),l=toLocal(p,p.x+dx,p.z+dz),len=Math.max(1,Math.hypot(dx,dz))
  ride.local=movePassenger(ride.local,l.x*2.0*dt/len,l.z*2.0*dt/len,{doorOpen:t.station>=0&&t.doors>=.99,doorSide:t.doorSide})
 }
 function nearbySeat(){if(!ride)return null;if(ride.seat)return seats.find(s=>s.id===ride.seat);let best=null,distance=.80;for(const s of seats){const d=Math.hypot(s.approach.x-ride.local.x,s.approach.z-ride.local.z);if(d<distance){best=s;distance=d}}return best}
 function toggleSeat(){const s=nearbySeat();if(!s)return false;if(ride.seat){ride.local={...s.approach};ride.seat=null}else{ride.local={x:s.x,z:s.z};ride.seat=s.id}return true}
 function canExit(){const t=live();return !!(t&&!ride.seat&&t.station>=0&&t.doors>=.99&&Math.abs(ride.local.x-t.doorSide*1.2)<.45&&PASSENGER_CAR_OFFSETS.some(o=>Math.abs(o-ride.local.z)<.75))}
 function exit(){if(!canExit())return null;const t=live();const o=PASSENGER_CAR_OFFSETS.reduce((a,b)=>Math.abs(a-ride.local.z)<Math.abs(b-ride.local.z)?a:b);const q=shuttlePoint(t.distance+o,t.track),x=q.x+Math.cos(q.heading)*t.doorSide*2.1,z=q.z-Math.sin(q.heading)*t.doorSide*2.1;ride=null;return {station:t.station,x,z,heading:q.heading}}
 function position(){const t=live();if(!t)return null;const c=passengerCarAt(ride.local.z),o=PASSENGER_CAR_OFFSETS[c],p=shuttlePoint(t.distance+o,t.track),a=ride.local.z-o,s=ride.seat?seats.find(s=>s.id===ride.seat):null;return {x:p.x+Math.cos(p.heading)*ride.local.x+Math.sin(p.heading)*a,z:p.z-Math.sin(p.heading)*ride.local.x+Math.cos(p.heading)*a,y:p.y+METRO_TRAIN_FLOOR+(s?.level??0),heading:p.heading+(s?.heading??0),seated:!!s}}
 function camera(yaw,pitch){
  const t=live();if(!ride||!t)return null;const c=passengerCarAt(ride.local.z),o=PASSENGER_CAR_OFFSETS[c],p=shuttlePoint(t.distance+o,t.track),angle=yaw-p.heading
  const x=clamp(ride.local.x+Math.sin(angle)*1.45,-1.05,1.05),z=clamp(ride.local.z-o+Math.cos(angle)*1.45,-7.1,7.1),target=position()
  return {position:{x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,y:p.y+clamp(2.6+pitch*.25,2.15,3.02),z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z},target:{x:target.x,y:target.y+(ride.seat?.65:1.3),z:target.z}}
 }
 function status(station,x,z){
  const t=live(),all=snapshot();let eta=43,nextTrack=null
  if(station!=null){const target=station*(DWELL+TRAVEL)+1;for(const k of [0,1]){const state=all[k],phase=((elapsed+k*(DWELL+TRAVEL))%CYCLE+CYCLE)%CYCLE,w=state.station===station&&state.doors>=.99?0:Math.ceil((target-phase+CYCLE)%CYCLE);if(w<eta){eta=w;nextTrack=k}}}
  return {ticket,purchased,riding:!!ride,board:!!boardingDoor(station,x,z),exit:canExit(),seat:!!nearbySeat(),seated:!!ride?.seat,track:t?.track??nextTrack,eta,station:t?.station??station,speed:t?Math.round(t.speed*3.6):0,physicalSpeed:t?.speed??0,doors:t?.doors??0,phase:t?.phase??'moving',stationStops:stopCount,announcedStation:lastStation,announcementId:stopCount>0?'rasulgarh-shuttle:'+sessionId+':'+stopCount:null}
 }
 return {update(dt){elapsed+=Math.max(0,Math.min(.15,dt));const t=live();if(ride&&!ride.seat&&t&&t.doors<.99)ride.local=recoverPassengerPosition(ride.local,{doorOpen:false});if(t?.station>=0&&lastStation!==t.station){lastStation=t.station;stopCount++}return snapshot()},snapshot,buyTicket(){purchased=true},scanTicket(){if(!purchased)return false;ticket=true;return true},reset(){ticket=false;purchased=false;ride=null},board,walk,toggleSeat,exit,position,camera,status,get ride(){return ride},get ticket(){return ticket}}
}

// Fictional city shuttle: two separate steel decks, walkable center island
// and a ground-to-level-2 square lift. Actual road mapping remains separate.
export function buildRasulgarhShuttle(parent,origin,mall){
 const root=new THREE.Group();root.name='Fictional Esplanade–Rasulgarh twin-track metro';parent.add(root)
 const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,22),mat=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness:.65,metalness})
 const stone=mat(0xabadab),steel=mat(0xaeb9bd,.65),dark=mat(0x3c4144),wood=mat(0x776451),tile=mat(0xe5d8bb),bronze=mat(0xa78767,.55),glass=new THREE.MeshStandardMaterial({color:0xa4c4cd,transparent:true,opacity:.32,roughness:.2}),mats=[stone,steel,dark,wood,tile,bronze,glass]
 const box=(m,x,y,z,w,h,d,heading=0,name='Shuttle geometry')=>{const o=new THREE.Mesh(cube,m);o.position.set(x-origin.x,y,z-origin.z);o.scale.set(w,h,d);o.rotation.y=heading;o.name=name;root.add(o);return o}
 const beam=(m,a,b,y,width,h,name)=>{const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len>.01)box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,len+.04,h,width,Math.atan2(-dz,dx),name)}
 const pillar=(x,z,y,r)=>{const o=new THREE.Mesh(round,stone);o.position.set(x-origin.x,y/2,z-origin.z);o.scale.set(r,y,r);o.name='Thick rounded ground-connected metro pier';root.add(o)}
 const limit=RASULGARH_METRO_LENGTH+39
 for(let d=78;d<limit;d+=4){const b=Math.min(limit,d+4)
  for(const track of [0,1]){
   const a=shuttlePoint(d,track),bb=shuttlePoint(b,track);beam(stone,a,bb,METRO_RAIL_Y-.39,3.64,.54,'Supported metro deck')
   for(const off of [-.78,.78]){const p={x:a.x+Math.cos(a.heading)*off,z:a.z-Math.sin(a.heading)*off},q={x:bb.x+Math.cos(bb.heading)*off,z:bb.z-Math.sin(bb.heading)*off};beam(steel,p,q,METRO_RAIL_Y-.015,.08,.11,'Continuous running rails')}
   for(let t=d;t<b;t+=.82){const p=shuttlePoint(t,track);box(wood,p.x,METRO_RAIL_Y-.11,p.z,2.2,.13,.24,p.heading,'Track sleeper')}
  }
 }
 for(let d=95;d<limit;d+=36){const p=shuttlePoint(d,2);pillar(p.x,p.z,METRO_RAIL_Y-.8,.9);box(stone,p.x,METRO_RAIL_Y-.59,p.z,12.2,1.0,2.6,p.heading,'Wide supported twin-deck crosshead')}
 // Independent island platform aligned with both train vestibule arrays.
 const base=end,y=METRO_PLATFORM_Y-.08
 for(const [a,b] of [[-35,25],[29,35]])box(tile,base.x,y-.10,base.z-(a+b)/2,7,.36,b-a,0,'Square island platform with elevator opening')
 for(const s of [-1,1])box(tile,base.x+s*2.75,y-.10,base.z-27,1.5,.36,4,0,'Elevator shaft rim')
 for(const side of [-1,1]){
  for(const [a,b] of [[-35,-23.1],[-20.9,-7.1],[-4.9,8.9],[11.1,35]]){box(glass,base.x+side*3.45,y+.65,base.z-(a+b)/2,.07,1.22,b-a,0,'Fixed square platform safety screen');box(steel,base.x+side*3.45,y+1.28,base.z-(a+b)/2,.11,.07,b-a,0,'Connected screen trim')}
  for(let d=-32;d<=32;d+=8) {const x=base.x+side*2.85,z=base.z-d;box(steel,x,y+1.85,z,.18,3.7,.18,0,'Anchored steel station column')}
 }
 box(tile,base.x,y+3.85,base.z,7.4,.30,71,0,'Grounded square station canopy')
 for(const d of [-26,-12,2,15,28])box(steel,base.x,y+3.56,base.z-d,7.2,.18,.16,0,'Canopy crossbeam')
 const screens=[]
 for(const side of [-1,1])for(const d of PASSENGER_CAR_OFFSETS)for(const k of [-1,1]){const o=box(glass,base.x+side*3.45,y+.67,base.z-d-k*.54,.08,1.23,1.08,0,'Sliding platform safety door');screens.push({o,side,d,k})}
 const panels=[-1,1].map(side=>({side,o:box(glass,base.x+side*.65,y+.55,base.z-18,1.3,.86,.10,0,'Square fare gate panel')}))
 for(const side of [-1,1]){box(steel,base.x+side*1.5,y+.48,base.z-18,.73,.96,.35,0,'Ticket scanner pedestal');box(dark,base.x+side*2.3,y+.92,base.z-22,.70,1.84,.65,0,'Ticket vending machine')}
 // Square lift, permanently supported shaft and moving enclosed cabin.
 const lift=new THREE.Group();lift.name='Square moving bronze-framed lift';lift.position.set(SQUARE_METRO_LIFT.x-origin.x,0,SQUARE_METRO_LIFT.z-origin.z);root.add(lift)
 for(let x of [-2.0,2.0])for(let z of [-2.0,2.0])box(bronze,SQUARE_METRO_LIFT.x+x,7.05,SQUARE_METRO_LIFT.z+z,.13,14.1,.13,0,'Ground-connected square lift shaft posts')
 const cbox=(m,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;lift.add(o);return o}
 cbox(tile,0,.01,0,3.8,.14,3.8,'Square lift cabin floor');cbox(tile,0,3.1,0,3.8,.14,3.8,'Square lift cabin ceiling')
 cbox(glass,0,1.5,-1.88,3.76,2.9,.08,'Square lift rear glass');for(const side of [-1,1])cbox(glass,side*1.88,1.5,0,.08,2.9,3.76,'Square lift side glass')
 const liftDoors=[-1,1].map(side=>({side,o:cbox(glass,side*.92,1.5,1.88,1.84,2.9,.08,'Square lift sliding double doors')}))
 for(let i=1;i<SQUARE_METRO_WALK.length;i++)beam(tile,SQUARE_METRO_WALK[i-1],SQUARE_METRO_WALK[i],.02,6.0,.12,'Square lift pedestrian approach')
 function setLiftPose(h=0,open=1){lift.position.y=h;for(const d of liftDoors)d.o.position.x=d.side*(.92+1.85*open)}
 const trains=[0,1].map(track=>makeTrain(root,d=>{const p=shuttlePoint(d,track);return {...p,x:p.x-origin.x,z:p.z-origin.z}}))
 function update(snapshot,ticket){mall.setMetroDoors(snapshot,ticket);for(let i=0;i<trains.length;i++)trains[i].update(snapshot[i])
  for(const p of screens){const t=snapshot.find(t=>t.station===1&&t.track===(p.side===1?0:1));p.o.position.z=base.z-origin.z-p.d-p.k*(.54+1.08*(t?.doors??0))}
  for(const p of panels)p.o.position.x=base.x-origin.x+p.side*(.65+(ticket?1.3:0))
 }
 // Batch thousands of static rail/sleeper pieces into small spatial
 // groups; moving safety panels and train carriages remain independent.
 const dynamic=new Set([...screens.map(p=>p.o),...panels.map(p=>p.o)]),batches=new Map()
 for(const o of root.children.slice()){if(!o.isMesh||dynamic.has(o))continue;const k=o.geometry.id+':'+o.material.id+':'+Math.floor(o.position.x/128)+':'+Math.floor(o.position.z/128);let a=batches.get(k);if(!a)batches.set(k,a=[]);o.updateMatrix();a.push(o)}
 for(const a of batches.values()){const inst=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);inst.name='Spatially batched shuttle structure';a.forEach((o,i)=>{inst.setMatrixAt(i,o.matrix);o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();root.add(inst)}
 setLiftPose(0,1);update(shuttleSnapshot(2),false)
 return {root,trains,setLiftPose,update,release(){trains.forEach(t=>t.release());root.removeFromParent();cube.dispose();round.dispose();mats.forEach(m=>m.dispose())}}
}
