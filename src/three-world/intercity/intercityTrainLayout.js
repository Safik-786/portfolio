// One coordinate system for coach shell, furniture, avatar clearance, doors
// and station boarding. A long coach fits inside the 112m platform.
export const INTERCITY_BODY_HALF=1.92
export const INTERCITY_FLOOR=.92
export const INTERCITY_CAR_LENGTH=22
export const INTERCITY_CAR_HALF=INTERCITY_CAR_LENGTH/2
export const INTERCITY_CAR_OFFSETS=Array.from({length:5},(_,i)=>(i-2)*INTERCITY_CAR_LENGTH)
export const INTERCITY_DOORS=[-9.15,9.15]
export const PRIVATE_CAB_DOOR_Z=7.9
export const PRIVATE_CAB_DOOR_HALF=.54
export const PRIVATE_CAB_CAR=4
export const INTERCITY_PLATFORM_EDGE=2.05
export const INTERCITY_BAY_CENTERS=[-6.5,-3.9,-1.3,1.3,3.9,6.5]
export const INTERCITY_VANDE_ROWS=Array.from({length:10},(_,i)=>(i-4.5)*1.55)
export const TRAIN_TYPES={
 blue:{id:'blue',name:'Blue Sleeper Express',color:0x185899,accent:0xacc7d4,carLength:INTERCITY_CAR_LENGTH,cars:5,speed:45,seatWidth:.66},
 vande:{id:'vande',name:'Vande Bharat Express',color:0xf7f5ef,accent:0xe87322,carLength:INTERCITY_CAR_LENGTH,cars:5,speed:70,seatWidth:.60},
}
export const passengerCoachCount=type=>type==='blue'?4:5
export const trainMinZ=-INTERCITY_CAR_OFFSETS.at(-1)-INTERCITY_CAR_HALF+.65
export const trainMaxZ=type=>INTERCITY_CAR_OFFSETS[passengerCoachCount(type)-1]+INTERCITY_CAR_HALF-.65
export function trainCarAt(z){return Math.max(0,Math.min(4,Math.floor((z+INTERCITY_CAR_HALF-INTERCITY_CAR_OFFSETS[0])/INTERCITY_CAR_LENGTH)))}
export function trainDoorAt(z,r=.25){const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)];return INTERCITY_DOORS.some(d=>Math.abs(local-d)<=.93-r)}
export function trainAisleCenter(type){
 return type==='blue'?.53:0
}
// Bounds describe usable avatar centres; the real berth edges sit beyond
// the radius. In sleeper bays the aisle is offset from the transverse berths.
export function trainAisleBounds(type,z,r=.24){
 const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)],a=Math.abs(local)
 if(a>=10.55)return {min:-.94+r,max:.94-r}
 if(a>=9.95){const half=.94+(10.55-a)*(.72/.60);return {min:-half+r,max:half-r}}
 if(a>=8.3)return {min:-1.66+r,max:1.66-r}
 const inner=type==='blue'?{min:-.10+r,max:1.18-r}:{min:-.60+r,max:.60-r}
 if(a>=7.4){const t=(a-7.4)/.9;return {min:inner.min+(-1.66+r-inner.min)*t,max:inner.max+(1.66-r-inner.max)*t}}
 if(type==='blue'){
  const bay=INTERCITY_BAY_CENTERS.reduce((a,b)=>Math.abs(local-a)<Math.abs(local-b)?a:b)
  // The open centre of a main compartment is walkable too. Berths and
  // partitions themselves remain solid; no invisible wall in the aisle.
  const delta=Math.abs(local-bay),open=Math.max(0,Math.min(1,(.62-r-delta)/.15))
  return {min:inner.min+(-1.73+r-inner.min)*open,max:inner.max}
 }
 return inner
}
export function trainAisleHalf(type,z){const b=trainAisleBounds(type,z);return (b.max-b.min)/2}
export function trainWalkable(type,x,z,r=.24,{doors=false,side=1}={}){
 if(!Number.isFinite(x)||!Number.isFinite(z)||z<=trainMinZ+r||z>=trainMaxZ(type)-r)return false
 const b=trainAisleBounds(type,z,r)
 if(doors&&trainDoorAt(z,r)){if(side<0)b.min=-INTERCITY_BODY_HALF-.44+r;else b.max=INTERCITY_BODY_HALF+.44-r}
 return x>=b.min-1e-8&&x<=b.max+1e-8
}
export function recoverTrainPosition(type,position,opts={},radius=.24){
 const z=Math.max(trainMinZ+radius+.01,Math.min(trainMaxZ(type)-radius-.01,position.z))
 if(trainWalkable(type,position.x,z,radius,opts))return {x:position.x,z}
 const b=trainAisleBounds(type,z,radius)
 if(opts.doors&&trainDoorAt(z,radius)){if(opts.side<0)b.min=-INTERCITY_BODY_HALF-.44+radius;else b.max=INTERCITY_BODY_HALF+.44-radius}
 return {x:Math.max(b.min+.015,Math.min(b.max-.015,position.x)),z}
}
export function sleeperBerths(){
 const list=[]
 for(let car=0;car<passengerCoachCount('blue');car++)for(let bay=0;bay<INTERCITY_BAY_CENTERS.length;bay++){
  const c=INTERCITY_CAR_OFFSETS[car],z0=c+INTERCITY_BAY_CENTERS[bay],base=bay*8
  for(let stack=0;stack<2;stack++)for(let tier=0;tier<3;tier++){
   const z=z0+(stack===0?-.86:.86)
   list.push({id:'blue:'+car+':'+(base+stack*3+tier+1),car,bay,number:base+stack*3+tier+1,tier,side:'main',x:-.99,z,heading:Math.PI/2,level:.48+tier*.66,approach:{x:.53,z},label:['Lower','Middle','Upper'][tier]+' berth'})
  }
  for(let tier=0;tier<2;tier++)list.push({id:'blue:'+car+':'+(base+7+tier),car,bay,number:base+7+tier,tier,side:'side',x:1.51,z:z0,heading:0,level:.48+tier*1.28,approach:{x:.72,z:z0},label:tier?'Side upper':'Side lower'})
 }
 return list
}
export function trainFurniture(type){
 if(type==='blue')return sleeperBerths().flatMap(f=>[
  {...f,id:f.id+':sleep',kind:'sleep'},
  ...(f.tier===0?[{...f,id:f.id+':seat',kind:'seat',heading:f.side==='side'?-Math.PI/2:(f.number%8===1?0:Math.PI),level:.08}]:[])
 ])
 const list=[]
 for(let car=0;car<5;car++)for(let row=0;row<INTERCITY_VANDE_ROWS.length;row++)for(let column=0;column<4;column++){
  const z=INTERCITY_CAR_OFFSETS[car]+INTERCITY_VANDE_ROWS[row],x=[-1.53,-.91,.91,1.53][column],number=row*4+column+1,side=Math.sign(x)
  const f={car,bay:row,number,x,z,heading:0,level:.08,approach:{x:side*.36,z},label:'Seat '+number}
  for(const kind of ['seat','recline'])list.push({...f,id:'vande:'+car+':'+number+':'+kind,kind})
 }
 return list
}
