import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {flightStickVector,jetAttitudeInput,FLIGHT_ACTION_KEYS} from '../src/three-world/flightControlsInput.js'
import {regionalFlightInput} from '../src/three-world/regional/regionalFlightBridge.js'
import {createRegionalFlightState,stepRegionalFlight} from '../src/three-world/regional/regionalFlight.js'
const center=flightStickVector(2,-1,50);assert.deepEqual(center,{x:0,y:0})
const diagonal=flightStickVector(60,-60,50);assert(diagonal.x>.6&&diagonal.y>.6&&Math.hypot(diagonal.x,diagonal.y)<1.00001)
assert.equal(flightStickVector(-100,0,50).x,-1)
assert.equal(flightStickVector(0,100,50).y,-1)
assert.deepEqual(jetAttitudeInput(new Set(['a','r']),{},diagonal),{steer:-1,vertical:1},'keyboard remains available and takes priority')
const m={forward:1,side:.2,speed:3}
const analogue=regionalFlightInput(new Set(),{x:0,y:0},m,0,false,diagonal)
assert.equal(analogue.steer,diagonal.x);assert.equal(analogue.vertical,diagonal.y)
assert.equal(analogue.throttle,0);assert.equal(analogue.forward,0)
const ground=regionalFlightInput(new Set([FLIGHT_ACTION_KEYS.brake]),{x:0,y:0},m,0,false,diagonal)
assert(ground.handbrake)
const walking=regionalFlightInput(new Set(['w']),{x:0,y:0},m,0,true,diagonal)
assert.equal(walking.steer,0);assert.equal(walking.vertical,0);assert.equal(walking.throttle,0);assert.equal(walking.forward,1)
const privateFlight=createRegionalFlightState();for(let i=0;i<5000&&privateFlight.landed;i++)stepRegionalFlight(privateFlight,.05)
assert(!privateFlight.landed);stepRegionalFlight(privateFlight,.05,analogue);assert(!privateFlight.autopilot,'manual analogue input cancels private auto mode')
const passenger=createRegionalFlightState({mode:'passenger'});stepRegionalFlight(passenger,.1,analogue);assert(passenger.autopilot,'passenger auto remains inviolate')
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/TransportHud.jsx')
 const render=(transport,mobile=true)=>renderToStaticMarkup(createElement(Hud,{transport,mobile,commands:{current:{}}}))
 const local=render({zone:'jet',speed:92,altitude:44,stage:'flight',aircraftStyle:'sport',jetThrottle:.78,jetLanded:false})
 for(const s of ['data-testid="flight-attitude-pad"','aria-label="Increase throttle"','aria-label="Reduce throttle"','aria-label="Ground brake"','aria-valuenow="78"','Asteria','Fly to BBS','Toggle cockpit view','aria-label="Exit"'])assert(local.includes(s),s)
 assert(local.match(/aria-label="Ground brake"[^>]*disabled/),'ground brake safely disabled while airborne')
 const desktop=render({zone:'jet',jetThrottle:.4,jetLanded:true,canExit:true},false)
 assert(!desktop.includes('flight-attitude-pad'));assert(desktop.includes('<kbd>P</kbd>')&&desktop.includes('<kbd>C</kbd>')&&desktop.includes('<kbd>X</kbd>'))
 const regional={zone:'regionalFlight',regionalFlight:true,airRole:'private',airFrom:'PURI',airTo:'BBS',airSpeed:210,airAltitude:180,airLanded:false,airAutopilot:true,airThrottle:.63,airStage:'cruise',airDistance:4000,airTotal:14000,airRemaining:10000}
 const privateHud=render(regional);assert(privateHud.includes('flight-attitude-pad')&&privateHud.includes('Autopilot on')&&privateHud.includes('Puri → Bhubaneswar')&&privateHud.includes('10.0 km'))
 const passengerHud=render({...regional,airRole:'passenger'});assert(!passengerHud.includes('flight-attitude-pad')&&!passengerHud.includes('Autopilot on')&&passengerHud.includes('Toggle flight camera'))
 const onFoot=render({...regional,airFoot:true,airRole:'passenger',airNearTicket:true});assert(onFoot.includes('Puri return ticket')&&!onFoot.includes('flight-attitude-pad'))
 console.log('PASS analogue flight controls, discrete throttle and brake, keyboard priority, local/regional private/sport HUD, passenger isolation and airport walking; arcade AP override remains correct')
}finally{await vite.close()}
