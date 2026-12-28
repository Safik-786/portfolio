// Simplified non-combat sightseeing flight for the browser game.
// The helicopter must gain height before leaving the rooftop and return
// to the helipad to touch down. All parking movement is integrated.
import {ROOF_HEIGHT} from './towerJourney.js'
import {HELIPAD} from './roofLayout.js'
export const PAD_Y=ROOF_HEIGHT+.09
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),approach=(v,to,rate)=>v+clamp(to-v,-rate,rate)
const angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a))
export const newHelicopter=()=>({x:HELIPAD.x,y:PAD_Y,z:HELIPAD.z,heading:0,speed:0,verticalSpeed:0,rotor:0,bank:0,pitch:0,parking:false,stage:'landed',landed:true,cruise:PAD_Y+43})
export const padDistance=h=>Math.hypot(h.x-HELIPAD.x,h.z-HELIPAD.z)
export const canExitHelicopter=h=>h.landed&&padDistance(h)<2.4&&Math.abs(h.speed)<.5
export const helicopterApproach=h=>[h.x+Math.cos(h.heading)*2.25,h.z-Math.sin(h.heading)*2.25]
export function helicopterContains(h,x,z,r=.25){
 if(!h.landed)return false
 const dx=x-h.x,dz=z-h.z,c=Math.cos(h.heading),s=Math.sin(h.heading)
 return Math.abs(dx*c-dz*s)<1.20+r&&Math.abs(dx*s+dz*c)<3.0+r
}
export function parkHelicopter(h){
 if(h.landed){h.parking=false;h.stage='landed';return}
 h.parking=true;h.stage='climb';h.cruise=Math.max(h.y,PAD_Y+43)
}
function autoCommand(h){
 const d=padDistance(h),dx=HELIPAD.x-h.x,dz=HELIPAD.z-h.z
 if(h.stage==='climb'){
  if(h.y>=h.cruise-.8)h.stage='return'
  else return {forward:0,turn:0,vertical:clamp((h.cruise-h.y)/4,0,1)}
 }
 if(h.stage==='return'){
  if(d<1.5&&Math.abs(h.speed)<1.0){h.stage='descend';return {forward:0,turn:0,vertical:-.6}}
  const e=angle(Math.atan2(dx,dz)-h.heading)
  return {forward:Math.max(0,Math.cos(e))*clamp(d/38,0,1),turn:-clamp(e*1.7,-1,1),vertical:clamp((h.cruise-h.y)/4,-.45,.65)}
 }
 if(h.stage==='descend'){
  if(d>2.1){h.stage='climb';return {forward:0,turn:0,vertical:1}}
  return {forward:0,turn:0,vertical:-clamp((h.y-PAD_Y)/6+.14,.14,.85)}
 }
 return {forward:0,turn:0,vertical:0}
}
export function stepHelicopter(h,forward,turn,vertical,dt,occupied=true){
 dt=clamp(dt,0,.05);if(!dt)return
 if(h.parking){const cmd=autoCommand(h);forward=cmd.forward;turn=cmd.turn;vertical=cmd.vertical}
 if(!occupied){h.rotor=approach(h.rotor,0,dt*.55);return}
 const spooling=!(h.landed&&vertical<=0&&!h.parking)
 h.rotor=approach(h.rotor,spooling?1:(h.landed?.28:1),dt*.6)
 h.heading+=-clamp(turn,-1,1)*.83*dt*Math.max(.22,h.rotor)
 const alt=h.y-PAD_Y,d=padDistance(h),canMove=alt>2.7&&h.rotor>.68
 const target=canMove?clamp(forward,-1,1)*29:0
 h.speed=approach(h.speed,target,dt*(Math.abs(target)<Math.abs(h.speed)?8.0:5.0))
 const minAltitude=d<2.3?PAD_Y:PAD_Y+Math.min(28,4+d*.50)
 const vy=h.rotor>.62?clamp(vertical,-1,1)*(vertical>0?8:5):0
 h.verticalSpeed=approach(h.verticalSpeed,vy,dt*5.6)
 h.y=clamp(h.y+h.verticalSpeed*dt,Math.min(h.y,minAltitude),PAD_Y+150)
 if(h.y<=PAD_Y+.03&&d<2.3&&vertical<=0&&h.verticalSpeed<=0){h.y=PAD_Y;h.verticalSpeed=0;h.speed=0;h.landed=true;h.parking=false;h.stage='landed'}
 else if(h.y>PAD_Y+.12){h.landed=false}
 const nx=h.x+Math.sin(h.heading)*h.speed*dt,nz=h.z+Math.cos(h.heading)*h.speed*dt,nd=Math.hypot(nx-HELIPAD.x,nz-HELIPAD.z)
 const nextMin=nd<2.3?PAD_Y:PAD_Y+Math.min(28,4+nd*.5)
 if(nx>=-660&&nx<=660&&nz>=-690&&nz<=250&&(h.y>=nextMin-.06||nd<d)){
  h.x=nx;h.z=nz
 }else h.speed=approach(h.speed,0,dt*22)
 h.bank=approach(h.bank,clamp(turn,-1,1)*Math.min(.18,Math.abs(h.speed)*.008),dt*.7)
 h.pitch=approach(h.pitch,-Math.min(.15,Math.max(-.09,h.speed*.005)),dt*.5)
 return h
}
