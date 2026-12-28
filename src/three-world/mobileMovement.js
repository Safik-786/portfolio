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
export function movementInput(keys,stick,autoRun,sprinting){
  let forward=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)
  let side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)
  if(side===0&&forward===0){side=stick.x;forward=stick.y===0?0:-stick.y}
  if(side===0&&forward===0&&(autoRun||sprinting))forward=1
  const n=Math.max(1,Math.hypot(forward,side))
  return {forward:forward/n,side:side/n,speed:autoRun||sprinting||keys.has('shift')?5.5:3}
}
