import {bbsStationExteriorBlocks} from '../intercity/bbsStationExterior.js'
import * as THREE from 'three'
import {OLD_TOWN_POINTS,OLD_TOWN_LENGTH,OLD_TOWN_EXIT,OLD_TOWN_GATE_LATERAL,OLD_TOWN_STOPS,OLD_TOWN_ROAD_NETWORK,OLD_TOWN_LINGARAJ as L,OLD_TOWN_BINDU_SAGAR as B,OLD_TOWN_STATE_MUSEUM as M,OLD_TOWN_BBS as S,OLD_TOWN_RAVI_TALKIES as R,OLD_TOWN_KALPANA as K,oldTownAt,OLD_TOWN_RETURN_POINTS,OLD_TOWN_RETURN_LENGTH,OLD_TOWN_RETURN_MERGE,oldTownReturnAt} from './oldTownRoute.js'
import {buildLingarajArchitecture} from './lingarajArchitecture.js'
import {platformLayout,buildLingarajPublicPlatform} from './lingarajPublic.js'
import {buildBinduSagar,pointInRing,ringDistance} from './binduSagarGeometry.js'
import {buildStateMuseum} from './oldTownMuseum.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const ORIGIN=L.mainSanctum
const eastEnd={x:(L.worshipBuilding[0].x+L.worshipBuilding[7].x)/2,z:(L.worshipBuilding[0].z+L.worshipBuilding[7].z)/2}
const axis=Math.atan2(L.mainSanctum.z-eastEnd.z,eastEnd.x-L.mainSanctum.x)
const eastGate=L.eastGateReference
export const LINGARAJ_PUBLIC_PLATFORM=platformLayout(L.publicViewpoint,axis)
const modelHeading=Math.atan2(M.publicApproach.x-M.center.x,M.publicApproach.z-M.center.z)
const museumModelCenter={x:M.center.x-Math.sin(modelHeading)*9,z:M.center.z-Math.cos(modelHeading)*9}
const museumLocal=(x,z)=>{const a=x-museumModelCenter.x,b=z-museumModelCenter.z,c=Math.cos(modelHeading),s=Math.sin(modelHeading);return {x:c*a-s*b,z:s*a+c*b}}
const stationHeading=Math.atan2(S.publicApproach.x-S.center.x,S.publicApproach.z-S.center.z)
const stationOrigin={x:S.entrancePhotoReference.x+Math.sin(stationHeading)*4,z:S.entrancePhotoReference.z+Math.cos(stationHeading)*4}
const stationLocal=(x,z)=>{const a=x-stationOrigin.x,b=z-stationOrigin.z,c=Math.cos(stationHeading),s=Math.sin(stationHeading);return {x:c*a-s*b,z:s*a+c*b}}
const edgeDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
export function oldTownRoadDistance(x,z){let best=Infinity;for(const e of OLD_TOWN_ROAD_NETWORK)for(let i=1;i<e.points.length;i++)best=Math.min(best,edgeDistance(x,z,e.points[i-1],e.points[i]));return best}
const blocks=[L.precinct,B.outer,M.precinct]
function blocked(x,z,r=0){return blocks.some(p=>pointInRing(x,z,p)||ringDistance(x,z,p)<r)||Math.hypot(x-S.center.x,z-S.center.z)<80+r}
const protectedGround=(x,z,r)=>pointInRing(x,z,L.precinct)||ringDistance(x,z,L.precinct)<.83+r||pointInRing(x,z,B.outer)||ringDistance(x,z,B.outer)<.25+r
const amenities=[]
const siteStops=OLD_TOWN_STOPS.map(o=>({...o,heading:oldTownAt(o.distance).heading,walkable(x,z,r=.25){
 if(protectedGround(x,z,r)||amenities.some(a=>a.stopId===o.id&&Math.abs(x-a.x)<a.halfX+r&&Math.abs(z-a.z)<a.halfZ+r))return false
 const p={x,z},around=D(p,o.park)
 if(o.id==='lingaraj')return around<23&&oldTownRoadDistance(x,z)<10.8||D(p,eastGate)<10&&around<26
 if(o.id==='lingaraj-view'){
  const lay=LINGARAJ_PUBLIC_PLATFORM,local=lay.toLocal(x,z)
  if(lay.walkable(x,z,r))return true
  if(local.x>=lay.stair.minX-r&&local.x<=lay.platform.maxX+r&&Math.abs(local.z)<lay.platform.maxZ+r)return false
  // Clear public pedestrian apron around the raised outside viewpoint.
  return around<34&&local.z<lay.platform.maxZ+.1&&oldTownRoadDistance(x,z)<16||local.x>=lay.stair.minX-3&&local.x<=8.7&&local.z>=-6.4&&local.z<=-3.7||D(p,lay.bottom)<7
 }
 if(o.id==='bindu-sagar')return around<42&&(oldTownRoadDistance(x,z)<12||ringDistance(x,z,B.outer)<5.0)
 if(o.id==='state-museum'){
  const l=museumLocal(x,z)
  if(Math.abs(l.x)<34+r&&Math.abs(l.z)<24+r||Math.abs(l.x)<9.25+r&&l.z>=24-r&&l.z<=29.6+r||Math.hypot(l.x,l.z-44)<4+r)return false
  for(const s of [-1,1])if(Math.abs(l.x-s*18)<6+r&&Math.abs(l.z-41)<10+r||Math.abs(l.x-s*7.9)<1.4+r&&Math.abs(l.z-34.8)<1.4+r||Math.abs(l.x-s*5.4)<.9+r&&Math.abs(l.z-55)<.9+r)return false
  return around<85&&(pointInRing(x,z,M.precinct)||oldTownRoadDistance(x,z)<11)
 }
 if(o.id==='bhubaneswar-station'){
  const l=stationLocal(x,z)
  // Public station forecourt; railway platform boarding remains the
  // existing intercity mode until the cross-mode transfer is integrated.
  return !bbsStationExteriorBlocks(l.x,l.z,r)&&around<65&&l.z>=-3.3+r&&(Math.abs(l.x)<32||oldTownRoadDistance(x,z)<10)
 }
 return around<30&&oldTownRoadDistance(x,z)<10.0
 },walkHeight(x,z){return o.id==='lingaraj-view'?LINGARAJ_PUBLIC_PLATFORM.height(x,z):.08},inside:()=>false}))
