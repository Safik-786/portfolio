import {ROAD_DESTINATIONS} from './cityDirections.js'
import {CITY_MAP_METRO_DESTINATIONS} from './cityMapDestinations.js'
import {REGIONAL_MAP_ENTRIES,REGIONAL_CITY_CHOICES} from './regional/mapDestinations.js'
import {METRO_STATIONS} from './metroLayout.js'
import {REGIONAL_RAIL_STATIONS} from './regional/regionalRailwayRoute.js'
import {DISTRICT_PLACEMENTS} from './districtLayout.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {AIRPORT_TERMINAL} from './airportLayout.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import {odishaToPuri,puriToOdisha} from './odishaMapCoordinates.js'

// Miniatures depict the game world's actual landmarks; their selectable
// destination is always the original *road-access point*, never the roof,
// temple sanctum, runway or building footprint. No new route is fabricated.
const localInfo={
 tower:['tower','Saffix Tower',0,30,0],beach:['beach','Golden Beach',DISTRICT_PLACEMENTS.coastal[0],DISTRICT_PLACEMENTS.coastal[1],1],
 fuel:['fuel','Coastal Energy',47.5,-248,3],garage:['garage','Supercar Garage',34,48,4],
 nh316:['highway','NH316 Gateway',PURI_HIGHWAY_GATE.x,PURI_HIGHWAY_GATE.z,3],
 temple:['jagannath','Jagannath Temple',TEMPLE_SITE.x,TEMPLE_SITE.z,0],
 mosque:['mosque','Pearl Mosque',...DISTRICT_PLACEMENTS.mosque.slice(0,2),1],
 innovation:['innovation','Innovation City',...DISTRICT_PLACEMENTS.innovation.slice(0,2),1],
 entertainment:['royal','Royal Entertainment',...DISTRICT_PLACEMENTS.royal.slice(0,2),1],
 railway:['rail','Grand Central Railway',...DISTRICT_PLACEMENTS.central.slice(0,2),1],
 airport:['airport','Executive Airport',AIRPORT_TERMINAL.x,AIRPORT_TERMINAL.z,1],
}
const regionalInfo={
 bhubaneswar:['highway','Old Town Gateway',4],sakhigopal:['sakhi','Sakhigopal Temple',0],dasia:['shrine','Dasia Bauri Pitha',1],
 pipili:['market','Pipili Market',1],dhauli:['stupa','Dhauli Shanti Stupa',0],lingaraj:['lingaraj','Lingaraj Temple',0],
 'lingaraj-view':['view','Lingaraj View',4],'bindu-sagar':['lake','Bindu Sagar',1],'ravi-talkies':['junction','Ravi Talkies',4],
 'state-museum':['museum','Odisha State Museum',1],kalpana:['junction','Kalpana Square',4],
 'bhubaneswar-station':['rail','Bhubaneswar Railway',0],esplanade:['mall','Esplanade One Mall',0],
 rasulgarh:['junction','Rasulgarh Chowk',3],baramunda:['bus','Baramunda ISBT',0],'cave-hills':['caves','Khandagiri & Udayagiri',0],
 'airport-square':['junction','Airport Square',4],'biju-patnaik-airport':['airport','Biju Patnaik Airport',0],
 'airport-t2':['airport','Terminal 2',2],'jayadev-vihar':['junction','Jayadev Vihar',4],nandankanan:['zoo','Nandankanan Zoo',0]
}
const local=ROAD_DESTINATIONS.flatMap(d=>{
 const a=localInfo[d.id];if(!a)return[]
 const [kind,label,x,z,priority]=a;return [{id:d.id,name:d.name,label,kind,x,z,priority,destination:d}]
})
const regions=REGIONAL_MAP_ENTRIES.map(d=>{
 const [kind,label,priority]=regionalInfo[d.id]??['landmark',d.name,3],p=odishaToPuri(d.center)
 return {id:'region:'+d.id,name:d.name,label,kind,x:p.x,z:p.z,priority,destination:REGIONAL_CITY_CHOICES.find(v=>v.regionalId===d.id)}
})
const metro=METRO_STATIONS.map(s=>({id:'metro:'+s.id,name:s.name+' metro station',label:s.name+' Metro',kind:'metro',x:s.x,z:s.z,priority:5,destination:CITY_MAP_METRO_DESTINATIONS.find(d=>d.id==='metro:'+s.id)}))
// Rail-only intermediate stations are visible as real map features, but
// deliberately do not claim a direct road route that does not exist.
const railway=REGIONAL_RAIL_STATIONS.filter(s=>!['PURI','BBS'].includes(s.code)).map(s=>{
 const p=odishaToPuri(s);return {id:'rail:'+s.code,name:s.name+' Railway Station',label:s.name+' Rail',kind:'rail',x:p.x,z:p.z,priority:4,destination:null}
})
export const MAP_LANDMARKS=Object.freeze([...local,...regions,...metro,...railway].map(Object.freeze))
export const DRIVING_LANDMARKS=Object.freeze(MAP_LANDMARKS.map(p=>Object.freeze(puriToOdisha(p))))
export const landmarkForDestination=id=>MAP_LANDMARKS.find(m=>m.id===id)
const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+2&&Math.abs(a.y-b.y)<(a.h+b.h)/2+2
const shortened=(s,n=22)=>s.length>n?s.slice(0,n-1)+'…':s
export const shortLandmarkLabel=shortened

