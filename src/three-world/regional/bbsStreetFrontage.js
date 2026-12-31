// Deterministic, streamed, original roadside architecture. The OSM corridor
// supplies road positions/direction only: these are fictional frontage
// buildings, not surveyed footprints or claims about real businesses.
import * as THREE from 'three'
import {bbsMappedRoadSegments,mappedRoadAt,BBS_PAVEMENT_HALF,mappedSegmentRaised,BBS_ROAD_BOUNDS} from './bbsRoadCorridors.js'
import {openFootClearance} from './openRoadLayout.js'
import {BBS_CITY_ROAD_EDGES,BBS_METRO_POINTS,BBS_METRO_STATIONS,BBS_BUS_STOPS} from './bbsCityTransitLayout.js'
import {REGIONAL_RAIL_CENTERLINE} from './regionalRailwayRoute.js'
import {MAPPED_RAIL_CENTERLINE} from './mappedRailwayRoute.js'
import {BBS_NAND_RAIL_CENTERLINE} from './nandankananRailRoute.js'
import {OLD_TOWN_LINGARAJ,OLD_TOWN_BINDU_SAGAR,OLD_TOWN_STATE_MUSEUM,OLD_TOWN_BBS} from './oldTownRoute.js'
import {RASULGARH_MALL,RASULGARH_SQUARE} from './rasulgarhRoute.js'
import {BARAMUNDA_TERMINAL,KHANDAGIRI_CAVES,UDAYAGIRI_CAVES} from './baramundaRoute.js'
import {BBI_AIRPORT_T1,BBI_AIRPORT_T2,BBI_AIRPORT_LINK_BUILDING,BBI_AIRPORT_PARKING,BBI_AIRPORT_SQUARE} from './bbiAirportRoute.js'
import {NAND_BOUNDARY,NAND_LAKE} from './nandankananRoute.js'
import {bbsTerminalLocal,BBS_STATION_CONNECTOR_POINTS,bbsStationSiteReserved} from '../intercity/bbsStationRoad.js'
import {fleetReserved} from './fleetHubLayout.js'

export const FRONTAGE_TILE=384,FRONTAGE_RADIUS=1,FRONTAGE_DETAIL_RANGE=110
export const FRONTAGE_GROUND=-.14
const CELL=32,MAX_TILE_BUILDINGS=48,MAX_LAYOUT_CACHE=110,DETAIL_CELL=160
const key=(a,b)=>a+':'+b,clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const distance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
function hash(value){let h=2166136261;for(let i=0;i<String(value).length;i++){h^=String(value).charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const rand=(seed,i)=>{let x=(seed+Math.imul(i+1,0x9e3779b1))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296}
const bbox=points=>({minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))})
const boxContains=(b,x,z,pad)=>x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad
const add=(map,k,v)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(v)}
const cellAt=(x,z)=>key(Math.floor(x/CELL),Math.floor(z/CELL))
function insertSpan(grid,a,b,width){const q={a,b,width};for(let i=Math.floor((Math.min(a.x,b.x)-width-4)/CELL);i<=Math.floor((Math.max(a.x,b.x)+width+4)/CELL);i++)for(let j=Math.floor((Math.min(a.z,b.z)-width-4)/CELL);j<=Math.floor((Math.max(a.z,b.z)+width+4)/CELL);j++)add(grid,key(i,j),q)}
function polyline(grid,points,width){for(let i=1;i<points.length;i++)if(Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z)>.05)insertSpan(grid,points[i-1],points[i],width)}
let rawTiles=null,rawGrid=null,reserves=null,roadIndex=null,protectedBoxes=null,protectedCircles=null,circleIndex=null
const acceptedCache=new Map(),validCache=new Map(),layoutCache=new Map()
function localPoint(b,x,z){return {x:b.x+b.c*x+b.s*z,z:b.z-b.s*x+b.c*z}}
export const frontageFootprint=(b)=>[localPoint(b,-b.hx,-b.hz),localPoint(b,b.hx,-b.hz),localPoint(b,b.hx,b.hz),localPoint(b,-b.hx,b.hz)]
const overlaps=(a,b,pad=0)=>{
 if(Math.abs(a.x-b.x)>a.hx+a.hz+b.hx+b.hz+pad||Math.abs(a.z-b.z)>a.hx+a.hz+b.hx+b.hz+pad)return false
 const dx=b.x-a.x,dz=b.z-a.z
 for(const [x,z] of [[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]]){
  const ar=a.hx*Math.abs(a.c*x-a.s*z)+a.hz*Math.abs(a.s*x+a.c*z),br=b.hx*Math.abs(b.c*x-b.s*z)+b.hz*Math.abs(b.s*x+b.c*z)
  if(Math.abs(dx*x+dz*z)>=ar+br+pad)return false
 }return true
}
export const frontageOverlaps=overlaps

