// Fictional Grand Central station: the entrance is preserved at the
// existing city landmark. A four-platform rail yard fills the rear lot.
// Local x runs along the tracks; local +z faces the public concourse.
import {INTERCITY_PLATFORM_EDGE} from './intercityTrainLayout.js'
export const INTERCITY_PLATFORM_HEIGHT=.92
export const INTERCITY_CONCOURSE_PLATFORM_EDGE=-39+(12-2*INTERCITY_PLATFORM_EDGE)/2
export const INTERCITY_YARD={halfLength:60,front:-32,back:-82,center:-57}
export const INTERCITY_PLATFORMS=Array.from({length:4},(_,i)=>Object.freeze({number:i+1,z:-39-12*i,width:12-2*INTERCITY_PLATFORM_EDGE,halfLength:56,height:INTERCITY_PLATFORM_HEIGHT}))
export const INTERCITY_TRACKS=Array.from({length:3},(_,i)=>Object.freeze({number:i+1,z:-45-12*i,gauge:1.676,direction:i===0?'Bhubaneswar':i===2?'Puri':'Express / passing'}))
export const INTERCITY_BRIDGE={x:46,halfWidth:1.45,front:-34.8,back:-79.2,height:6.25,stairStart:31.5,stairEnd:44.55}
export const INTERCITY_TICKET_MACHINES=[[-15,-28],[15,-28]]
export const INTERCITY_REAR_EXITS=[-6.25,0,6.25]
export function yardContains(x,z,r=0){return Math.abs(x)<=INTERCITY_YARD.halfLength-r&&z>=INTERCITY_YARD.back+r&&z<=INTERCITY_YARD.front-r}
export function platformAt(x,z,r=0){return INTERCITY_PLATFORMS.find(p=>Math.abs(x)<=p.halfLength-r&&Math.abs(z-p.z)<=p.width/2-r)??null}
export function intercityBridgeHeight(x,z){
 const b=INTERCITY_BRIDGE
 if(Math.abs(x-b.x)<=b.halfWidth&&z>=b.back&&z<=b.front)return b.height
 if(x>=b.stairStart&&x<=b.stairEnd&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)<=1.32)){
  const t=(x-b.stairStart)/(b.stairEnd-b.stairStart)
  return INTERCITY_PLATFORM_HEIGHT+(b.height-INTERCITY_PLATFORM_HEIGHT)*Math.ceil(t*34)/34
 }
 return null
}
export function intercityYardHeight(x,z){
 const bridge=intercityBridgeHeight(x,z);if(bridge!==null)return bridge
 const p=platformAt(x,z);if(p)return p.height;if(z<=-32&&z>=INTERCITY_CONCOURSE_PLATFORM_EDGE&&Math.abs(x)<=54.5)return .24+.68*(-32-z)/(-32-INTERCITY_CONCOURSE_PLATFORM_EDGE);if(z>-32&&z<=-5&&Math.abs(x)<=28)return .24;return null
}
export function intercityYardWalkable(x,z,r=.25){
 const b=INTERCITY_BRIDGE
 // Side rails along stairs and bridge; no access at grade through a railway
 // corridor. The stair landings join the high-level footbridge seamlessly.
 if(x>=b.stairStart-r&&x<=b.stairEnd+r&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)>1.32-r&&Math.abs(z-p.z)<1.44+r))return false
 if(Math.abs(x-b.x)<=b.halfWidth-r&&z>=b.back+r&&z<=b.front-r)return true
 if(intercityBridgeHeight(x,z)!==null&&INTERCITY_PLATFORMS.some(p=>Math.abs(z-p.z)<=1.32-r))return true
 const p=platformAt(x,z,r)
 if(p){for(let xx=-48;xx<=26;xx+=12){if(Math.hypot(x-xx,z-p.z)<(xx%24===0?.57:.25)+r)return false;if(Math.abs(x-(xx+3))<1.35+r&&Math.abs(z-(p.z+.38))<.39+r)return false}return true}
 return z>=INTERCITY_CONCOURSE_PLATFORM_EDGE-r&&z<=-32+r&&Math.abs(x)<=56-r||z>-32-r&&z<=-5-r&&Math.abs(x)<=28-r
}
export function intercityPlatformDoor(track,side=1){
 const line=INTERCITY_TRACKS[track-1];if(!line)return null
 const p=INTERCITY_PLATFORMS[side>0?track-1:track]
 return {platform:p.number,x:0,z:p.z+Math.sign(line.z-p.z)*(p.width/2-.45),y:p.height}
}

export function intercityWaitingSeats(){
 return INTERCITY_PLATFORMS.flatMap(p=>Array.from({length:7},(_,i)=>-48+i*12).flatMap(x=>[-.84,0,.84].map(dx=>({id:'intercity-'+p.number+'-'+x+'-'+dx,x:x+3+dx,z:p.z+.38,heading:Math.PI,level:.08,floorY:p.height,approach:[x+3+dx,p.z-0.62],camera:[x+2+dx,p.z-2],label:'Railway waiting seat',work:false}))))
}
