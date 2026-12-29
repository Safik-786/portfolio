import * as THREE from 'three'
import {advanceTransmission,driveProfile} from '../drivetrain.js'
import {HIGHWAY_LENGTH,highwayAt} from './regionalRoute.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {REGIONAL_DESTINATIONS,regionalDestination,upcomingDestination} from './regionalDestinations.js'
import {PURI_HIGHWAY_GATE} from './regionalGateway.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function makeRegionalDriver(speed=0){
 return {distance:8,lateral:-5.7,lateralVelocity:0,speed:clamp(speed,0,12),arrived:false,returning:false,route:"highway",branchDistance:0,stopIndex:0,exitRequested:false,exitId:null,atParking:false}
}
// Road-constrained prototype. Smooth lane changes and acceleration retain
// the chosen car's drivetrain; the centreline is real OSM, the road shell
// is authored. Two northbound lanes are traversable without crossing median.
export function stepRegionalDriver(state,input,dt,profile=driveProfile(0)){
 dt=clamp(dt,0,.1)
 const throttle=clamp(input.throttle??0,0,1),brake=clamp(input.brake??0,0,1),steer=clamp(input.steer??0,-1,1)
 const speed=state.speed
 const branch=regionalDestination(state.route),requested=state.exitRequested?(regionalDestination(state.exitId)??upcomingDestination(state.distance)??REGIONAL_DESTINATIONS[0]):null
 if(branch){
  const stop=branch.stops?.[state.stopIndex??0],targetDistance=stop?.distance??branch.length
  const directedReturn=state.returning&&branch.returnAt, endpoint=directedReturn?branch.returnLength:targetDistance
  const max=13.5,remaining=Math.max(0,state.returning&&!directedReturn?state.branchDistance:endpoint-state.branchDistance)
  const desired=Math.min(max,Math.sqrt(2*5.5*Math.max(0,remaining-.14)))
  if(brake>0)state.speed=Math.max(0,state.speed-brake*7*dt)
  else if(state.speed>desired)state.speed=Math.max(desired,state.speed-7*dt)
  else state.speed=clamp(state.speed+(throttle*profile.accel*(1-state.speed/profile.maxSpeed)-.5)*dt,0,desired)
  state.lateralVelocity+=(steer*Math.min(1.6,state.speed*.15)-state.lateralVelocity)*(1-Math.exp(-dt*5.5))
  state.lateral=clamp(state.lateral+state.lateralVelocity*dt,-1.35,1.35)
  const travel=Math.min(remaining,(speed+state.speed)*.5*dt)
  state.branchDistance+=state.returning&&!directedReturn?-travel:travel
  if(remaining-travel<.35&&state.speed<1){state.speed=0;state.lateralVelocity=0;state.branchDistance=state.returning&&!directedReturn?0:endpoint;state.atParking=!state.returning;state.atMerge=state.returning}
  return state
 }
 if(brake>0)state.speed=Math.max(0,speed-brake*7*dt)
 else state.speed=clamp(speed+(throttle*profile.accel*(1-speed/profile.maxSpeed)-.45-speed*.018)*dt,0,profile.maxSpeed)
 if(requested){
  const remaining=requested.exit-state.distance
  if(remaining<=0){state.route=requested.id;state.distance=requested.exit;state.branchDistance=0;state.stopIndex=0;state.lateral=0;state.speed=Math.min(state.speed,10);state.lateralVelocity=0;state.exitRequested=false;return state}
  const limit=Math.sqrt(10**2+2*5.5*remaining)
  if(state.speed>limit)state.speed=Math.max(limit,state.speed-7*dt)
 }
 const target=state.exitRequested?clamp(((requested?.entryLateral??-5.7)-state.lateral)*2,-2.5,2.5):steer*Math.min(2.7,state.speed*.21)
 state.lateralVelocity+=(target-state.lateralVelocity)*(1-Math.exp(-dt*5.5))
 const next=clamp(state.lateral+state.lateralVelocity*dt,-7.15,-2.55)
 if(next===-7.15||next===-2.55)state.lateralVelocity=0
 state.lateral=next
 state.distance=Math.min(requested?requested.exit:HIGHWAY_LENGTH,state.distance+(speed+state.speed)*.5*dt)
 if(requested&&state.distance>=requested.exit-.01){state.route=requested.id;state.branchDistance=0;state.stopIndex=0;state.lateral=0;state.speed=Math.min(state.speed,10);state.lateralVelocity=0;state.exitRequested=false}
 if(state.distance>=HIGHWAY_LENGTH-.01){state.arrived=true;state.speed=0;state.lateralVelocity=0}
 return state
}
export function regionalDriverPose(state){
 const branch=regionalDestination(state.route),p=branch?(state.returning&&branch.returnAt?branch.returnAt:branch.at)(state.branchDistance,state.lateral):highwayAt(state.distance,state.lateral)
 if(branch&&state.returning&&!branch.returnAt)p.heading+=Math.PI
 // Lateral rate rotates the car a small, bounded amount during lane changes.
 return {...p,heading:p.heading-Math.atan2(state.lateralVelocity,Math.max(4,state.speed))}
}
export function createRegionalDrive(scene,vehicle,{keepVisible=[]}={}){
 const root=new THREE.Group();root.name='Explore Odisha regional highway';scene.add(root)
 const preserved=new Set([root,...keepVisible]),hidden=[]
 for(const obj of scene.children)if(!preserved.has(obj)&&!obj.isLight){hidden.push([obj,obj.visible]);obj.visible=false}
 const parent=vehicle.rig.parent,driver=makeRegionalDriver(vehicle.speed)
 root.add(vehicle.rig);vehicle.rig.visible=true
 const streamer=createHighwayStreamer(root),profile=driveProfile(vehicle.index)
 let lastDistance=-Infinity,released=false,site=null,siteId=null,onFoot=false,visitor=null
 function updatePose(){
  if(Math.abs(driver.distance-lastDistance)>16||lastDistance===-Infinity){streamer.update(driver.distance);lastDistance=driver.distance}
  const p=regionalDriverPose(driver),origin=streamer.origin
  const nearby=regionalDestination(driver.route)??REGIONAL_DESTINATIONS.find(d=>Math.abs(driver.distance-d.exit)<700)
  if(site&&siteId!==nearby?.id){site.release();site=null;siteId=null}
  if(nearby&&!site){site=nearby.makeScene(root);siteId=nearby.id}
  site?.setOrigin(origin)
  vehicle.x=p.x-origin.x;vehicle.z=p.z-origin.z;vehicle.heading=p.heading;vehicle.speed=driver.speed
  vehicle.rig.position.set(vehicle.x,p.y??.045,vehicle.z);vehicle.rig.rotation.set(-(p.grade??0)*(driver.returning?-1:1),p.heading,0,'YXZ')
  vehicle.body.rotation.set(0,0,vehicle.steer*Math.min(.025,Math.abs(vehicle.speed)*.0015))
  vehicle.steering.rotation.z=-vehicle.steer*.4
  for(const w of vehicle.wheels){w.spin.rotation.x=vehicle.wheelSpin*.36/vehicle.wheelRadius;if(w.front)w.pivot.rotation.y=-vehicle.steer*.26}
  for(const lamp of vehicle.lamps){lamp.material.emissive.setHex(vehicle.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=vehicle.braking?1.8:.3}
  for(const flame of vehicle.flames)flame.visible=false
  vehicle.rig.updateMatrixWorld(true)
 }
 updatePose()
 const mapPosition=()=>onFoot?{...visitor}:regionalDriverPose(driver)
 function beginExit(id=null){const d=upcomingDestination(driver.distance);if(driver.route!=='highway'||!d||id&&id!==d.id)return false;driver.exitRequested=true;driver.exitId=d.id;return true}
 function currentStop(){const branch=regionalDestination(driver.route);return branch?.stops?.[driver.stopIndex??0]??branch}
 function enterFoot(){if(!driver.atParking||driver.speed>.01||onFoot)return false
  const pose=regionalDriverPose(driver)
  const choices=[{x:pose.x-2.7,z:pose.z},{x:pose.x+2.7,z:pose.z},{x:pose.x,z:pose.z+3},{x:pose.x,z:pose.z-3}]
  const branch=currentStop();if(!branch)return false;const q=choices.find(p=>branch.walkable(p.x,p.z,.32)&&Math.abs((branch.walkHeight?.(p.x,p.z)??.08)-(pose.y??.045))<.25);if(!q)return false
  visitor={...q,heading:-Math.PI/2};onFoot=true;return true
 }
 function walk(input,dt){if(!onFoot)return null
  const branch=currentStop()
  const speed=input.boost?6.2:3.1,dx=input.x??0,dz=input.z??0,l=Math.hypot(dx,dz)||1,scale=Math.min(1,l)*speed
  for(let i=0,n=Math.max(1,Math.ceil(scale*dt/.13));i<n;i++){const x=visitor.x+dx/l*scale*dt/n,z=visitor.z+dz/l*scale*dt/n;if(branch.walkable(x,z,.28)&&Math.abs((branch.walkHeight?.(x,z)??.08)-(branch.walkHeight?.(visitor.x,visitor.z)??.08))<=.25&&Math.hypot(x-mapCar().x,z-mapCar().z)>2.25){visitor.x=x;visitor.z=z;if(Math.hypot(dx,dz)>.01)visitor.heading=Math.atan2(dx,dz);}}
  return {x:visitor.x-streamer.origin.x,y:branch.walkHeight?.(visitor.x,visitor.z)??.08,z:visitor.z-streamer.origin.z,heading:visitor.heading,attire:branch.inside(visitor.x,visitor.z)}
 }
 const mapCar=()=>regionalDriverPose(driver)
 function board(){if(!onFoot||Math.hypot(visitor.x-mapCar().x,visitor.z-mapCar().z)>4.5)return false;onFoot=false;visitor=null;return true}
 function continueDistrict(){const b=regionalDestination(driver.route);if(onFoot||!driver.atParking||driver.returning||!b?.stops||driver.stopIndex>=b.stops.length-1)return false;driver.stopIndex++;driver.atParking=false;driver.speed=0;return true}
 function canReturn(){const b=regionalDestination(driver.route);return driver.atParking&&(!b?.returnAt||driver.stopIndex===b.stops.length-1)}
 function returnToHighway(){if(onFoot||!canReturn())return false;const b=regionalDestination(driver.route);driver.atParking=false;driver.returning=true;driver.speed=0;if(b.returnAt){driver.branchDistance=0;driver.lateral=0}return true}
 function continueHighway(){if(onFoot||!driver.atMerge)return false;const branch=regionalDestination(driver.route);if(!branch)return false;driver.atMerge=false;driver.returning=false;driver.route='highway';driver.distance=(branch.merge??branch.exit)+1;driver.lateral=-5.7;driver.speed=0;updatePose();return true}
 return {root,driver,get onFoot(){return onFoot},get canBoard(){return onFoot&&Math.hypot(visitor.x-mapCar().x,visitor.z-mapCar().z)<4.5},get canExit(){return driver.atParking&&!onFoot},get canTakeExit(){return driver.route==='highway'&&!!upcomingDestination(driver.distance)},get upcoming(){return driver.route==='highway'?upcomingDestination(driver.distance):null},get destination(){return currentStop()??null},get canReturn(){return !onFoot&&canReturn()},get nextStop(){const b=regionalDestination(driver.route);return !driver.returning?b?.stops?.[(driver.stopIndex??0)+1]??null:null},mapPosition,beginExit,enterFoot,walk,board,continueDistrict,returnToHighway,continueHighway,update(input,dt){
  if(released)throw Error('regional drive released')
  const old=regionalDriverPose(driver);stepRegionalDriver(driver,input,dt,profile)
  vehicle.steer=clamp(input.steer??0,-1,1);vehicle.braking=(input.brake??0)>.05;vehicle.speed=driver.speed
  vehicle.wheelSpin=(vehicle.wheelSpin??0)+Math.hypot(regionalDriverPose(driver).x-old.x,regionalDriverPose(driver).z-old.z)/.36
  advanceTransmission(vehicle,clamp(input.throttle??0,0,1),dt);updatePose()
  return driver
 },release(){
  if(released)return;released=true
  parent.add(vehicle.rig);vehicle.x=PURI_HIGHWAY_GATE.returnX;vehicle.z=PURI_HIGHWAY_GATE.returnZ;vehicle.heading=PURI_HIGHWAY_GATE.returnHeading;vehicle.speed=0;vehicle.steer=0;vehicle.braking=false
  site?.release();streamer.release();root.removeFromParent();for(const [o,wasVisible] of hidden)o.visible=wasVisible
 }}
}
