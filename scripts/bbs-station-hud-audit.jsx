import React from 'react'
import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import TransportHud from '../src/three-world/TransportHud.jsx'
import MobileControls from '../src/three-world/MobileControls.jsx'
import '../src/index.css'
const root=createRoot(document.getElementById('root'))
const commands={current:new Proxy({},{get:(_,key)=>(...args)=>{window.lastAction={key,args}}})}
const base={zone:'intercity',intercityFoot:true,intercityTerminal:'BBS',intercityType:'vande',intercityMap:{x:-637.92,z:-13889.92,heading:0},railStationNearby:true}
const hub='bhubaneswar-station'
const city={metro:hub,bus:hub,metroName:'Bhubaneswar Railway Station',busName:'Bhubaneswar Railway Station',riding:false,callLift:true}
const states={
 ticket:{...base,intercityNearTicket:true},
 driver:{...base,privateRailFoot:true,intercityTerminalGatePaid:true,railReturnAuthorized:true,intercityTerminalTicket:'private',railLift:{action:'call',label:'Call platform 3 lift'}},
 platform:{...base,intercityTerminalGatePaid:true,railReturnAuthorized:false,intercityTerminalTicket:'platform'},
 guide:{...base,stationGuide:{label:'Railway ticket scanner',distance:112},intercityTerminalTicket:'vande'},
 scanner:{...base,intercityTerminalGateNearby:true,intercityTerminalTicket:'vande'},
 hub:{...base,intercityTerminalTicket:'vande',cityTransit:city},
 fleet:{...base,intercityTerminalTicket:'vande',cityTransit:city,fleetOffer:'Audi R8'},
 bus:{...base,cityTransit:{...city,mode:'bus',ticket:{mode:'bus',from:hub,to:'baramunda',scanned:true},boardingDistance:24,departureSeconds:15}},
 metroRide:{...base,cityTransit:{...city,riding:true,mode:'metro',phase:'moving',station:'Bhubaneswar Railway Station',destination:'Esplanade',speed:35}},
 busRide:{...base,cityTransit:{...city,riding:true,mode:'bus',phase:'moving',station:'Bhubaneswar Railway Station',destination:'Baramunda',speed:25,deck:1,arrivalSeconds:12}},
 metroLift:{...base,cityTransit:{...city,riding:true,stationVisit:true,mode:'metro',phase:'lift-call',liftCountdown:8}},
 lift:{...base,intercityTerminalGatePaid:true,railReturnAuthorized:true,railLift:{label:'Lift to footbridge',moving:true}}
}
window.auditHud=(name='ticket',mobile=true)=>{window.lastAction=null;flushSync(()=>root.render(<><MobileControls key={'movement'+name+mobile} desktop={!mobile} commands={commands} autoRun={false} boostRun={false}/><div id="hud" className="absolute inset-0 pointer-events-none [&_button]:pointer-events-auto [&_select]:pointer-events-auto"><TransportHud key={name+mobile} transport={states[name]} commands={commands} mobile={mobile}/></div></>));return true}
window.auditHud();window.ready=true
