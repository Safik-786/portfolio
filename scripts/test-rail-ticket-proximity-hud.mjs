import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const render=(transport,mobile=false)=>renderToStaticMarkup(createElement(Hud,{transport,mobile,commands:{current:{}}}))
 const street={zone:'street',stationId:'railway',intercityStation:true,intercityGatePaid:false,intercityTicket:null}
 assert(!render(street).includes('Platform ticket'),'no purchase button across the station')
 const near=render({...street,intercityNearTicket:true})
 for(const label of ['Platform ticket','Blue sleeper','Vande Bharat','Private train'])assert(near.includes(label),label)
 assert(!render({...street,intercityNearTicket:true,intercityTicket:'platform'}).includes('Platform ticket'),'only one active ticket')
 const foot={zone:'intercity',intercityFoot:true,intercityTerminal:'BBS',intercityType:'blue',intercityPhase:'station'}
 assert(!render(foot).includes('Platform ticket'));assert(render({...foot,intercityNearTicket:true}).includes('Platform ticket'))
 assert(!render({...foot,intercityNearTicket:true,intercityTerminalTicket:'platform'}).includes('Platform ticket'))
 assert(render({...foot,intercityWaitingSeat:true}).includes('Sit down'));assert(render({...foot,intercityWaitingSeat:true,intercitySitting:true}).includes('Stand up'))
 const paid={...street,intercityTicket:'private',intercityGatePaid:true,intercityPlatform:3}
 assert(render({...paid,intercityNearConsist:true,intercityNearEngine:false}).includes('Go to engine'))
 assert(!render({...paid,intercityNearConsist:true,intercityNearEngine:false}).includes('Drive private train'))
 assert(render({...paid,intercityNearEngine:true,intercityNearTrain:true}).includes('Drive private train'))
 for(const mobile of [false,true]){
  assert(render({...paid,intercityNearConsist:true,intercityNearEngine:false},mobile).includes('Go to engine'))
  assert(!render({...paid,intercityNearConsist:true,intercityNearEngine:false},mobile).includes('Drive private train'))
  assert(render({...paid,intercityNearEngine:true,intercityNearTrain:true,intercityDoorOpening:true},mobile).includes('Opening door…'))
  assert(render({...paid,intercityNearEngine:true,intercityNearTrain:true},mobile).includes('Drive private train'))
  const privateFoot={...foot,privateRailFoot:true,intercityTerminalGatePaid:true,privateRailNearConsist:true}
  assert(render(privateFoot,mobile).includes('Go to engine'));assert(!render(privateFoot,mobile).includes('Drive private train'))
  assert(render({...privateFoot,privateRailNearEngine:true,privateRailDoorOpening:true},mobile).includes('Opening cab…'))
  assert(render({...privateFoot,privateRailNearEngine:true,intercityCanReturn:true},mobile).includes('Drive private train'))
  assert(render({...foot,intercityTerminalGatePaid:true,intercityNearReturnConsist:true},mobile).includes('Go to door'))
  assert(render({...foot,intercityTerminalGatePaid:true,intercityCanReturn:true},mobile).includes('Board return to Puri'))
 }
 console.log('PASS bottom station actions only near actual tickets, seats, engine and public coach doors on desktop and mobile.')
}finally{await vite.close()}
