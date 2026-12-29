// Wider 3.4m body, generous standing aisles and door floor match
// the actual four-platform station, and stop at known carriage positions.
export const TRAIN_TYPES={
 blue:{id:'blue',name:'Blue Sleeper Express',color:0x185899,accent:0xacc7d4,carLength:20,cars:5,speed:45,seatWidth:.53},
 vande:{id:'vande',name:'Vande Bharat Express',color:0xf7f5ef,accent:0xe87322,carLength:20,cars:5,speed:70,seatWidth:.58},
}
export const INTERCITY_BODY_HALF=1.70
export const INTERCITY_FLOOR=.92
export const INTERCITY_CAR_LENGTH=20
export const INTERCITY_CAR_OFFSETS=[-40,-20,0,20,40]
export const INTERCITY_DOORS=[-8.2,8.2]
export function trainCarAt(z){return Math.max(0,Math.min(4,Math.floor((z+50)/20)))}
export function trainDoorAt(z,r=.25){const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)];return INTERCITY_DOORS.some(d=>Math.abs(local-d)<=.93-r)}
export function trainAisleHalf(type,z){
 const local=Math.abs(z-INTERCITY_CAR_OFFSETS[trainCarAt(z)])
 // Clear between the last berth/seat row and each vestibule; bridge plates
 // and surrounds share this same width on both sides of every connection.
 if(local>=9.55)return .79
 if(local>=8.95)return .79+(9.55-local)*(.55/.60)
 if(local>=7.40)return 1.34
 if(local>=6.9)return (type==='blue'?.64:.63)+(local-6.9)*((type==='blue'?.70:.71)/.5)
 return type==='blue'?.64:.63
}
export function trainWalkable(type,x,z,r=.24,{doors=false,side=1}={}){
 if(z<=-49+r||z>=(type==='blue'?29.40:49)-r)return false
 const local=z-INTERCITY_CAR_OFFSETS[trainCarAt(z)]
 const extra=doors&&Math.sign(x)===side&&trainDoorAt(z,r)?.46:0
 const half=extra?INTERCITY_BODY_HALF+extra:Math.min(INTERCITY_BODY_HALF,trainAisleHalf(type,z)+r)
 return Math.abs(x)<=half-r+1e-8
}
export function recoverTrainPosition(type,position,opts={},radius=.24){
 const max=type==='blue'?29.40:49,z=Math.max(-49+radius+.01,Math.min(max-radius-.01,position.z))
 if(trainWalkable(type,position.x,z,radius,opts))return {x:position.x,z}
 const sign=Math.sign(position.x),maxX=trainAisleHalf(type,z)
 return {x:sign*Math.min(Math.abs(position.x),maxX-.015),z}
}
export function trainFurniture(type){
 const list=[]
 for(let car=0;car<(type==='blue'?4:5);car++){
  const c=INTERCITY_CAR_OFFSETS[car]
  if(type==='blue'){
   for(const z of [-5.8,-2.9,0,2.9,5.8])for(const side of [-1,1]){
    const x=side*1.27
    list.push({id:type+':'+car+':'+side+':'+z+':seat',kind:'seat',car,x,z:c+z,heading:-side*Math.PI/2,level:.08,approach:{x:side*.57,z:c+z}})
    for(const level of [0,1,2])list.push({id:type+':'+car+':'+side+':'+z+':berth'+level,kind:'sleep',car,x,z:c+z,heading:0,level:.48+level*.66,approach:{x:side*.57,z:c+z}})
   }
  }else{
   for(let row=0;row<9;row++)for(const side of [-1,1]){
    const z=-6.1+row*1.55,x=side*1.24,heading=0
    list.push({id:type+':'+car+':'+side+':'+row+':seat',kind:'seat',car,x,z:c+z,heading,level:.08,approach:{x:side*.56,z:c+z}})
    list.push({id:type+':'+car+':'+side+':'+row+':recline',kind:'recline',car,x,z:c+z,heading,level:.08,approach:{x:side*.56,z:c+z}})
   }
  }
 }
 return list
}
