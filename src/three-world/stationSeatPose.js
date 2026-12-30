// A waiting bench is a physical seat, not the root origin of an animation.
// Coordinates are metres along the bench's forward axis (+z in avatar space).
export const STATION_SEAT={top:.46,depth:.64,behind:.035,backrest:.31,backDepth:.12}
// The production chair clip has a ~.69m rearward pelvis displacement (not
// the old 21cm assumption). Keep the front of the legs beyond the seat lip,
// the rear of the shirt ahead of the backrest, and the soles near floor level.
export function stationSeatRoot(seat,model='realistic'){
 const [forward,lift]=model==='realistic'?[.80,.015]:model==='legacy'?[.34,.105]:[.07,.045]
 return {x:seat.x+Math.sin(seat.heading)*forward,y:seat.floorY+lift,z:seat.z+Math.cos(seat.heading)*forward,heading:seat.heading}
}
export function stationSeatAvailable(seat,player,walkable){
 if(!seat.stationBench)return true
 const front=(player.x-seat.x)*Math.sin(seat.heading)+(player.z-seat.z)*Math.cos(seat.heading)
 return Math.abs(player.y-seat.floorY)<.28&&front>.55&&walkable(...seat.approach)
}
