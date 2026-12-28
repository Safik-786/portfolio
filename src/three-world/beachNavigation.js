import { shore, sampledCoastalHeight } from './coastalLandscape.js'
import {onRoad,ROAD_OUTER_X,INLAND_ROAD_Z,ROAD_HALF,SIDEWALK} from './roadLayout.js'
export const EXIT_Z=33.15,EXIT_HALF=1.18,EXIT_X=6.05,RAMP_END=14
export const DOCK_X=14.2,DOCK_HALF=6.8,DOCK_START=shore(DOCK_X)-8,DOCK_END=shore(DOCK_X)+8.5,DOCK_HEIGHT=.58
export const SKI_HOME=[-4.8,-1.6,1.6,4.8].map(offset=>({x:DOCK_X+offset,z:DOCK_END+2.25,heading:0}))
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const inside=(x,z,b,r)=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r
export const atExit=(x,z)=>Math.abs(x-EXIT_X)<2.35&&Math.abs(z-EXIT_Z)<1.8
export const exitPassage=(x,z,r=.25)=>x>=5.45-r&&x<=RAMP_END+r&&Math.abs(z-EXIT_Z)<EXIT_HALF-r
export const dockWalkable=(x,z,r=.25)=>Math.abs(x-DOCK_X)<=DOCK_HALF-r&&z>=DOCK_START-r&&z<=DOCK_END-r
export function beachHeight(x,z,surfaces=[]){
 if(x>=5.45&&x<=RAMP_END&&Math.abs(z-EXIT_Z)<=EXIT_HALF+.05)
  return 1.8+(sampledCoastalHeight(RAMP_END,EXIT_Z)-1.8)*clamp((x-EXIT_X)/(RAMP_END-EXIT_X),0,1)
 if(dockWalkable(x,z,0))return DOCK_HEIGHT
 let h=sampledCoastalHeight(x,z)+(onRoad(x,z,.10)?.085:0);for(const f of surfaces)if(Math.abs(x-f.x)<=f.w/2&&Math.abs(z-f.z)<=f.d/2)h=Math.max(h,f.y);return h
}
export function canExploreBeach(x,z,obstacles=[],r=.25){
 // The raised exterior ramp and jetty have real side-rail collision strips.
 for(const side of [-1,1]){
  const rail=EXIT_Z+side*(EXIT_HALF+.08)
  if(inside(x,z,[EXIT_X,RAMP_END,rail-.055,rail+.055],r))return false
  const dockRail=DOCK_X+side*(DOCK_HALF-.18)
  if(inside(x,z,[dockRail-.055,dockRail+.055,DOCK_START,DOCK_END],r))return false
 }
 if(exitPassage(x,z,r)&&x>=EXIT_X-.15)return true
 if(dockWalkable(x,z,r))return true
 if(x<-ROAD_OUTER_X-ROAD_HALF-SIDEWALK-2+r||x>ROAD_OUTER_X+ROAD_HALF+SIDEWALK+2-r||z<(onRoad(x,z,1.1)?INLAND_ROAD_Z-ROAD_HALF-SIDEWALK-2:4)+r||z>shore(x)-.65-r)return false
 if(z>=23.85-r&&z<=36.2+r&&Math.abs(x)<6.4+r)return false
 if(z>=27.9-r&&z<=32.1+r&&Math.abs(Math.abs(x)-6.72)<.68+r)return false
 if(z>=35.8-r&&z<=40.4+r&&Math.abs(x)<2.8+r)return false
 if(z>=20.9-r&&z<=24.0+r&&Math.abs(x)<4.4+r)return false
 return !obstacles.some(b=>inside(x,z,b,r))
}
export function waterAllowed(x,z){
 return x>=-230&&x<=230&&z>=shore(x)+2&&z<=shore(x)+220
  &&!(Math.abs(x-DOCK_X)<DOCK_HALF+1.2&&z<DOCK_END+1.65)
}
export function waveHeight(x,z,time){
 return .18+Math.sin(z*.20+x*.07-time*1.3)*.10+Math.sin(x*.17-z*.30+time*.9)*.055+Math.sin(z*.47+x*.13-time*1.9)*.028
}
export function newSki(home){return {...home,home:{...home},speed:0,lean:0,steer:0}}
export function resetSki(ski){Object.assign(ski,ski.home,{speed:0,lean:0,steer:0})}
export function stepSki(ski, throttle, steer, dt, others=[]){
 dt=clamp(dt,0,.05);throttle=clamp(throttle,-1,1);steer=clamp(steer,-1,1)
 if(dt===0)return
 const target=throttle>=0?19*throttle:5*throttle,rate=throttle===0?3.1:throttle<0&&ski.speed>0?12:8
 ski.speed+=clamp(target-ski.speed,-rate*dt,rate*dt)
 if(Math.abs(ski.speed)<.08&&throttle===0)ski.speed=0
 ski.heading-=steer*(.75+Math.min(1,Math.abs(ski.speed)/10)*1.05)*dt*(ski.speed<-.05?-1:1)
 const x=ski.x+Math.sin(ski.heading)*ski.speed*dt,z=ski.z+Math.cos(ski.heading)*ski.speed*dt
 if(waterAllowed(x,z)&&!others.some(o=>o!==ski&&Math.hypot(x-o.x,z-o.z)<2.6)){ski.x=x;ski.z=z}
 else ski.speed*=Math.max(0,1-dt*10)
 ski.steer+=(steer-ski.steer)*Math.min(1,dt*9)
 ski.lean+=(steer*Math.min(.19,Math.abs(ski.speed)*.015)-ski.lean)*Math.min(1,dt*7)
}
export function skiApproach(ski){return [ski.home.x,DOCK_END-.55]}
export function nearestSki(skis,x,z){
 let closest=null,distance=2.1
 for(const ski of skis){
  const [px,pz]=skiApproach(ski),d=Math.hypot(x-px,z-pz)
  if(d<distance){distance=d;closest=ski}
 }
 return closest
}
