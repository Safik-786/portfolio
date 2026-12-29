import * as THREE from 'three'
import {createIntercityJourney,extendedRailPose} from './intercityJourney.js'
import {createRegionalRailStreamer} from './regionalRailGeometry.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {makeIntercityRailYard} from './intercityStationGeometry.js'
import {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,INTERCITY_FLOOR,trainCarAt} from './intercityTrainLayout.js'
import {intercityYardHeight,intercityYardWalkable,INTERCITY_PLATFORM_HEIGHT} from './intercityStationLayout.js'
import {REGIONAL_RAIL_LENGTH} from '../regional/regionalRailwayRoute.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function createRegionalRailRide(scene,{type='vande',keepVisible=[],local=null}={}){
 const root=new THREE.Group();root.name='Explore Odisha intercity rail journey';scene.add(root)
 const preserve=new Set([root,...keepVisible]),hidden=[]
 for(const o of scene.children)if(!preserve.has(o)&&!o.isLight){hidden.push([o,o.visible]);o.visible=false}
 const streamer=createRegionalRailStreamer(root),arrivalYard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),puriYard=makeIntercityRailYard({name:'Grand Central Railway · Puri',parked:false,terminal:true})
 root.add(puriYard.root,arrivalYard.root)
 let journey=createIntercityJourney(type),train=makeIntercityTrain(type),returnTrain=null,foot=null,exitRequested=false,origin={x:0,z:0},released=false
 if(local)journey.state.local={...local}
 root.add(train.root);const opposing=makeIntercityTrain(type==='blue'?'vande':'blue');root.add(opposing.root)
 function terminalPose(code){const distance=code==='PURI'?0:REGIONAL_RAIL_LENGTH,p=extendedRailPose(distance,1),rotation=p.heading-Math.PI/2;return {p,rotation,x:p.x+p.nx*57,z:p.z+p.nz*57}}
 function yardPose(code,yard){const p=terminalPose(code);yard.root.position.set(p.x-origin.x,0,p.z-origin.z);yard.root.rotation.y=p.rotation;yard.root.visible=Math.abs(journey.state.distance-p.p.distance)<720}
 const poseAt=(track,direction,d)=>extendedRailPose(d,track,direction)
 function positionTrain(model,track,direction,distance){
  const p=poseAt(track,direction,distance),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading),inv=q.clone().invert()
  model.root.position.set(p.x-origin.x,0,p.z-origin.z);model.root.quaternion.copy(q)
  for(let i=0;i<model.cars.length;i++){const car=model.cars[i],s=poseAt(track,direction,distance+direction*INTERCITY_CAR_OFFSETS[i]);car.position.copy(new THREE.Vector3(s.x-p.x,0,s.z-p.z).applyQuaternion(inv));car.quaternion.copy(inv.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),s.heading)))}
 }
 function render(){
  origin=streamer.update(journey.state.distance,journey.state.trip.direction)
  yardPose('PURI',puriYard);yardPose('BBS',arrivalYard)
  positionTrain(train,journey.state.trip.trackIndex,journey.state.trip.direction,journey.state.distance);train.setDoors(journey.state.doors,-1)
  const direction=-journey.state.trip.direction,oppositeDistance=direction<0?Math.max(0,REGIONAL_RAIL_LENGTH-journey.elapsed*475):Math.min(REGIONAL_RAIL_LENGTH,journey.elapsed*475);opposing.root.visible=!foot&&Math.abs(oppositeDistance-journey.state.distance)<800;if(opposing.root.visible){positionTrain(opposing,direction===1?0:2,direction,oppositeDistance);opposing.setDoors(0)}
  if(returnTrain){const code=foot?.code??journey.state.trip.to.code;positionTrain(returnTrain,code==='BBS'?2:0,code==='BBS'?-1:1,code==='BBS'?REGIONAL_RAIL_LENGTH:0);returnTrain.setDoors(1,-1)}
  root.updateMatrixWorld(true)
 }
 function getPosition(){
  if(foot){const y=intercityYardHeight(foot.x,foot.z)??.24,p=(foot.code==='BBS'?arrivalYard:puriYard).root.localToWorld(new THREE.Vector3(foot.x,y,foot.z));return {x:p.x,y:p.y,z:p.z,heading:foot.heading??0,controlHeading:terminalPose(foot.code).rotation}}
  const p=journey.position();return {...p,x:p.x-origin.x,z:p.z-origin.z}
 }
 function leaveTrain(){
  if(!journey.state.finished||!journey.canExit())return false
  const code=journey.state.station.code,terminal=code==='BBS'?arrivalYard:puriYard,p=journey.position(),out=new THREE.Vector3(p.x-origin.x,p.y,p.z-origin.z)
  // Step from the actual train doorway onto the adjacent island.
  out.x-=Math.cos(p.heading)*.95;out.z+=Math.sin(p.heading)*.95
  const q=terminal.root.worldToLocal(out);foot={code,x:q.x,z:q.z,heading:p.heading}
  if(!intercityYardWalkable(foot.x,foot.z)){foot.x=clamp(foot.x,-55,55);foot.z=journey.state.trip.direction===1?-63:-51}
  exitRequested=false
  if(code==='BBS'){returnTrain=makeIntercityTrain(type);root.add(returnTrain.root)}
  render();return true
 }
 function moveExit(dt){
  if(!exitRequested||foot)return
  if(journey.state.furniture)journey.choose()
  const p=journey.state.local,car=trainCarAt(p.z),center=INTERCITY_CAR_OFFSETS[car],door=INTERCITY_DOORS.reduce((a,b)=>Math.abs(a+center-p.z)<Math.abs(b+center-p.z)?a:b)+center
  const ds=2.5*dt
  if(Math.abs(p.x)>.15&&Math.abs(p.z-door)>.15)journey.move(-Math.sign(p.x)*Math.min(Math.abs(p.x),ds),0)
  else if(Math.abs(p.z-door)>.1)journey.move(0,Math.sign(door-p.z)*Math.min(Math.abs(door-p.z),ds))
  else journey.move(-Math.min(ds,Math.max(0,p.x+1.48)),0)
  if(journey.canExit()&&p.x<-1.38)leaveTrain()
 }
 function update(dt,{forward=0,side=0,orbit=0}={}){
  if(released)return null
  if(!foot){
   journey.update(dt)
   if(exitRequested)moveExit(dt)
   else if(!journey.state.furniture){const n=Math.max(1,Math.hypot(forward,side));journey.move((Math.sin(orbit)*forward+Math.cos(orbit)*side)*1.8*dt/n,(Math.cos(orbit)*forward-Math.sin(orbit)*side)*1.8*dt/n)}
  }else{
   const p=terminalPose(foot.code),heading=p.rotation+orbit,wx=(Math.sin(heading)*forward+Math.cos(heading)*side)*2.3*dt,wz=(Math.cos(heading)*forward-Math.sin(heading)*side)*2.3*dt
   const c=Math.cos(p.rotation),s=Math.sin(p.rotation),dx=wx*c-wz*s,dz=wx*s+wz*c
   const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.05));for(let i=0;i<n;i++){let x=foot.x+dx/n,z=foot.z+dz/n;if(intercityYardWalkable(x,z)){foot.x=x;foot.z=z}else if(intercityYardWalkable(x,foot.z))foot.x=x;else if(intercityYardWalkable(foot.x,z))foot.z=z}
   if(Math.hypot(dx,dz)>.001)foot.heading=Math.atan2(wx,wz)
  }
  render();return getPosition()
 }
 function nearReturn(){if(!foot||foot.code!=='BBS')return false;return Math.abs(foot.z+47.4)<1.3&&INTERCITY_CAR_OFFSETS.slice(0,type==='blue'?4:5).some(c=>INTERCITY_DOORS.some(d=>Math.abs(foot.x+(c+d))<1.5))}
 function boardReturn(){if(!nearReturn())return false;train.release();train=returnTrain;returnTrain=null;const door=INTERCITY_CAR_OFFSETS.slice(0,type==='blue'?4:5).flatMap(c=>INTERCITY_DOORS.map(d=>c+d)).reduce((a,b)=>Math.abs(a+foot.x)<Math.abs(b+foot.x)?a:b);journey=createIntercityJourney(type,'BBS','PURI');journey.state.local={x:-1.16,z:door};foot=null;exitRequested=false;render();return true}
 function passengerCamera(orbit,pitch){
  if(foot)return null
  const s=journey.state,car= trainCarAt(s.local.z),o=train.cars[car],z=s.local.z-INTERCITY_CAR_OFFSETS[car],sleep=s.furniture?.kind==='sleep'
  const x=s.furniture?Math.sign(s.local.x)*.15:clamp(s.local.x+Math.sin(orbit)*1.25,-1.24,1.24),cz=clamp(z+Math.cos(orbit)*1.25,-8.85,8.85)
  const pos=o.localToWorld(new THREE.Vector3(x,clamp(2.43+pitch*.35,1.68,3.15),cz))
  const target=o.localToWorld(new THREE.Vector3(s.local.x,sleep?INTERCITY_FLOOR+(s.furniture?.level??0)+.12:s.furniture?1.83:2.05,z))
  return {position:pos,target}
 }
 function status(){const s=journey.state,f=journey.nearFurniture();return {intercity:true,intercityType:type,intercityFoot:!!foot,intercityTerminal:foot?.code??null,intercityDistance:Math.round(Math.abs(s.distance-s.trip.from.distance)),intercityTotal:Math.round(s.trip.length),intercitySpeed:Math.round(s.physicalSpeed*3.6),intercityPhase:s.phase,intercityStation:s.station?.name??null,intercityNext:journey.next?.name??null,intercityDestination:s.trip.to.name,intercitySitting:s.furniture?.kind==='seat'||s.furniture?.kind==='recline',intercitySleeping:s.furniture?.kind==='sleep',intercityFurniture:!!f&&!foot,intercityCanSleep:!!f&&!foot&&type==='blue',intercityCanExit:s.finished&&!foot,intercityExitRequested:exitRequested,intercityCanReturn:nearReturn(),intercityMap:{...extendedRailPose(s.distance,s.trip.trackIndex,s.trip.direction)}}}
 render()
 return {root,get foot(){return foot},get journey(){return journey},update,getPosition,passengerCamera,status,start:()=>journey.start(),seat:()=>journey.choose('seat'),sleep:()=>journey.choose(type==='blue'?'sleep':'recline'),requestExit(){if(!journey.state.finished||foot)return false;exitRequested=true;return true},boardReturn,release(){if(released)return;released=true;train.release();opposing.release();returnTrain?.release();arrivalYard.release();puriYard.release();streamer.release();root.removeFromParent();for(const [o,v] of hidden)o.visible=v}}
}