// Place fictional visitor conveniences on free roadside space, never
// on mapped protected footprints, the driving lane or the stair approach.
for(const stop of siteStops){
 if(stop.id==='lingaraj-view')continue
 const kinds=stop.id==='lingaraj'?['flowers','car']:stop.id==='ravi-talkies'||stop.id==='kalpana'?['stall','car']:['car']
 for(const kind of kinds){
  let found=null
  for(let radius of [8,10,13,16,20,24]){
   for(let j=0;j<24;j++){
    const a=2*Math.PI*j/24,p={x:stop.park.x+Math.cos(a)*radius,z:stop.park.z+Math.sin(a)*radius}
    if(!stop.walkable(p.x,p.z,.6)||oldTownRoadDistance(p.x,p.z)<6.4||amenities.some(a=>D(p,a)<7)||protectedGround(p.x,p.z,3))continue
    if(kind==='car'&&stop.id==='state-museum'&&pointInRing(p.x,p.z,M.precinct))continue
    if(kind==='car'&&stop.id==='bhubaneswar-station'&&stationLocal(p.x,p.z).z<4)continue
    if(![-2.4,2.4].every(a=>[-1.5,1.5].every(b=>stop.walkable(p.x+a,p.z+b,.2))))continue
    found={...p,kind,stopId:stop.id,heading:stop.heading,halfX:kind==='car'?2.4:1.7,halfZ:kind==='car'?2.4:1.4};break
   }
   if(found)break
  }
  if(found)amenities.push(found)
 }
}
export const OLD_TOWN_VISIT_AMENITIES=amenities
export const OLD_TOWN_VISIT_STOPS=siteStops
export const OLD_TOWN_VISIT_ORIGIN=ORIGIN
function createLand(parent){
 const all=[...OLD_TOWN_POINTS,...OLD_TOWN_RETURN_POINTS],minX=Math.min(...all.map(p=>p.x))-180,maxX=Math.max(...all.map(p=>p.x))+180,minZ=Math.min(...all.map(p=>p.z))-180,maxZ=Math.max(...all.map(p=>p.z))+180
 const xy=p=>new THREE.Vector2(p.x-ORIGIN.x,-(p.z-ORIGIN.z))
 const sh=new THREE.Shape([{x:minX,z:minZ},{x:maxX,z:minZ},{x:maxX,z:maxZ},{x:minX,z:maxZ}].map(xy));sh.holes.push(new THREE.Path(B.outer.map(xy)))
 const g=new THREE.ShapeGeometry(sh),mat=new THREE.MeshStandardMaterial({color:0xa9aa93,roughness:1,side:THREE.DoubleSide}),mesh=new THREE.Mesh(g,mat);mesh.name='Urban land with actual lake cutout';mesh.rotation.x=-Math.PI/2;mesh.position.y=-.025;parent.add(mesh)
 return {release(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}
export function makeOldTownScene(parent){
 const root=new THREE.Group();root.name='Bhubaneswar · connected Old Town heritage district';parent.add(root)
 const land=createLand(root)
 const toLocal=p=>{const x=p.x-ORIGIN.x,z=p.z-ORIGIN.z,c=Math.cos(axis),s=Math.sin(axis);return {x:c*x-s*z,z:s*x+c*z}}
 const polygon=L.precinct.slice(0,-1).map(toLocal),bounds={minX:Math.min(...polygon.map(p=>p.x)),maxX:Math.max(...polygon.map(p=>p.x)),minZ:Math.min(...polygon.map(p=>p.z)),maxZ:Math.max(...polygon.map(p=>p.z))}
 const temple=buildLingarajArchitecture(root,{center:{x:0,z:0},mainCenter:{x:0,z:0},angle:axis,bounds,precinctPolygon:polygon,gatePoint:toLocal(eastGate)})
 const view=buildLingarajPublicPlatform(root,LINGARAJ_PUBLIC_PLATFORM,ORIGIN)
 const lake=buildBinduSagar(root,{ring:B.outer.slice(0,-1),island:B.innerIslands[0]?.slice(0,-1),origin:ORIGIN,approach:B.shoreApproach})
 const museum=buildStateMuseum(root,{center:museumModelCenter,origin:ORIGIN,heading:modelHeading})
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true});station.root.position.set(stationOrigin.x-ORIGIN.x,0,stationOrigin.z-ORIGIN.z);station.root.rotation.y=stationHeading;root.add(station.root)
 const urban=createOldTownUrban(root,{origin:ORIGIN,at:oldTownAt,length:OLD_TOWN_LENGTH,stops:siteStops,pointBlocked:blocked,nearRoad:oldTownRoadDistance,network:OLD_TOWN_ROAD_NETWORK,amenities})
 return {root,temple:temple.root,view:view.root,lake:lake.root,museum:museum.root,station:station.root,setOrigin(origin){root.position.set(ORIGIN.x-origin.x,0,ORIGIN.z-origin.z)},release(){for(const p of [urban,station,museum,lake,view,temple,land])p.release();root.removeFromParent()}}
}
export const OLD_TOWN_DESTINATION={id:'old-town',name:'Bhubaneswar Old Town',road:'Bhubaneswar · heritage city roads',exit:OLD_TOWN_EXIT,entryLateral:OLD_TOWN_GATE_LATERAL,length:OLD_TOWN_LENGTH,center:L.mainSanctum,park:siteStops.at(-1).park,points:OLD_TOWN_POINTS,at:oldTownAt,stops:siteStops,returnAt:oldTownReturnAt,returnLength:OLD_TOWN_RETURN_LENGTH,returnPoints:OLD_TOWN_RETURN_POINTS,merge:OLD_TOWN_RETURN_MERGE,walkable:siteStops[0].walkable,inside:()=>false,makeScene:makeOldTownScene}
