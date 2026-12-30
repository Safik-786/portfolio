import data from './regional/data/bbs-road-corridors.json' with {type:'json'}
import {HIGHWAY_LENGTH,highwayAt,HIGHWAY_CROSS_SECTION,toRegionalMeters} from './regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regional/regionalDestinations.js'
import {FLYOVER_JUNCTIONS,FLYOVER_SERVICE_PATHS,highwayElevation} from './regional/highwayFlyovers.js'
import {SAKHI_STATION_SPURS} from './regional/sakhigopalStationLayout.js'
import {BBS_STATION_CONNECTOR_POINTS} from './intercity/bbsStationRoad.js'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {BYPASS_SLIP_POINTS} from './highwayJunctionLayout.js'
import {DRIVING_LANDMARKS,shortLandmarkLabel} from './landmarkMapData.js'
import {puriToOdisha,odishaToPuri} from './odishaMapCoordinates.js'
import {REGIONAL_RAIL_CENTERLINE} from './regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_CENTERLINE} from './regional/nandankananRailRoute.js'
import {MAPPED_RAIL_CENTERLINE} from './regional/mappedRailwayRoute.js'
export const regionalRailMapPaths=Object.freeze([REGIONAL_RAIL_CENTERLINE,BBS_NAND_RAIL_CENTERLINE,MAPPED_RAIL_CENTERLINE])

