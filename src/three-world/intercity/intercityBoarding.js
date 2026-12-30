// Shared physical doorway detection for the parked Puri train, return
// service at Bhubaneswar, and the private engine. Coordinates are in a
// station yard's frame (x along rail, z toward concourse), not screen space.
import {Vector3} from 'three'
import * as train from './intercityTrainLayout.js'
import {INTERCITY_BRIDGE,INTERCITY_PLATFORMS,INTERCITY_PLATFORM_HEIGHT,INTERCITY_TRACKS,platformAt} from './intercityStationLayout.js'
const {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,INTERCITY_BODY_HALF,INTERCITY_PLATFORM_EDGE,passengerCoachCount}=train
const CAB_CAR=train.PRIVATE_CAB_CAR??4,CAB_Z=train.PRIVATE_CAB_DOOR_Z??7.9,CAB_HALF=train.PRIVATE_CAB_DOOR_HALF??.54
export const BOARDING_APPROACH_OFFSET=3.30
export const BOARDING_INSIDE_OFFSET=1.18
export const DOOR_OPEN_TIME=.72
const near=(p,q,r)=>Math.hypot(p.x-q.x,p.z-q.z)<r
export const privateCabTrainZ=INTERCITY_CAR_OFFSETS[CAB_CAR]+CAB_Z
export function trainDoorPositions(type){return type==='private'?[privateCabTrainZ]:INTERCITY_CAR_OFFSETS.slice(0,passengerCoachCount(type)).flatMap(c=>INTERCITY_DOORS.map(z=>c+z))}
export function trainDoorAtYard(type,{trackZ,direction=1,platformSide=1,centerX=0}={}){
 return trainDoorPositions(type).map(trainZ=>{
  const x=centerX+direction*trainZ,side=-platformSide*direction
  return {type,trainZ,x,trackZ,platformSide,side,half:type==='private'?CAB_HALF:.93,
   threshold:{x,z:trackZ+platformSide*INTERCITY_BODY_HALF},approach:{x,z:trackZ+platformSide*BOARDING_APPROACH_OFFSET},
   inside:{x,z:trackZ+platformSide*BOARDING_INSIDE_OFFSET}}
 })
}
// Read the actual stopped coach transforms. This also handles the reversed
// BBS/Puri/Nandankanan alignment without assuming a driver's seat is a door.
export function railDoorsForModel(type,model,yardRoot,platformSide=1){
 if(!model||!yardRoot)return []
 yardRoot.updateWorldMatrix(true,false);model.root.updateWorldMatrix(true,true)
 return trainDoorPositions(type).map(trainZ=>{
  const car=type==='private'?CAB_CAR:train.trainCarAt(trainZ),localZ=trainZ-INTERCITY_CAR_OFFSETS[car],coach=model.cars[car]
  const point=yardRoot.worldToLocal(coach.localToWorld(new Vector3(0,INTERCITY_PLATFORM_HEIGHT,localZ)))
  const right=yardRoot.worldToLocal(coach.localToWorld(new Vector3(1,INTERCITY_PLATFORM_HEIGHT,localZ))),side=Math.sign((right.z-point.z)*platformSide)||-1
  const x=point.x,trackZ=point.z
  return {type,trainZ,x,trackZ,platformSide,side,half:type==='private'?CAB_HALF:.93,
   threshold:{x,z:trackZ+platformSide*INTERCITY_BODY_HALF},approach:{x,z:trackZ+platformSide*BOARDING_APPROACH_OFFSET},inside:{x,z:trackZ+platformSide*BOARDING_INSIDE_OFFSET}}
 })
}
export function puriTrainDoors(type){
 const track=type==='blue'?INTERCITY_TRACKS[0]:type==='vande'?INTERCITY_TRACKS[1]:type==='private'?INTERCITY_TRACKS[2]:null
 return track?trainDoorAtYard(type,{trackZ:track.z}):[]
}
export function nearestRailDoor(doors,point){return doors.reduce((best,d)=>!best||Math.abs(d.x-point.x)<Math.abs(best.x-point.x)?d:best,null)}
export function railDoorNear(door,point,range=2.15){
 return !!door&&Math.abs((point.y??INTERCITY_PLATFORM_HEIGHT)-INTERCITY_PLATFORM_HEIGHT)<.24&&near(point,door.approach,range)
}
export function nearRailConsist(doors,point){
 if(!doors.length||Math.abs((point.y??INTERCITY_PLATFORM_HEIGHT)-INTERCITY_PLATFORM_HEIGHT)>=.24)return false
 const d=doors[0],cross=d.platformSide*(point.z-d.trackZ)
 return point.x>=-57&&point.x<=57&&cross>=1.1&&cross<=10.0
}
export const createRailBoarding=()=>({door:null,amount:0,target:0})
export function resetRailBoarding(state){state.door=null;state.amount=0;state.target=0}
const sameDoor=(a,b)=>!!a&&!!b&&a.type===b.type&&Math.abs(a.trainZ-b.trainZ)<.001&&a.side===b.side
// Close only after the avatar has walked clear of the aperture. Keep the
// active leaf open through the exact threshold crossing; switching doors is
// close-then-open, never opening unrelated coach doorways.
export function stepRailBoarding(state,dt,{doors=[],point,authorized=false,stopped=true}={}){
 const candidate=authorized&&stopped&&point?nearestRailDoor(doors,point):null
 const selected=railDoorNear(candidate,point,2.25)?candidate:null
 const hold=authorized&&stopped&&state.door&&railDoorNear(state.door,point,2.9)
 let changed=null
 if(!state.door&&selected){state.door=selected;state.target=1}
 else if(state.door){
  state.target=hold||sameDoor(state.door,selected)?1:0
  if(state.target===0&&state.amount<=1e-8){changed=state.door;state.door=selected;state.target=selected?1:0}
 }
 const step=Math.min(.15,Math.max(0,Number.isFinite(dt)?dt:0))/DOOR_OPEN_TIME
 state.amount=stopped?state.target===1?Math.min(1,state.amount+step):Math.max(0,state.amount-step):0
 if(!stopped){state.target=0;if(state.door){changed=state.door;state.door=null}}
 if(state.door&&state.target===0&&state.amount===0){changed=state.door;state.door=selected;state.target=selected?1:0}
 return {closed:changed,door:state.door,amount:state.amount}
}
export function railDoorPassage(state,x,z,r=.25,authorized=true,stopped=true){
 const d=state.door
 if(!authorized||!stopped||!d||state.amount<.999)return false
 const q=d.platformSide*(z-d.trackZ)
 return Math.abs(x-d.x)<=d.half-r&&q>=.97&&q<=INTERCITY_PLATFORM_EDGE+.72
}
export function railDoorCrossed(state,point,authorized=true,stopped=true,r=.25){
 return railDoorPassage(state,point.x,point.z,r,authorized,stopped)&&state.door.platformSide*(point.z-state.door.trackZ)<=1.43
}
export function railDoorLocalAvatar(state,point){
 const d=state.door
 return {x:d.side*Math.max(.98,Math.min(1.36,d.platformSide*(point.z-d.trackZ))),z:d.trainZ+(point.x-d.x)*(d.side===-d.platformSide?1:-1)}
}
// Waypoint stages explicitly traverse the same staircase and elevated
// bridge as manual walking. Planar pathfinding alone cannot choose levels.
export function railPlatformGuide(point,door,platformNumber){
 const target=INTERCITY_PLATFORMS[platformNumber-1],bridge=INTERCITY_BRIDGE
 if(!target)return []
 const p=platformAt(point.x,point.z)||INTERCITY_PLATFORMS.reduce((a,b)=>Math.abs(a.z-point.z)<Math.abs(b.z-point.z)?a:b)
 const out=[],atTop=(point.y??0)>bridge.height-.28,atStair=!atTop&&(point.y??0)>INTERCITY_PLATFORM_HEIGHT+.25
 if(atTop){out.push({x:bridge.x,z:point.z},{x:bridge.x,z:target.z},{x:30.7,z:target.z})}
 else if(atStair){out.push({x:bridge.x,z:p.z},{x:bridge.x,z:target.z},{x:30.7,z:target.z})}
 else if(p.number!==target.number){
  if(point.x>48){const lane=p.z+(Math.sign(point.z-p.z)||-1)*1.96;out.push({x:49.2,z:lane},{x:42.6,z:lane})}
  out.push({x:30.7,z:p.z},{x:bridge.x,z:p.z},{x:bridge.x,z:target.z},{x:30.7,z:target.z})
 }
 // Locomotive lies beyond the bridge's x=46 station span. Use the low
 // platform passage beside the stairs (not through a pier or up a step).
 const destination=door?.approach??{x:0,z:target.z}
 const startX=out.length?out.at(-1).x:point.x
 const edge=door?Math.sign(destination.z-target.z)||-1:-1
 if((startX<43&&destination.x>48)||(startX>48&&destination.x<43)){
  const lane=target.z+edge*1.96
  if(startX<43)out.push({x:42.6,z:lane},{x:49.2,z:lane})
  else out.push({x:49.2,z:lane},{x:42.6,z:lane})
 }
 out.push(destination)
 return out.filter((q,i)=>i===0||!near(q,out[i-1],.04))
}
