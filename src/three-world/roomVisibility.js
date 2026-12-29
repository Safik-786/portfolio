// Architectural shells form the permanent floor envelope. Only the contents
// of rooms may be distance-culled; the walls, windows, door surrounds and
// colliders must always agree with the visible corridor.
export const roomBoundsDistance=(room,x,z)=>{
 const [cx,cz]=room.position,[w,d]=room.size
 return Math.hypot(Math.max(0,Math.abs(x-cx)-w/2),Math.max(0,Math.abs(z-cz)-d/2))
}
export function updateRoomVisibility(shells,interiors,roomById,current,x,z){
 for(const group of Object.values(shells))group.visible=true
 // Use nearest room edge, not room origin, to avoid abrupt pops near a door
 // or a large gallery. Objects still use normal renderer frustum culling.
 for(const [id,group] of Object.entries(interiors)){
  const distance=roomBoundsDistance(roomById[id],x,z)
  const radius=group.visible?30:24 // small hysteresis prevents flicker at edge
  group.visible=id===current||distance<radius
 }
}
