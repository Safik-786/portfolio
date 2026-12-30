import {BBS_BUS_STOPS} from './bbsCityTransitLayout.js'
import {bbsCityRoadGround} from './bbsCityRoadScene.js'
import {mappedRoadAt,mappedFootSurface,BBS_ROAD_SURFACE_TOP} from './bbsRoadCorridors.js'
import {bbsStationRoadContains,bbsForecourtContains,BBS_PUBLIC_FORECOURT,BBS_ACCESS_Y} from '../intercity/bbsStationRoad.js'
const finite=h=>Number.isFinite(h)
const local=(b,x,z)=>({x:(x-b.center.x)*Math.cos(b.heading)-(z-b.center.z)*Math.sin(b.heading),z:(x-b.center.x)*Math.sin(b.heading)+(z-b.center.z)*Math.cos(b.heading)})
const world=(p,x,z)=>({x:p.x+Math.cos(p.heading)*x+Math.sin(p.heading)*z,z:p.z-Math.sin(p.heading)*x+Math.cos(p.heading)*z})
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const all=BBS_BUS_STOPS.flatMap(s=>s.bays)
export const BBS_BUS_WHEEL_X=1.57,BBS_BUS_WHEEL_Z=4.6
// Ground is resolved from the same road/shelter dimensions that are drawn.
// Each curb bay has one continuous paved support, above adjoining road
// layers (station road is .24m, not the old .04m bus datum).
export function createBbsBusGround({roadGroundOverride=null,busRise=()=>0,legacyStationRoad=true}={}){
 const bayTops=new Map()
 function bareHeight(x,z,expected=0){
  const bridge=busRise(x,z)
  if(bridge>.001)return BBS_ACCESS_Y+bridge
  const verge=legacyStationRoad&&expected<.35&&bbsStationRoadContains(x,z,-12.6)?.12:-Infinity
  // The new visible station plaza is a raised paved slab, not the old
  // landscaping below it. Respect its actual top in legacy station
  // scenes even when no custom north-bridge ground callback is provided.
  const forecourt=legacyStationRoad&&expected<.85&&bbsForecourtContains(x,z,0)?BBS_PUBLIC_FORECOURT.y-.002:-Infinity
  const onVerge=h=>Math.max(h,verge,forecourt)
  const h=roadGroundOverride?.(x,z,0)
  if(finite(h)&&Math.abs(h-expected)<.9)return onVerge(h)
  const m=mappedRoadAt(x,z,expected,0)
  const foot=mappedFootSurface(x,z,0,expected+BBS_ROAD_SURFACE_TOP)
  if(legacyStationRoad&&bbsStationRoadContains(x,z,0)&&expected<.85)return onVerge(BBS_ACCESS_Y)
  if(m)return onVerge(m.y+BBS_ROAD_SURFACE_TOP)
  if(foot)return onVerge(foot.y)
  const old=bbsCityRoadGround(x,z,0,expected+.08,legacyStationRoad)
  // Fallback walking collision intentionally uses an .08m datum; its
  // actual streamed asphalt mesh has top .007m. Tyres use the mesh.
  if(finite(old))return onVerge(Math.abs(old-.08)<1e-5?.007:old)
  const ground=onVerge(-Infinity);return finite(ground)?ground:null
 }
 for(const bay of all){
  let highest=.12
  const extension=bay.pavementExtension
  for(const x of [-5.9,-3.6,-1.8,0,1.8,2.08,...(extension?[extension.minX,(extension.minX+extension.maxX)/2]:[])])for(const z of [-11,-4.6,0,4.6,11]){
   if(extension&&x<extension.maxX&&(z<extension.minZ||z>extension.maxZ))continue
   const q=world({...bay.center,heading:bay.heading},x,z),h=bareHeight(q.x,q.z,0)
   if(finite(h)&&h<.50)highest=Math.max(highest,h)
  }
  bayTops.set(bay,highest+.022)
 }
 // Nearby tiny list of immutable bus bays; no raycaster or mesh traversal
 // inside the rendering loop, and the same values build the solids.
 function baySurface(x,z,r=0){
  let best=null
  for(const bay of all){
   if(Math.abs(x-bay.center.x)>18||Math.abs(z-bay.center.z)>18)continue
   const p=local(bay,x,z),top=bayTops.get(bay)
   if(p.x>=-2.075+r&&p.x<=2.075-r&&Math.abs(p.z)<=12-r)best=Math.max(best??-Infinity,top)
   const moved=bay.shelterShift.x!==0||bay.shelterShift.z!==0,ext=bay.pavementExtension
   if(p.x>=(moved?-5.125:-5.96)+r&&p.x<=-2.075-r&&Math.abs(p.z)<=12-r)best=Math.max(best??-Infinity,top+.10)
   if(ext&&p.x>=ext.minX+r&&p.x<=ext.maxX+r&&p.z>=ext.minZ+r&&p.z<=ext.maxZ-r)best=Math.max(best??-Infinity,top+.10)
   if(moved&&Math.abs(p.x-bay.shelterShift.x+4.9)<=1.05-r&&Math.abs(p.z-bay.shelterShift.z)<=6.5-r)best=Math.max(best??-Infinity,top+.11)
   if(p.x>=-2.205+r&&p.x<=-2.055-r&&Math.abs(p.z)<=12-r)best=Math.max(best??-Infinity,top+.15)
   if(p.x>=-2.62+r&&p.x<=-2.24-r&&Math.abs(p.z)<=9-r)best=Math.max(best??-Infinity,top+.1275)
  }
  return best
 }
 function support(x,z,expected){const bay=baySurface(x,z,0),road=bareHeight(x,z,expected)
  if(finite(bay)&&Math.abs(bay-expected)<.65)return Math.max(bay,road??-Infinity)
  return road
 }
 function pose(p){
  const bridge=busRise(p.x,p.z),expected=Math.max(bridge,p.rise??0),center=support(p.x,p.z,expected)??(expected+.079),contacts=[]
  // Measure both axles and both sides, rather than pitching the 14.8m
  // coach from the centerline alone. A grade-separated road must provide
  // its own height and grade instead of the underlying ground.
  for(const x of [-BBS_BUS_WHEEL_X,BBS_BUS_WHEEL_X])for(const z of [-BBS_BUS_WHEEL_Z,BBS_BUS_WHEEL_Z]){
   const q=world(p,x,z),height=support(q.x,q.z,expected+Math.tan(p.grade??0)*z)
   contacts.push({x,z,y:height??center+Math.tan(p.grade??0)*z})
  }
  const rear=(contacts[0].y+contacts[2].y)/2,front=(contacts[1].y+contacts[3].y)/2,left=(contacts[0].y+contacts[1].y)/2,right=(contacts[2].y+contacts[3].y)/2
  const pitch=clamp(Math.atan2(front-rear,2*BBS_BUS_WHEEL_Z),-.23,.23),roll=clamp(Math.atan2(right-left,2*BBS_BUS_WHEEL_X),-.12,.12)
  const sinP=Math.sin(pitch),cosP=Math.cos(pitch),sinR=Math.sin(roll)
  // Tilt and solve the actual local contact plane. Tiny independent axle
  // compliance makes all four tyres meet uneven curb transitions.
  const plane=c=>sinP*c.z+cosP*sinR*c.x
  const base=contacts.reduce((sum,c)=>sum+c.y-plane(c),0)/4+.012
  const wheels=contacts.map(c=>clamp((c.y+.012-base-plane(c))/(cosP*Math.cos(roll)),-.22,.22))
  return {...p,y:base,pitch,roll,wheels,contacts:contacts.map(c=>c.y)}
 }
 return {bayTop:bay=>bayTops.get(bay),baySurface,support,pose}
}
