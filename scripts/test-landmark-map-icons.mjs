import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {MAP_LANDMARKS,DRIVING_LANDMARKS,expandedLandmarkLayout} from '../src/three-world/landmarkMapData.js'
import {ROAD_DESTINATIONS} from '../src/three-world/cityDirections.js'
import {CITY_MAP_METRO_DESTINATIONS} from '../src/three-world/cityMapDestinations.js'
import {REGIONAL_CITY_CHOICES,REGIONAL_MAP_ENTRIES} from '../src/three-world/regional/mapDestinations.js'
import {odishaToPuri,puriToOdisha} from '../src/three-world/odishaMapCoordinates.js'
import {drivingLabels,DRIVING_MAP_ZOOMS,DRIVING_MAP_W,DRIVING_MAP_H,DRIVING_MAP_CX,DRIVING_MAP_CY,drivingProject} from '../src/three-world/drivingMapData.js'
const keys=new Set(MAP_LANDMARKS.map(m=>m.id))
assert.equal(keys.size,MAP_LANDMARKS.length)
for(const d of [...ROAD_DESTINATIONS,...CITY_MAP_METRO_DESTINATIONS,...REGIONAL_CITY_CHOICES]){
 const icon=MAP_LANDMARKS.find(m=>m.id===d.id)
 assert.equal(icon.destination,d,'uses the existing drivable destination object, not the visual footprint')
}
for(const [id,kind] of [['temple','jagannath'],['region:lingaraj','lingaraj'],['region:sakhigopal','sakhi'],['beach','beach'],['tower','tower'],['airport','airport'],['region:baramunda','bus'],['region:esplanade','mall'],['region:nandankanan','zoo'],['region:dhauli','stupa'],['rail:SIL','rail'],['metro:tower','metro']]){
 assert.equal(MAP_LANDMARKS.find(m=>m.id===id)?.kind,kind)
}
assert.equal(MAP_LANDMARKS.find(m=>m.id==='rail:SIL').destination,null,'no fabricated road drop-off for intercity-only rail feature')
for(const p of DRIVING_LANDMARKS){const o=MAP_LANDMARKS.find(m=>m.id===p.id),q=puriToOdisha(o);assert.equal(p.x,q.x);assert.equal(p.z,q.z)}
for(const d of REGIONAL_MAP_ENTRIES){const icon=MAP_LANDMARKS.find(m=>m.id==='region:'+d.id),p=odishaToPuri(d.center);assert.equal(icon.x,p.x);assert.equal(icon.z,p.z)}
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2
let maxIcons=0
for(const [viewWidth,viewHeight] of [[850,470],[520,300],[330,500]])for(const bounds of [[-1120,-1560,1130,185],[-10000,-31000,2500,200],...MAP_LANDMARKS.map(p=>[p.x-430,p.z-320,p.x+430,p.z+320])]){
 const entries=MAP_LANDMARKS.filter(p=>p.x>=bounds[0]&&p.x<=bounds[2]&&p.z>=bounds[1]&&p.z<=bounds[3]),selected=entries.find(p=>p.destination&&p.priority===0)?.id
 const markers=expandedLandmarkLayout({bounds,viewWidth,viewHeight,selectedId:selected})
 maxIcons=Math.max(maxIcons,markers.length)
 const scale=Math.min(viewWidth/(bounds[2]-bounds[0]),viewHeight/(bounds[3]-bounds[1])),w=(bounds[2]-bounds[0])*scale,h=(bounds[3]-bounds[1])*scale
 const boxes=markers.flatMap(m=>[m.screenBox,...(m.labelBox?[m.labelBox]:[])])
 assert(markers.length<=16)
 for(let i=0;i<boxes.length;i++){
  const a=boxes[i];assert(a.x-a.w/2>=0&&a.x+a.w/2<=w&&a.y-a.h/2>=0&&a.y+a.h/2<=h)
  for(let j=i+1;j<boxes.length;j++)assert(!overlap(a,boxes[j]),'no miniature / label collision')
 }
 if(selected&&w>90&&h>90){const p=MAP_LANDMARKS.find(m=>m.id===selected);if(p.x>bounds[0]+40/scale&&p.x<bounds[2]-40/scale&&p.z>bounds[1]+40/scale&&p.z<bounds[3]-40/scale)assert(markers.some(m=>m.id===selected&&m.active),'selected landmark retained')}
}
for(const p of DRIVING_LANDMARKS)for(const width of DRIVING_MAP_ZOOMS){
 const center={x:p.x,z:p.z+width*.12},car=drivingProject(center,center,width,0),labels=drivingLabels({segments:[],poi:DRIVING_LANDMARKS},center,width,0,car)
 assert(labels.length<=4)
 assert(labels.every(l=>l.x-l.size/2>=0&&l.x+l.size/2<=DRIVING_MAP_W&&l.y-l.size/2>=0&&l.y+l.size/2<=DRIVING_MAP_H))
}
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:CityMap}=await vite.ssrLoadModule('/src/three-world/CityMap.jsx')
 const puri=renderToStaticMarkup(createElement(CityMap,{open:true,onClose(){},location:{x:14,z:60,heading:Math.PI/2},onDestination(){},regionalGuide:null}))
 assert(puri.includes('odisha-light-map-panel')&&puri.includes('expanded-landmark-miniatures'))
 assert(puri.includes('data-map-landmark="temple"')&&puri.includes('data-landmark-icon="jagannath"'))
 assert(puri.includes('aria-label="Route to Jagannath Heritage Temple"'))
 assert(puri.includes('aria-label="Show destination list"')&&puri.includes('aria-expanded="false"'))
 assert(puri.includes('hidden absolute inset-y-2'),'destination drawer closed by default')
 const d=REGIONAL_MAP_ENTRIES.find(e=>e.id==='lingaraj'),pos=odishaToPuri(d.park)
 const oldTown=renderToStaticMarkup(createElement(CityMap,{open:true,onClose(){},location:pos,regionalPosition:d.park,onDestination(){},regionalGuide:null}))
 assert(oldTown.includes('data-map-landmark="region:lingaraj"')&&oldTown.includes('data-landmark-icon="lingaraj"'))
 const {default:DrivingMinimap}=await vite.ssrLoadModule('/src/three-world/DrivingMinimap.jsx')
 const temple=DRIVING_LANDMARKS.find(m=>m.id==='temple'),html=renderToStaticMarkup(createElement(DrivingMinimap,{position:{x:temple.x-60,z:temple.z+30,heading:Math.PI/2},reducedMotion:true}))
 assert(html.includes('live-car-marker')&&html.includes('data-landmark-icon="jagannath"')&&html.includes('OpenStreetMap'))
 console.log(`Miniatures: ${MAP_LANDMARKS.length} actual landmark/transport positions, ${maxIcons} max expanded, all navigation destination identities preserved; bounds/no-overlap and SSR PASS`)
}finally{await vite.close()}
