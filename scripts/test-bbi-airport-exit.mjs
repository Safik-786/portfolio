import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {BBI_PUBLIC_LOBBIES,bbiDepartureCounterAt} from '../src/three-world/regional/bbiAirportVisit.js'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
const lobby=BBI_PUBLIC_LOBBIES[0],spawn=lobby.world(0,2.5),approach=lobby.path[0]
const root=new THREE.Group()
function completeGuide(r){
 for(let i=0;i<2500&&r.status().airGuiding;i++)r.update(.15)
 assert(!r.status().airGuiding,'guide reached destination: '+JSON.stringify(r.foot))
}
const r=createRegionalFlightRide(root,{from:'BBS',groundVisitor:spawn,scenery:false,autopilot:false})
assert(r.canLeaveVisit()&&r.status().airCanFastTravel&&!r.status().airAtExit)
assert(!r.boardReturn(),'no boarding for unpaid visitors from inside the airport')
assert(r.guideToCounter());completeGuide(r);assert(bbiDepartureCounterAt(r.foot))
assert(r.guideToExit());assert.equal(r.status().airGuideLabel,'Airport exit / public transport');completeGuide(r)
assert(Math.hypot(r.foot.x-approach.x,r.foot.z-approach.z)<.25)
assert(r.status().airAtExit&&r.status().cityTransit.metroName==='Airport Terminal 1')
assert(r.guideToCounter(),'return from public exit without needing a teleport');completeGuide(r)
const counter={...r.foot};assert(bbiDepartureCounterAt(counter));r.release()
for(const mode of ['private','passenger']){
 const booked=createRegionalFlightRide(root,{mode,from:'BBS',groundDeparture:counter,scenery:false,autopilot:false})
 assert(booked.canLeaveVisit()&&!booked.boardReturn());
 assert(booked.guideToExit());completeGuide(booked);assert(booked.status().airAtExit);
 if(mode==='passenger'){assert(booked.status().airTicket&&!booked.status().airScanned);assert(booked.scanTicket());assert(booked.status().airScanned)}
 else assert(booked.status().airPilotId)
 assert(booked.guideToPlane());completeGuide(booked);assert(booked.status().airCanReturn);
 assert(booked.boardReturn());assert(!booked.canLeaveVisit()&&!booked.status().airCanFastTravel,'boarding lock')
 for(let i=0;i<180&&booked.foot;i++)booked.update(.1)
 assert(!booked.foot&&!booked.canLeaveVisit(),'occupied flight cannot fast travel')
 booked.release()
}
const vite=await createServer({server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/regional/RegionalFlightHud.jsx')
 const render=s=>renderToStaticMarkup(createElement(Hud,{state:{airFoot:true,airVisitor:true,airCanFastTravel:true,...s},commands:{current:{}}}))
 assert(render({}).includes('Airport exit'))
 assert(render({airAtExit:true}).includes('Fast travel to Puri'))
 assert(!render({airCanFastTravel:false,cityTransit:{riding:true}}).includes('Fast travel to Puri'))
 assert(!render({airCanFastTravel:false,airBoarding:'board'}).includes('Airport exit'))
 assert(render({airVisitor:false,airRole:'passenger',airTicket:true,airNearTicket:false}).includes('Go to ticket scanner'))
 console.log('PASS unpaid visitor exit and re-entry to staffed desk, actual paid passenger/private exit and boarding paths, boarding/flight fast-travel lock and real HUD')
}finally{await vite.close()}