// The visible driving map is generated from the same road geometry used by
// the world, including licensed OSM data. No network tiles or Google artwork.
export const DRIVING_MAP_ATTRIBUTION='© OpenStreetMap contributors'
export const DRIVING_MAP_LICENSE='ODbL 1.0'
export const DRIVING_MAP_CELL=96,DRIVING_MAP_SEGMENT_LIMIT=680
export const DRIVING_MAP_W=240,DRIVING_MAP_H=180,DRIVING_MAP_CX=120,DRIVING_MAP_CY=114
export const DRIVING_MAP_ZOOMS=Object.freeze([620,420,280,180,110])
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),key=(x,z)=>x+':'+z
const localKinds=new Set(['residential','service','unclassified','living_street'])
const highKinds=new Set(['trunk','motorway'])
const category=w=>highKinds.has(w.kind)?'highway':w.kind==='primary'||w.kind==='secondary'?'arterial':w.kind==='service'?'service':localKinds.has(w.kind)?'local':'street'
const width=w=>{
 const n=Number(w.lanes),v=Number(w.width);if(v>=3&&v<=22)return v;if(n>=1&&n<=6)return clamp(n*3.2+.4,4,18)
 return highKinds.has(w.kind)?w.oneway?10.5:15:w.kind.endsWith('_link')?6.3:w.kind==='primary'?w.oneway?8:11:w.kind==='secondary'||w.kind==='tertiary'?w.oneway?7:8.7:w.kind==='service'?5.6:6.2
}
const rank={highway:0,arterial:1,street:2,local:3,service:4}
let index=null
function projection(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),x=a.x+dx*t,z=a.z+dz*t;return {x,z,t,distance:Math.hypot(p.x-x,p.z-z),heading:Math.atan2(dx,dz)}}
function createIndex(){
 if(index)return index
 const grid=new Map(),segments=[],seen=new Set()
 function insert(a,b,props){
  if(dist(a,b)<.04)return
  const idA=Math.round(a.x*5)+','+Math.round(a.z*5),idB=Math.round(b.x*5)+','+Math.round(b.z*5),dedupe=[idA,idB].sort().join('/')+'/'+(props.bridge?1:0)
  if(seen.has(dedupe))return;seen.add(dedupe)
  const s={...props,a,b,id:segments.length,minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z),mid:{x:(a.x+b.x)/2,z:(a.z+b.z)/2},length:dist(a,b)}
  segments.push(s)
  for(let x=Math.floor(s.minX/DRIVING_MAP_CELL);x<=Math.floor(s.maxX/DRIVING_MAP_CELL);x++)for(let z=Math.floor(s.minZ/DRIVING_MAP_CELL);z<=Math.floor(s.maxZ/DRIVING_MAP_CELL);z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)}
 }
 function path(points,props,skipMapped=false){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(dist(a,b)/75))
   for(let j=0;j<n;j++){
    const at=t=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}),p=at(j/n),q=at((j+1)/n),m=at((j+.5)/n)
    if(skipMapped&&mappedNear(m,p,q))continue
    insert(p,q,props)
   }
  }
 }
 function near(p,radius){
  const list=new Set()
  for(let i=Math.floor((p.x-radius)/DRIVING_MAP_CELL);i<=Math.floor((p.x+radius)/DRIVING_MAP_CELL);i++)for(let j=Math.floor((p.z-radius)/DRIVING_MAP_CELL);j<=Math.floor((p.z+radius)/DRIVING_MAP_CELL);j++)for(const s of grid.get(key(i,j))??[])list.add(s)
  return [...list]
 }
 function mappedNear(m,a,b){const heading=Math.atan2(b.x-a.x,b.z-a.z);return near(m,9).some(s=>s.source==='osm'&&Math.abs(Math.cos(heading-Math.atan2(s.b.x-s.a.x,s.b.z-s.a.z)))>.92&&projection(m,s.a,s.b).distance<2.2)}
 for(const w of data.ways)path(w.points.map(p=>toRegionalMeters(...p)),{source:'osm',wayId:w.id,kind:category(w),name:w.name||w.ref||'',width:width(w),bridge:w.bridge,ref:w.ref||''})
 // Highway curves are sampled from the same compact game alignment and
 // flyover ramps, with service roads underneath. Preserve actual curve shape.
 const n=Math.ceil(HIGHWAY_LENGTH/12)
 for(let i=1;i<=n;i++){
  const a=(i-1)*HIGHWAY_LENGTH/n,b=i*HIGHWAY_LENGTH/n
  // Keep dual carriageways visually separate at close zoom.
  for(const side of [-1,1]){
   const off=side*(HIGHWAY_CROSS_SECTION.halfWidth+HIGHWAY_CROSS_SECTION.medianHalf)/2
   const p=highwayAt(a,off),q=highwayAt(b,off)
   insert(p,q,{source:'game-highway',name:'NH316',ref:'NH316',kind:'highway',width:HIGHWAY_CROSS_SECTION.halfWidth-HIGHWAY_CROSS_SECTION.medianHalf,bridge:highwayElevation((a+b)/2)>.2})
  }
 }
 for(const r of FLYOVER_SERVICE_PATHS)path(r.points,{source:'game-connector',kind:'service',name:'NH316 service road',width:6.5,bridge:false})
 // All regional destinations retain their own mapped approach and return
 // curves. Suppress collinear duplicates where the detailed OSM layer
 // already represents that same road; keep authored connectors.
 for(const d of REGIONAL_DESTINATIONS)for(const pts of [d.points,d.returnPoints]){
  if(!pts?.length)continue
  path(pts,{source:'mapped-connector',kind:'street',name:d.id==='sakhigopal'?'Sakhigopal Temple Road':'',width:9.2,bridge:false},true)
 }
 for(const p of SAKHI_STATION_SPURS)path(p.points,{source:'game-connector',kind:'street',name:'Sakhigopal station approach',width:9.6,bridge:false})
 path(BBS_STATION_CONNECTOR_POINTS,{source:'game-connector',kind:'street',name:'Bhubaneswar station approach',width:8,bridge:false})
 // Puri's authored city roads are displayed as authored, not falsely named
 // as real OSM streets.
 const streetIds={temple:'Jagannath Temple approach','temple-metro':'Jagannath metro approach',mosque:'Pearl Mosque approach',innovation:'Innovation City approach',entertainment:'Royal Entertainment approach',railway:'Grand Central Railway approach',airport:'Executive Airport approach',regional:'NH316 gateway'}
 const boulevard=Array.from({length:Math.ceil(ROAD_LENGTH/5)+1},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/5)))
 for(let i=1;i<boulevard.length;i++){const a=boulevard[i-1],b=boulevard[i],name=a.z>45&&b.z>45?'Puri Beach Boulevard':'City Boulevard';insert(puriToOdisha(a),puriToOdisha(b),{source:'authored-puri',kind:'arterial',name,width:ROAD_HALF*2,bridge:false})}
 for(const s of CITY_STREETS)path([puriToOdisha({x:s.x0,z:s.z0}),puriToOdisha({x:s.x1,z:s.z1})],{source:'authored-puri',kind:s.access==='regional'?'highway':s.access?'service':'street',name:streetIds[s.access]??'',width:(s.half??STREET_HALF)*2,bridge:false})
 path(BYPASS_SLIP_POINTS.map(puriToOdisha),{source:'authored-puri',kind:'street',name:'Puri bypass',width:10,bridge:false})
 const poi=DRIVING_LANDMARKS
 index={near,segments,poi};return index
}
export function prewarmDrivingMap(){createIndex()}
export function drivingRoadWindow(center,width){
 const radius=width*.76+DRIVING_MAP_CELL
 const cell={x:Math.floor(center.x/DRIVING_MAP_CELL)*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2,z:Math.floor(center.z/DRIVING_MAP_CELL)*DRIVING_MAP_CELL+DRIVING_MAP_CELL/2}
 const {near,poi}=createIndex(),candidates=near(cell,radius)
 const rows=candidates.map(s=>({s,d:projection(cell,s.a,s.b).distance})).filter(v=>v.d<radius+80)
 // Roads close to the car are prioritized; keep the wider arterial network
 // visible at larger zoom without mounting a DOM node for each segment.
 rows.sort((a,b)=>(a.d+rank[a.s.kind]*10)-(b.d+rank[b.s.kind]*10)||a.s.id-b.s.id)
 return {segments:rows.slice(0,DRIVING_MAP_SEGMENT_LIMIT).map(v=>v.s),poi:poi.filter(p=>dist(p,cell)<radius+80),cell,radius}
}
export function drivingCurrentRoad(p,segments){
 let best=null
 for(const s of segments){const q=projection(p,s.a,s.b),score=q.distance+(Number.isFinite(p.heading)?(1-Math.abs(Math.cos(q.heading-p.heading)))*4:0)
  if(!best||score<best.score)best={s,score,distance:q.distance}
 }
 if(!best||best.distance>Math.max(18,best.s.width))return null
 return {...best.s,label:best.s.name||'Local road'}
}
export function drivingProject(p,center,width,bearing=0){
 const scale=DRIVING_MAP_W/width,c=Math.cos(bearing),s=Math.sin(bearing),x=p.x-center.x,z=p.z-center.z
 return {x:DRIVING_MAP_CX+(c*x-s*z)*scale,y:DRIVING_MAP_CY+(s*x+c*z)*scale}
}
export function drivingPan(center,dx,dy,width,bearing=0){
 const scale=width/DRIVING_MAP_W,c=Math.cos(bearing),s=Math.sin(bearing)
 return {x:center.x-(c*dx+s*dy)*scale,z:center.z-(-s*dx+c*dy)*scale}
}
export const headingUpBearing=h=>Math.PI+h
export function unwrapBearing(previous,next){return previous+Math.atan2(Math.sin(next-previous),Math.cos(next-previous))}
const fmt=n=>Number(n.toFixed(1))
export function drivingRoadPaths(segments,width){
 const scale=DRIVING_MAP_W/width,groups=new Map()
 for(const s of segments){
  // Fixed screen minimums at far zoom; true relative road widths near the
  // car. Width quantization keeps SVG path groups bounded.
  const min=s.kind==='highway'?3.1:s.kind==='arterial'?2.5:s.kind==='street'?1.9:1.2,w=Math.round(Math.max(min/scale,s.width)*2)/2
  const groupKey=(s.bridge?'bridge-':'')+s.kind+':'+w
  if(!groups.has(groupKey))groups.set(groupKey,{kind:s.kind,bridge:s.bridge,width:w,key:groupKey,path:[]})
  groups.get(groupKey).path.push('M'+fmt(s.a.x)+' '+fmt(s.a.z)+'L'+fmt(s.b.x)+' '+fmt(s.b.z))
 }
 return [...groups.values()].sort((a,b)=>Number(a.bridge)-Number(b.bridge)||rank[b.kind]-rank[a.kind]).map(g=>({...g,path:g.path.join(' ')}))
}
function inside(p,m=9){return p.x>m&&p.x<DRIVING_MAP_W-m&&p.y>m&&p.y<DRIVING_MAP_H-m}
export function drivingLabels(window,center,width,bearing,car,{goal=null,selectedId=null,placeLabel=null}={}){
 const labels=[],used=new Set(),reserved=[
  {x:car.x,y:car.y,w:29,h:29},{x:16,y:17,w:29,h:35}, // fixed car and compass
  {x:216,y:22,w:47,h:45},{x:216,y:158,w:47,h:43},{x:21,y:158,w:41,h:43} // expand, recenter and credit disclosure controls
 ],ranked=[]
 if(placeLabel)reserved.push({x:120,y:27,w:Math.min(175,placeLabel.length*6.5+7),h:16})
 if(goal)reserved.push({x:goal.x,y:goal.y,w:20,h:20})
 const reserve=(q,w,h)=>{
  const b={x:q.x,y:q.y,w,h}
  if(q.x-w/2<3||q.x+w/2>DRIVING_MAP_W-3||q.y-h/2<3||q.y+h/2>DRIVING_MAP_H-3||reserved.some(a=>Math.abs(a.x-b.x)<(a.w+b.w)/2+2&&Math.abs(a.y-b.y)<(a.h+b.h)/2+2))return false
  reserved.push(b);return true
 }
 // Miniatures take visual precedence over secondary road labels. At
 // wider zooms, major sites outrank nearby minor junctions; on close
 // zoom use the same actual geographic coordinates and smaller detail.
 const poi=window.poi.slice().sort((a,b)=>(a.id===selectedId?-1000:dist(a,center)+a.priority*20)-(b.id===selectedId?-1000:dist(b,center)+b.priority*20)||a.id.localeCompare(b.id))
 for(const p of poi){
  if(labels.length>=4)break
  if(width>=420&&p.priority>=4&&p.id!==selectedId)continue
  const q=drivingProject(p,center,width,bearing),small=p.kind==='metro'||p.kind==='junction'||p.kind==='view'||p.kind==='highway',size=small?18:width>=420?22:25
  if(!inside(q,5))continue
  // The nearest major landmark deserves a miniature even when its real
  // centre almost touches the car arrow. A short leader retains accuracy.
  const d=size*.74,offsets=p.priority<=1?[[0,0],[-d,0],[d,0],[0,-d],[0,d]]:[[0,0]]
  let at=null
  for(const [dx,dy] of offsets){const box={x:q.x+dx,y:q.y+dy};if(inside(box,size*.52)&&reserve(box,size,size*1.04)){at=box;break}}
  if(!at)continue
  const text=shortLandmarkLabel(p.label??p.name,19),labelY=size*.50+8
  const repeating=placeLabel&&((p.name??'').toLowerCase().includes(placeLabel.toLowerCase())||(p.label??'').toLowerCase().includes(placeLabel.toLowerCase()))
  const showLabel=!repeating&&reserve({x:at.x,y:at.y+labelY},text.length*5.5+5,12)
  labels.push({id:'poi:'+p.id,text,x:at.x,y:at.y,anchorX:q.x,anchorY:q.y,kind:p.kind,size,showLabel,labelY,name:p.name})
 }
 for(const s of window.segments){if(!s.name)continue;const q=drivingProject(s.mid,center,width,bearing);if(!inside(q,15))continue;ranked.push({s,q,score:Math.hypot(q.x-DRIVING_MAP_CX,q.y-DRIVING_MAP_CY)-s.length*.05+rank[s.kind]*7})}
 let roads=0
 for(const {s,q} of ranked.sort((a,b)=>a.score-b.score)){
  if(labels.length>=7||roads>=4)break
  if(used.has(s.name))continue;const text=shortLandmarkLabel(s.name,22),box={x:q.x,y:q.y-5}
  if(reserve(box,text.length*6.2+7,15)){labels.push({id:'road:'+s.name,text,...box,kind:'road'});used.add(s.name);roads++}
 }
 return labels
}
// Route guidance uses only supplied existing route geometry. Search for
// the next substantial bend along the route; no selected route => no cue.
export function drivingTurnCue(paths,p){
 let best=null
 for(const points of paths??[])for(let i=1;i<points.length;i++){const q=projection(p,points[i-1],points[i]);if(!best||q.distance<best.distance)best={...q,points,index:i}}
 if(!best||best.distance>32)return null
 const points=[{x:best.x,z:best.z},...best.points.slice(best.index)],chain=[0]
 for(let i=1;i<points.length;i++)chain.push(chain.at(-1)+dist(points[i-1],points[i]))
 const remaining=chain.at(-1);if(remaining<10)return {text:'Arriving',distance:remaining,kind:'arrive'}
 function at(d){let i=1;while(i<chain.length-1&&chain[i]<d)i++;const a=points[i-1],b=points[i],t=clamp((d-chain[i-1])/(chain[i]-chain[i-1]||1),0,1);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
 const a=at(0),b=at(Math.min(12,remaining)),initial=Math.atan2(b.x-a.x,b.z-a.z)
 if(Number.isFinite(p.heading)&&Math.abs(Math.atan2(Math.sin(initial-p.heading),Math.cos(initial-p.heading)))>2.2)return {kind:'straight',distance:null,text:'Follow route direction'}
 // Require a local substantial change, not a cumulative bend across an
 // ordinary curved highway; the route doesn't contain turn-by-turn metadata.
 for(let d=15;d<Math.min(remaining-5,270);d+=5){const q=at(d-12),m=at(d),r=at(d+12),before=Math.atan2(m.x-q.x,m.z-q.z),heading=Math.atan2(r.x-m.x,r.z-m.z),delta=Math.atan2(Math.sin(heading-before),Math.cos(heading-before))
  if(Math.abs(delta)>.60)return {kind:delta<0?'right':'left',distance:Math.max(5,d-5),text:delta<0?'Turn right':'Turn left'}
 }
 return {kind:'straight',distance:remaining<270?remaining:null,text:'Continue'}
}
export const drivingCueText=cue=>cue?cue.text+(Number.isFinite(cue.distance)&&cue.kind!=='arrive'?' after '+Math.round(cue.distance)+'m':''):''
export function drivingRoutePath(paths,center,width){
 const r=width*.85+DRIVING_MAP_CELL+40,out=[]
 for(const pts of paths??[])for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(projection(center,a,b).distance<=r){out.push('M'+fmt(a.x)+' '+fmt(a.z)+'L'+fmt(b.x)+' '+fmt(b.z));if(out.length>=450)return out.join(' ')}}
 return out.join(' ')
}
export const drivingPuriSea=(center,width)=>{const p=odishaToPuri(center);return p.z>-width&&p.z<1500&&Math.abs(p.x)<1800?{...puriToOdisha({x:-2500,z:75}),width:5000,height:1800}:null}

export function followDrivingMapGuide(origin,guide){
 const lists=guide?.segments??[];let best=null
 for(let i=0;i<lists.length;i++)for(let j=1;j<lists[i].points.length;j++){
  const q=projection(origin,lists[i].points[j-1],lists[i].points[j]);if(!best||q.distance<best.distance)best={...q,i,j}
 }
 if(!best||best.distance>18)return null
 const segments=[{...lists[best.i],points:[origin,{x:best.x,z:best.z},...lists[best.i].points.slice(best.j)]},...lists.slice(best.i+1)]
 const length=segments.reduce((sum,s)=>sum+s.points.slice(1).reduce((n,p,i)=>n+dist(p,s.points[i]),0),0)
 return {...guide,segments,length}
}
