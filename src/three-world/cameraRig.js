// Shoulder-level camera for free exploration. Yaw is shared with movement;
// the collision probe shortens the same boom used by the final camera pose.
export const CHASE_ZOOM=3.15
export const CHASE_PITCH=.08
export const CHASE_FOV=62
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function cameraLook(yaw,pitch,dx,dy,touch=false,outdoors=false){
 const sensitivity=touch?.006:.0038
 // Touch uses natural look direction; mouse retains its existing orbit mapping.
 return {yaw:yaw-dx*sensitivity,pitch:clamp(pitch+((touch||outdoors)?dy:-dy)*sensitivity,outdoors?-1.10:-.34,outdoors?.80:.55)}
}
// A bounded, wrapped transport look state prevents exterior rotations from
// accumulating into unreachable interior clamp values. A train cockpit
// can pan through a complete 360° without moving outside its cabin.
export function transportCameraLook(yaw,pitch,dx,dy,touch=false,interior=false,lift=false){
 if(lift){const sensitivity=touch?.006:.0038;const next=yaw-dx*sensitivity;return {yaw:Math.atan2(Math.sin(next),Math.cos(next)),pitch:clamp(pitch+dy*sensitivity,-1.22,1.22)}}
 const next=cameraLook(yaw,pitch,dx,dy,touch,true)
 return {yaw:Math.atan2(Math.sin(next.yaw),Math.cos(next.yaw)),pitch:clamp(next.pitch,interior?-.90:-.75,interior?.75:.8)}
}
export function cameraOffset(yaw,distance,zoom){
 const shoulder=.46*clamp(distance/zoom,0,1)
 return [Math.sin(yaw)*distance+Math.cos(yaw)*shoulder,Math.cos(yaw)*distance-Math.sin(yaw)*shoulder,shoulder]
}
export function safeCameraDistance(x,z,yaw,zoom,walkable){
 for(let d=.15;d<=zoom;d+=.12){
  const [dx,dz]=cameraOffset(yaw,d,zoom)
  if(!walkable(x+dx,z+dz,.12))return Math.max(.22,d-.16)
 }
 const [dx,dz]=cameraOffset(yaw,zoom,zoom)
 return walkable(x+dx,z+dz,.12)?zoom:Math.max(.22,zoom-.17)
}
export function chasePose(player,yaw,pitch,boom,zoom,inLift=false){
 const [dx,dz,shoulder]=cameraOffset(yaw,boom,zoom)
 const height=clamp(1.79+pitch*boom,1.05,inLift?2.72:3.15)
 const lookAhead=1.14
 const focusHeight=1.36+Math.min(0,pitch)*.7
 return {
  position:[player.x+dx,player.y+height,player.z+dz],
  target:[player.x-Math.sin(yaw)*lookAhead+Math.cos(yaw)*shoulder,player.y+focusHeight,player.z-Math.cos(yaw)*lookAhead-Math.sin(yaw)*shoulder],
 }
}

export function outdoorChasePose(player,yaw,pitch,boom,zoom){
 const pose=chasePose(player,yaw,clamp(pitch,-.34,.55),boom,zoom,false)
 const [x,y,z]=pose.position,angle=clamp(-pitch*1.40-.10,-1.08,1.40),length=5
 pose.target=[x-Math.sin(yaw)*length,y+Math.tan(angle)*length,z-Math.cos(yaw)*length]
 return pose
}
