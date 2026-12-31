import {MAP_LANDMARKS} from './landmarkMapData.js'
import {LOCAL_MAP_WIDTH,LOCAL_MAP_HEIGHT} from './mapTracking.js'

// At walking scale, only a few nearby miniatures are useful. Keep the
// player's arrow, route and essential local positions unobstructed.
export function walkingMiniatures(x,z,stationId=null,metroOnly=false,nextMetroId=null){
 const halfW=LOCAL_MAP_WIDTH/2,halfH=LOCAL_MAP_HEIGHT/2
 const used=[{x,z,r:48}],out=[]
 const near=MAP_LANDMARKS.filter(p=>p.id!=='nh316'&&(!metroOnly||p.kind==='metro')&&Math.abs(x-p.x)<halfW-36&&Math.abs(z-p.z)<halfH-36)
  .sort((a,b)=>(a.id==='metro:'+nextMetroId?-1000:a.id==='metro:'+stationId?-500:Math.hypot(a.x-x,a.z-z)+a.priority*26)-(b.id==='metro:'+nextMetroId?-1000:b.id==='metro:'+stationId?-500:Math.hypot(b.x-x,b.z-z)+b.priority*26))
 for(const p of near){
  if(out.length>=3)break
  const size=metroOnly?64:p.kind==='metro'||p.kind==='junction'?46:64,r=size*.58
  if(used.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+r))continue
  used.push({x:p.x,z:p.z,r});out.push({...p,size})
 }
 return out
}
export function walkingRouteDistance(destination,route,regionalGuide){
 if(!destination)return null
 if(!route&&!regionalGuide)return 'No route'
 const metres=Math.max(0,(route?.length??0)+(regionalGuide?.length??0))
 return metres>=1000?(metres/1000).toFixed(metres>=10000?0:1)+' km':Math.round(metres)+' m'
}
