// Train dimensions are game-authored. The 3.15m body and door floor match
// the actual four-platform station, and stop at known carriage positions.
export const TRAIN_TYPES={
 blue:{id:'blue',name:'Blue Sleeper Express',color:0x185899,accent:0xacc7d4,carLength:20,cars:5,speed:45,seatWidth:.53},
 vande:{id:'vande',name:'Vande Bharat Express',color:0xf7f5ef,accent:0xe87322,carLength:20,cars:5,speed:70,seatWidth:.58},
}
export const INTERCITY_BODY_HALF=1.58
export const INTERCITY_FLOOR=.92
export const INTERCITY_CAR_LENGTH=20
export const INTERCITY_CAR_OFFSETS=[-40,-20,0,20,40]
export const INTERCITY_DOORS=[-8.2,8.2]
export function trainCarAt(z){return Math.max(0,Math.min(4,Math.floor((z+50)/20)))}
export function trainDoorAt(z,r=.25){const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)];return INTERCITY_DOORS.some(d=>Math.abs(local-d)<=.82-r)}
export function trainWalkable(type,x,z,r=.24,{doors=false,side=1}={}){
 if(z<=-49+r||z>=(type==='blue'?29.40:49)-r||Math.abs(x)>INTERCITY_BODY_HALF-r+(doors&&Math.sign(x)===side&&trainDoorAt(z,r)?.46:0))return false
 const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)]
 if(Math.abs(local)>8.85)return Math.abs(x)<=.59-r
 if(trainDoorAt(z,r))return Math.abs(x)<=INTERCITY_BODY_HALF-r+(doors&&Math.sign(x)===side?.46:0)
 // Conventional sleeper coach has center walkway and open bay throats.
 if(type==='blue')return Math.abs(x)<=.69-r
 // Forward-facing seat pairs leave the clear center aisle.
 return Math.abs(x)<=.64-r
}
export function trainFurniture(type){
 const list=[]
 for(let car=0;car<(type==='blue'?4:5);car++){
  const c=INTERCITY_CAR_OFFSETS[car]
  if(type==='blue'){
   for(const z of [-5.8,-2.9,0,2.9,5.8])for(const side of [-1,1]){
    const x=side*1.07
    list.push({id:type+':'+car+':'+side+':'+z+':seat',kind:'seat',car,x,z:c+z,heading:-side*Math.PI/2,level:.08,approach:{x:side*.37,z:c+z}})
    for(const level of [0,1,2])list.push({id:type+':'+car+':'+side+':'+z+':berth'+level,kind:'sleep',car,x,z:c+z,heading:0,level:.48+level*.66,approach:{x:side*.37,z:c+z}})
   }
  }else{
   for(let row=0;row<9;row++)for(const side of [-1,1]){
    const z=-6.1+row*1.55,x=side*.97,heading=0
    list.push({id:type+':'+car+':'+side+':'+row+':seat',kind:'seat',car,x,z:c+z,heading,level:.08,approach:{x:side*.35,z:c+z}})
    list.push({id:type+':'+car+':'+side+':'+row+':recline',kind:'recline',car,x,z:c+z,heading,level:.08,approach:{x:side*.35,z:c+z}})
   }
  }
 }
 return list
}
