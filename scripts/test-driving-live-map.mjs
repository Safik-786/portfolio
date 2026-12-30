import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {DRIVING_MAP_W,DRIVING_MAP_H,DRIVING_MAP_CX,DRIVING_MAP_CY,DRIVING_MAP_SEGMENT_LIMIT,DRIVING_MAP_ZOOMS,drivingRoadWindow,drivingRoadPaths,drivingProject,drivingPan,drivingCurrentRoad,drivingLabels,drivingTurnCue,drivingCueText,headingUpBearing,unwrapBearing,followDrivingMapGuide} from '../src/three-world/drivingMapData.js'
import {puriToOdisha,odishaToPuri} from '../src/three-world/odishaMapCoordinates.js'
import {highwayAt,HIGHWAY_LENGTH,toRegionalMeters} from '../src/three-world/regional/regionalRoute.js'
import {REGIONAL_MAP_ENTRIES} from '../src/three-world/regional/mapDestinations.js'
import {ROAD_DESTINATIONS} from '../src/three-world/cityDirections.js'
import source from '../src/three-world/regional/data/bbs-road-corridors.json' with {type:'json'}
const close=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const car={x:100,z:-700,heading:Math.PI/3}
for(const h of [0,Math.PI/2,Math.PI,Math.PI*1.5,Math.PI*2-.01]){
 const b=headingUpBearing(h),q=drivingProject(car,car,280,b),ahead=drivingProject({x:car.x+Math.sin(h)*50,z:car.z+Math.cos(h)*50},car,280,b)
 close(q.x,DRIVING_MAP_CX);close(q.y,DRIVING_MAP_CY);close(ahead.x,DRIVING_MAP_CX);assert(ahead.y<q.y,'ahead is always up')
 const pan=drivingPan(car,36,-22,280,b),m=drivingProject(car,pan,280,b)
 close(m.x,q.x+36);close(m.y,q.y-22)
 // Recenter returns the exact player datum; no old pan offset remains.
 const center=drivingProject(car,car,280,b);close(center.x,DRIVING_MAP_CX);close(center.y,DRIVING_MAP_CY)
}
close(unwrapBearing(Math.PI*2-.02,.02),Math.PI*2+.02)
close(unwrapBearing(.02,Math.PI*2-.02),-.02)
assert(drivingTurnCue([[{x:0,z:0},{x:0,z:-70},{x:80,z:-70}]],{x:0,z:0})?.kind==='right')
assert(drivingTurnCue([[{x:0,z:0},{x:0,z:-70},{x:-80,z:-70}]],{x:0,z:0})?.kind==='left')
assert.equal(drivingTurnCue([],{x:0,z:0}),null)
assert.equal(drivingCueText({kind:'right',text:'Turn right',distance:40.2}),'Turn right after 40m')
assert.equal(drivingCueText({kind:'arrive',text:'Arriving',distance:4}),'Arriving')
assert.equal(drivingTurnCue([[{x:0,z:0},{x:0,z:-70}]],{x:500,z:500}),null)
const rem=followDrivingMapGuide({x:0,z:-40},{segments:[{id:'a',points:[{x:0,z:0},{x:0,z:-100}]}],length:100});close(rem.length,60)
assert.equal(followDrivingMapGuide({x:70,z:-40},{segments:[{points:[{x:0,z:0},{x:0,z:-100}]}]}),null)
const puri=puriToOdisha({x:14,z:60,heading:Math.PI/2}),rasul=REGIONAL_MAP_ENTRIES.find(s=>s.id==='rasulgarh').center
assert(drivingRoadWindow(puri,280).segments.some(s=>s.source==='authored-puri'&&s.name==='Puri Beach Boulevard'))
assert(drivingRoadWindow(highwayAt(1000),280).segments.some(s=>s.source==='game-highway'&&s.name==='NH316'))
const rr=drivingRoadWindow(rasul,620)
assert(rr.segments.some(s=>s.source==='osm'&&s.bridge),'true mapped flyover shapes')
assert(rr.segments.some(s=>s.source==='osm'&&s.kind!=='highway'),'side roads included')
const names=new Set(source.ways.flatMap(w=>[w.name,w.ref]).filter(Boolean))
assert(rr.segments.filter(s=>s.source==='osm'&&s.name).every(s=>names.has(s.name)),'no invented OSM street names')
const sourceWay=source.ways.find(w=>w.id===rr.segments.find(s=>s.source==='osm').wayId)
assert(sourceWay)
const p=sourceWay.points.map(v=>toRegionalMeters(...v))
assert(rr.segments.some(s=>s.wayId===sourceWay.id&&p.some(q=>dist(q,s.a)<.1||dist(q,s.b)<.1)),'real OSM vertices retained')
let maxSegments=0,maxGroups=0,maxLabels=0
const locations=[puri,...REGIONAL_MAP_ENTRIES.map(s=>s.center),...Array.from({length:22},(_,i)=>highwayAt(HIGHWAY_LENGTH*i/21))]
for(const pos of locations)for(const zoom of DRIVING_MAP_ZOOMS){
 const w=drivingRoadWindow(pos,zoom),g=drivingRoadPaths(w.segments,zoom),l=drivingLabels(w,pos,zoom,Math.PI,{x:DRIVING_MAP_CX,y:DRIVING_MAP_CY})
 maxSegments=Math.max(maxSegments,w.segments.length);maxGroups=Math.max(maxGroups,g.length);maxLabels=Math.max(maxLabels,l.length)
 assert(w.segments.length<=DRIVING_MAP_SEGMENT_LIMIT)
 assert(g.length<=80,'road SVG node budget')
 assert(l.length<=7,'label collision budget')
 assert(l.every(v=>v.x>=0&&v.x<=DRIVING_MAP_W&&v.y>=0&&v.y<=DRIVING_MAP_H))
 assert(g.every(v=>v.path&&!v.path.includes('NaN')))
}
console.log({maxSegments,maxGroups,maxLabels,locations:locations.length})
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:CoastalMap}=await vite.ssrLoadModule('/src/three-world/CoastalMap.jsx')
 const props={location:{x:14,z:60,heading:Math.PI/2,driving:true},mobile:true,reducedMotion:true}
 const local=renderToStaticMarkup(createElement(CoastalMap,props))
 assert(local.includes('live-driving-minimap')&&local.includes('live-map-scrolling-roads')&&local.includes('live-car-marker'))
 assert(local.includes('data-follow="true"')&&local.includes('Expand road map')&&!local.includes('Zoom in road map')&&!local.includes('Zoom out road map'))
 assert(local.includes('OpenStreetMap contributors')&&local.includes('Puri Beach Boulevard'))
 assert(!local.includes('driving-map-heading')&&!local.includes('driving-map-credit-disclosure'),'map only; credit accessible on demand')
 assert(!local.includes('following-city-map'),'driving uses the new map, not duplicate minimap')
 assert(!local.includes('live-driving-route')&&!local.includes('driving-navigation-cue'),'no route guidance fabricated')
 const drivingRegional=renderToStaticMarkup(createElement(CoastalMap,{...props,regionalPosition:{...rasul,heading:Math.PI/2},location:{...props.location,regional:true}}))
 assert(drivingRegional.includes('live-driving-minimap')&&drivingRegional.includes('data-flyover="true"'))
 const withRoute=renderToStaticMarkup(createElement(CoastalMap,{...props,selectedDestination:ROAD_DESTINATIONS.find(s=>s.id==='beach')}))
 assert(withRoute.includes('live-driving-route')&&!withRoute.includes('driving-map-directions')&&withRoute.includes('Puri Golden Beach'))
 assert(withRoute.includes('data-testid="driving-navigation-cue"'),'selected route renders separate top instruction')
 const walking=renderToStaticMarkup(createElement(CoastalMap,{...props,location:{...props.location,driving:false}}))
 assert(walking.includes('following-city-map')&&!walking.includes('live-driving-minimap'))
 const rail=renderToStaticMarkup(createElement(CoastalMap,{...props,travelMode:'rail'}))
 assert(rail.includes('following-city-map')&&!rail.includes('live-driving-minimap'),'preserve rail map')
 console.log('PASS live map rendered in actual CoastalMap car HUD, heading-up and manual pan transforms, named OSM geometry, flyovers, bounded SVG work, route cue, compact restored walking/rail.')
}finally{await vite.close()}