// Work in screen coordinates so map icons remain miniature pictures rather
// than giant overlapping world decals at large zoom levels. Every displaced
// miniature retains a small leader to its true geographic datum.
export function expandedLandmarkLayout({bounds,viewWidth=580,viewHeight=430,selectedId=null,player=null,target=null,entries=MAP_LANDMARKS}){
 const [x0,z0,x1,z1]=bounds,scale=Math.max(1e-8,Math.min(viewWidth/(x1-x0),viewHeight/(z1-z0)))
 const w=(x1-x0)*scale,h=(z1-z0)*scale
 const worldToScreen=p=>({x:(p.x-x0)*scale,y:(p.z-z0)*scale})
 const screenToWorld=p=>({x:x0+p.x/scale,z:z0+p.y/scale})
 const extent=Math.max(x1-x0,z1-z0),wide=extent>4500,closeZoom=extent<1200,limit=wide?14:closeZoom?16:15
 const used=[],result=[]
 const inside=(b)=>b.x-b.w/2>=3&&b.x+b.w/2<=w-3&&b.y-b.h/2>=3&&b.y+b.h/2<=h-3
 const canPlace=b=>inside(b)&&!used.some(a=>overlaps(a,b))
 if(player){const q=worldToScreen(player);used.push({...q,w:32,h:32})}
 if(target){const q=worldToScreen(target);used.push({...q,w:17,h:17})}
 const ordered=entries.filter(p=>p.x>=x0&&p.x<=x1&&p.z>=z0&&p.z<=z1).sort((a,b)=>(a.id===selectedId?-10:a.priority)-(b.id===selectedId?-10:b.priority)||a.id.localeCompare(b.id))
 for(const p of ordered){
  if(result.length>=limit)break
  const active=p.id===selectedId,metro=p.kind==='metro',small=metro||p.kind==='junction'||p.kind==='view'||p.kind==='highway'
  if(wide&&!active&&(metro||p.priority>3))continue
  const q=worldToScreen(p),size=active?36:small?24:wide?28:34,iconH=size*1.04
  const label=shortened(p.label,wide?18:23),labelW=label.length*5.7+8
  // Place the icon itself near the true point, then its label only if
  // space remains. Major landmarks may offset by at most one icon width.
  const d=size*.82,offsets=[[0,0],[0,-d],[d,0],[-d,0],[0,d],[d,-d],[-d,-d],[d,d],[-d,d]]
  let chosen=null
  for(const [dx,dy] of offsets){const b={x:q.x+dx,y:q.y+dy,w:size,h:iconH};if(canPlace(b)){chosen=b;break}}
  if(!chosen)continue
  used.push(chosen)
  const textBox={x:chosen.x,y:chosen.y+iconH/2+9,w:labelW,h:14}
  const showLabel=(active||p.priority<=1||closeZoom&&p.priority<4)&&canPlace(textBox)
  if(showLabel)used.push(textBox)
  const at=screenToWorld(chosen)
  result.push({...p,active,displayX:at.x,displayZ:at.z,size:size/scale,labelSize:10.5/scale,labelY:(iconH/2+9)/scale,showLabel,text:label,leader:Math.hypot(chosen.x-q.x,chosen.y-q.y)>3,unitsPerPixel:1/scale,screenBox:chosen,labelBox:showLabel?textBox:null})
 }
 return result
}
