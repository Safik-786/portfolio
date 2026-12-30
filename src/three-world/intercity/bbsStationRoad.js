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
export function bbsForecourtContains(x,z,r=.24){const p=bbsTerminalLocal(x,z),a=BBS_PUBLIC_FORECOURT;return Math.abs(p.x)<=a.halfWidth-r&&p.z>=a.near-r&&p.z<=a.far-r}
export function bbsPublicRailTerminalSurface(x,z,r=.24){const p=bbsTerminalLocal(x,z);if(bbsStationExteriorBlocks(p.x,p.z,r))return null;if(bbsForecourtContains(x,z,r))return BBS_ACCESS_Y;if(p.z<RAIL_GATE_OUTER_Z||p.z>17+r)return null;return intercityYardSurface(p.x,p.z,BBS_ACCESS_Y,r,true)}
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
 if(bbsForecourtContains(x,z,r))return BBS_ACCESS_Y
 const p=connectorNearest(x,z),len=connectorChain.at(-1),rise=northExtension?bridgeRise(p.distance):0
 if(p.error<bbsStationFootHalf(p.distance)-r)return BBS_ACCESS_Y+rise
 // Real rendered flat landscaped shoulder. Do not extend the verge across
 // elevated bridge parapets, railway track envelopes, or into unrelated
 // mapped road houses at the outer junction. The visible grass has support.
 const flat=!northExtension||bridgeRise(p.distance-5)<.02&&bridgeRise(p.distance+5)<.02
 if(flat&&p.distance<len-14&&p.error<18-r&&regionalRailwayNearest(x,z).error>=16)return .12
 return null
}
export function bbsNorthBridgeGround(x,z,r=.24){return bbsPublicConnectorGround(x,z,r,true)??(bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null)}
export function bbsFlatPublicGround(x,z,r=.24){return bbsPublicConnectorGround(x,z,r,false)??(bbsStationRoadContains(x,z,r)?BBS_ACCESS_Y:null)}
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
 return best
}
export function bbsStationRoadContains(x,z,r=.24){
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
 const origin=terminal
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
 ribbon('continuous connected public road',bbsStationRoadHalf,BBS_ACCESS_Y+.003,0x42484d)
 // Continuous narrow edge lines, dashed two-way central separation and a
 // visible pedestrian crossing at the forecourt. All are one static mesh.
 const mv=[],mi=[]
 function crossSection(d,off){
  let i=1;while(i<chain.length-1&&chain[i]<d)i++
  const a=path[i-1],b=path[i],l=chain[i]-chain[i-1],u=Math.max(0,Math.min(1,(d-chain[i-1])/(l||1))),dx=(b.x-a.x)/(l||1),dz=(b.z-a.z)/(l||1),p={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}
  return vertex(mv,p,BBS_ACCESS_Y+.013+rise(p),-dz*off,dx*off)
 }
 function stripe(a,b,left,right){if(b<=a)return;const n=Math.ceil((b-a)/1.5);for(let k=0;k<n;k++){const p=a+(b-a)*k/n,q=a+(b-a)*(k+1)/n;quad(mi,crossSection(p,left(p)),crossSection(q,left(q)),crossSection(p,right(p)),crossSection(q,right(q)))}}
 const length=chain.at(-1)
 for(const side of [-1,1])stripe(11,length,d=>side*(bbsStationRoadHalf(d)-.28)-.065,d=>side*(bbsStationRoadHalf(d)-.28)+.065)
 for(let d=13;d<length-.4;d+=10)stripe(d,Math.min(d+4,length),()=>-.07,()=>.07)
 // Pedestrian crossing is painted, flush and traversable, not a fake speed
 // bump or obstruction. It sits before the busy bus/metro approach turn.
 for(let d=5.2;d<8;d+=.65)stripe(d,d+.34,()=>-3.3,()=>3.3)
 mesh('BBS painted road edge lines, dashed lane guidance and public zebra crossing',mv,mi,0xe6e3d8)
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
 return {root,setOrigin(o,visible=true){root.position.set(origin.x-o.x,0,origin.z-o.z);root.visible=visible},release(){root.removeFromParent();const g=new Set(),m=new Set();root.traverse(o=>{if(o.geometry)g.add(o.geometry);if(o.material)m.add(o.material)});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose())}}
}
