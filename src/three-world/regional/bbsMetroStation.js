import * as THREE from 'three'
import {stationSeatRoot} from '../stationSeatPose.js'
import {makeStation} from '../metroGeometry.js'
import {METRO_TRACK_SEPARATION,METRO_LIFT_LATERAL,METRO_LIFT_OFFSET,METRO_STREET_OFFSET,METRO_STREET_RAMP_END,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER,METRO_DOOR_OFFSET,metroStreetLandingHeight,metroStreetRampHeight,stationPoint,metroStationLocal} from '../metroLayout.js'
import {FARE_GATE_Z,FARE_GATE_CENTER,FARE_GATE_APPROACH,PLATFORM_TICKET_OFFSETS,PLATFORM_WAITING_OFFSETS,fareGateBlocks} from '../metroFareGate.js'
import {BBS_METRO_STATIONS,BBS_METRO_PLATFORM_Y} from './bbsCityTransitLayout.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=v=>{const t=clamp(v,0,1);return t*t*(3-2*t)}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const local=(x,z)=>({x,z})
export function bbsStationTemplate(s){
 return {...s,x:s.center.x-Math.cos(s.heading)*METRO_TRACK_SEPARATION/2,z:s.center.z+Math.sin(s.heading)*METRO_TRACK_SEPARATION/2,y:BBS_METRO_PLATFORM_Y,side:1}
}
export function bbsStationPoint(s,x,z,y=BBS_METRO_PLATFORM_Y){return {...stationPoint(bbsStationTemplate(s),x,z),y}}
export const bbsStationRamp=s=>bbsStationPoint(s,METRO_STREET_RAMP_END,METRO_LIFT_OFFSET,.16)
export const bbsStationLift=s=>bbsStationPoint(s,METRO_LIFT_LATERAL,METRO_LIFT_OFFSET)
export const bbsStationBoard=(s,track)=>bbsStationPoint(s,track===0?2.40:METRO_TRACK_SEPARATION-2.40,METRO_DOOR_OFFSET)
function segmentDistance(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
// A dedicated access approach connects the road catchment to the real Puri
// lift entrance. The final leg reaches the actual ramp mouth, not the rail centre.
export function bbsStationAccessPath(s){return [s.anchor,bbsStationPoint(s,14,26,.16),bbsStationRamp(s)]}
export const BBS_STATION_APPROACH_HALF=2.2
const flatHeight=()=>.16,accessCache=new WeakMap(),landingCache=new WeakMap()
function cachedLanding(s,heightAt){let byStation=landingCache.get(heightAt);if(!byStation){byStation=new Map();landingCache.set(heightAt,byStation)}if(!byStation.has(s.id))byStation.set(s.id,metroStreetLandingHeight(bbsStationTemplate(s),heightAt));return byStation.get(s.id)}
export function bbsStationAccessPieces(s,heightAt=flatHeight){
 let byStation=accessCache.get(heightAt);if(!byStation){byStation=new Map();accessCache.set(heightAt,byStation)}if(byStation.has(s.id))return byStation.get(s.id)
 const path=bbsStationAccessPath(s),out=[]
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],len=distance(a,b),n=Math.max(1,Math.ceil(len/2));for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},q={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u};out.push({p,q,yp:heightAt(p.x,p.z)+.025,yq:heightAt(q.x,q.z)+.025})}}
 byStation.set(s.id,out);return out
}
export function bbsStationStreetHeight(s,x,z,heightAt=flatHeight,r=.25){
 const t=bbsStationTemplate(s),p=metroStationLocal(t,x,z),y=cachedLanding(s,heightAt)
 if(Math.abs(p.along-METRO_LIFT_OFFSET)<=2.6&&p.lateral>=7.2&&p.lateral<=METRO_STREET_RAMP_END)return p.lateral<=10.175?y:metroStreetRampHeight(t,p.lateral,p.along,y,heightAt)
 // Match the exact interpolated centreline strip height (not a different
 // ground sample underneath a ramp), including rounded filled corners.
 let best=null
 for(const {p,q,yp,yq} of bbsStationAccessPieces(s,heightAt)){const dx=q.x-p.x,dz=q.z-p.z,t=clamp(((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-p.x-t*dx,z-p.z-t*dz);if(d<BBS_STATION_APPROACH_HALF-r&&(!best||d<best.d))best={d,y:yp+(yq-yp)*t}}
 return best?.y??null
}
export function bbsStationStreetBlocked(s,x,z,r=.25){
 const v=metroStationLocal(bbsStationTemplate(s),x,z)
 // A closed shaft is not a public ground shortcut. The moving actor handles
 // interlocked doorway entry separately after the call sequence.
 if(Math.abs(v.lateral-METRO_LIFT_LATERAL)<1.86+r&&Math.abs(v.along-METRO_LIFT_OFFSET)<2.3+r)return true
 if(v.lateral>7.3&&v.lateral<10.2&&Math.abs(Math.abs(v.along-METRO_LIFT_OFFSET)-2.45)<.15+r)return true
 if(v.lateral>=10.175&&v.lateral<=METRO_STREET_RAMP_END&&Math.abs(Math.abs(v.along-METRO_LIFT_OFFSET)-2.51)<.08+r)return true
 return false
}
// Stream exact shared kit on demand. Static architecture, sign textures and
// meshes are disposed after leaving the district; only nearby stations exist.
export function makeBbsMetroStations(parent,{heightAt=()=>.16,pierClear=()=>true}={}){
 const root=new THREE.Group();root.name='Bhubaneswar metro · shared Saffix luxury elevated stations';parent.add(root)
 const active=new Map(),states=new Map(),geo=new THREE.BoxGeometry(),mat=new THREE.MeshStandardMaterial({color:0xb4bdbf,metalness:.42,roughness:.59}),seamMat=new THREE.MeshStandardMaterial({color:0x687476,metalness:.35,roughness:.69}),dummy=new THREE.Object3D()
 const state=id=>{if(!states.has(id))states.set(id,{fraction:1,amount:0,gate:0,screen0:0,screen1:0});return states.get(id)}
 function apply(id){const o=active.get(id)?.kit;if(!o)return;const p=state(id);o.setLift(p.fraction,p.amount);o.setFareGate(p.gate);o.setScreen(p.screen0,p.screen1)}
 function ensure(id){
  if(active.has(id))return active.get(id)
  const s=BBS_METRO_STATIONS.find(v=>v.id===id);if(!s)return null
  const t=bbsStationTemplate(s),path=bbsStationAccessPath(s)
  const kit=makeStation(root,t,s.index,heightAt,{city:true,stationList:BBS_METRO_STATIONS,alignedReverse:true,pierClear:(x,z,r)=>pierClear(x,z,r)&&!path.slice(1).some((b,i)=>segmentDistance({x,z},path[i],b)<r+2.3)})
  const walkway=new THREE.Group();walkway.name=s.name+' · raised metallic public lift approach';root.add(walkway)
  // Follow the same height sampler as the walker. Short solid sloped
  // segments avoid floating flat bridges when the entrance terrain changes.
  const pieces=[],seams=[]
  function matrix(x,y,z,w,h,d,heading,pitch){dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(-pitch,heading,0,'YXZ');dummy.updateMatrix();return dummy.matrix.clone()}
  for(const [i,{p,q,yp,yq}] of bbsStationAccessPieces(s,heightAt).entries()){
   const length=distance(p,q),heading=Math.atan2(q.x-p.x,q.z-p.z),pitch=Math.atan2(yq-yp,length)
   pieces.push(matrix((p.x+q.x)/2,(yp+yq)/2-.18,(p.z+q.z)/2,BBS_STATION_APPROACH_HALF*2,.36,Math.hypot(length,yq-yp)+.05,heading,pitch))
   if(i>0)seams.push(matrix(p.x,yp+.002,p.z,4.36,.004,.026,heading,pitch))
  }
  // The radius-aware solver covers each corner; physically fill that
  // exact curved union so the visitor never steps on a nonexistent surface.
  for(const p of path){const y=heightAt(p.x,p.z)+.024,o=new THREE.Mesh(new THREE.CylinderGeometry(BBS_STATION_APPROACH_HALF,BBS_STATION_APPROACH_HALF,.36,24),mat);o.name='Solid public approach joint landing';o.position.set(p.x,y-.18,p.z);walkway.add(o)}
  for(const [list,m,name] of [[pieces,mat,'Connected solid non-slip access pavement'],[seams,seamMat,'Flush access walkway joints']])if(list.length){const mesh=new THREE.InstancedMesh(geo,m,list.length);mesh.name=name;list.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.computeBoundingSphere();walkway.add(mesh)}
  const row={kit,walkway};active.set(id,row);apply(id);return row
 }
 function update(observer){
  if(!observer)return
  const desired=new Set(BBS_METRO_STATIONS.filter(s=>distance(s.center,observer)<600).map(s=>s.id))
  // Keep the nearest station even when just outside the visual radius.
  for(const id of desired)ensure(id)
  for(const [id,row] of active)if(!desired.has(id)&&distance(BBS_METRO_STATIONS.find(s=>s.id===id).center,observer)>780){row.kit.release();row.walkway.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.geometry!==geo)o.geometry.dispose()});row.walkway.removeFromParent();active.delete(id)}
 }
 function setLift(id,fraction,amount=0){const p=state(id);if(p.fraction===fraction&&p.amount===amount)return;p.fraction=fraction;p.amount=amount;apply(id)}
 function setFareGate(id,gate){const p=state(id);if(p.gate===gate)return;p.gate=gate;apply(id)}
 function setScreen(id,track,value){const p=state(id),k=track===0?'screen0':'screen1';if(p[k]===value)return;p[k]=value;apply(id)}
 function release(){for(const row of active.values()){row.kit.release();row.walkway.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.geometry!==geo)o.geometry.dispose()});row.walkway.removeFromParent()}active.clear();root.removeFromParent();geo.dispose();mat.dispose();seamMat.dispose()}
 return {root,ensure,update,setLift,setFareGate,setScreen,groundBlocked:(x,z,r=.25)=>[...active.values()].some(row=>row.kit.groundFootprints.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+r)),liftFraction:id=>state(id).fraction,release,get activeCount(){return active.size}}
}
const floor=.16
const shaft=local(METRO_LIFT_LATERAL,METRO_LIFT_OFFSET),hall=local(3.04,20),machine=local(METRO_PLATFORM_OUTER-1.16,PLATFORM_TICKET_OFFSETS[0]),gateOutside=local(FARE_GATE_CENTER,FARE_GATE_APPROACH),gateInside=local(FARE_GATE_CENTER,FARE_GATE_Z-1.5)
const street=local(METRO_STREET_OFFSET,METRO_LIFT_OFFSET)
const outside=local(METRO_STREET_RAMP_END,METRO_LIFT_OFFSET)
const toLocal=(s,p)=>{const v=metroStationLocal(bbsStationTemplate(s),p.x,p.z);return local(v.lateral,v.along)}
export function bbsPlatformWalkable(p,{paid=false,gate=0,r=.25}={}){
 if(p.x<METRO_PLATFORM_EDGE+r||p.x>METRO_PLATFORM_OUTER-r||Math.abs(p.z)>32-r)return false
 if(Math.abs(p.x-shaft.x)<1.86+r&&Math.abs(p.z-shaft.z)<2.3+r)return false
 if(!paid&&p.z<FARE_GATE_Z+.3+r)return false
 if(fareGateBlocks(p.x,p.z,r,gate))return false
 if(p.x>METRO_PLATFORM_OUTER-1.69&&PLATFORM_WAITING_OFFSETS.some(z=>Math.abs(p.z-z)<1.5+r))return false
 if(p.x>METRO_PLATFORM_OUTER-.95&&PLATFORM_TICKET_OFFSETS.some(z=>Math.abs(p.z-z)<.44+r))return false
 return true
}
function moveLocal(p,dx,dz,valid){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));let q={...p}
 for(let i=0;i<n;i++){let a={x:q.x+dx/n,z:q.z+dz/n};if(valid(a)){q=a;continue}a={x:q.x+dx/n,z:q.z};if(valid(a))q=a;a={x:q.x,z:q.z+dz/n};if(valid(a))q=a}return q
}
function routeOnPlatform(a,b){
 // The lift shaft is a real floor opening; route via the clear inner aisle
 // when crossing its along-station band, then return to the specified point.
 if(Math.max(a.z,b.z)>17.3&&Math.min(a.z,b.z)<22.7)return [local(3.04,a.z),local(3.04,b.z),b]
 return [b]
}
// Small deterministic station actor: physical motion between known points,
// freely walkable cabin and platform, shared Puri door and gate interlocks.
export function createBbsStationVisit(s,start,infra,{heightAt=()=>floor,exitTrack=null,exitFromPlatform=false,exitPaid=false}={}){
 const t=bbsStationTemplate(s),landing=metroStreetLandingHeight(t,heightAt)
 let seated=null,p=toLocal(s,start),y=start.y??heightAt(start.x,start.z),phase='approach',time=0,queue=[],done=null,paid=exitTrack!==null||exitPaid,gate=0,heading=s.heading,fraction=infra.liftFraction?.(s.id)??1,door=0,finished=false
 const set=(f,d)=>{fraction=f;door=d;infra.setLift(s.id,f,d)},setGate=g=>{gate=g;infra.setFareGate(s.id,g)}
 const groundY=()=>{const v=bbsStationPoint(s,p.x,p.z);return bbsStationStreetHeight(s,v.x,v.z,heightAt)??heightAt(v.x,v.z)+.025}
 function run(name,points,callback){phase=name;time=0;queue=points.map(v=>({...v}));done=callback}
 function stage(name,callback){phase=name;time=0;done=callback}
 function complete(){const fn=done;done=null;fn?.()}
 function follow(dt,pace=4.5){
  let remaining=pace*dt
  while(queue.length){const q=queue[0],l=distance(p,q);if(l<1e-5){queue.shift();continue}const step=Math.min(l,remaining),dx=q.x-p.x,dz=q.z-p.z;p={x:p.x+dx*step/l,z:p.z+dz*step/l};heading=s.heading+Math.atan2(dx,dz);remaining-=step;if(step>=l-.00001)queue.shift();if(remaining<.00001)break}
  if(!queue.length)complete()
 }
 function onPlatform(){phase='platform';time=0}
 function platformEnter(){run('platform-enter',[shaft,hall],onPlatform)}
 function openTop(){stage('lift-open',platformEnter)}
 function ascend(){stage('lift-up',openTop)}
 function closeStreet(){stage('lift-close',ascend)}
 function enterLift(){set(0,1);run('lift-enter',[shaft],closeStreet)}
 let callFrom=fraction,callDuration=fraction<.001?.3:2.6
 function goUp(){callFrom=fraction;callDuration=fraction<.001?.3:2.6;stage('lift-call',null)}
 function finish(){phase='complete';finished=true}
 function streetReturn(){run('street-return',bbsStationAccessPath(s).slice(0,-1).reverse().map(v=>toLocal(s,v)),finish)}
 function streetExit(){run('street-exit',[shaft,street,outside],streetReturn)}
 function openStreet(){stage('lift-open-street',streetExit)}
 function descend(){stage('lift-down',openStreet)}
 function closeTop(){stage('lift-close-down',descend)}
 function enterTop(){set(1,1);run('platform-lift-enter',[shaft],closeTop)}
 function openTopForExit(){set(1,0);stage('lift-open-platform-exit',enterTop)}
 let returnCallFrom=fraction,returnCallDuration=2.6
 function callFromPlatform(){returnCallFrom=fraction;returnCallDuration=fraction>.999?.3:2.6;stage('lift-call-platform',openTopForExit)}
 function reachLift(){setGate(0);run('platform-exit',[local(3.04,FARE_GATE_APPROACH),hall],callFromPlatform)}
 function beginExit(){
  setGate(paid?1:0)
  const path=paid?[local(FARE_GATE_CENTER,p.z),gateInside,gateOutside]:routeOnPlatform(p,hall)
  run('platform-exit',path,paid?reachLift:callFromPlatform)
 }
 if(exitTrack!==null||exitFromPlatform){if(!exitFromPlatform)p=toLocal(s,bbsStationBoard(s,exitTrack));y=BBS_METRO_PLATFORM_Y;beginExit()}else run('approach',[...bbsStationAccessPath(s).map(v=>toLocal(s,v)),street],goUp)
 function update(dt,input={}){
  time+=dt
  if(['approach','street-return','street-exit'].includes(phase)){follow(dt,5);y=groundY();if(phase==='lift-call')y=landing}
  else if(phase==='lift-call'){set(callFrom*(1-smooth(time/callDuration)),0);if(time>=callDuration){set(0,0);stage('lift-open-street-entry',enterLift)}}
  else if(phase==='lift-open-street-entry'){set(0,smooth(time/.5));y=landing;if(time>=.5)complete()}
  else if(phase==='lift-call-platform'){set(returnCallFrom+(1-returnCallFrom)*smooth(time/returnCallDuration),0);y=BBS_METRO_PLATFORM_Y;if(time>=returnCallDuration)complete()}
  else if(phase==='lift-open-platform-exit'){set(1,smooth(time/.55));y=BBS_METRO_PLATFORM_Y;if(time>=.55)complete()}
  else if(phase==='lift-enter'){y=landing;follow(dt,2.6)}
  else if(phase==='lift-close'||phase==='lift-close-down'){set(phase==='lift-close'?0:1,1-smooth(time/.5));if(time>=.5)complete()}
  else if(phase==='lift-up'||phase==='lift-down'){
   const up=phase==='lift-up',u=smooth(time/3.2),f=up?u:1-u;set(f,0);y=landing+(BBS_METRO_PLATFORM_Y-landing)*f
   const c=Math.cos(s.heading),sn=Math.sin(s.heading),dx=(c*(input.x??0)-sn*(input.z??0))*dt*1.9,dz=(sn*(input.x??0)+c*(input.z??0))*dt*1.9
   p=moveLocal(p,dx,dz,q=>Math.abs(q.x-shaft.x)<1.28&&Math.abs(q.z-shaft.z)<1.6)
   if(time>=3.2)complete()
  }else if(phase==='lift-open'||phase==='lift-open-street'){const up=phase==='lift-open';set(up?1:0,smooth(time/.55));y=up?BBS_METRO_PLATFORM_Y:landing;if(time>=.55)complete()}
  else if(['platform-enter','to-ticket','to-gate','gate-cross','to-board','platform-exit','platform-lift-enter'].includes(phase)){y=BBS_METRO_PLATFORM_Y;follow(dt,phase==='gate-cross'?2.5:4.3)}
  else if(phase==='gate-open'){setGate(smooth(time/.75));if(time>=.75)complete()}
  else if(phase==='gate-close'){setGate(1-smooth(time/.65));if(time>=.65)complete()}
  else if(phase==='platform'&&!seated){
   const c=Math.cos(s.heading),sn=Math.sin(s.heading),dx=(c*(input.x??0)-sn*(input.z??0))*dt*2.6,dz=(sn*(input.x??0)+c*(input.z??0))*dt*2.6
   if(Math.hypot(dx,dz)>.001)heading=s.heading+Math.atan2(dx,dz)
   p=moveLocal(p,dx,dz,q=>bbsPlatformWalkable(q,{paid,gate}))
  }
 }
 function seatNearby(){
  if(phase!=='platform')return null
  if(seated)return seated
  let best=null
  for(const z of PLATFORM_WAITING_OFFSETS)for(const dz of [-.84,0,.84]){
   const q=local(METRO_PLATFORM_OUTER-2.10,z+dz),d=distance(p,q)
   if(d<.95&&(!best||d<best.distance)&&bbsPlatformWalkable(q,{paid,gate}))best={approach:q,x:METRO_PLATFORM_OUTER-1.08,z:z+dz,distance:d}
  }
  return best
 }
 function toggleSeat(){const q=seatNearby();if(!q)return false;if(seated){p={...q.approach};seated=null}else seated=q;return true}
 function stand(){if(seated)toggleSeat()}
 function buy(callback){if(phase!=='platform'||paid)return false;stand();run('to-ticket',routeOnPlatform(p,machine),()=>{phase='platform';callback?.()});return true}
 function scan(callback){if(phase!=='platform'||paid)return false;stand();run('to-gate',routeOnPlatform(p,gateOutside),()=>stage('gate-open',()=>run('gate-cross',[gateInside],()=>{paid=true;stage('gate-close',()=>{phase='platform';callback?.()})})));return true}
 const boardLocal=track=>local(track===0?2.4:METRO_TRACK_SEPARATION-2.4,METRO_DOOR_OFFSET)
 function atBoard(track){return phase==='platform'&&paid&&!seated&&distance(p,boardLocal(track))<.85}
 function guideBoard(track,callback){if(phase!=='platform'||!paid)return false;stand();run('to-board',[local(FARE_GATE_CENTER,p.z),local(FARE_GATE_CENTER,METRO_DOOR_OFFSET),boardLocal(track)],()=>{phase='platform';callback?.()});return true}
 function board(track,callback){if(!atBoard(track))return false;phase='board-ready';callback?.();return true}
 function pose(){if(seated){const q=bbsStationPoint(s,seated.x,seated.z,y);return {...stationSeatRoot({...q,floorY:y,heading:s.heading-Math.PI/2}),seated:true,physicalSeat:q}}return {...bbsStationPoint(s,p.x,p.z,y),heading}}
 function camera(yaw,pitch){if(!phase.startsWith('lift-')||phase==='lift-call'||phase==='lift-enter'||phase==='lift-call-platform'||phase==='lift-open-platform-exit')return null;const q=pose(),a=yaw-s.heading,x=clamp(p.x+Math.sin(a)*.7,shaft.x-1.28,shaft.x+1.28),z=clamp(p.z+Math.cos(a)*.7,shaft.z-1.6,shaft.z+1.6);return {position:bbsStationPoint(s,x,z,y+1.6+clamp(pitch,-.2,.2)),target:{x:q.x,y:q.y+1.35,z:q.z}}}
 return {station:s,update,buy,scan,guideBoard,atBoard,board,pose,camera,seatNearby,toggleSeat,stand,get seated(){return !!seated},get paid(){return paid},get phase(){return phase},get finished(){return finished},get ready(){return phase==='platform'},get countdown(){return phase==='lift-call'?Math.ceil(Math.max(0,callDuration-time)):phase==='lift-call-platform'?Math.ceil(Math.max(0,returnCallDuration-time)):null},get fraction(){return fraction},get door(){return door},get gate(){return gate}}
}