const faces={
 house:[0xcaa27e,0xd2b178,0x91aa98,0xb99687,0xd3c8a3,0xa88062],
 shop:[0xcaa26b,0xb58463,0xaab7a0,0xb77e69,0xd7c6a2,0x999d9c],
 hotel:[0x9a8a75,0xc9ae81,0x859a96,0xb09b83,0x999f9f,0xa97356],
 office:[0x84969e,0x778e94,0xa8a099,0x9babb4,0x88998b,0x9f917b],
 commercial:[0xa67d56,0xa4a49a,0x8aabb5,0xb99477,0x90928c,0xcdb895],
}
function initialize(){
 if(rawTiles)return
 rawTiles=new Map();rawGrid=new Map();reserves=new Map();roadIndex=new Map();circleIndex=new Map()
 protectedBoxes=[OLD_TOWN_LINGARAJ.precinctBounds,OLD_TOWN_BINDU_SAGAR.bounds,OLD_TOWN_STATE_MUSEUM.bounds,RASULGARH_MALL.bounds,RASULGARH_SQUARE.bounds,BARAMUNDA_TERMINAL.bounds,KHANDAGIRI_CAVES.bounds,UDAYAGIRI_CAVES.bounds,BBI_AIRPORT_T1.bounds,BBI_AIRPORT_T2.bounds,BBI_AIRPORT_SQUARE.bounds,bbox(BBI_AIRPORT_LINK_BUILDING.footprint),...BBI_AIRPORT_PARKING.map(p=>bbox(p.footprint)),bbox(NAND_BOUNDARY),bbox(NAND_LAKE)]
 protectedCircles=[{...OLD_TOWN_BBS.center,r:65},{...BBI_AIRPORT_T1.center,r:140},{...BBI_AIRPORT_T2.center,r:110}]
 for(const s of BBS_METRO_STATIONS){
  // Rail platform is 88m long; reserve the entire concourse, lift and street
  // access—not just an arbitrary circle around the map icon.
  const vx=s.direction.x,vz=s.direction.z
  insertSpan(reserves,{x:s.center.x-vx*53,z:s.center.z-vz*53},{x:s.center.x+vx*53,z:s.center.z+vz*53},18)
  insertSpan(reserves,s.center,s.anchor,9)
 }
 for(const s of BBS_BUS_STOPS)for(const b of s.bays){protectedCircles.push({...b.shelter,r:18},{...b.waiting,r:14},{...b.center,r:11})}
 for(const p of protectedCircles){const r=p.r+4;for(let i=Math.floor((p.x-r)/CELL);i<=Math.floor((p.x+r)/CELL);i++)for(let j=Math.floor((p.z-r)/CELL);j<=Math.floor((p.z+r)/CELL);j++)add(circleIndex,key(i,j),p)}
 polyline(reserves,BBS_METRO_POINTS,8.5)
 polyline(reserves,REGIONAL_RAIL_CENTERLINE,29)
 polyline(reserves,MAPPED_RAIL_CENTERLINE,27)
 polyline(reserves,BBS_NAND_RAIL_CENTERLINE,29)
 polyline(reserves,BBS_STATION_CONNECTOR_POINTS,10)
 for(const p of [RASULGARH_MALL.privateEntrance,RASULGARH_MALL.privateExit,RASULGARH_MALL.privateNorthDriveway,BBI_AIRPORT_T1.publicForecourt,BBI_AIRPORT_T2.publicForecourt,BARAMUNDA_TERMINAL.frontageRoad,BARAMUNDA_TERMINAL.frontageAccess,BARAMUNDA_TERMINAL.busOnlyRoad])polyline(reserves,p,7)
 // Fallback graph bridges uncovered road sections in the actual scene:
 // reserve its wider paved footprint even when absent from OSM index.
 for(const e of BBS_CITY_ROAD_EDGES)insertSpan(roadIndex,e.a,e.b,7.6)
 const topology=bbsMappedRoadSegments(),fallback=BBS_CITY_ROAD_EDGES.map((e,i)=>({...e,id:'fallback-'+i,kind:'tertiary',half:4.8,along:0,bridge:false,fallback:true}));
 for(const s of [...topology,...fallback]){
  const length=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z)
  if(!s.fallback)insertSpan(roadIndex,s.a,s.b,s.half+BBS_PAVEMENT_HALF+(mappedSegmentRaised(s)?2.5:0))
  if(length<.5||mappedSegmentRaised(s)||s.junction==='roundabout'||s.kind.endsWith('_link')||s.kind==='service'||s.kind==='motorway')continue
  const major=['trunk','primary','secondary'].includes(s.kind),residential=['residential','living_street'].includes(s.kind)
  const spacing=major?31:residential?23:26
  const idHash=hash(s.id),offset=rand(idHash,4)*spacing
  const start=Math.ceil((s.along-offset)/spacing)*spacing+offset
  const dx=(s.b.x-s.a.x)/length,dz=(s.b.z-s.a.z)/length
  for(let chain=start;chain<s.along+length-.04;chain+=spacing){
   const t=(chain-s.along)/length,px=s.a.x+(s.b.x-s.a.x)*t,pz=s.a.z+(s.b.z-s.a.z)*t
   if(t<-.001||t>1||s.fallback&&(!boxContains(BBS_ROAD_BOUNDS,px,pz,0)||mappedRoadAt(px,pz,null,-1)))continue
   for(const side of [-1,1]){
    const id=s.id+':'+Math.round((chain-offset)/spacing)+':'+side,seed=hash(id),v=rand(seed,0)
    const type=major?v<.23?'office':v<.40?'hotel':v<.78?'commercial':v<.92?'shop':'house':residential?v<.75?'house':v<.93?'shop':'commercial':v<.30?'house':v<.65?'shop':v<.91?'commercial':v<.97?'hotel':'office'
    const w=type==='house'?9+rand(seed,1)*4:type==='shop'?11+rand(seed,1)*5:type==='commercial'?15+rand(seed,1)*6:17+rand(seed,1)*7
    const d=type==='house'?10+rand(seed,2)*4:type==='shop'?11+rand(seed,2)*5:14+rand(seed,2)*7
    const floors=type==='house'?1+Math.floor(rand(seed,3)*3):type==='shop'?2+Math.floor(rand(seed,3)*3):type==='commercial'?3+Math.floor(rand(seed,3)*3):type==='hotel'?4+Math.floor(rand(seed,3)*4):5+Math.floor(rand(seed,3)*4)
    const setback=7.4+rand(seed,7)*2.2,off=s.half+BBS_PAVEMENT_HALF+setback+d/2
    const x=px+dz*side*off,z=pz-dx*side*off
    // Local front +Z faces directly toward the generating road.
    const heading=Math.atan2(-dz*side,dx*side),c=Math.cos(heading),si=Math.sin(heading)
    const b={id,seed,x,z,w,d,floors,h:floors*(type==='house'?3.02:3.25),heading,c,s:si,hx:w/2+.82,hz:d/2+2.1,type,color:faces[type][Math.floor(rand(seed,6)*faces[type].length)],priority:(major?2:1)+rand(seed,5),roadId:s.id,road:{x:px,z:pz},side,fallback:!!s.fallback}
    add(rawTiles,key(Math.floor(x/FRONTAGE_TILE),Math.floor(z/FRONTAGE_TILE)),b);add(rawGrid,cellAt(x,z),b)
   }
  }
 }
}
function protectedPoint(x,z){
 for(const b of protectedBoxes)if(boxContains(b,x,z,10))return true
 for(const c of circleIndex.get(cellAt(x,z))??[])if(Math.hypot(x-c.x,z-c.z)<c.r+2)return true
 const p=bbsTerminalLocal(x,z);if(Math.abs(p.x)<75&&p.z>-100&&p.z<25||bbsStationSiteReserved(x,z,3.2))return true
 if(fleetReserved(x,z,2.3))return true
 for(const r of reserves.get(cellAt(x,z))??[])if(distance(x,z,r.a,r.b)<r.width+3.3)return true
 return false
}
export function frontageProtectedPoint(x,z){initialize();return protectedPoint(x,z)}
function roadPointBlocked(x,z){for(const r of roadIndex.get(cellAt(x,z))??[])if(distance(x,z,r.a,r.b)<r.width+3.3)return true;return false}
export function frontageFootprintClear(b){
 initialize()
 // An evenly spaced, full footprint grid (including awnings, external
 // steps and balcony extents). 4.5m maximum sample spacing plus 3.3m buffer
 // exceeds the farthest missing point distance even at a rotated corner.
 const nx=Math.ceil(b.hx*2/4.5),nz=Math.ceil(b.hz*2/4.5)
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const p=localPoint(b,-b.hx+(b.hx*2*i/nx),-b.hz+(b.hz*2*j/nz))
  if(protectedPoint(p.x,p.z)||roadPointBlocked(p.x,p.z)||openFootClearance(p.x,p.z,null)>-3.3)return false
 }
 return true
}
function valid(b){if(!validCache.has(b.id))validCache.set(b.id,frontageFootprintClear(b));return validCache.get(b.id)}
function accepted(b){
 if(acceptedCache.has(b.id))return acceptedCache.get(b.id)
 let ok=valid(b)
 if(ok){const i=Math.floor(b.x/CELL),j=Math.floor(b.z/CELL)
  outer:for(let x=i-2;x<=i+2;x++)for(let z=j-2;z<=j+2;z++)for(const n of rawGrid.get(key(x,z))??[]){
   if(n===b||n.priority<b.priority||n.priority===b.priority&&n.id<=b.id||!overlaps(b,n,1.1))continue
   if(valid(n)){ok=false;break outer}
  }
 }
 acceptedCache.set(b.id,ok);return ok
}
export function frontageTileLayout(i,j){
 initialize();const k=key(i,j)
 if(layoutCache.has(k)){const result=layoutCache.get(k);layoutCache.delete(k);layoutCache.set(k,result);return result}
 const result=(rawTiles.get(k)??[]).filter(accepted).sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id)).slice(0,MAX_TILE_BUILDINGS)
 layoutCache.set(k,result);if(layoutCache.size>MAX_LAYOUT_CACHE)layoutCache.delete(layoutCache.keys().next().value)
 return result
}
export function frontageCoverageNear(x,z,r=25){
 // Generic legacy props are only suppressed when a mapped frontage can be
 // generated close to them—not over the whole rectangle of city map bounds.
 if(x<BBS_ROAD_BOUNDS.minX-r||x>BBS_ROAD_BOUNDS.maxX+r||z<BBS_ROAD_BOUNDS.minZ-r||z>BBS_ROAD_BOUNDS.maxZ+r)return false
 initialize();const i=Math.floor(x/CELL),j=Math.floor(z/CELL),n=Math.ceil(r/CELL)+1
 for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)for(const p of rawGrid.get(key(a,b))??[])if(Math.hypot(x-p.x,z-p.z)<r&&accepted(p))return true
 return false
}

