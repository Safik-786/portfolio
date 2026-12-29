import * as THREE from 'three'
import {advanceTransmission,driveProfile} from '../drivetrain.js'
import {HIGHWAY_LENGTH,highwayAt} from './regionalRoute.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {PURI_HIGHWAY_GATE} from './regionalGateway.js'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function makeRegionalDriver(speed=0){
 return {distance:8,lateral:-5.7,lateralVelocity:0,speed:clamp(speed,0,12),arrived:false,returning:false}
}
// Road-constrained prototype. Smooth lane changes and acceleration retain
// the chosen car's drivetrain; the centreline is real OSM, the road shell
// is authored. Two northbound lanes are traversable without crossing median.
export function stepRegionalDriver(state,input,dt,profile=driveProfile(0)){
 dt=clamp(dt,0,.1)
 const throttle=clamp(input.throttle??0,0,1),brake=clamp(input.brake??0,0,1),steer=clamp(input.steer??0,-1,1)
 const speed=state.speed
 if(brake>0)state.speed=Math.max(0,speed-brake*7*dt)
 else state.speed=clamp(speed+(throttle*profile.accel*(1-speed/profile.maxSpeed)-.45-speed*.018)*dt,0,profile.maxSpeed)
 const target=steer*Math.min(2.7,state.speed*.21)
 state.lateralVelocity+=(target-state.lateralVelocity)*(1-Math.exp(-dt*5.5))
 const next=clamp(state.lateral+state.lateralVelocity*dt,-7.15,-2.55)
 if(next===-7.15||next===-2.55)state.lateralVelocity=0
 state.lateral=next
 state.distance=Math.min(HIGHWAY_LENGTH,state.distance+(speed+state.speed)*.5*dt)
 if(state.distance>=HIGHWAY_LENGTH-.01){state.arrived=true;state.speed=0;state.lateralVelocity=0}
 return state
}
export function regionalDriverPose(state){
 const p=highwayAt(state.distance,state.lateral)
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
 let lastDistance=-Infinity,released=false
 function updatePose(){
  if(Math.abs(driver.distance-lastDistance)>16||lastDistance===-Infinity){streamer.update(driver.distance);lastDistance=driver.distance}
  const p=regionalDriverPose(driver),origin=streamer.origin
  vehicle.x=p.x-origin.x;vehicle.z=p.z-origin.z;vehicle.heading=p.heading;vehicle.speed=driver.speed
  vehicle.rig.position.set(vehicle.x,.045,vehicle.z);vehicle.rig.rotation.y=p.heading
  vehicle.body.rotation.set(0,0,vehicle.steer*Math.min(.025,Math.abs(vehicle.speed)*.0015))
  vehicle.steering.rotation.z=-vehicle.steer*.4
  for(const w of vehicle.wheels){w.spin.rotation.x=vehicle.wheelSpin*.36/vehicle.wheelRadius;if(w.front)w.pivot.rotation.y=-vehicle.steer*.26}
  for(const lamp of vehicle.lamps){lamp.material.emissive.setHex(vehicle.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=vehicle.braking?1.8:.3}
  for(const flame of vehicle.flames)flame.visible=false
  vehicle.rig.updateMatrixWorld(true)
 }
 updatePose()
 return {root,driver,update(input,dt){
  if(released)throw Error('regional drive released')
  const old=driver.distance;stepRegionalDriver(driver,input,dt,profile)
  vehicle.steer=clamp(input.steer??0,-1,1);vehicle.braking=(input.brake??0)>.05;vehicle.speed=driver.speed
  vehicle.wheelSpin=(vehicle.wheelSpin??0)+(driver.distance-old)/.36
  advanceTransmission(vehicle,clamp(input.throttle??0,0,1),dt);updatePose()
  return driver
 },release(){
  if(released)return;released=true
  parent.add(vehicle.rig);vehicle.x=PURI_HIGHWAY_GATE.returnX;vehicle.z=PURI_HIGHWAY_GATE.returnZ;vehicle.heading=PURI_HIGHWAY_GATE.returnHeading;vehicle.speed=0;vehicle.steer=0;vehicle.braking=false
  streamer.release();root.removeFromParent();for(const [o,wasVisible] of hidden)o.visible=wasVisible
 }}
}
