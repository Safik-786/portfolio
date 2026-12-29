import * as THREE from 'three'
import {BARAMUNDA_POINTS,BARAMUNDA_LENGTH,BARAMUNDA_STOPS,BARAMUNDA_RETURN_POINTS,BARAMUNDA_RETURN_LENGTH,BARAMUNDA_TERMINAL as T,BARAMUNDA_ROAD_NETWORK,KHANDAGIRI_CAVES as K,UDAYAGIRI_CAVES as U,CAVE_PUBLIC_ACCESS as A,baramundaAt,baramundaReturnAt} from './baramundaRoute.js'
import {buildBaramundaTerminal,terminalWalkable} from './baramundaTerminal.js'
import {buildCaveHills,caveWalkable,caveWalkHeight} from './caveHills.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {OLD_TOWN_BBS,OLD_TOWN_EXIT} from './oldTownRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
const origin=T.center,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pathDistance=(x,z,pts)=>{let d=Infinity;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-a.x-t*dx,z-a.z-t*dz))}return d}
export function baramundaRoadDistance(x,z){let d=Infinity;for(const e of BARAMUNDA_ROAD_NETWORK)d=Math.min(d,pathDistance(x,z,e.points));return d}
export const BARAMUNDA_VISIT_STOPS=[
 {...BARAMUNDA_STOPS[0],name:'Baramunda ISBT',walkable:terminalWalkable,walkHeight:()=>.08,inside:()=>false},
 {...BARAMUNDA_STOPS[1],id:'cave-hills',name:'Khandagiri & Udayagiri Caves',center:K.center,park:A.southApproach,walkable:(x,z,r=.28)=>dist({x,z},A.southApproach)<6.5-r||caveWalkable(x,z,r),walkHeight:(x,z)=>dist({x,z},A.southApproach)<3.0?.08:caveWalkHeight(x,z),inside:()=>false,landmarks:[{name:'Khandagiri Caves',center:K.center},{name:'Udayagiri Caves',center:U.center}]}
]
function land(parent){
 const points=[...BARAMUNDA_POINTS,...BARAMUNDA_RETURN_POINTS],minX=Math.min(...points.map(p=>p.x))-145,maxX=Math.max(...points.map(p=>p.x))+145,minZ=Math.min(...points.map(p=>p.z))-145,maxZ=Math.max(...points.map(p=>p.z))+145
 const geo=new THREE.PlaneGeometry(maxX-minX,maxZ-minZ),mat=new THREE.MeshStandardMaterial({color:0xa9aa96,roughness:.95}),o=new THREE.Mesh(geo,mat);o.rotation.x=-Math.PI/2;o.position.set((minX+maxX)/2-origin.x,-.08,(minZ+maxZ)/2-origin.z);parent.add(o);return{release(){o.removeFromParent();geo.dispose();mat.dispose()}}
}
export function makeBaramundaScene(parent){
 const root=new THREE.Group();root.name='Western Bhubaneswar mapped public road district';parent.add(root)
 const ground=land(root),terminal=buildBaramundaTerminal(root,origin),hills=buildCaveHills(root,origin)
 const blocked=(x,z,r)=>[T.precinct,K.precinct,U.precinct].some(p=>pointInRing(x,z,p)||ringDistance(x,z,p)<r+12)||dist({x,z},OLD_TOWN_BBS.center)<80+r||A.roadAlignment.some(p=>pathDistance(x,z,p)<r+6)
 const urban=createOldTownUrban(root,{origin,length:BARAMUNDA_LENGTH,at:baramundaAt,stops:BARAMUNDA_VISIT_STOPS,pointBlocked:blocked,nearRoad:baramundaRoadDistance,network:BARAMUNDA_ROAD_NETWORK})
 const station=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);station.root.position.set(p.x-origin.x+Math.sin(heading)*4,0,p.z-origin.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)
 return {root,terminal:terminal.root,hills:hills.root,trails:hills.trails,setOrigin(p){root.position.set(origin.x-p.x,0,origin.z-p.z)},release(){for(const s of [station,urban,hills,terminal,ground])s.release();root.removeFromParent()}}
}
export const BARAMUNDA_DESTINATION={id:'baramunda-district',name:'Western Bhubaneswar',road:'Baramunda · Khandagiri · Udayagiri',connectedOnly:true,exit:OLD_TOWN_EXIT,length:BARAMUNDA_LENGTH,at:baramundaAt,points:BARAMUNDA_POINTS,center:K.center,park:A.southApproach,stops:BARAMUNDA_VISIT_STOPS,returnAt:baramundaReturnAt,returnLength:BARAMUNDA_RETURN_LENGTH,returnPoints:BARAMUNDA_RETURN_POINTS,returnTarget:'old-town',returnLabel:'Return to railway station',walkable:terminalWalkable,inside:()=>false,makeScene:makeBaramundaScene}
