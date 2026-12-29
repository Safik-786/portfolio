export const TOWER_HEIGHT=76
export const GROUND_HEIGHT=1.8
export const ROOF_HEIGHT=TOWER_HEIGHT+4.70
export const CAB_HALF_WIDTH=2.23
export const DOOR_HALF_WIDTH=2.10
export const CALL_MARKER={x:0,z:34.15,radius:1.08}
export const CAB_MARKER={x:0,z:38.05,radius:1.08}
export const RECEPTION_START=[0,27.4]
export const LIFT_FLOORS=[
 {id:'G',label:'Ground Reception',short:'Ground',height:GROUND_HEIGHT,stable:'waiting'},
 {id:'20',label:'Floor 20 · Portfolio',short:'Floor 20',height:TOWER_HEIGHT,stable:'complete'},
 {id:'H',label:'Rooftop Metro & Helipad',short:'Rooftop',height:ROOF_HEIGHT,stable:'roof'}
]
export const floorById=Object.fromEntries(LIFT_FLOORS.map(f=>[f.id,f]))
const ease=t=>t*t*(3-2*t)
export const newJourney=(direct=false)=>({phase:direct?'complete':'waiting',floor:direct?'20':'G',target:null,elapsed:0,height:TOWER_HEIGHT,doors:0,fromHeight:TOWER_HEIGHT})
export const onMarker=(p,m)=>Math.hypot(p.x-m.x,p.z-m.z)<=m.radius
// The visible ring guides visitors; the whole landing in front of the
// lift is a valid call zone, including both sides of the ring.
export const nearLiftEntrance=p=>Math.abs(p.x)<=3.5&&p.z>=31.15&&p.z<=36.05
const stable=j=>j.phase===floorById[j.floor]?.stable
export const destinationsFor=j=>LIFT_FLOORS.filter(f=>f.id!==j.floor).map(({id,label,short})=>({id,label,short}))
export function liftAction(j,p){
 if(stable(j)&&nearLiftEntrance(p))return 'call'
 if((j.phase==='board'||j.phase==='exit')&&onMarker(p,CAB_MARKER))return 'choose'
 return null
}
export function beginLift(j,action,p,target=null){
 if(!action||action!==liftAction(j,p))return false
 if(action==='call'){
  j.fromHeight=j.height;j.target=j.floor;j.doors=0
  j.phase=Math.abs(j.height-floorById[j.floor].height)<.015?'opening':'calling'
 }else{
  if(!floorById[target]||target===j.floor)return false
  j.fromHeight=floorById[j.floor].height;j.target=target;j.phase='closing';j.doors=1
 }
 j.elapsed=0;return true
}
const rideDuration=(distance,reduced,empty=false)=>empty?Math.max(1.5,distance/(reduced?42:27)):Math.max(reduced?1.25:2.3,distance/(reduced?24:6.5))
export function tickLift(j,dt,reduced=false,onArrival=null){
 let remaining=Math.max(0,dt)
 while(remaining>0){
  const target=floorById[j.target]?.height??j.height
  const duration=j.phase==='calling'?rideDuration(Math.abs(target-j.fromHeight),reduced,true):j.phase==='travel'?rideDuration(Math.abs(target-j.fromHeight),reduced):['opening','closing','arriving'].includes(j.phase)?1.05:0
  if(!duration)break
  const step=Math.min(duration-j.elapsed,remaining);j.elapsed+=step;remaining-=step
  const t=ease(Math.min(1,j.elapsed/duration))
  if(j.phase==='calling'||j.phase==='travel')j.height=j.fromHeight+(target-j.fromHeight)*t
  if(j.phase==='opening'||j.phase==='arriving')j.doors=t
  if(j.phase==='closing')j.doors=1-t
  if(j.elapsed<duration-1e-8)break
  const was=j.phase;j.elapsed=0
  if(was==='calling'){j.height=target;j.phase='opening';onArrival?.(j.floor)}
  else if(was==='opening'){j.doors=1;j.phase='board'}
  else if(was==='closing'){j.doors=0;j.phase='travel'}
  else if(was==='travel'){j.height=target;j.floor=j.target;j.phase='arriving';onArrival?.(j.floor)}
  else if(was==='arriving'){j.doors=1;j.phase='exit'}
 }
}
export function finishLanding(j,p){
 if(j.phase!=='exit'||p.z>=35.58)return false
 j.phase=floorById[j.floor].stable;j.target=null;j.doors=0;j.elapsed=0;return true
}
export const isMovingLift=j=>['closing','travel','arriving'].includes(j.phase)
export const isGround=j=>j.floor==='G'&&!isMovingLift(j)
export const isTopLanding=j=>j.floor==='20'&&!isMovingLift(j)
export const isRoofLanding=j=>j.floor==='H'&&!isMovingLift(j)
export const isCabOpen=j=>j.phase==='board'||j.phase==='exit'
export function inCab(x,z,r=.25){return Math.abs(x)<=CAB_HALF_WIDTH-r&&z>=36.03+r&&z<=40.09-r}
export function inDoorway(x,z,r=.25){return Math.abs(x)<DOOR_HALF_WIDTH-r&&z>=35.97-r&&z<=36.03+r}
export function canWalkReception(x,z,j,colliders,r=.25){
 const inHall=Math.abs(x)<=5.85-r&&z>=24.25+r&&z<=35.97-r
 const open=isCabOpen(j),doorway=open&&inDoorway(x,z,r),cabin=open&&inCab(x,z,r)
 if(!inHall&&!doorway&&!cabin)return false
 return !colliders.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r)
}
export function liftLabel(j,p){
 const action=liftAction(j,p),floor=floorById[j.floor],target=floorById[j.target],moving=isMovingLift(j),up=target&&target.height>j.fromHeight
 const info={
  waiting:[floor.label,'Walk near the lift entrance to call it.'],
  complete:['Grand Entrance','Approach the lift entrance to visit the roof or ground.'],
  roof:['Rooftop Metro & Helipad','Explore the terrace, metro station or helipad.'],
  calling:['Lift approaching','The empty cabin is travelling to your floor.'],
  opening:['Doors opening','Wait until the doors open fully.'],
  board:['Lift ready','Enter the cabin and stand on the lit circle. Choose a destination.'],
  closing:['Doors closing','Stand inside the cabin.'],
  travel:[up?'Rising above the coast':'Descending above the coast','Destination: '+(target?.label??floor.label)],
  arriving:[floor.label,'The doors are opening.'],
  exit:[floor.label,'Walk out, or choose another floor from the lit circle.'],
 }[j.phase]??[floor.label,'Use the lift to explore another floor.']
 return {phase:j.phase,action,title:info[0],instruction:info[1],height:Math.round(j.height),floor:j.floor,target:j.target,moving,destinations:action==='choose'?destinationsFor(j):[]}
}
