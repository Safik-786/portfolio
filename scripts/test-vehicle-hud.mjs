import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

// SSR the real React HUD and minimap. No WebGL or DOM emulation required.
const vite = await createServer({server:{middlewareMode:true,watch:null},appType:'custom'})
try {
  const {default:VehicleHud}=await vite.ssrLoadModule('/src/three-world/VehicleHud.jsx')
  const {default:CoastalMap}=await vite.ssrLoadModule('/src/three-world/CoastalMap.jsx')
  const commands={current:{}}
  const render=(beach)=>renderToStaticMarkup(createElement(VehicleHud,{beach,commands}))
  const parked=render({driving:true,speed:0,gear:'P',rpm:800})
  const moving=render({driving:true,speed:108,gear:'4',rpm:5800})
  const reverse=render({driving:true,speed:11,gear:'R',rpm:2400})
  assert.match(parked,/data-testid="vehicle-speed-value">0<\//)
  assert.match(parked,/data-testid="vehicle-gear-value">P<\//)
  assert.match(moving,/data-testid="vehicle-speed-value">108<\//)
  assert.match(moving,/data-testid="vehicle-gear-value">4<\//)
  assert.match(reverse,/data-testid="vehicle-gear-value">R<\//)
  assert.match(moving,/vehicle-dial-fill/)
  assert.match(moving,/aria-label="Exit car"[^>]*disabled|disabled=""[^>]*aria-label="Exit car"/)
  assert.doesNotMatch(parked,/aria-label="Exit car"[^>]*disabled|disabled=""[^>]*aria-label="Exit car"/)
  assert.match(moving,/aria-label="Park car"/)
  assert.doesNotMatch(moving,/>[^<]*(RPM|Coastal resort|m to jet ski pier|throttle)[^<]*</)
  const ski=render({riding:true,speed:48})
  assert.match(ski,/data-testid="vehicle-speed-value">48<\//)
  assert.match(ski,/aria-label="Return to dock"/)
  assert.doesNotMatch(ski,/data-testid="vehicle-gear-meter"/)
  const flight=render({helicopter:true,flightSpeed:92,flightHeight:127,flightParking:true,flightStage:'return',flightLanded:false,pilotView:false})
  assert.match(flight,/Altitude 127 metres/)
  assert.match(flight,/aria-label="Cancel autopilot"/)
  assert.match(flight,/aria-label="Exit helicopter"[^>]*disabled|disabled=""[^>]*aria-label="Exit helicopter"/)
  const map=renderToStaticMarkup(createElement(CoastalMap,{location:{x:36,z:40,heading:1},mobile:true}))
  assert.match(map,/aria-label="Return to tower"/)
  assert.match(map,/aria-label="Look at tower"/)
  assert.match(map,/Saffix Tower/)
  assert.match(map,/Puri Golden Beach/)
  assert.doesNotMatch(map,/>\d+\s*(m|km)</)
  console.log('Vehicle HUD regression: parked, forward, reverse, exit lockout, jetski, flight and compact named minimap PASS')
} finally {
  await vite.close()
}
