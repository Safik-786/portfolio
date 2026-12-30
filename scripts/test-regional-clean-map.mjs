import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {REGIONAL_RAIL_STATIONS} from '../src/three-world/regional/regionalRailwayRoute.js'
const bbs=REGIONAL_RAIL_STATIONS.find(s=>s.code==='BBS')
const commands={current:{}},position={x:bbs.x,z:bbs.z,heading:Math.PI}
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:TransportHud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const {default:CoastalMap}=await vite.ssrLoadModule('/src/three-world/CoastalMap.jsx')
 const render=(t,mobile=true)=>renderToStaticMarkup(createElement(TransportHud,{transport:t,mobile,commands}))
 const foot=render({zone:'intercity',intercityFoot:true,intercityTerminal:'BBS',intercityMap:position,intercityNearTicket:true})
 for(const id of ['live-regional-walking-minimap','live-map-scrolling-roads','live-walking-rail-layer','live-regional-player-marker','regional-place-in-map','Bhubaneswar Railway Station','Platform ticket','Expand railway map','Map credits'])assert(foot.includes(id),id)
 assert(foot.includes('data-world-position="'+position.x+' '+position.z+'"'))
 assert(!foot.includes('Puri ↔ BBS'));assert(!foot.includes('regional-status-pill'));assert(!foot.includes('#142c26]/95'));assert(!foot.includes('driving-map-credit-disclosure'))
 const driver=render({zone:'intercityDriver',intercityStation:'BBS',intercityMap:position,intercityDistance:600,intercityTotal:1200,intercityNextCode:'NAND',intercityNext:'Nandankanan',privateRailCanExit:true,privateRailExitStation:'BBS',privateRailStationPrompt:{code:'NAND',name:'Nandankanan'}})
 for(const id of ['regional-transit-minimap','odisha-connected-map','Current railway location','Regional railway map','Exit at Bhubaneswar','private-rail-station-prompt','>Stop<','>Skip<','Choose railway route','Distance remaining'])assert(driver.includes(id),id)
 const [left,top,width,height]=driver.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
 assert(position.x>left&&position.x<left+width&&position.z>top&&position.z<top+height,'driver map keeps live player visible even when next station is over 12km away')
 assert(!driver.includes('#314f46'));assert(!driver.includes('regional-transit-map-detail'))
 const bus=render({zone:'intercity',intercityFoot:true,intercityTerminal:'BBS',intercityMap:position,cityTransit:{bus:'bhubaneswar-station',busName:'Bhubaneswar Railway Station'}})
 assert(bus.includes('Bhubaneswar Railway Station'));assert(!bus.includes('regional-status-pill'),'static station title is not duplicated at top')
 const world=renderToStaticMarkup(createElement(CoastalMap,{location:{regional:true,regionalFoot:true,x:position.x,z:position.z},regionalPosition:position,travelMode:'road',currentPlace:'Bhubaneswar Railway Station',mobile:true}))
 assert(world.includes('live-regional-walking-minimap')&&world.includes('Bhubaneswar Railway Station'));assert(!world.includes('driving-navigation-cue'))
 console.log('PASS white map-only regional walking, real rail/road/player coordinates, actual rail boarding actions and route-choice prompt retained, station top banner removed')
}finally{await vite.close()}
