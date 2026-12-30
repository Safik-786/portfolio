import {makeBbsOuterLighting,stationLightClearance} from './bbsStationLighting.js'
import {makeBbsStationLandscape,landscapeWalkClearance,landscapeBlockClearance,landscapeSurface,landscapeReserved} from './bbsStationLandscape.js'
import {bbsStationExteriorBlocks} from './bbsStationExterior.js'
import {intercityYardSurface} from './intercityStationLayout.js'
import {RAIL_GATE_OUTER_Z} from './intercityFareAccess.js'
import * as THREE from 'three'
import {nearBbsMappedRoads} from '../regional/bbsRoadCorridors.js'
import {OLD_TOWN_BBS,OLD_TOWN_RETURN_POINTS} from '../regional/oldTownRoute.js'
import {REGIONAL_RAIL_LENGTH,regionalRailwayAt,regionalRailwayNearest} from '../regional/regionalRailwayRoute.js'

const terminal=regionalRailwayAt(REGIONAL_RAIL_LENGTH,1)
const heading=terminal.heading-Math.PI/2
const c=Math.cos(heading),s=Math.sin(heading)
const cx=terminal.x+terminal.nx*57,cz=terminal.z+terminal.nz*57
export const bbsTerminalWorld=(x,z)=>({x:cx+c*x+s*z,z:cz-s*x+c*z})
export const bbsTerminalLocal=(x,z)=>({x:(x-cx)*c-(z-cz)*s,z:(x-cx)*s+(z-cz)*c})
// Fictional terminal in this game's compact alignment has its concourse
// east of track 3. Connect it around the north end of the modelled tracks
// to the actual mapped west-forecourt road, without an at-grade crossing.
const gate=bbsTerminalWorld(0,15.8)
const authored=[gate,bbsTerminalWorld(0,29),{x:cx+34,z:cz-145},{x:terminal.x-74,z:cz-155},{x:terminal.x-79,z:cz-74},OLD_TOWN_BBS.publicApproach]
function soften(points){const out=[points[0]];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];out.push({x:.75*a.x+.25*b.x,z:.75*a.z+.25*b.z},{x:.25*a.x+.75*b.x,z:.25*a.z+.75*b.z})}return [...out,points.at(-1)]}
export const BBS_STATION_CONNECTOR_POINTS=Object.freeze(soften(soften(authored)))
export const BBS_STATION_ACCESS_POINTS=Object.freeze([...BBS_STATION_CONNECTOR_POINTS,...OLD_TOWN_RETURN_POINTS.slice(1)])
export const BBS_ACCESS_Y=.24
// Physically paved extension of the actual station forecourt (existing
// forecourt ends at local z=17). Broad public ground joins metro anchor z=29.
export const BBS_PUBLIC_FORECOURT=Object.freeze({halfWidth:30,near:17,far:34,y:BBS_ACCESS_Y})
// Separate off-street short-stay parking court. Positive local x lies along
// the east approach; the existing car-share hub (-21,25), station zebra,
// metro and two bus bays stay outside this reservation. Two wide throats
// connect the court to the public boulevard, without using a bus pull-off.
export const BBS_STATION_PARKING=Object.freeze({
 lot:{x0:40,x1:86,z0:6.5,z1:22.4},
 mouths:[{x0:40,x1:46.5,z0:20.5,z1:32},{x0:79.5,x1:86,z0:20.5,z1:33}],
 walks:[{x0:28.5,x1:86.8,z0:21.7,z1:24.8},{x0:36.8,x1:40.8,z0:4.1,z1:24.8},{x0:36.8,x1:86.8,z0:4.1,z1:7.2},{x0:85.3,x1:88.6,z0:4.1,z1:24.8}],
 stalls:Array.from({length:9},(_,i)=>({x0:46.7+i*3.05,x1:46.7+(i+1)*3.05,z0:6.8,z1:12.6})),
 dropoffs:Array.from({length:3},(_,i)=>({x0:47.6+10*i,x1:56.2+10*i,z0:18.8,z1:22.05})),
 accessible:{x0:74.5,x1:78.5,z0:6.8,z1:12.6},accessAisle:{x0:78.5,x1:80.1,z0:6.8,z1:12.6}
})
function rectClearance(p,r){const dx=Math.max(r.x0-p.x,p.x-r.x1),dz=Math.max(r.z0-p.z,p.z-r.z1);return dx>0||dz>0?-Math.hypot(Math.max(0,dx),Math.max(0,dz)):-Math.max(dx,dz)}
export function bbsStationParkingClearance(x,z,foot=false){
 const p=bbsTerminalLocal(x,z);if(p.x<25||p.x>93||p.z<0||p.z>37)return -Infinity
 const a=BBS_STATION_PARKING;return Math.max(...[a.lot,...a.mouths,...(foot?a.walks:[])].map(q=>rectClearance(p,q)))
}
// Low rails terminate before both real driveway crossing openings. The
// narrow raised separator/refuge median is between the parking promenade
// and boulevard, not in the existing bus or car through lane.
export const BBS_STATION_PROTECTION=Object.freeze({
 medians:[{a:[52,24.52],b:[60,24.78],radius:.22},{a:[60,24.78],b:[68,25.06],radius:.22},{a:[68,25.06],b:[75,25.62],radius:.22}],
 rails:[
  {a:[39,4.28],b:[87.9,4.28],radius:.10},
  {a:[88.33,4.53],b:[88.33,23.55],radius:.10},
  {a:[37.02,7.35],b:[37.02,20.65],radius:.10},
  {a:[52.22,24.53],b:[60,24.78],radius:.10,median:true},
  {a:[60,24.78],b:[68,25.06],radius:.10,median:true},
  {a:[68,25.06],b:[74.78,25.60],radius:.10,median:true},
  // At the actual outer eastern station corner, before the promenade
  // connection at z=22.4–24.8. No rail across the entrance or bus path.
  {a:[29.85,17.55],b:[29.85,20.3],radius:.10}
 ]
})
function segmentError(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p.x-a[0]-dx*t,p.z-a[1]-dz*t)}
export function bbsStationBarrierClearance(x,z){
 const p=bbsTerminalLocal(x,z),garden=Math.min(landscapeBlockClearance(p.x,p.z),stationLightClearance(p.x,p.z));if(p.x<27||p.x>92||p.z<1||p.z>28)return garden
 const f=BBS_STATION_PROTECTION;return Math.min(garden,...[...f.medians,...f.rails].map(r=>segmentError(p,r.a,r.b)-r.radius))
}
export const bbsStationBarrierAt=(x,z,r=.24)=>bbsStationBarrierClearance(x,z)<r
// The protected raised walkway is only 6cm above the road (a gentle
// 1:13 maximum ramp over 1.2m). It lowers to the original public datum across each
// driveway, every stall threshold and the station forecourt. The geometry
// renderer samples this same grade function, never a floating plane.
export function bbsStationParkingGrade(x,z){
 const p=bbsTerminalLocal(x,z),a=BBS_STATION_PARKING,road=Math.max(...[a.lot,...a.mouths].map(q=>rectClearance(p,q)))
 const ramp=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)}
 return BBS_ACCESS_Y+.06*ramp(-road/1.2)*ramp((p.x-30)/1.2)
}
export const bbsStationParkingSurface=(x,z,r=.24)=>bbsStationParkingClearance(x,z,true)>=r&&!bbsStationBarrierAt(x,z,r)?bbsStationParkingGrade(x,z):null
export function bbsStationLandscapeSurface(x,z,r=.24){const p=bbsTerminalLocal(x,z);return bbsStationBarrierAt(x,z,r)?null:landscapeSurface(p.x,p.z,r)}
export function bbsStationLandscapeClearance(x,z){const p=bbsTerminalLocal(x,z);return Math.min(landscapeWalkClearance(p.x,p.z),bbsStationBarrierClearance(x,z))}
export function bbsStationSiteReserved(x,z,r=0){const p=bbsTerminalLocal(x,z);return bbsStationParkingClearance(x,z,true)>-r||landscapeReserved(p.x,p.z,r)}
export function bbsForecourtContains(x,z,r=.24){const p=bbsTerminalLocal(x,z),a=BBS_PUBLIC_FORECOURT;return Math.abs(p.x)<=a.halfWidth-r&&p.z>=a.near-r&&p.z<=a.far-r}
export function bbsPublicRailTerminalSurface(x,z,r=.24){const p=bbsTerminalLocal(x,z);if(bbsStationExteriorBlocks(p.x,p.z,r)||bbsStationBarrierAt(x,z,r))return null;if(bbsForecourtContains(x,z,r))return BBS_ACCESS_Y;if(p.z<RAIL_GATE_OUTER_Z||p.z>17+r)return null;return intercityYardSurface(p.x,p.z,BBS_ACCESS_Y,r,true)}
// This connector originally curved past the BBS rail buffer. The optional
// northward railway passes beneath it, so preserve the road's x/z shape but
// add a smooth grade-separated crossing in the extension-enabled scene.
const connectorChain=[0];for(let i=1;i<BBS_STATION_CONNECTOR_POINTS.length;i++)connectorChain.push(connectorChain.at(-1)+Math.hypot(BBS_STATION_CONNECTOR_POINTS[i].x-BBS_STATION_CONNECTOR_POINTS[i-1].x,BBS_STATION_CONNECTOR_POINTS[i].z-BBS_STATION_CONNECTOR_POINTS[i-1].z))
const crossingIndex=BBS_STATION_CONNECTOR_POINTS.findIndex((p,i)=>i>0&&p.x<terminal.x&&BBS_STATION_CONNECTOR_POINTS[i-1].x>=terminal.x)
const crossA=BBS_STATION_CONNECTOR_POINTS[crossingIndex-1],crossB=BBS_STATION_CONNECTOR_POINTS[crossingIndex],crossT=(terminal.x-crossA.x)/(crossB.x-crossA.x)
const crossing=connectorChain[crossingIndex-1]+crossT*(connectorChain[crossingIndex]-connectorChain[crossingIndex-1])
// Preserve the bus bays and forecourt at the start, then smoothly open the
// station boulevard to two full lanes plus side access space. Narrow again
// before the grade-separated deck; the existing bridge and mapped junction
// remain on their original alignment and datum.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export const bbsStationRoadHalf=d=>4+2*smooth((d-36)/19)*(1-smooth((d-78)/22))
export const bbsStationFootHalf=d=>bbsStationRoadHalf(d)+1.4
const bridgeRise=d=>{const t=Math.max(0,Math.min(1,(Math.abs(d-crossing)-22)/94));return 8.1*(1-t*t*(3-2*t))}
function connectorNearest(x,z){
 let best={error:Infinity,distance:0}
 for(let i=1;i<BBS_STATION_CONNECTOR_POINTS.length;i++){
  const a=BBS_STATION_CONNECTOR_POINTS[i-1],b=BBS_STATION_CONNECTOR_POINTS[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))),error=Math.hypot(x-a.x-t*dx,z-a.z-t*dz)
  if(error<best.error)best={error,distance:connectorChain[i-1]+t*(connectorChain[i]-connectorChain[i-1])}
 }
 return best
}
export function bbsPublicConnectorGround(x,z,r=.24,northExtension=true){
 if(bbsStationBarrierAt(x,z,r))return null
 if(bbsForecourtContains(x,z,r))return BBS_ACCESS_Y
 const parking=bbsStationParkingSurface(x,z,r);if(parking!==null)return parking
 const garden=bbsStationLandscapeSurface(x,z,r);if(garden!==null)return garden
 const p=connectorNearest(x,z),len=connectorChain.at(-1),rise=northExtension?bridgeRise(p.distance):0
 if(p.error<bbsStationFootHalf(p.distance)-r)return BBS_ACCESS_Y+rise
 // Real rendered flat landscaped shoulder. Do not extend the verge across
 // elevated bridge parapets, railway track envelopes, or into unrelated
 // mapped road houses at the outer junction. The visible grass has support.
 const flat=!northExtension||bridgeRise(p.distance-5)<.02&&bridgeRise(p.distance+5)<.02
 if(flat&&p.distance<len-14&&p.error<18-r&&regionalRailwayNearest(x,z).error>=16)return .12
 return null
}
export function bbsNorthBridgeGround(x,z,r=.24){if(bbsStationBarrierAt(x,z,r))return null;return bbsPublicConnectorGround(x,z,r,true)??(bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null)}
export function bbsFlatPublicGround(x,z,r=.24){if(bbsStationBarrierAt(x,z,r))return null;return bbsPublicConnectorGround(x,z,r,false)??(bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null)}
export const bbsNorthBridgeBusRise=(x,z)=>{const p=connectorNearest(x,z);return p.error<bbsStationFootHalf(p.distance)?bridgeRise(p.distance):0}

