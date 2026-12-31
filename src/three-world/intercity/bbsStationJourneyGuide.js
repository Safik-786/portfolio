import * as THREE from 'three'
import {findGroundRoute} from '../groundPath.js'
import {INTERCITY_BRIDGE as B,INTERCITY_PLATFORMS as P,INTERCITY_PLATFORM_HEIGHT as Y,INTERCITY_TICKET_KIOSKS,INTERCITY_HALL_COUNTERS,platformAt} from './intercityStationLayout.js'
import {RAIL_GATE_INNER_Z,RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import {bbsTerminalWorld} from './bbsStationRoad.js'

const nearestPlatform=p=>platformAt(p.x,p.z)??P.reduce((a,b)=>Math.abs(a.z-p.z)<Math.abs(b.z-p.z)?a:b)
const point=p=>[p.x,p.z],distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const flat=(start,end,support,y)=>findGroundRoute(start,end,(x,z)=>support(x,z,y)!==null,.45)
export function stationStreetPath(foot,target,support){return flat(point(foot),target,support,foot.y)}
// Bounded public-only recovery after the original planned path is blocked
// by a moving coach. Never change the fare gate, obstacle or support solver.
// A short candidate path is recomputed with an explicit work ceiling.
export function stationPublicDetour(foot,path,support){
 if(!path.length)return []
 const target=path.at(-1),start=point(foot)
 // Rejoin an original waypoint that is within the local search window.
 let end=0
 for(let i=0;i<path.length;i++){if(distance(start,path[i])<=18)end=i;else break}
 const goal=path[end]??target
 if(distance(start,goal)<.12||distance(start,goal)>18)return []
 const detour=findGroundRoute(start,goal,(x,z)=>distance(start,[x,z])<=20&&support(x,z,foot.y)!==null,.5,.11,420)
 return detour.length?[...detour,...path.slice(end+1)]:[]
}

// Build a staged path across actual stairs/deck. Never ask the flat planner
// to cross a track at platform height or traverse a raised bridge from below.
export function bbsPaidPlatformPath(foot,target,support){
 const current=nearestPlatform(foot),dest=nearestPlatform({x:target[0],z:target[1]}),upper=foot.y>=B.height-.23,stair=!upper&&foot.y>Y+.23
 if(!upper&&!stair&&current.number===dest.number)return flat(point(foot),target,support,Y)
 const path=[]
 if(upper)path.push([B.x,foot.z])
 else if(stair)path.push([B.x,current.z])
 else{
  const base=flat(point(foot),[30.7,current.z],support,Y);if(!base.length)return []
  path.push(...base,[B.x,current.z])
 }
 path.push([B.x,dest.z],[30.7,dest.z])
 const final=flat([30.7,dest.z],target,support,Y);if(!final.length)return []
 path.push(...final);return path
}
export function bbsExitGatePath(foot,support){return bbsPaidPlatformPath(foot,[0,RAIL_GATE_INNER_Z],support)}
export function bbsEntryGatePath(foot,support){return stationStreetPath(foot,[0,RAIL_GATE_OUTER_Z],support)}
// The nearest mathematical counter edge can be behind a self-service
// kiosk. Choose only measured public approaches with an actual clear route.
export function bbsTicketGuidePath(foot,support){
 const desk=INTERCITY_HALL_COUNTERS[0],front=desk.z+desk.d/2
 const candidates=[...INTERCITY_TICKET_KIOSKS.map(k=>[k.approach.x,k.approach.z]),[-19,front+.85],[-15,front+.85]]
 candidates.sort((a,b)=>distance(point(foot),a)-distance(point(foot),b))
 for(const q of candidates){if(support(q[0],q[1],foot.y)===null)continue;const path=stationStreetPath(foot,q,support);if(path.length)return path}
 return []
}
export function guideInfo(foot,path,label,support){
 if(!path.length||!label)return null
 const next=path[0],p=point(foot),d=distance(p,next)
 let pos=p,h=null
 // Keep the arrow on the same supported stair tread when the next longer
 // look-ahead is above the avatar's permitted step height.
 for(const reach of [.8,.36,.18]){const look=Math.min(reach,d*.8);pos=d>.001?[p[0]+(next[0]-p[0])*look/d,p[1]+(next[1]-p[1])*look/d]:p;h=support(pos[0],pos[1],foot.y);if(h!==null)break}
 return {label,next:[...next],target:[...path.at(-1)],distance:Math.round(path.reduce((n,q,i)=>n+distance(i?path[i-1]:p,q),0)),heading:Math.atan2(next[0]-p[0],next[1]-p[1]),marker:h===null?null:{x:pos[0],z:pos[1],y:h+.085}}
}
// The arrow follows the exact first collision-planned waypoint, in the
// terminal's own rotating world frame; it cannot point through a closed door.
export function makeStationGuideArrow(parent){
 const root=new THREE.Group();root.name='BBS station live walking arrow';root.visible=false;parent.add(root)
 const shape=new THREE.Shape();for(const [i,[x,z]] of [[-.20,-.48],[-.20,.07],[-.44,.07],[0,.57],[.44,.07],[.20,.07],[.20,-.48]].entries())i?shape.lineTo(x,z):shape.moveTo(x,z);shape.closePath()
 const geo=new THREE.ShapeGeometry(shape),white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,depthWrite:false}),blue=new THREE.MeshBasicMaterial({color:0x2677ea,side:THREE.DoubleSide,depthWrite:false})
 const a=new THREE.Mesh(geo,white),b=new THREE.Mesh(geo,blue);for(const o of [a,b]){o.rotation.x=Math.PI/2;o.renderOrder=7;root.add(o)}a.scale.setScalar(1.14);b.position.y=.008
 let heading=null
 return {root,set(info,dt){root.visible=!!info?.marker;if(!root.visible){heading=null;return}root.position.set(info.marker.x,info.marker.y,info.marker.z);heading=heading===null?info.heading:heading+Math.atan2(Math.sin(info.heading-heading),Math.cos(info.heading-heading))*Math.min(1,.2+dt*12);root.rotation.y=heading},release(){root.removeFromParent();geo.dispose();white.dispose();blue.dispose()}}
}

// Keep the detailed station ready in memory but do not traverse/render its
// meshes while the player rides through another city district. Hysteresis
// prevents visibility oscillation at the boundary; the guide has its own
// lightweight frame and remains available at remote bus bays.
const bbsCenter=bbsTerminalWorld(0,0)
export const BBS_STATION_VISIBILITY=Object.freeze({show:650,hide:780})
export function bbsStationVisible(observer,wasVisible=true){
 if(!observer)return wasVisible
 const d=Math.hypot(observer.x-bbsCenter.x,observer.z-bbsCenter.z)
 return d<=(wasVisible?BBS_STATION_VISIBILITY.hide:BBS_STATION_VISIBILITY.show)
}
