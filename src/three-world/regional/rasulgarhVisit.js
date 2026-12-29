import * as THREE from 'three'
import {RASULGARH_POINTS,RASULGARH_LENGTH,RASULGARH_HIGHWAY_EXIT,RASULGARH_HIGHWAY_LATERAL,RASULGARH_STOPS,RASULGARH_MALL as M,RASULGARH_SQUARE as S,RASULGARH_ROAD_NETWORK,RASULGARH_PATHS,rasulgarhAt} from './rasulgarhRoute.js'
import {mallLayout,buildEsplanadeArchitecture,MALL_PUBLIC_FLOORS,MALL_LEVEL_HEIGHT} from './esplanadeArchitecture.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {OLD_TOWN_BBS} from './oldTownRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
import {createVegetation} from '../vegetation.js'
import {buildRasulgarhShuttle,SQUARE_METRO_LIFT,SQUARE_METRO_PLATFORM,SQUARE_METRO_WALK,METRO_PLATFORM_Y} from './rasulgarhMetro.js'
const origin=M.center,distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const edge=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
const pathDistance=(x,z,pts)=>{let d=Infinity;for(let i=1;i<pts.length;i++)d=Math.min(d,edge(x,z,pts[i-1],pts[i]));return d}
export const ESPLANADE_LAYOUT=mallLayout({center:M.center,heading:Math.PI/2,width:117,depth:73.4})
const L=ESPLANADE_LAYOUT
// A game-authored pedestrian approach follows the operator's mapped east
// driveway, then connects to the public front plaza. This is not an
// assertion that the private driveway is public traffic infrastructure.
const last=M.privateEntrance.at(-1),junction=L.toWorld(0,L.hd+12)
export const ESPLANADE_WALK=[...M.privateEntrance,junction,L.entrance]
export function rasulgarhRoadDistance(x,z){let d=Infinity;for(const e of RASULGARH_ROAD_NETWORK)d=Math.min(d,pathDistance(x,z,e.points));return d}
const travelStops=RASULGARH_STOPS.map(s=>({...s,name:s.id==='esplanade'?'Nexus Esplanade One Mall':'Rasulgarh Chowk',heading:rasulgarhAt(s.distance).heading,walkable(x,z,r=.25,level=0){
 if(s.id==='esplanade'){
  if(level<0||level>=MALL_PUBLIC_FLOORS)return false
  if(L.walkable(x,z,r,level))return true
  if(level!==0||pointInRing(x,z,M.footprint))return false
  // Stop area and continuous walkway, without crossing the mall walls.
  const p=L.toLocal(x,z)
  if(p.z<L.hd-.4)return false
  return pathDistance(x,z,ESPLANADE_WALK)<3.0-r||distance({x,z},s.park)<13&&rasulgarhRoadDistance(x,z)<8.5
 }
 if(level===1){const dx=x-SQUARE_METRO_PLATFORM.x,d=-(z-SQUARE_METRO_PLATFORM.z);if(Math.abs(dx)>3.5-r||d< -34+r||d>34-r)return false
  if(d>25-r&&d<29+r&&(Math.abs(dx)>1.85-r||d>28.85-r))return false
  return true}
 if(level!==0)return false
 return distance({x,z},s.park)<26&&rasulgarhRoadDistance(x,z)<9||pathDistance(x,z,SQUARE_METRO_WALK)<2.8-r||distance({x,z},SQUARE_METRO_LIFT)<2.2-r
},walkHeight(x,z,level=0){return s.id==='esplanade'?L.height(level):level===1?METRO_PLATFORM_Y:.08},inside:()=>false,...(s.id==='esplanade'?{floors:MALL_PUBLIC_FLOORS,nearLift:L.nearLift,liftHeight:MALL_LEVEL_HEIGHT,metroStation:0,metroLevel:2,metroPaidZone:(x,z)=>L.toLocal(x,z).x<38,metroPurchaseZone:(x,z)=>{const p=L.toLocal(x,z);return p.x>=38&&p.x<=49&&Math.abs(p.z)<3.5},metroScanZone:(x,z)=>{const p=L.toLocal(x,z);return p.x>=38&&p.x<=42&&Math.abs(p.z)<3.5}}: {floors:2,nearLift:(x,z)=>Math.abs(x-SQUARE_METRO_LIFT.x)<1.75&&Math.abs(z-SQUARE_METRO_LIFT.z)<1.75,liftHeight:11.2,metroStation:1,metroLevel:1,metroPaidZone:(x,z)=>-(z-SQUARE_METRO_PLATFORM.z)<18,metroPurchaseZone:(x,z)=>z<=SQUARE_METRO_PLATFORM.z-18&&z>=SQUARE_METRO_PLATFORM.z-34,metroScanZone:(x,z)=>z<=SQUARE_METRO_PLATFORM.z-18&&z>=SQUARE_METRO_PLATFORM.z-22})}))
export const RASULGARH_VISIT_STOPS=travelStops
const square=travelStops.at(-1),squareDistance=square.distance
const remaining=RASULGARH_LENGTH-squareDistance
const returnAt=(d,offset=0)=>rasulgarhAt(squareDistance+Math.max(0,Math.min(remaining,d)),offset)
const restPoints=[returnAt(0),...RASULGARH_POINTS.filter((p,i)=>i>0&&RASULGARH_PATHS['mall-tour'].chain[i]>squareDistance)]
const MALL_DISTANCE=travelStops[0].distance,alt=RASULGARH_PATHS['highway-to-mall'],altLength=alt.length+(squareDistance-MALL_DISTANCE)
const altAt=(d,offset=0)=>d<=alt.length?alt.at(d,offset):rasulgarhAt(MALL_DISTANCE+d-alt.length,offset)
const altPoints=[...alt.points,...RASULGARH_POINTS.filter((p,i)=>RASULGARH_PATHS['mall-tour'].chain[i]>MALL_DISTANCE&&RASULGARH_PATHS['mall-tour'].chain[i]<=squareDistance),rasulgarhAt(squareDistance)]
const stopAtSquare=travelStops.map((s,i)=>({...s,distance:i===0?alt.length:altLength,heading:altAt(i===0?alt.length:altLength).heading}))
function shapedGround(parent){
 const ps=[...RASULGARH_POINTS,...alt.points],minX=Math.min(...ps.map(p=>p.x))-150,maxX=Math.max(...ps.map(p=>p.x))+150,minZ=Math.min(...ps.map(p=>p.z))-150,maxZ=Math.max(...ps.map(p=>p.z))+150
 const g=new THREE.PlaneGeometry(maxX-minX,maxZ-minZ),m=new THREE.MeshStandardMaterial({color:0xa9ac98,roughness:1}),o=new THREE.Mesh(g,m);o.position.set((minX+maxX)/2-origin.x,-.055,(minZ+maxZ)/2-origin.z);o.rotation.x=-Math.PI/2;parent.add(o)
 return {release(){o.removeFromParent();g.dispose();m.dispose()}}
}
function infrastructure(parent){
 const group=new THREE.Group();group.name='Rasulgarh actual ground-level junction and flyover';parent.add(group)
 const stone=new THREE.MeshStandardMaterial({color:0xa0a3a1,roughness:.92}),road=new THREE.MeshStandardMaterial({color:0x565b5f,roughness:.85}),green=new THREE.MeshStandardMaterial({color:0x758a5e,roughness:.90}),white=new THREE.MeshStandardMaterial({color:0xe9e1ca,roughness:.70}),steel=new THREE.MeshStandardMaterial({color:0x9ca4a5,metalness:.55,roughness:.47}),cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24)
 const box=(m,x,y,z,w,h,d,a=0,name='Road infrastructure')=>{const mesh=new THREE.Mesh(cube,m);mesh.position.set(x-origin.x,y,z-origin.z);mesh.scale.set(w,h,d);mesh.rotation.y=a;mesh.name=name;group.add(mesh);return mesh}
 const seg=(m,a,b,y,w,h,name)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l>.01)box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,l+.08,h,w,Math.atan2(-dz,dx),name)}
 for(let i=1;i<ESPLANADE_WALK.length;i++){seg(white,ESPLANADE_WALK[i-1],ESPLANADE_WALK[i],.015,6.2,.10,'Continuous mall visitor walkway')}
 const mid=new THREE.Mesh(cyl,green);mid.name='Landscaped Rasulgarh roundabout center';mid.position.set(S.center.x-origin.x,.11,S.center.z-origin.z);mid.scale.set(8,.22,8);group.add(mid)
 // Flyover is based on mapped raised road centerlines. Deck height and
 // structural details are authored game geometry, not engineering drawings.
 for(const line of S.flyover){
  let chain=0,lastSupport=-100
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],len=distance(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;if(!Number.isFinite(dx))continue
   seg(stone,a,b,7.25,11.3,.8,'Elevated flyover concrete deck')
   seg(road,a,b,7.72,10.8,.14,'Flyover asphalt')
   for(const side of [-1,1]){const u={x:a.x-dz*side*5.5,z:a.z+dx*side*5.5},v={x:b.x-dz*side*5.5,z:b.z+dx*side*5.5};seg(stone,u,v,8.25,.30,.85,'Connected flyover parapet')}
   for(let d=Math.max(0,lastSupport+32-chain);d<len;d+=32){const x=a.x+dx*d,z=a.z+dz*d
    if(distance({x,z},S.center)<16)continue
    const options=[-5.3,5.3,0].map(off=>({x:x-dz*off,z:z+dx*off,off})).filter(p=>rasulgarhRoadDistance(p.x,p.z)>4.5)
    if(!options.length)continue
    for(const q of options.slice(0,2)){const p=new THREE.Mesh(cyl,stone);p.name='Grounded rounded flyover pillar';p.position.set(q.x-origin.x,3.35,q.z-origin.z);p.scale.set(.8,6.7,.8);group.add(p)}
    box(stone,x,6.75,z,2.2,.65,11.1,Math.atan2(-dz,dx),'Solid supported flyover crosshead');lastSupport=chain+d
   }
   chain+=len
  }
 }
 const v=typeof window!=='undefined'?createVegetation():{add(){},release(){}}
 for(const x of [-40,-24,24,40])for(const z of [L.hd+13,L.hd+35]){const p=L.toWorld(x,z);if(pathDistance(p.x,p.z,ESPLANADE_WALK)>4&&rasulgarhRoadDistance(p.x,p.z)>5)v.add(group,'street',p.x-origin.x,.03,p.z-origin.z,5.2,x*19+z,true)}
 return {release(){v.release();group.removeFromParent();[stone,road,green,white,steel].forEach(m=>m.dispose());cube.dispose();cyl.dispose()}}
}
export function makeRasulgarhScene(parent){
 const root=new THREE.Group();root.name='Rasulgarh connected city and Esplanade mall';parent.add(root);const ground=shapedGround(root)
 const mall=buildEsplanadeArchitecture(root,L,origin),infra=infrastructure(root),metro=buildRasulgarhShuttle(root,origin,mall)
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);station.root.position.set(p.x-origin.x+Math.sin(heading)*4,0,p.z-origin.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)
 const blocked=(x,z,r=0)=>pointInRing(x,z,M.footprint)||ringDistance(x,z,M.footprint)<r||pathDistance(x,z,ESPLANADE_WALK)<r+3||distance({x,z},S.center)<30+r||distance({x,z},OLD_TOWN_BBS.center)<80+r
 const urban=createOldTownUrban(root,{origin,at:rasulgarhAt,length:RASULGARH_LENGTH,stops:travelStops,pointBlocked:blocked,nearRoad:rasulgarhRoadDistance,network:RASULGARH_ROAD_NETWORK})
 return {root,mall:mall.root,cabin:mall.cabin,setLiftPose:(h,open,stopId)=>stopId==='rasulgarh'?metro.setLiftPose(h,open):mall.setLiftPose(h,open),updateMetro:metro.update,setOrigin(p){root.position.set(origin.x-p.x,0,origin.z-p.z)},release(){for(const p of [urban,station,infra,metro,mall,ground])p.release();root.removeFromParent()}}
}
const common={name:'Rasulgarh · Esplanade One',road:'Bhubaneswar · Cuttack Road',center:M.center,park:square.park,returnAt,returnLength:remaining,returnPoints:restPoints,merge:RASULGARH_HIGHWAY_EXIT,entryLateral:RASULGARH_HIGHWAY_LATERAL,inside:()=>false,makeScene:makeRasulgarhScene}
export const RASULGARH_DESTINATION={...common,id:'rasulgarh-district',connectedOnly:true,exit:RASULGARH_HIGHWAY_EXIT,length:squareDistance,points:RASULGARH_POINTS,at:rasulgarhAt,stops:travelStops,walkable:travelStops[0].walkable}
export const RASULGARH_GATEWAY_DESTINATION={...common,id:'rasulgarh-gateway',mapHidden:true,exit:RASULGARH_HIGHWAY_EXIT,length:altLength,points:altPoints,at:altAt,stops:stopAtSquare,walkable:stopAtSquare[0].walkable}
