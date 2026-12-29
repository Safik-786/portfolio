import {planOpenRoadGuide,openRoadTarget} from '../src/three-world/regional/openRoadNavigation.js'
import {odishaToPuri} from '../src/three-world/odishaMapCoordinates.js'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {CITY_MAP_LANDMARKS,CITY_MAP_METRO_DESTINATIONS} from '../src/three-world/cityMapDestinations.js'
import {REGIONAL_CITY_CHOICES} from '../src/three-world/regional/mapDestinations.js'
import {puriToOdisha,railToOdisha} from '../src/three-world/odishaMapCoordinates.js'
import {PURI_HIGHWAY_GATE} from '../src/three-world/regional/regionalGateway.js'
import {highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {planRegionalNavigation} from '../src/three-world/regional/regionalNavigation.js'
import {planDrivingRoute} from '../src/three-world/cityDirections.js'

const local=[...CITY_MAP_LANDMARKS,...CITY_MAP_METRO_DESTINATIONS]
assert.equal(CITY_MAP_LANDMARKS.length,10)
assert.equal(CITY_MAP_METRO_DESTINATIONS.length,8)
assert.equal(new Set(local.map(d=>d.id)).size,18)
for(const d of local){
 const route=planDrivingRoute({x:34,z:48},d)
 assert(route?.length>0,d.id)
 assert.deepEqual(route.points.at(-1),{x:d.x,z:d.z},d.id+' reachable road arrival')
}
const start=highwayAt(0),gateway=puriToOdisha(PURI_HIGHWAY_GATE)
assert(Math.hypot(start.x-gateway.x,start.z-gateway.z)<1e-9,'no gap between Puri and highway coordinates')
const regional=REGIONAL_CITY_CHOICES.find(d=>d.regionalId==='esplanade')
const toGateway=planDrivingRoute({x:34,z:48},regional),guide=planOpenRoadGuide(openRoadTarget('puri-gateway'),regional.regionalId)
const endpoint=puriToOdisha(toGateway.points.at(-1))
assert(Math.hypot(endpoint.x-guide.segments[0].points[0].x,endpoint.z-guide.segments[0].points[0].z)<1e-9,'blue route continues exactly through the gateway')
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:CityMap}=await vite.ssrLoadModule('/src/three-world/CityMap.jsx')
 const selected=local.find(d=>d.id==='metro:heritage')
 const route=planDrivingRoute({x:34,z:48},selected)
 const html=renderToStaticMarkup(createElement(CityMap,{open:true,onClose(){},location:{x:34,z:48},destination:selected,route,onDestination(){}}))
 for(const d of [...local,...REGIONAL_CITY_CHOICES]){
  const button=html.match(new RegExp('<button[^>]*data-map-destination="'+d.id+'"[^>]*>'))?.[0]
  assert(button,d.id+' is directly selectable without search')
  assert(button.includes('aria-pressed="'+(d.id===selected.id)+'"'),d.id+' selected state')
 }
 assert.match(html,/Clear driving route/)
 assert.match(html,/#55c7ff/)
 const overview=renderToStaticMarkup(createElement(CityMap,{open:true,onClose(){},location:{x:34,z:48},destination:regional,route:toGateway,onDestination(){}}))
 for(const id of ['odisha-connected-map','odisha-city-route','odisha-regional-route','odisha-intercity-rail','odisha-helipad','odisha-player-marker'])assert(overview.includes(id),id)
 assert(overview.includes(((toGateway.length+guide.length)/1000).toFixed(2)+' km'),'total trip distance not just distance to gate')
 const regionalPosition=openRoadTarget('pipili');const loc=odishaToPuri(regionalPosition);const reverse=planOpenRoadGuide(regionalPosition,'puri-gateway');const back=renderToStaticMarkup(createElement(CityMap,{open:true,onClose(){},location:loc,regionalPosition,destination:{id:'tower',name:'Saffix Tower',x:0,z:30},regionalGuide:reverse,onDestination(){}}));assert(back.includes('connected-city-road-extension')&&back.includes('odisha-regional-route')&&back.includes('translate('+loc.x+' '+loc.z+')'),'same city map and marker while driving back from regional road');
 const {default:TransportHud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const rail=renderToStaticMarkup(createElement(TransportHud,{transport:{zone:'intercity',intercityMap:{x:500,z:-1000,heading:Math.PI},intercityType:'blue',intercityDistance:1000,intercityTotal:63000},commands:{current:{}}}))
 assert(rail.includes('odisha-connected-map'),'rail uses same map')
 const point=railToOdisha({x:500,z:-1000});assert(rail.includes('translate('+point.x+' '+point.z+')'),'live railway player marker')
 console.log('Connected map route seam, total distance, train and helipad layers PASS')
 console.log('All 18 local drop-offs reachable; all local and regional rows selectable; active route highlighted PASS')
}finally{await vite.close()}
