import assert from 'node:assert/strict'
import {TEMPLE_DROP_OFF} from '../src/three-world/templeSiteLayout.js'
import {planDrivingRoute,ROAD_DESTINATIONS,routeSvgPath} from '../src/three-world/cityDirections.js'
import {canDrive,roadClearance} from '../src/three-world/roadLayout.js'
import {TELEPORT_LOCATIONS} from '../src/three-world/locationDirectory.js'
const temple=ROAD_DESTINATIONS.find(d=>d.id==='temple')
for(const start of [{x:34,z:48},{x:310,z:-230},{x:-650,z:-440},{x:580,z:-32}]){
 const route=planDrivingRoute(start,temple)
 assert(route&&route.points.length>=2,'connected road route')
 assert.match(routeSvgPath(route),/^M.*L/)
 assert.deepEqual(route.points.at(-1),TEMPLE_DROP_OFF)
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  if(length<.001)continue
  for(let k=0;k<=Math.ceil(length);k++){const t=k/Math.ceil(length),x=a.x+dx*t,z=a.z+dz*t;assert(roadClearance(x,z)>=2,'route never crosses sidewalk boundary');assert(canDrive(x,z,Math.atan2(dx,dz)),'physical car footprint fits route at '+x+','+z)}
 }
}
for(const s of ['landmark:temple','landmark:mosque','landmark:royal','airport','station:tower','room:skills','fuel','beach'])assert(TELEPORT_LOCATIONS.some(p=>p.id===s))
console.log('Road routing from multiple car positions to the actual temple drop-off and complete teleport catalogue PASS')

for(const destination of ROAD_DESTINATIONS){
 const route=planDrivingRoute({x:34,z:48},destination)
 assert(route,destination.name+' is connected from Saffix Tower car park')
 assert.deepEqual(route.points.at(-1),{x:destination.x,z:destination.z})
 for(let i=1;i<route.points.length;i++){
  const a=route.points[i-1],b=route.points[i],dx=b.x-a.x,dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.5))
  for(let k=0;k<=n;k++)assert(canDrive(a.x+dx*k/n,a.z+dz*k/n,Math.atan2(dx,dz)),destination.name+' car footprint path')
 }
 console.log(destination.name,Math.round(route.length)+'m road route PASS')
}
