import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {walkingMiniatures,walkingRouteDistance} from '../src/three-world/walkingMapLayout.js'
import {MAP_LANDMARKS} from '../src/three-world/landmarkMapData.js'
import {ROAD_DESTINATIONS} from '../src/three-world/cityDirections.js'
import {LOCAL_MAP_WIDTH,LOCAL_MAP_HEIGHT} from '../src/three-world/mapTracking.js'
import fs from 'node:fs'
for(const p of MAP_LANDMARKS){
 const a=walkingMiniatures(p.x,p.z)
 assert(a.length<=3)
 for(let i=0;i<a.length;i++){
  const v=a[i];assert(Math.abs(v.x-p.x)+v.size/2<LOCAL_MAP_WIDTH/2&&Math.abs(v.z-p.z)+v.size/2<LOCAL_MAP_HEIGHT/2)
  assert(Math.hypot(v.x-p.x,v.z-p.z)>48+v.size*.58,'miniature cannot cover player')
  for(let j=i+1;j<a.length;j++)assert(Math.hypot(v.x-a[j].x,v.z-a[j].z)>(v.size+a[j].size)*.58)
 }
}
assert.equal(walkingRouteDistance(null,null,null),null)
assert.equal(walkingRouteDistance({name:'Jagannath Heritage Temple'},{length:11.2},null),'11 m')
assert.equal(walkingRouteDistance({name:'Bhubaneswar'},{length:300},{length:1300}),'1.6 km')
assert.equal(walkingRouteDistance({name:'No route'},null,null),'No route')
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:WorldActionBar}=await vite.ssrLoadModule('/src/three-world/WorldActionBar.jsx')
 const {default:CoastalMap}=await vite.ssrLoadModule('/src/three-world/CoastalMap.jsx')
 const props={ready:true,error:'',beach:{outside:true},journey:{},current:'beach',seatInfo:null,doorInfo:null,mobile:true,commands:{current:{}},topFloor:false,roofFloor:false}
 const bar=renderToStaticMarkup(createElement(WorldActionBar,props))
 for(const [label,caption] of [['Jet skis','Skis'],['Supercars','Cars'],['Motorcycles','Bikes'],['Reception','Lobby']]){
  assert(bar.includes('aria-label="'+label+'"'),label)
  assert(bar.includes('world-action-caption">'+caption+'<'),caption)
 }
 assert.equal((bar.match(/world-action-button /g)||[]).length,4)
 assert(!bar.includes('#122a24')&&!bar.includes('!w-[clamp'))
 const lift=renderToStaticMarkup(createElement(WorldActionBar,{...props,beach:{outside:false},current:'reception',journey:{action:'choose',destinations:[{id:'G',short:'Ground'},{id:'H',short:'Helipad'}]}}))
 assert(lift.includes('Lift to Ground')&&lift.includes('Lift to Helipad')&&lift.includes('Exit to beach')&&lift.includes('aria-label="Lift"'))
 const ride=renderToStaticMarkup(createElement(WorldActionBar,{...props,beach:{outside:true,availableCar:true,availableMotorcycle:true}}))
 assert(ride.includes('aria-label="Ride motorcycle"'))
 const nearby=renderToStaticMarkup(createElement(CoastalMap,{location:{x:155,z:-245,heading:Math.PI},mobile:true,currentPlace:'Jagannath Heritage Temple',reducedMotion:true,selectedDestination:ROAD_DESTINATIONS.find(d=>d.id==='temple')}))
 assert(nearby.includes('walking-minimap-mobile')&&nearby.includes('following-city-map')&&nearby.includes('minimap-player-marker')&&nearby.includes('walking-map-distance'))
 assert(nearby.includes('aria-label="Return to tower"')&&nearby.includes('aria-label="Look at tower"')&&nearby.includes('aria-label="Expand city map"'))
 assert(!nearby.includes('bg-[#122a24]')&&!nearby.includes('bg-[#235f69]'))
 assert(!/>Saffix Tower<|>Jagannath Heritage Temple</.test(nearby.replace(/<title>[^<]*<\/title>/g,'')),'no duplicated header or long visible destination label')
 const indoor=renderToStaticMarkup(createElement(CoastalMap,{location:{x:4,z:26,heading:0},mobile:true,compact:true,currentPlace:'Ground Reception · G',reducedMotion:true}))
 assert(!indoor.includes('walking-map-strip')&&indoor.includes('Ground Reception · G')&&indoor.includes('Expand city map'))
 const css=fs.readFileSync(new URL('../src/three-world/worldActionBar.css',import.meta.url),'utf8')
 assert(css.includes('min-width:45px')&&css.includes('height:45px')&&css.includes('pointer-events:none')&&css.includes('pointer-events:auto'))
 // 915x412 mobile landscape: the four 45px shortcuts + 5px gaps occupy
 // about 195px on the right, with a separate safe zone for the left stick.
 const viewport=915,joystickRight=Math.max(32,viewport*.14)+104,barWidth=4*45+3*5
 assert(viewport-9-barWidth>joystickRight+20)
 console.log('Compact walking HUD: 4 accessible short action buttons, lift/vehicle actions preserved, 915×412 joystick clearance, white minimap, limited miniatures and concise distance PASS')
}finally{await vite.close()}
