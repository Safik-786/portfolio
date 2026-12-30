import * as THREE from 'three'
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
export function bbsStationRoadContains(x,z,r=.24){
 const radius=5.4-r
 if(radius<0)return false
 for(let i=1;i<BBS_STATION_ACCESS_POINTS.length;i++){
  const a=BBS_STATION_ACCESS_POINTS[i-1],b=BBS_STATION_ACCESS_POINTS[i],dx=b.x-a.x,dz=b.z-a.z
  const f=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)))
  if(Math.hypot(x-a.x-f*dx,z-a.z-f*dz)<radius)return true
 }
 return false
}
export function makeBbsStationRoad(parent){
 const root=new THREE.Group();root.name='Bhubaneswar station connected NH316 access road';parent.add(root)
 const origin=terminal
 function strip(name,left,right,y,color){
  const v=[],idx=[],p=BBS_STATION_ACCESS_POINTS
  for(let i=0;i<p.length;i++){
   const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1
   for(const off of [left,right])v.push(p[i].x-origin.x-dz/l*off,y,p[i].z-origin.z+dx/l*off)
   if(i+1<p.length){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.94,side:THREE.DoubleSide}));m.name=name;root.add(m)
 }
 strip('landscaped access road verge',-18,18,.12,0x81936b)
 strip('continuous connected public road',-4,4,BBS_ACCESS_Y,0x454849)
 strip('pedestrian pavement left',-5.4,-4,BBS_ACCESS_Y,0xc5bcaa)
 strip('pedestrian pavement right',4,5.4,BBS_ACCESS_Y,0xc5bcaa)
 for(const side of [-1,1])strip('painted road edge',side*3.65-.035,side*3.65+.035,BBS_ACCESS_Y+.008,0xe6e2d1)
 // Batched low-rise neighbourhood along the first mapped urban section.
 // Setbacks leave both pavements open and keep buildings outside the rail
 // reservation and terminal footprint; no per-frame building work.
 const houses=[],roofs=[],windows=[]
 let distance=0,last=-50
 for(let i=1;i<OLD_TOWN_RETURN_POINTS.length&&distance<1050;i++){
  const a=OLD_TOWN_RETURN_POINTS[i-1],b=OLD_TOWN_RETURN_POINTS[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)
  if(len<.1)continue
  for(let at=0;at<len;at+=6){
   if(distance+at-last<36)continue
   last=distance+at
   const x=a.x+dx*at/len,z=a.z+dz*at/len
   for(const side of [-1,1]){
    const bx=x-dz/len*side*17,bz=z+dx/len*side*17
    if(Math.hypot(bx-terminal.x,bz-terminal.z)<115||regionalRailwayNearest(bx,bz).error<27||bbsStationRoadContains(bx,bz,-7))continue
    const yaw=Math.atan2(dx,dz),w=8+(i%4),depth=7+(i%3),h=5.5+(i%4)*2.6
    houses.push({x:bx,z:bz,y:h/2+.12,w,h,d:depth,yaw,color:[0xf0ded0,0xd9cdbb,0xd8e1d8,0xe6d3b3][i%4]})
    roofs.push({x:bx,z:bz,y:h+.27,w:w+.36,h:.26,d:depth+.36,yaw})
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    for(let level=1.8;level<h-.65;level+=2.6)for(const col of [-2.7,0,2.7]){
     windows.push({x:bx+col*cos+sin*(depth/2+.018),z:bz-col*sin+cos*(depth/2+.018),y:level,w:1.25,h:1.35,d:.09,yaw})
     windows.push({x:bx+col*cos-sin*(depth/2+.018),z:bz-col*sin-cos*(depth/2+.018),y:level,w:1.25,h:1.35,d:.09,yaw})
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
 return {root,setOrigin(o,visible=true){root.position.set(origin.x-o.x,0,origin.z-o.z);root.visible=visible},release(){root.removeFromParent();root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}}
}
