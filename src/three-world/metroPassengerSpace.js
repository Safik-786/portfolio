import {METRO_COACH_X_SCALE,METRO_CABIN_THRESHOLD} from './metroCabinDimensions.js'
// Car-relative physical passenger movement. The complete three-coach
// consist is accessible through a wide, continuous central aisle.
export const PASSENGER_CAR_LENGTH=16
export const PASSENGER_CAR_OFFSETS=[-22,-6,10]
export const PASSENGER_HALF_WIDTH=1.36*METRO_COACH_X_SCALE
export const PASSENGER_DOOR_HALF=1.86*(16/13)/2
export const PASSENGER_AISLE_HALF=.925*METRO_COACH_X_SCALE
export const PASSENGER_GANGWAY_HALF=1.00*METRO_COACH_X_SCALE
export const PASSENGER_WALK_RADIUS=.22
export const PASSENGER_ENTRY_X=.85
export const PASSENGER_SEAT_X=(1.10*.8+.275)*METRO_COACH_X_SCALE
const scale=16/13
const minZ=PASSENGER_CAR_OFFSETS[0]-4.65*scale,maxZ=PASSENGER_CAR_OFFSETS[2]+2.9*scale
const seatRows=[-4.35,-3.46,-2.57,-1.68,1.68,2.57,3.46,4.35]
export const passengerCarAt=z=>Math.max(0,Math.min(2,Math.floor((z-PASSENGER_CAR_OFFSETS[0]+8)/16)))
const rowsFor=car=>seatRows.filter(z=>!(car===2&&z>2.9)&&!(car===0&&z< -4))
export function passengerContains(x,z,r=PASSENGER_WALK_RADIUS,{doorOpen=false,doorSide=1}={}){
 if(!Number.isFinite(x)||!Number.isFinite(z)||z<minZ+r||z>maxZ-r)return false
 const car=passengerCarAt(z),local=z-PASSENGER_CAR_OFFSETS[car],door=Math.abs(local)<=PASSENGER_DOOR_HALF-r
 if(door&&doorOpen&&Math.sign(x)===doorSide)return Math.abs(x)<=METRO_CABIN_THRESHOLD+.36-r
 if(Math.abs(x)>PASSENGER_HALF_WIDTH-r)return false
 if(Math.abs(local)>6.0*scale)return Math.abs(x)<=PASSENGER_GANGWAY_HALF-r
 const inSeatBand=rowsFor(car).some(v=>Math.abs(local-v*scale)<=.47*scale+r)
 if(inSeatBand&&Math.abs(x)>PASSENGER_AISLE_HALF-r)return false
 return true
}
// A valid doorway pose can become invalid when the train's doors close.
// Project just inside the nearest legal cabin passage before moving. This
// fixes the permanent lock-up caused by incremental steps from an invalid
// start; it never moves a player through a seat, wall, or into a driver cab.
export function recoverPassengerPosition(p,opts={},r=PASSENGER_WALK_RADIUS){
 if(passengerContains(p.x,p.z,r,opts))return {...p}
 const z=Math.max(minZ+r+.01,Math.min(maxZ-r-.01,p.z)),sign=Math.sign(p.x)||1
 for(let x=Math.min(Math.abs(p.x),PASSENGER_HALF_WIDTH-r-.01);x>=0;x-=.035)
  if(passengerContains(sign*x,z,r,opts))return {x:sign*x,z}
 return {x:0,z}
}
export function movePassenger(p,dx,dz,opts={},radius=PASSENGER_WALK_RADIUS){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055));let {x,z}=recoverPassengerPosition(p,opts,radius)
 for(let i=0;i<n;i++){let nx=x+dx/n,nz=z+dz/n;if(passengerContains(nx,nz,radius,opts)){x=nx;z=nz;continue}if(passengerContains(nx,z,radius,opts))x=nx;if(passengerContains(x,nz,radius,opts))z=nz;else if(Math.abs(dz)>1e-8){const q=recoverPassengerPosition({x,z:nz},opts,radius);if(Math.abs(q.z-nz)<1e-6&&Math.abs(q.x-x)<=Math.abs(dz/n)*3+.04&&passengerContains(q.x,q.z,radius,opts)){x=q.x;z=q.z}}}
 return {x,z}
}
export function passengerSeatLocations(){
 const seats=[]
 for(let car=0;car<3;car++)for(const side of [-1,1])for(const offset of rowsFor(car)){
  const z=PASSENGER_CAR_OFFSETS[car]+offset*scale,x=side*PASSENGER_SEAT_X
  seats.push({id:car+':'+side+':'+offset,car,x,z,approach:{x:side*.65,z},heading:-side*Math.PI/2,level:.08})
 }
 return seats
}
