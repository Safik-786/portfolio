// Road-to-lift pedestrian routes, grounded in the shared station layout.
// Each road-side opening is aligned with the landing, not the track centre.
import {TEMPLE_METRO_DROP_OFF} from './templeSiteLayout.js'
import {LANDMARK_ARRIVAL_PATHS} from './landmarkRoads.js'
import {METRO_STATIONS,stationPoint,METRO_STREET_RAMP_END} from './metroLayout.js'
const roadEntries={
 tower:[[-42,40],[-27,40]],
 coastal:[[250,60]],
 heritage:[[TEMPLE_METRO_DROP_OFF.x,TEMPLE_METRO_DROP_OFF.z]],
 mosque:[[650,-330]],
 innovation:[[470,-685]],
 entertainment:[[142,-685],[142,-842],[70,-842]],
 railway:[[-430,-685],[-430,-842],[-360,-842]],
 airport:[[-650,-520]],
}
export const metroAccessRoutes=METRO_STATIONS.map(station=>{
 const ramp=stationPoint(station,METRO_STREET_RAMP_END,20)
 return {station:station.id,points:[...roadEntries[station.id], [ramp.x,ramp.z]].filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.01),halfWidth:3.2}
})
function distanceToSegment(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
}
export const pedestrianAccessRoutes=[...metroAccessRoutes,...LANDMARK_ARRIVAL_PATHS]
export function metroAccessContains(x,z,margin=0){
 return pedestrianAccessRoutes.some(r=>r.points.slice(1).some((b,i)=>distanceToSegment(x,z,r.points[i],b)<=r.halfWidth+margin))
}
