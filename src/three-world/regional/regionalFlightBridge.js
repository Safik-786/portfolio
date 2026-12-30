// Thin UI/runtime bridge; world physics and airport walking remain in the
// regional ride, so the local jet/scenic charter and railway modes are intact.
export function regionalFlightInput(keys,stick,movement,orbit=0,walking=false){
 const has=(...k)=>k.some(v=>keys.has(v))
 return {throttle:walking?0:has('w','arrowup')?1:Math.max(0,-stick.y),brake:walking?0:has('s','arrowdown')?1:Math.max(0,stick.y),
  steer:walking?0:((has('d','arrowright')?1:0)-(has('a','arrowleft')?1:0))||stick.x,
  vertical:walking?0:(has('r')?1:0)-(has('f')?1:0),handbrake:!walking&&has(' '),
  forward:walking?movement.forward:0,side:walking?movement.side:0,running:movement.speed>1.7,orbit}
}
export function regionalFlightHud(status,{seated=false,exterior=false}={}){
 return {...status,stationName:status.airFoot?'Bhubaneswar Airport':status.airRole==='private'?(status.aircraftStyle==='sport'?'Asteria Sport Jet':'Executive regional flight'):'Regional passenger flight',
  passengerWalking:status.airFoot,passengerSeated:seated,airExterior:exterior}
}
export function regionalFlightSourceAllowed(mode,{zone,pilotVerified=false,passengerTicket=false,passengerScanned=false,nearBoard=false,passengerWaiting=false}){
 return mode==='private'?zone==='jet'&&pilotVerified:mode==='passenger'&&zone==='airport'&&passengerWaiting&&passengerTicket&&passengerScanned&&nearBoard
}
