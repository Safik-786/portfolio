// Passenger coordinates remain relative to the articulated consist even
// when the world moves. Longitudinal values are metres, car centre offsets.
export const PASSENGER_CAR_LENGTH=16
export const PASSENGER_CAR_OFFSETS=[-22,-6,10]
export const PASSENGER_HALF_WIDTH=1.36
export const PASSENGER_DOOR_HALF=1.86*(16/13)/2
const scale=16/13
export const passengerCarAt=z=>Math.max(0,Math.min(2,Math.floor((z-PASSENGER_CAR_OFFSETS[0]+8)/16)))
export function passengerContains(x,z,r=.25,{doorOpen=false,doorSide=1}={}){
 const car=passengerCarAt(z),local=z-PASSENGER_CAR_OFFSETS[car]
 // No walking into the forward driver's cab or outside the rear nose.
 if(z<PASSENGER_CAR_OFFSETS[0]-4.65*scale+r||z>PASSENGER_CAR_OFFSETS[2]+2.9*scale-r)return false
 // In the central aisle and door vestibule, seats have physical obstacles.
 if(Math.abs(local)<=PASSENGER_DOOR_HALF-r&&doorOpen&&Math.sign(x)===doorSide)return Math.abs(x)<=1.65-r
 if(Math.abs(x)>PASSENGER_HALF_WIDTH-r)return false
 if(Math.abs(local)>6.1*scale)return Math.abs(x)<=.56-r
 const inSeatBand=Math.abs(local)>=1.23*scale-r&&Math.abs(local)<=4.89*scale+r
 if(inSeatBand&&Math.abs(x)>.71-r)return false
 return true
}
export function movePassenger(p,dx,dz,opts={},radius=.25){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let x=p.x,z=p.z
 for(let i=0;i<n;i++){let nx=x+dx/n,nz=z+dz/n;if(passengerContains(nx,nz,radius,opts)){x=nx;z=nz;continue}if(passengerContains(nx,z,radius,opts))x=nx;if(passengerContains(x,nz,radius,opts))z=nz}
 return {x,z}
}
export function passengerSeatLocations(){
 const seats=[]
 for(let car=0;car<3;car++)for(const side of [-1,1])for(const offset of [-4.35,-3.46,-2.57,-1.68,1.68,2.57,3.46,4.35]){
  if(car===2&&offset>2.9||car===0&&offset< -4)continue
  const z=PASSENGER_CAR_OFFSETS[car]+offset*scale,x=side*(car===2?1.04:1.06)
  seats.push({id:car+':'+side+':'+offset,car,x,z,approach:{x:side*.40,z},heading:-side*Math.PI/2,level:.08})
 }
 return seats
}