// Physical road projection shared by the new regional vehicle transfer and
// the existing grade-separated BBS rail visitor connection.
export function bbsStationConnectorAt(x,z,height=null,foot=false){
 if(Math.abs(x-gate.x)>300||Math.abs(z-gate.z)>260)return null
 let best=null
 for(let i=1;i<BBS_STATION_CONNECTOR_POINTS.length;i++){
  const a=BBS_STATION_CONNECTOR_POINTS[i-1],b=BBS_STATION_CONNECTOR_POINTS[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(len*len||1))),error=Math.hypot(x-a.x-dx*t,z-a.z-dz*t),distance=connectorChain[i-1]+t*len,y=BBS_ACCESS_Y+bridgeRise(distance),roadY=y-.085
  if(height!=null&&Math.abs(roadY-height)>.95)continue
  const half=foot?bbsStationFootHalf(distance):bbsStationRoadHalf(distance),clearance=half-error
  if(!best||error<best.distance)best={id:'old-town',distance:error,along:0,heading:Math.atan2(dx,dz),x,z,y:roadY,surfaceY:y,grade:Math.atan2(bridgeRise(distance+.8)-bridgeRise(distance-.8),1.6),mapped:true,returnPath:false,clearance,half}
 }
 const parking=bbsStationParkingClearance(x,z,foot)
 if(parking>=0&&(height==null||Math.abs(height-(BBS_ACCESS_Y-.085))<=.95)&&(!best||parking>best.clearance)){
  const t=bbsTerminalLocal(x,z),alongMouth=t.z>22.4||t.x<46.5||t.x>79.5
  const surfaceY=foot?bbsStationParkingGrade(x,z):BBS_ACCESS_Y;return {id:'old-town',distance:0,along:0,heading:heading+(alongMouth?0:Math.PI/2),x,z,y:surfaceY-.085,surfaceY,grade:0,mapped:true,returnPath:false,clearance:Math.min(parking,bbsStationBarrierClearance(x,z)),half:foot?3.5:3.25,parking:true}
 }
 if(foot&&(height===null||height<.8)){const g=bbsStationLandscapeClearance(x,z);if(g>=0&&(!best||g>best.clearance)){const y=bbsStationLandscapeSurface(x,z,0);if(y!==null)return {id:'old-town',distance:0,along:0,heading,x,z,y:y-.085,surfaceY:y,grade:0,mapped:true,returnPath:false,clearance:g,half:1.5,landscape:true}}}
 if(best&&(height===null||height<.8))best.clearance=Math.min(best.clearance,bbsStationBarrierClearance(x,z))
 return best
}
export function bbsStationRoadContains(x,z,r=.24){
 if(bbsStationBarrierAt(x,z,r))return false
 if(bbsStationParkingClearance(x,z,true)>=r||bbsStationLandscapeClearance(x,z)>=r)return true
 const nearest=connectorNearest(x,z);if(nearest.error<bbsStationFootHalf(nearest.distance)-r)return true
 const radius=5.4-r
 if(radius<0)return false
 for(let i=1;i<BBS_STATION_ACCESS_POINTS.length;i++){
  const a=BBS_STATION_ACCESS_POINTS[i-1],b=BBS_STATION_ACCESS_POINTS[i],dx=b.x-a.x,dz=b.z-a.z
  const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
  if(Math.hypot(x-a.x-f*dx,z-a.z-f*dz)<radius)return true
 }
 return false
}
export function makeBbsStationRoad(parent,{northExtension=false,fleetReserved=null,connectorOnly=false}={}){
 const root=new THREE.Group();root.name='Bhubaneswar station connected NH316 access road';parent.add(root)
 const origin=terminal,landscape=makeBbsStationLandscape(root,bbsTerminalWorld,origin),lighting=makeBbsOuterLighting(root,bbsTerminalWorld,origin)
 const source=connectorOnly?BBS_STATION_CONNECTOR_POINTS:BBS_STATION_ACCESS_POINTS
 // Every road cross-section is sampled at the same 2m maximum interval
 // as its smooth width taper and vertical profile. Filled round joins
 // eliminate invisible wedge gaps between the asphalt and walking surface.
 const path=source.flatMap((a,i,all)=>{const b=all[i+1];if(!b)return [a];const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2);return Array.from({length:n},(_,j)=>({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n}))})
 const chain=[0];for(let i=1;i<path.length;i++)chain.push(chain.at(-1)+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z))
 const rise=p=>northExtension?bbsNorthBridgeBusRise(p.x,p.z):0
 const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.93,side:THREE.DoubleSide,...extra})
 function mesh(name,v,idx,color,extra={}){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,material(color,extra));m.name=name;root.add(m);return m}
 function vertex(v,p,y,dx=0,dz=0){const i=v.length/3;v.push(p.x-origin.x+dx,y,p.z-origin.z+dz);return i}
 function quad(idx,a,b,c,d){idx.push(a,b,c,c,b,d)}
 function ribbon(name,width,y,color,verge=false){
  const v=[],idx=[]
  const top=i=>y+(verge?0:rise(path[i]))
  const w=i=>typeof width==='function'?width(chain[i]):width
  for(let i=1;i<path.length;i++){
   if(verge&&(rise(path[i-1])>.02||rise(path[i])>.02))continue
   const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l
   const aa=vertex(v,a,top(i-1),nx*w(i-1),nz*w(i-1)),ab=vertex(v,a,top(i-1),-nx*w(i-1),-nz*w(i-1))
   const ba=vertex(v,b,top(i),nx*w(i),nz*w(i)),bb=vertex(v,b,top(i),-nx*w(i),-nz*w(i));quad(idx,aa,ba,ab,bb)
  }
  for(let i=0;i<path.length;i++){
   if(verge&&(rise(path[i])>.02||rise(path[Math.max(0,i-1)])>.02||rise(path[Math.min(path.length-1,i+1)])>.02))continue
   const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
   const before=Math.atan2(p.z-a.z,p.x-a.x),after=Math.atan2(b.z-p.z,b.x-p.x)
   if(i>0&&i<path.length-1&&Math.abs(Math.atan2(Math.sin(after-before),Math.cos(after-before)))<.001)continue
   // Round joints use only the two exterior sectors. Same exact-radius
   // buffer as the walking/vehicle clearance, no protruding miter corners.
   const angle=i===0?after:i===path.length-1?before:before
   let delta=i===0?Math.PI:i===path.length-1?Math.PI:Math.atan2(Math.sin(after-before),Math.cos(after-before)),base=i===0?angle+Math.PI/2:i===path.length-1?angle-Math.PI/2:angle+(delta>0?-Math.PI/2:Math.PI/2)
   const n=Math.ceil(Math.abs(delta)/(.13)),center=vertex(v,p,top(i));let prev=null
   for(let j=0;j<=n;j++){const t=base+delta*j/n,k=vertex(v,p,top(i),Math.cos(t)*w(i),Math.sin(t)*w(i));if(prev!==null)idx.push(center,prev,k);prev=k}
  }
  return mesh(name,v,idx,color)
 }
 const f=BBS_PUBLIC_FORECOURT,corner=[[-f.halfWidth,f.near],[f.halfWidth,f.near],[-f.halfWidth,f.far],[f.halfWidth,f.far]].map(([x,z])=>bbsTerminalWorld(x,z)),pverts=corner.flatMap(p=>[p.x-origin.x,f.y-.002,p.z-origin.z])
 mesh('Continuous BBS station public forecourt extension',pverts,[0,2,1,1,2,3],0xd6cfb9,{polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2})
 ribbon('landscaped access road verge',18,.12,0x81936b,true)
 ribbon('pedestrian pavement · Connected broad public promenade and flush pavements',bbsStationFootHalf,BBS_ACCESS_Y,0xbfbab0)
 ribbon('continuous connected public road',bbsStationRoadHalf,BBS_ACCESS_Y+.015,0x42484d)
 // Continuous narrow edge lines, dashed two-way central separation and a
 // visible pedestrian crossing at the forecourt. All are one static mesh.
 const mv=[],mi=[]
 function crossSection(d,off){
  let i=1;while(i<chain.length-1&&chain[i]<d)i++
  const a=path[i-1],b=path[i],l=chain[i]-chain[i-1],u=Math.max(0,Math.min(1,(d-chain[i-1])/(l||1))),dx=(b.x-a.x)/(l||1),dz=(b.z-a.z)/(l||1),p={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}
  return vertex(mv,p,BBS_ACCESS_Y+.027+rise(p),-dz*off,dx*off)
 }
 function stripe(a,b,left,right){if(b<=a)return;const n=Math.ceil((b-a)/1.5);for(let k=0;k<n;k++){const p=a+(b-a)*k/n,q=a+(b-a)*(k+1)/n;quad(mi,crossSection(p,left(p)),crossSection(q,left(q)),crossSection(p,right(p)),crossSection(q,right(q)))}}
 const length=chain.at(-1)
 for(const side of [-1,1])stripe(11,length,d=>side*(bbsStationRoadHalf(d)-.28)-.065,d=>side*(bbsStationRoadHalf(d)-.28)+.065)
 for(let d=13;d<length-.4;d+=10)stripe(d,Math.min(d+4,length),()=>-.07,()=>.07)
 // Pedestrian crossing is painted, flush and traversable, not a fake speed
 // bump or obstruction. It sits before the busy bus/metro approach turn.
 for(let d=5.2;d<8;d+=.65)stripe(d,d+.34,()=>-3.3,()=>3.3)
 mesh('BBS painted road edge lines, dashed lane guidance and public zebra crossing',mv,mi,0xe6e3d8)
 // Raised, solid court pavement on the same datum as the existing
 // forecourt and through road. Painted bays are not decorative obstacles.
 const pk=BBS_STATION_PARKING,parkingGroup=new THREE.Group();parkingGroup.name='Dedicated BBS visitor pickup and parking';root.add(parkingGroup)
 function parkingRects(name,rects,y,color,solid=false){
  const v=[],idx=[]
  for(const r of rects){
   const corners=[[r.x0,r.z0],[r.x1,r.z0],[r.x0,r.z1],[r.x1,r.z1]].map(([x,z])=>bbsTerminalWorld(x,z))
   const t=corners.map(p=>vertex(v,p,y));quad(idx,t[0],t[2],t[1],t[3])
   if(solid){const b=corners.map(p=>vertex(v,p,.015));for(const [i,j] of [[0,1],[1,3],[3,2],[2,0]])quad(idx,t[i],b[i],t[j],b[j])}
  }
  const m=mesh(name,v,idx,color);parkingGroup.add(m);return m
 }
 // Subdivide the walk surface at each ramp. Top and side faces are solid,
 // matching the actual elevation sampled by the pedestrian controller.
 const wv=[],wi=[]
 for(const r of pk.walks){
  const nx=Math.ceil((r.x1-r.x0)/.25),nz=Math.ceil((r.z1-r.z0)/.25),base=wv.length/3
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const p=bbsTerminalWorld(r.x0+(r.x1-r.x0)*i/nx,r.z0+(r.z1-r.z0)*j/nz);vertex(wv,p,bbsStationParkingGrade(p.x,p.z))
   if(i<nx&&j<nz){const k=base+i*(nz+1)+j;quad(wi,k,k+nz+1,k+1,k+nz+2)}
  }
  const outline=[[r.x0,r.z0,r.x1,r.z0],[r.x1,r.z0,r.x1,r.z1],[r.x1,r.z1,r.x0,r.z1],[r.x0,r.z1,r.x0,r.z0]]
  for(const [x0,z0,x1,z1] of outline){const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/.25);for(let j=0;j<n;j++){
   const u=j/n,t=(j+1)/n,p=bbsTerminalWorld(x0+(x1-x0)*u,z0+(z1-z0)*u),q=bbsTerminalWorld(x0+(x1-x0)*t,z0+(z1-z0)*t)
   quad(wi,vertex(wv,p,bbsStationParkingGrade(p.x,p.z)),vertex(wv,p,.015),vertex(wv,q,bbsStationParkingGrade(q.x,q.z)),vertex(wv,q,.015))
  }}
 }
 parkingGroup.add(mesh('pedestrian pavement · protected station parking promenade',wv,wi,0xcac6b8))
 parkingRects('continuous connected public road · off-street pickup and parking court',[pk.lot,...pk.mouths],BBS_ACCESS_Y+.016,0x444a4e,true)
 const white=[],yellow=[],line=(a,x0,x1,z0,z1)=>a.push({x0,x1,z0,z1})
 for(const s of pk.stalls){line(white,s.x0-.055,s.x0+.055,s.z0,s.z1);line(white,s.x0,s.x1,s.z1-.06,s.z1+.06)}
 const edge=pk.stalls.at(-1);line(white,edge.x1-.055,edge.x1+.055,edge.z0,edge.z1)
 for(const s of pk.dropoffs){line(yellow,s.x0,s.x1,s.z0-.06,s.z0+.06);line(yellow,s.x0-.06,s.x0+.06,s.z0,s.z1);line(yellow,s.x1-.06,s.x1+.06,s.z0,s.z1);line(yellow,s.x0,s.x1,s.z1-.06,s.z1+.06)}
 const q=pk.accessible;line(white,q.x0,q.x1,q.z1-.06,q.z1+.06);line(white,q.x0-.06,q.x0+.06,q.z0,q.z1);line(white,q.x1-.06,q.x1+.06,q.z0,q.z1)
 // Pedestrian crossing paint continues the promenade at both driveway
 // mouths. No raised barrier in a designated crossing or on a bus route.
 for(const m of pk.mouths)for(let x=m.x0+.3;x<m.x1-.2;x+=.6)line(white,x,x+.31,22.65,24.55)
 for(const x of [40.1,85.9])line(yellow,x-.05,x+.05,6.65,20.4)
 const markingY=BBS_ACCESS_Y+.027
 parkingRects('Parking stall markings and pedestrian driveway crossings',white,markingY,0xf0ede4)
 parkingRects('Short-stay pickup bay markings and curb edge',yellow,markingY,0xe5b74a)
 parkingRects('Accessible parking blue bay',[{x0:q.x0+.13,x1:q.x1-.13,z0:q.z0+.13,z1:q.z1-.13}],BBS_ACCESS_Y+.023,0x386b93)
 // Accessible transfer aisle: diagonal hatch is real geometry, not text.
 const hv=[],hi=[],a=pk.accessAisle
 for(let z=a.z0+.15;z<a.z1-.75;z+=.65){
  const p=[[a.x0+.13,z],[a.x1-.13,z+.52],[a.x0+.13,z+.14],[a.x1-.13,z+.66]].map(([x,z])=>vertex(hv,bbsTerminalWorld(x,z),markingY));quad(hi,p[0],p[2],p[1],p[3])
 }
 parkingGroup.add(mesh('Accessible parking transfer aisle diagonal hatch',hv,hi,0xf0ede4))
 const av=[],ai=[]
 function arrow(x,z,dx,dz){const coords=[[-1.5,-.20],[.25,-.20],[.25,-.65],[1.45,0],[.25,.65],[.25,.20],[-1.5,.20]],v=coords.map(([a,b])=>vertex(av,bbsTerminalWorld(x+a*dx-b*dz,z+a*dz+b*dx),markingY));ai.push(v[0],v[1],v[6],v[1],v[5],v[6],v[2],v[3],v[4])}
 arrow(43.25,27,0,-1);arrow(57.5,15.7,1,0);arrow(72,15.7,1,0);arrow(82.75,27,0,1)
 parkingGroup.add(mesh('Pickup court painted circulation arrows',av,ai,0xf0ede4))
 const protection=BBS_STATION_PROTECTION,cv=[],ci=[]
 // Curved separator follows the boulevard width taper rather than eating
 // into either through lane or the adjacent accessible promenade. Each
 // physical curb capsule is the exact collision segment with round ends.
 for(const r of protection.medians){
  const [a,b]=[r.a,r.b],angle=Math.atan2(b[1]-a[1],b[0]-a[0]),points=[]
  for(let i=0;i<=12;i++){const t=angle-Math.PI/2+i*Math.PI/12;points.push([b[0]+Math.cos(t)*r.radius,b[1]+Math.sin(t)*r.radius])}
  for(let i=0;i<=12;i++){const t=angle+Math.PI/2+i*Math.PI/12;points.push([a[0]+Math.cos(t)*r.radius,a[1]+Math.sin(t)*r.radius])}
  const top=points.map(([x,z])=>vertex(cv,bbsTerminalWorld(x,z),BBS_ACCESS_Y+.14)),bottom=points.map(([x,z])=>vertex(cv,bbsTerminalWorld(x,z),.015))
  for(let i=1;i<top.length-1;i++)ci.push(top[0],top[i],top[i+1])
  for(let i=0;i<top.length;i++){const j=(i+1)%top.length;quad(ci,top[i],bottom[i],top[j],bottom[j])}
 }
 parkingGroup.add(mesh('Raised pedestrian refuge median · solid round curb',cv,ci,0xcfbea0))
 const postGeo=new THREE.CylinderGeometry(1,1,1,10),barGeo=new THREE.BoxGeometry(),railM=material(0x879799,{metalness:.55,roughness:.44}),posts=[],bars=[],bases=[]
 const o=new THREE.Object3D(),put=(list,x,y,z,w,h,d,yaw=0)=>{const p=bbsTerminalWorld(x,z);o.position.set(p.x-origin.x,y,p.z-origin.z);o.rotation.set(0,yaw,0);o.scale.set(w,h,d);o.updateMatrix();list.push(o.matrix.clone())}
 for(const r of protection.rails){
  const [a,b]=[r.a,r.b],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/2.0),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
  const p=bbsTerminalWorld(...a),q=bbsTerminalWorld(...b),yaw=Math.atan2(q.x-p.x,q.z-p.z),median=r.median,baseAt=(x,z)=>{const p=bbsTerminalWorld(x,z);return median?BBS_ACCESS_Y+.14:bbsForecourtContains(p.x,p.z,0)?BBS_ACCESS_Y:bbsStationParkingGrade(p.x,p.z)}
  for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,base=baseAt(x,z);put(posts,x,base+.48,z,.065,.96,.065);put(bases,x,base+.017,z,.10,.034,.10);if(i<n){const mx=x+dx*l/n/2,mz=z+dz*l/n/2;for(const y of [.43,.91])put(bars,mx,baseAt(mx,mz)+y,mz,.065,.055,l/n+.018,yaw)}}
 }
 const railBatch=(name,geometry,items,mat)=>{const m=new THREE.InstancedMesh(geometry,mat,items.length);m.name=name;items.forEach((q,i)=>m.setMatrixAt(i,q));m.computeBoundingSphere();parkingGroup.add(m)}
 railBatch('Anchored low stainless pedestrian railing posts',postGeo,posts,railM);railBatch('Connected continuous low pedestrian guard rails',barGeo,bars,railM);railBatch('Physical grounded railing footings',postGeo,bases,material(0x7b837f))
 // Tactile guidance is geometric raised studs, only ~5mm high. Discontinuous
 // warning mats terminate before drive throats and remain completely flush
 // in the actual pedestrian travel direction through designated crossings.
 const dots=[],tactileGeo=new THREE.CylinderGeometry(.034,.039,.006,7),tactileMat=material(0xd6ad57)
 const addStud=(x,z)=>{const p=bbsTerminalWorld(x,z);if(bbsStationBarrierAt(p.x,p.z,.04))return;put(dots,x,bbsStationParkingGrade(p.x,p.z)+.005,z,1,1,1)}
 for(let x=29.1;x<86.5;x+=.29)for(const z of [23.08,23.34])if(!pk.mouths.some(m=>x>m.x0-.6&&x<m.x1+.6))addStud(x,z)
 for(let x=38.1;x<86.2;x+=.39)for(const z of [5.35,5.6])addStud(x,z)
 for(const m of pk.mouths)for(const x of [m.x0-.65,m.x0-.38,m.x1+.38,m.x1+.65])for(let z=22.8;z<24.2;z+=.24)addStud(x,z)
 railBatch('Raised tactile guide and curb crossing warning studs',tactileGeo,dots,tactileMat)


 if(northExtension){
  const bridgeMat=new THREE.MeshStandardMaterial({color:0x858d89,roughness:.85})
  const geom=new THREE.BoxGeometry()
  const bridgePoints=path.filter((p,i)=>rise(p)>.12&&i%2===0)
  const beam=(a,b,off,y,w,h)=>{
   const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,p0=new THREE.Vector3(a.x-origin.x+nx*off,rise(a)+y,a.z-origin.z+nz*off),p1=new THREE.Vector3(b.x-origin.x+nx*off,rise(b)+y,b.z-origin.z+nz*off),v=p1.clone().sub(p0)
   const m=new THREE.Mesh(geom,bridgeMat);m.position.copy(p0).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize());m.scale.set(w,h,v.length()+.05);m.name='Grade-separated BBS north connector bridge';root.add(m)
  }
  for(let i=1;i<bridgePoints.length;i++){const a=bridgePoints[i-1],b=bridgePoints[i];if(Math.hypot(b.x-a.x,b.z-a.z)>6)continue;beam(a,b,0,-.10,10.8,.55);for(const side of [-1,1])beam(a,b,side*5.32,.72,.14,1.05)}
  for(const x of [terminal.x-38,terminal.x+38]){
   const p=bridgePoints.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a)
   const h=rise(p)-.25;if(h>.8){const pier=new THREE.Mesh(geom,bridgeMat);pier.position.set(p.x-origin.x,h/2,p.z-origin.z);pier.scale.set(2.8,h,3);root.add(pier)}
  }
 }
 // Batched low-rise neighbourhood along the first mapped urban section.
 // Setbacks leave both pavements open and keep buildings outside the rail
 // reservation and terminal footprint; no per-frame building work.
 const houses=[],roofs=[],windows=[],plinths=[],doors=[],trim=[],awnings=[]
 let distance=0,last=-50
 for(let i=1;!connectorOnly&&i<OLD_TOWN_RETURN_POINTS.length&&distance<1050;i++){
  const a=OLD_TOWN_RETURN_POINTS[i-1],b=OLD_TOWN_RETURN_POINTS[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
  if(len<.1)continue
  for(let at=0;at<len;at+=6){
   if(distance+at-last<36)continue
   last=distance+at
   const x=a.x+dx*at/len,z=a.z+dz*at/len
   for(const side of [-1,1]){
    const bx=x-dz/len*side*17,bz=z+dx/len*side*17
    if(nearBbsMappedRoads(bx,bz,0)||fleetReserved?.(bx,bz,8)||Math.hypot(bx-terminal.x,bz-terminal.z)<115||regionalRailwayNearest(bx,bz).error<27||bbsStationRoadContains(bx,bz,-7))continue
    const yaw=Math.atan2(dx,dz),w=8+(i%4),depth=7+(i%3),h=5.5+(i%4)*2.6
    houses.push({x:bx,z:bz,y:h/2+.12,w,h,d:depth,yaw,color:[0xf0ded0,0xd9cdbb,0xd8e1d8,0xe6d3b3][i%4]})
    roofs.push({x:bx,z:bz,y:h+.27,w:w+.36,h:.26,d:depth+.36,yaw})
    plinths.push({x:bx,z:bz,y:.08,w:w+.32,h:.32,d:depth+.32,yaw})
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    // Original doors, porch awnings and window frames attached to the visible road-facing facade.
    const toward=(bx-x)*sin+(bz-z)*cos<0?1:-1
    doors.push({x:bx+sin*toward*(depth/2+.049),z:bz+cos*toward*(depth/2+.049),y:1.18,w:1.20,h:2.12,d:.09,yaw})
    awnings.push({x:bx+sin*toward*(depth/2+.38),z:bz+cos*toward*(depth/2+.38),y:2.42,w:2.4,h:.15,d:.75,yaw})
    for(let level=1.8;level<h-.65;level+=2.6)for(const col of [-2.7,0,2.7]){
     windows.push({x:bx+col*cos+sin*(depth/2+.018),z:bz-col*sin+cos*(depth/2+.018),y:level,w:1.25,h:1.35,d:.09,yaw})
     windows.push({x:bx+col*cos-sin*(depth/2+.018),z:bz-col*sin-cos*(depth/2+.018),y:level,w:1.25,h:1.35,d:.09,yaw})
     for(const s of [-1,1])trim.push({x:bx+col*cos+sin*s*(depth/2+.08),z:bz-col*sin+cos*s*(depth/2+.08),y:level-.74,w:1.42,h:.12,d:.15,yaw})
    }
   }
  }
  distance+=len
 }
 function batch(name,items,color){
  if(!items.length)return
  const g=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial({color,roughness:.87}),mesh=new THREE.InstancedMesh(g,m,items.length),o=new THREE.Object3D()
  items.forEach((p,i)=>{o.position.set(p.x-origin.x,p.y,p.z-origin.z);o.rotation.y=p.yaw;o.scale.set(p.w,p.h,p.d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(p.color)mesh.setColorAt(i,new THREE.Color(p.color))})
  mesh.name=name;mesh.computeBoundingSphere();root.add(mesh)
 }
 batch('Bhubaneswar roadside houses and buildings',houses,0xffffff)
 batch('finished building roof slabs',roofs,0x596360)
 batch('glazed neighbourhood windows',windows,0x72909d)
 batch('Grounded neighbourhood masonry plinths',plinths,0xb5aaa0)
 batch('Street-facing house doors',doors,0x75604a)
 batch('Finished entrance porch awnings',awnings,0x6d786c)
 batch('Window sill trim',trim,0xe3d7c1)
 return {root,lighting,setNight:on=>lighting.setNight(on),setOrigin(o,visible=true,observer=o){root.position.set(origin.x-o.x,0,origin.z-o.z);root.visible=visible;landscape.update(o,observer,visible);lighting.update(observer,visible)},release(){lighting.release();landscape.release();root.removeFromParent();const g=new Set(),m=new Set();root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)m.add(o.material)});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose())}}
}