const signNames=['CORNER MART','CHAI & CAFE','GUEST HOUSE','CITY HOTEL','STATIONERY','QUICK PHARMACY','FRESH BAKERY','BUSINESS CENTRE','FASHION HOUSE','NEIGHBOURHOOD STORE','ODISHA BOOKS','SUNRISE INN']
const signColors=['#2e514c','#7d3e28','#385b70','#536172','#784e35','#34614a','#795934','#344e66','#654b62','#406070','#4e6854','#79664a']
function createSigns(){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=768;const ctx=canvas.getContext('2d');if(!ctx||typeof ctx.fillText!=='function')return null
 const cols=2,rows=6,cw=512,ch=128
 for(let i=0;i<signNames.length;i++){const x=i%cols*cw,y=Math.floor(i/cols)*ch;ctx.fillStyle=signColors[i];ctx.fillRect(x,y,cw,ch);ctx.fillStyle='#e8d9a9';ctx.fillRect(x+6,y+8,500,3);ctx.fillRect(x+6,y+117,500,3);ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillText(signNames[i],x+256,y+76,480)}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;texture.minFilter=THREE.LinearMipmapLinearFilter
 const geometries=[]
 for(let i=0;i<signNames.length;i++){const g=new THREE.PlaneGeometry(1,1),uv=g.attributes.uv,col=i%cols,row=Math.floor(i/cols);for(let k=0;k<uv.count;k++)uv.setXY(k,(uv.getX(k)+col)/cols,(uv.getY(k)+rows-1-row)/rows);geometries.push(g)}
 return {texture,geometries,material:new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide})}
}
const rgb=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
export function createBbsStreetFrontage(parent,{incremental=false}={}){
 const root=new THREE.Group();root.name='Streamed Bhubaneswar street frontage';parent.add(root)
 const cube=new THREE.BoxGeometry(),signs=createSigns(),mat={wall:rgb(0xffffff),plinth:rgb(0xffffff,.96),glass:rgb(0xffffff,.25,.22),trim:rgb(0xffffff,.5),roof:rgb(0xffffff,.85),canopy:rgb(0xffffff,.7),door:rgb(0xffffff,.65),sign:rgb(0xffffff,.8)}
 const tiles=new Map(),tmp=new THREE.Object3D(),color=new THREE.Color()
 let lastTile=null,lastDetail=null,lastOrigin=null,disposed=false,center=null,wanted=new Set(),pending=[]
 function build(i,j){
  const buildings=frontageTileLayout(i,j),group=new THREE.Group(),batches=new Map()
  group.name='City frontage tile '+key(i,j);group.userData={x:i*FRONTAGE_TILE,z:j*FRONTAGE_TILE,buildingCount:buildings.length,buildings};root.add(group)
  const push=(kind,b,x,y,z,w,h,d,tint,detail=false,customGeo=null)=>{
   const p=localPoint(b,x,z),geo=customGeo??cube,m=kind==='label'?signs.material:mat[kind],dc=detail?{x:Math.floor(b.x/DETAIL_CELL)*DETAIL_CELL,z:Math.floor(b.z/DETAIL_CELL)*DETAIL_CELL}:null,k=kind+':'+detail+':'+geo.id+':'+(dc?key(dc.x,dc.z):'base')
   let batch=batches.get(k);if(!batch){batch={kind,geo,m,items:[],detail,dc};batches.set(k,batch)}
   tmp.position.set(p.x-i*FRONTAGE_TILE,y,p.z-j*FRONTAGE_TILE);tmp.rotation.set(0,b.heading,0);tmp.scale.set(w,h,d);tmp.updateMatrix();batch.items.push({matrix:tmp.matrix.clone(),tint})
  }
  for(const b of buildings){
   const {w,d,h,floors,type}=b,front=d/2,fh=h/floors,base=.20,seed=b.seed,wall=b.color,trim=type==='office'?0x879ba1:[0x756b57,0xd5c4a4,0x9b7256,0x566c69][Math.floor(rand(seed,12)*4)],glass=type==='office'?0x213e4d:type==='hotel'?0x304e54:0x345159,roof=type==='house'&&rand(seed,11)>.40?0x9a4e35:0x55605d
   const add=(kind,x,y,z,a,c,e,tint,detail=false)=>push(kind,b,x,y,z,a,c,e,tint,detail)
   // Continuous plinth starts just below actual streamed ground (-.14m).
   add('plinth',0,.07,0,w+.38,.46,d+.38,0x9a9990)
   add('wall',0,base+h/2,0,w,h,d,wall)
   add('roof',0,base+h+.12,0,w+.4,.24,d+.4,roof)
   // Strong roof cornice and parapet provide believable massing from all sides.
   add('trim',0,base+h+.28,front+.10,w+.42,.34,.18,trim)
   add('trim',0,base+h+.28,-front-.10,w+.42,.34,.18,trim)
   for(const s of [-1,1])add('trim',s*(w/2+.10),base+h+.28,0,.18,.34,d,trim)
   // Long glass bands give distant façades a clear, articulated rhythm.
   for(let f=1;f<floors;f++){
    const y=base+f*fh+fh*.52
    if(type==='house'||type==='hotel'){for(const s of [-1,1])add('glass',s*w*.235,y,front+.025,w*.33,fh*.53,.045,glass)}else add('glass',0,y,front+.025,w*.82,fh*.52,.045,glass)
    add('glass',0,y,-front-.025,w*.69,fh*.45,.042,glass)
    for(const s of [-1,1])add('glass',s*(w/2+.028),y,0,.045,fh*.43,d*.70,glass)
    add('trim',0,y-fh*.30,front+.07,w+.10,.18,.17,trim)
   }
   if(type==='house'){
    add('door',0,base+1.16,front+.035,1.30,2.22,.068,0x564d43)
    for(const s of [-1,1])add('glass',s*w*.27,base+1.47,front+.035,w*.22,1.36,.065,glass)
    add('canopy',0,base+2.48,front+.55,2.6,.17,1.18,roof)
   }else{
    add('glass',0,base+1.48,front+.045,w*.88,2.50,.07,0x294654)
    if(type==='shop'&&rand(seed,14)>.55){const x=rand(seed,15)>.5?-w*.29:w*.29;add('door',x,base+1.45,front+.093,w*.31,2.43,.08,0x756e62);for(let q=0;q<5;q++)add('trim',x,base+.42+q*.43,front+.145,w*.31,.045,.035,0x454b4c,true)}
    add('door',0,base+1.26,front+.086,1.8,2.38,.055,0x718e99)
    add('canopy',0,base+2.96,front+.62,w*.92,.24,1.25,type==='hotel'?0x976d40:[0x405d56,0x915036,0x414c57,0x736645][Math.floor(rand(seed,13)*4)])
    add('sign',0,base+3.24,front+.105,w*.77,.57,.12,0x294d44)
   }
   // The foundation extends to the entrance and never intersects the
   // validated public footpath or carriageway reservation.
   add('plinth',0,-.025,front+.55,w*.64,.24,1.1,0xb8b0a0)
   const rowCount=Math.max(3,Math.floor(w/3.1)),colW=w*.82/rowCount
   for(let f=1;f<floors;f++){
    const y=base+f*fh+fh*.52
    for(let col=0;col<=rowCount;col++){
     if((type==='house'||type==='hotel')&&col===Math.floor(rowCount/2))continue
     const x=-w*.41+col*colW
     add('trim',x,y,front+.075,.12,fh*.57,.085,trim,true)
    }
    add('trim',0,y+fh*.265,front+.075,w*.84,.11,.09,trim,true)
    add('trim',0,y-fh*.265,front+.075,w*.84,.14,.14,trim,true)
    // Balconies only on residential / guest accommodation; glass façades
    // on offices instead use continuous metallic window mullions.
    if(type==='house'||type==='hotel'&&f%2===1){
     const bw=type==='house'?w*.63:w*.83
     add('plinth',0,y-fh*.32,front+.49,bw,.18,1.02,0xa9a398,true)
     add('trim',0,y-fh*.32+.43,front+.96,bw,.075,.07,0x4b5655,true)
     for(const x of [-bw/2,0,bw/2])add('trim',x,y-fh*.32+.25,front+.96,.07,.45,.07,0x4b5655,true)
    }
   }
   // Entrance trim: frame, columns, short plinth steps, and storefront divisions.
   const doorW=type==='house'?1.42:1.88
   for(const q of [-1,1])add('trim',q*doorW/2,base+1.22,front+.13,.13,2.46,.14,trim,true)
   add('trim',0,base+2.47,front+.13,doorW+.10,.12,.14,trim,true)
   add('plinth',0,base-.025,front+.67,doorW+1.1,.19,1.34,0xb6b1a7,true)
   if(type!=='house'){
    for(const x of [-w*.30,w*.30])add('trim',x,base+1.52,front+.13,.13,2.56,.14,trim,true)
    const idx=type==='hotel'?(rand(seed,10)>.45?3:11):type==='office'?7:type==='commercial'?(rand(seed,10)>.5?8:9):[0,1,4,5,6,10][Math.floor(rand(seed,10)*6)]
    if(signs)push('label',b,0,base+3.24,front+.18,w*.74,.53,1,0xffffff,true,signs.geometries[idx])
    if(type==='hotel')for(const s of [-1,1])add('trim',s*w*.40,base+1.49,front+.96,.32,2.98,.32,0xb6a491,true)
   }else if(rand(seed,10)>.30){
    // Small raised concrete frame above terrace, not floating decorative roofs.
    add('roof',-w*.24,base+h+.63,-d*.25,w*.33,.75,d*.32,roof)
    if(rand(seed,16)>.45){add('wall',0,base+h+.68,-d*.08,w*.71,.93,d*.62,wall);add('roof',0,base+h+1.18,-d*.08,w*.75,.16,d*.65,roof)}
    add('trim',-w*.24,base+h+1.04,-d*.25,w*.36,.12,d*.35,trim,true)
   }
   // Utility bulkhead on flat commercial roof, with an attached door face.
   if(type==='office'||type==='commercial'||type==='hotel'){
    add('wall',w*.23,base+h+.56,-d*.21,w*.24,.9,d*.25,wall,true)
    add('roof',w*.23,base+h+1.07,-d*.21,w*.26,.14,d*.27,roof,true)
    add('door',w*.23,base+h+.55,-d*.21+d*.126,.8,.82,.05,0x666962,true)
   }
  }
  for(const b of batches.values()){
   const mesh=new THREE.InstancedMesh(b.geo,b.m,b.items.length);mesh.name='Frontage '+b.kind+(b.detail?' close façade detail':' base silhouette');mesh.userData.frontageDetail=b.detail;mesh.userData.detailCell=b.dc
   for(let k=0;k<b.items.length;k++){mesh.setMatrixAt(k,b.items[k].matrix);mesh.setColorAt(k,color.setHex(b.items[k].tint))}
   mesh.computeBoundingSphere();group.add(mesh)
  }
  return group
 }
 function drop(group){group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});group.removeFromParent()}
 function update(origin,observer,prime=false){
  if(disposed||!observer)return
  const tx=Math.floor(observer.x/FRONTAGE_TILE),tz=Math.floor(observer.z/FRONTAGE_TILE),margin=incremental?48:0
  if(!center||observer.x<center.x*FRONTAGE_TILE-margin||observer.x>=(center.x+1)*FRONTAGE_TILE+margin||observer.z<center.z*FRONTAGE_TILE-margin||observer.z>=(center.z+1)*FRONTAGE_TILE+margin)center={x:tx,z:tz}
  const {x,z}=center,k=key(x,z),changed=k!==lastTile
  if(changed){wanted=new Set();pending=[]
   for(let i=x-FRONTAGE_RADIUS;i<=x+FRONTAGE_RADIUS;i++)for(let j=z-FRONTAGE_RADIUS;j<=z+FRONTAGE_RADIUS;j++){const id=key(i,j);wanted.add(id);if(!tiles.has(id))pending.push({i,j,id})}
   pending.sort((a,b)=>Math.hypot((a.i+.5)*FRONTAGE_TILE-observer.x,(a.j+.5)*FRONTAGE_TILE-observer.z)-Math.hypot((b.i+.5)*FRONTAGE_TILE-observer.x,(b.j+.5)*FRONTAGE_TILE-observer.z));lastTile=k
  }
  const count=incremental&&!prime?Math.min(1,pending.length):pending.length
  for(let n=0;n<count;n++){const q=pending.shift(),g=build(q.i,q.j);tiles.set(q.id,g);g.position.set(g.userData.x-origin.x,0,g.userData.z-origin.z)}
  if(!pending.length)for(const [id,g] of tiles)if(!wanted.has(id)){drop(g);tiles.delete(id)}
  const detail=key(Math.floor(observer.x/36),Math.floor(observer.z/36))
  if(changed||count||detail!==lastDetail){lastDetail=detail;for(const g of tiles.values())for(const o of g.children)if(o.userData.frontageDetail){const c=o.userData.detailCell,dx=Math.max(c.x-observer.x,0,observer.x-(c.x+DETAIL_CELL)),dz=Math.max(c.z-observer.z,0,observer.z-(c.z+DETAIL_CELL));o.visible=Math.hypot(dx,dz)<FRONTAGE_DETAIL_RANGE}}
  if(changed||!lastOrigin||origin.x!==lastOrigin.x||origin.z!==lastOrigin.z){lastOrigin={x:origin.x,z:origin.z};for(const g of tiles.values())g.position.set(g.userData.x-origin.x,0,g.userData.z-origin.z)}
 }
 return {root,update,get activeTiles(){return tiles.size},get pendingTiles(){return pending.length},get buildingCount(){return [...tiles.values()].reduce((n,g)=>n+g.userData.buildingCount,0)},get stats(){
  let batches=0,visibleBatches=0,instances=0,visibleInstances=0
  for(const g of tiles.values())for(const o of g.children){batches++;instances+=o.count;if(o.visible){visibleBatches++;visibleInstances+=o.count}}
  return {tiles:tiles.size,buildings:this.buildingCount,batches,visibleBatches,instances,visibleInstances}
 },release(){if(disposed)return;disposed=true;for(const g of tiles.values())drop(g);tiles.clear();root.removeFromParent();cube.dispose();Object.values(mat).forEach(m=>m.dispose());signs?.geometries.forEach(g=>g.dispose());signs?.material.dispose();signs?.texture.dispose()}}
}
