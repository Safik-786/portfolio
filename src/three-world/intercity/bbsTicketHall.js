import {INTERCITY_HALL_COUNTERS,INTERCITY_TICKET_KIOSKS} from './intercityStationLayout.js'

// BBS only: fully supported public furniture on the existing .24m slab.
// Preserve the measured desk and kiosk collision reservations.
export function addBbsTicketHall({box,sign}){
 const y=.24
 for(const desk of INTERCITY_HALL_COUNTERS){
  const {x,z,w,d}=desk,front=z+d/2
  box('roofTrim',x,y+.06,z,w-.08,.12,d-.06,'BBS counter · recessed grounded plinth')
  box('granite',x,y+.48,z,w-.18,.84,d-.12,'BBS counter · continuous stone cabinet')
  box('wood',x,y+.49,front-.06,w-.24,.72,.08,'BBS counter · timber facing')
  for(let n=-3;n<=3;n++)box('brass',x+n,y+.49,front-.012,.024,.72,.018,'BBS counter · flush bronze joints')
  box('white',x,y+.94,z,w,.12,d,'BBS counter · polished solid worktop')
  box('roofTrim',x,y+.88,front-.018,w-.02,.04,.025,'BBS counter · connected worktop edging')
  const positions=x<0?[-19,-15]:[17]
  positions.forEach((cx,i)=>{
   box('signal',cx-.64,y+1.15,z-.12,.43,.28,.11,'BBS counter · terminal display')
   box('steel',cx-.64,y+.995,z-.12,.12,.16,.14,'BBS counter · display support')
   box('glass',cx-.64,y+1.15,z-.055,.37,.22,.012,'BBS counter · display screen')
   box('roofTrim',cx+.46,y+1.035,z+.31,.23,.08,.17,'BBS counter · contactless reader')
   box('signal',cx+.46,y+1.083,z+.31,.16,.018,.10,'BBS counter · reader face')
   sign(x<0?'COUNTER '+(i+1):'INFORMATION',cx,y+1.15,front-.06,1.04,.20,0,.025)
  })
  // Wall-mounted stone backdrop and wayfinding: no suspended signage
  // floating above the staff. Rear wall public face is z=-31.6.
  box('ceiling',x,2.72,-31.55,10.1,4.96,.10,'BBS counter · rear wall stone lining')
  box('brass',x,5.20,-31.483,10.1,.075,.035,'BBS counter · wall panel top trim')
  for(const a of [-5.06,5.06])box('brass',x+a,2.72,-31.483,.075,4.96,.035,'BBS counter · finished wall panel edge')
  sign(x<0?'RAIL TICKETS · PLATFORM TICKETS':'PASSENGER ASSISTANCE',x,4.15,-31.42,8.9,.82)
 }
 for(const k of INTERCITY_TICKET_KIOSKS){
  const {x,z,w,d}=k,front=z+d/2
  box('roofTrim',x,y+.055,z,w,.11,d,'BBS kiosk · anchored plinth')
  box('lightSteel',x,y+.86,z,w-.06,1.50,d-.09,'BBS kiosk · continuous solid cabinet')
  box('signal',x,y+1.13,front-.045,w-.14,.93,.085,'BBS kiosk · recessed control panel')
  box('glass',x,y+1.31,front+.002,.68,.51,.014,'BBS kiosk · touch display')
  sign('SELECT TICKET',x,y+1.31,front+.008,.61,.22,0,.018)
  box('roofTrim',x,y+1.70,z,w-.025,.16,d-.02,'BBS kiosk · joined header')
  sign('TICKETS '+String(k.id).padStart(2,'0'),x,y+1.7,front-.008,.78,.17,0,.018)
  box('signal',x,y+.71,front-.01,.58,.15,.045,'BBS kiosk · recessed printer outlet')
  box('brass',x,y+.68,front+.018,.49,.025,.02,'BBS kiosk · finished outlet lip')
  box('roofTrim',x-.20,y+.96,front+.015,.23,.16,.035,'BBS kiosk · card reader')
  box('lamp',x+.21,y+.96,front+.018,.09,.07,.025,'BBS kiosk · ready lamp')
  // Flush queue markings: no decorative physical obstacles in walking lane.
  box('brass',x,y+.001,z+.91,.82,.002,.035,'BBS kiosk · inlaid queue line')
 }
 // Durable inlaid central wayfinding lanes remain flush with the solid slab.
 for(const x of [-3.15,3.15])box('brass',x,y+.001,-18,.07,.002,24.5,'BBS hall · flush floor wayfinding inlay')
}
