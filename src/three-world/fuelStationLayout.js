export const FUEL_STOP={x:47.5,z:-248,apron:{minX:25,maxX:70,minZ:-260,maxZ:-234},store:{x:47.5,z:-266.5,w:39,d:11.8},pumps:[{x:35,z:-248,w:1.55,d:6.3},{x:59,z:-248,w:1.55,d:6.3}],columns:[{x:28,z:-241},{x:28,z:-255},{x:67,z:-241},{x:67,z:-255}]}
export const FUEL_COLLIDERS=[...FUEL_STOP.pumps.map(p=>[p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2]),...FUEL_STOP.columns.map(p=>[p.x-.6,p.x+.6,p.z-.6,p.z+.6])]
export const fuelStopReserved=(x,z,r=0)=>x>=24-r&&x<=74+r&&z>=-273-r&&z<=-233+r
