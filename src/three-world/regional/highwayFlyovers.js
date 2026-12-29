// Authored grade-separated junctions, not surveyed engineering structures.
import {highwayAt,HIGHWAY_CROSS_SECTION as S} from './regionalRoute.js'
import {SAKHIGOPAL_EXIT} from './sakhigopalRoute.js'
import {DASIA_EXIT} from './dasiaRoute.js'
import {PIPILI_EXIT} from './pipiliRoute.js'
import {DHAULI_EXIT} from './dhauliRoute.js'
export const FLYOVER_JUNCTIONS=[SAKHIGOPAL_EXIT,DASIA_EXIT,PIPILI_EXIT,DHAULI_EXIT].map(exit=>({exit,start:exit+25,center:exit+145,end:exit+265,serviceStart:exit-18,serviceEnd:exit+308}))
export const SERVICE_HALF=3.25, SERVICE_OFFSET=S.halfWidth+5.5
const smooth=t=>t*t*(3-2*t)
export function highwayElevation(d){
 const f=FLYOVER_JUNCTIONS.find(f=>d>f.start&&d<f.end)
 if(!f)return 0
 const delta=Math.abs(d-f.center)
 return 6.1*smooth(Math.max(0,Math.min(1,(120-delta)/100)))
}
export const highwayGrade=d=>Math.atan2(highwayElevation(d+.5)-highwayElevation(d-.5),1)
export function serviceOffset(f,d,side){
 const a=Math.max(0,Math.min(1,(d-f.serviceStart)/43,(f.serviceEnd-d)/43))
 return side*(S.halfWidth-2+ (SERVICE_OFFSET-S.halfWidth+2)*smooth(a))
}
export function serviceRoadPoint(f,d,side){return highwayAt(d,serviceOffset(f,d,side))}
export const FLYOVER_SERVICE_PATHS=FLYOVER_JUNCTIONS.flatMap(f=>{
 const ds=[...Array.from({length:Math.ceil((f.serviceEnd-f.serviceStart)/4)+1},(_,i)=>f.serviceStart+(f.serviceEnd-f.serviceStart)*i/Math.ceil((f.serviceEnd-f.serviceStart)/4)),f.center].sort((a,b)=>a-b)
 return [...[-1,1].map(side=>({id:'service-'+f.exit+'-'+side,f,points:ds.map(d=>serviceRoadPoint(f,d,side))})),{id:'cross-'+f.exit,f,points:[highwayAt(f.center,-SERVICE_OFFSET),highwayAt(f.center,SERVICE_OFFSET)]}]
})
