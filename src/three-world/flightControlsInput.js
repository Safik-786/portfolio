// Gameplay-only virtual attitude stick for the fictional jet simulator.
// The normal keyboard controls keep priority, and walking input stays separate.
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export function flightStickVector(dx,dy,radius){
 const x=dx/Math.max(1,radius),y=-dy/Math.max(1,radius),len=Math.hypot(x,y)
 if(len<.10)return {x:0,y:0}
 const strength=clamp((len-.10)/.90,0,1)
 return {x:x/len*strength,y:y/len*strength}
}
export function jetAttitudeInput(keys,walkStick={x:0,y:0},flightStick={x:0,y:0}){
 const has=(...k)=>k.some(v=>keys.has(v))
 return {steer:((has('d','arrowright')?1:0)-(has('a','arrowleft')?1:0))||clamp(flightStick.x??0,-1,1)||walkStick.x||0,
  vertical:((has('r')?1:0)-(has('f')?1:0))||clamp(flightStick.y??0,-1,1)}
}
export const FLIGHT_ACTION_KEYS=Object.freeze({throttle:'w',reduce:'s',brake:' '})
