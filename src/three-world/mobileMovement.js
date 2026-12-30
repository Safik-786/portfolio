// Normalized radial input, with a small dead zone and proportional speed.
export function radialStick(x,y,radius){
  if(!Number.isFinite(x)||!Number.isFinite(y)||radius<=0)return {x:0,y:0}
  const distance=Math.hypot(x,y)
  if(distance===0)return {x:0,y:0}
  const magnitude=Math.min(1,distance/radius)
  if(magnitude<=.12)return {x:0,y:0}
  const strength=(magnitude-.12)/.88
  return {x:x/distance*strength,y:y/distance*strength}
}
// Walking on the wide rooftop/platform keeps real-time pace during
// moderate FPS dips; resume jumps stay bounded and sweeps remain 16 cm.
export function footSimulationDelta(elapsed,wideDeck=false){
 return Math.min(wideDeck?.10:.05,Math.max(0,Number.isFinite(elapsed)?elapsed:0))
}
export const WALK_SPEED=1.7, SPRINT_SPEED=3.6, BOOST_SPEED=12, BOOST_ACCELERATION=15
export function approachVelocity(current,target,dt,acceleration=5.2,braking=8.8){
 const delta=target-current,limit=(Math.abs(target)<Math.abs(current)||current*target<0?braking:acceleration)*Math.max(0,dt)
 return current+Math.max(-limit,Math.min(limit,delta))
}
export function movementInput(keys,stick,autoRun,sprinting){
  let forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)
  let side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)
  if(side===0&&forward===0){side=stick.x;forward=stick.y===0?0:-stick.y}
  if(side===0&&forward===0&&(autoRun||sprinting))forward=1
  const n=Math.max(1,Math.hypot(forward,side))
  return {forward:forward/n,side:side/n,speed:sprinting?BOOST_SPEED:autoRun||keys.has('shift')?SPRINT_SPEED:WALK_SPEED}
}

// Sweep at most 16 cm per step, even at boosted speed or a slow frame.
// Check both axes independently so normal wall sliding still works.
export function sweepFootMovement(position,dx,dz,walkable,onStep=null){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16))
 for(let i=0;i<steps;i++){
  const x=position.x+dx/steps,z=position.z+dz/steps
  if(walkable(x,position.z)){position.x=x;onStep?.()}
  if(walkable(position.x,z)){position.z=z;onStep?.()}
 }
}
