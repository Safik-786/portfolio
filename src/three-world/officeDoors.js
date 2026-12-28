// Shared office sliding-door behavior. The collision panel remains in
// the navigation set until fully open and is reinstated before closing.
export function nearbyOfficeDoor(doors,player){
 let nearest=null,best=1.75
 for(const door of doors){
  const dx=player.x-door.x,dz=player.z-door.z,d=Math.hypot(dx,dz)
  if(Math.abs(door.axis==='z'?dx:dz)<door.width/2+.35&&d<best){best=d;nearest=door}
 }
 return nearest
}
export function doorMoving(door){return Math.abs(door.progress-door.target)>.001}
export function inDoorway(door,player){return door.axis==='z'?Math.abs(player.z-door.z)<.41&&Math.abs(player.x-door.x)<door.width/2+.24:Math.abs(player.x-door.x)<.41&&Math.abs(player.z-door.z)<door.width/2+.24}
export function toggleOfficeDoor(door,player,colliders){
 if(doorMoving(door))return false
 if(door.target===1&&inDoorway(door,player))return false
 door.target=door.target===1?0:1
 if(door.target===0&&!colliders.includes(door.collider))colliders.push(door.collider)
 return true
}
export function stepOfficeDoor(door,dt,colliders,reduced=false){
 const step=reduced?1:Math.max(0,dt)/.65
 door.progress=door.target===1?Math.min(1,door.progress+step):Math.max(0,door.progress-step)
 const t=door.progress*door.progress*(3-2*door.progress)
 for(const leaf of door.leaves)leaf.mesh.position[door.axis==='z'?'x':'z']=(door.localCenter??door.localZ)+leaf.side*(door.width/4+t*(door.width/2+.06))
 if(door.progress>=.999&&door.target===1){
  const index=colliders.indexOf(door.collider);if(index>=0)colliders.splice(index,1)
 }
}
