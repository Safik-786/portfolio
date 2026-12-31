import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {stepRegionalFlight,regionalFlightCanExit,regionalRunwayAt} from '../src/three-world/regional/regionalFlight.js'

const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
const scene=new THREE.Group(),ride=createRegionalFlightRide(scene,{scenery:false})
try{
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const {default:Chart}=await vite.ssrLoadModule('/src/three-world/GameFlightChart.jsx')
 const render=t=>renderToStaticMarkup(createElement(Hud,{transport:t,mobile:true,commands:{current:{}}}))
 const map=t=>renderToStaticMarkup(createElement(Chart,{position:t.airMap,flightTarget:t.airTarget,compact:true}))
 let t=ride.status()
 assert(t.airCanSelectArrival&&t.airArrivalRunwayId==='BBS-1')
 assert(render(t).includes('aria-label="Game arrival runway"'))
 assert(ride.selectArrival('BBS-3'));ride.update(0);t=ride.status()
 assert.equal(t.airArrivalRunwayId,'BBS-3');assert.equal(t.airTarget.arrivalRunwayId,'BBS-3')
 assert.match(render(t),/value="BBS-3" selected=""/)
 assert.match(map(t),/data-runway-id="BBS-3" data-arrival-selected="true"/)
 // Keep actual route runtime moving; full frame physics is verified in
 // test-regional-secondary-arrivals. Periodically render the real ride's
 // scene and status through the same entry point used by ExperienceCanvas.
 let landed=null,seenAir=false
 for(let i=0;i<5000&&!regionalFlightCanExit(ride.flight);i++){
  const before=ride.flight.landed
  if(i%40===0)ride.update(.15)
  else stepRegionalFlight(ride.flight,.15)
  seenAir||=!ride.flight.landed
  if(seenAir&&!before&&ride.flight.landed)landed=regionalRunwayAt(ride.flight.x,ride.flight.z)?.id
 }
 ride.update(0);assert.equal(landed,'BBS-3');assert(ride.status().airCanExit);assert(!ride.status().airCanSelectArrival)
 assert(ride.requestExit());for(let i=0;i<180&&!ride.foot;i++)ride.update(.1)
 assert(ride.foot&&ride.status().airFoot);assert(!render(ride.status()).includes('Game arrival runway'));assert(!ride.selectArrival('PURI-2'))
 assert(!render({...t,airRole:'passenger'}).includes('Game arrival runway'),'passenger HUD untouched')
 console.log('PASS actual game ride selection, HUD options, selected map highlight, switch/landing, exit, foot and passenger isolation')
}finally{ride.release();await vite.close()}
assert.equal(scene.children.length,0,'released game ride scene')
