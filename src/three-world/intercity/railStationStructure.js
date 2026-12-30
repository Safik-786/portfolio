// Shared original station detail kit: measured structural rhythm, not
// free-floating decoration. Emitters retain the caller's instanced meshes.
import {INTERCITY_BRIDGE as B,INTERCITY_BRIDGE_SUPPORTS,INTERCITY_BRIDGE_PORTALS,INTERCITY_TICKET_KIOSKS,INTERCITY_PLATFORMS} from './intercityStationLayout.js'

export const INTERCITY_CANOPY_COLUMNS=Object.freeze([-48,-36,-24,-12,0,12,24])
export const INTERCITY_CANOPY_BOUNDS=Object.freeze({start:-54,end:30})
const role=(p,part)=>'Platform canopy · '+part
export function addPlatformCanopy(p,{box,beam,rotBox,pole}){
 const y=p.height,z=p.z,half=p.width/2-.16,edge=half-.14,base=3.63,rise=.36,{start,end}=INTERCITY_CANOPY_BOUNDS,cx=(start+end)/2,len=end-start
 // Columns carry a continuous spine, repeated crossheads and paired eaves.
 for(const x of INTERCITY_CANOPY_COLUMNS){
  box('lightSteel',x,y+.075,z,.45,.15,.45,role(p,'bolted column foot plates'))
  box('steel',x,y+1.74,z,.24,3.33,.24,role(p,'grounded steel columns'))
  box('roofTrim',x,y+3.36,z,.39,.12,.39,role(p,'column head plates'))
  box('steel',x,y+3.49,z,.23,.25,half*2,role(p,'continuous transverse crossheads'))
  box('steel',x,y+3.69,z,.16,.20,.16,role(p,'ridge-to-crosshead connection post'))
  for(const s of [-1,1]){
   beam('steel',[x,y+3.06,z],[x,y+3.46,z+s*1.05],.16,.18,role(p,'welded knee braces'))
   box('lightSteel',x,y+3.48,z+s*edge,.32,.29,.28,role(p,'eave connection shoes'))
   beam('steel',[x,y+base+rise-.11,z],[x,y+base-.11,z+s*half],.15,.16,role(p,'pitched canopy rafters'))
  }
 }
 box('steel',cx,y+base+rise-.15,z,len,.25,.24,role(p,'continuous ridge steel beam'))
 box('steel',cx,y+3.48,z,len,.25,.23,role(p,'continuous central spine'))
 for(const s of [-1,1]){
  box('steel',cx,y+3.49,z+s*edge,len,.26,.20,role(p,'continuous eave beams'))
  const roofW=Math.hypot(half,rise),rx=Math.atan2(s*rise,half)
  // A joined panel per bay, with small sealed standing seams.
  for(let i=0;i<7;i++){const x=start+6+i*12;rotBox('roof',x,y+base+rise*.5,z+s*half*.5,12.015,.14,roofW,rx,0,0,role(p,'sealed pitched roof panels'));rotBox('ceiling',x,y+base+rise*.5-.09,z+s*half*.5,11.98,.07,roofW-.025,rx,0,0,role(p,'finished soffit panels'))}
  box('roofTrim',cx,y+base-.025,z+s*half,len+.07,.19,.13,role(p,'closed roof fascia and drainage channel'))
  for(const dz of [.9,2.15]){const offset=Math.min(dz,half-.25),yy=y+base+rise*(1-offset/half)-.15;box('steel',cx,yy,z+s*offset,len,.12,.12,role(p,'roof purlins'))}
  for(let i=0;i<7;i++)box('lamp',start+6+i*12,y+3.49,z+s*2.12,10.9,.055,.12,role(p,'integrated linear station lighting'))
 }
 box('roofTrim',cx,y+base+rise+.025,z,len+.08,.12,.20,role(p,'closed ridge flashing'))
 for(const x of [start,end])for(const s of [-1,1])beam('roofTrim',[x,y+base+rise,z],[x,y+base,z+s*half],.17,.18,role(p,'capped roof end fascia'))
}
// Real supports, connected girders, matching roof portal bays and stairs.
export function addFootbridgeStructure({box,beam,rotBox,pole}){
 const span=B.front-B.back,c=(B.front+B.back)/2,deckY=B.height,roofY=deckY+3.24,half=B.halfWidth+.14,rise=.26
 for(const p of INTERCITY_BRIDGE_SUPPORTS){
  const h=deckY-.47-p.floorY
  box('roofTrim',p.x,p.floorY+.075,p.z,.54,.15,.54,'Footbridge · grounded support base plates')
  box('steel',p.x,p.floorY+.15+h/2,p.z,.29,h,.29,'Footbridge · platform support columns')
  box('lightSteel',p.x,deckY-.32,p.z,.50,.28,.50,'Footbridge · column head bearings')
 }
 for(const s of [-1,1]){
  box('steel',B.x+s*(B.halfWidth-.06),deckY-.36,c,.25,.30,span,'Footbridge · continuous side deck girders')
  box('roofTrim',B.x+s*B.halfWidth,deckY-.025,c,.09,.09,span,'Footbridge · finished deck edge')
  box('steel',B.x+s*(B.halfWidth-.06),roofY-.13,c,.18,.20,span,'Footbridge · connected roof eave beam')
  box('roofTrim',B.x+s*half,roofY-.01,c,.11,.20,span+.17,'Footbridge · closed roof side fascia')
  const w=Math.hypot(half,rise)
  rotBox('roof',B.x+s*half*.5,roofY+rise*.5,c,w,.12,span+.18,0,0,-s*Math.atan2(rise,half),'Footbridge · joined pitched roof')
  rotBox('ceiling',B.x+s*half*.5,roofY+rise*.5-.09,c,w-.025,.06,span+.12,0,0,-s*Math.atan2(rise,half),'Footbridge · finished roof soffit')
 }
 box('roofTrim',B.x,roofY+rise+.03,c,.19,.11,span+.18,'Footbridge · ridge flashing')
 box('steel',B.x,roofY+rise-.13,c,.14,.17,span,'Footbridge · ridge support beam')
 for(const z of INTERCITY_BRIDGE_PORTALS){
  box('steel',B.x,deckY-.36,z,(B.halfWidth+.14)*2+.27,.30,.24,'Footbridge · transverse deck crossbeam')
  for(const s of [-1,1]){
   const x=B.x+s*(B.halfWidth-.065)
   box('roofTrim',x,deckY+.048,z,.24,.096,.24,'Footbridge · portal foot plate')
   box('steel',x,deckY+1.55,z,.15,3.03,.16,'Footbridge · paired roof portal columns')
   box('lightSteel',x,roofY-.16,z,.23,.19,.23,'Footbridge · bolted roof portal head')
   beam('steel',[x,roofY-.13,z],[B.x,roofY+rise-.13,z],.14,.15,'Footbridge · connected pitched portal rafters')
   beam('steel',[x,roofY-.55,z],[x-s*.44,roofY-.02,z],.09,.12,'Footbridge · portal knee brace')
  }
  box('lamp',B.x,roofY-.22,z,.18,.07,1.4,'Footbridge · recessed portal light')
 }
 for(const z of [B.back,B.front])for(const s of [-1,1])beam('roofTrim',[B.x,roofY+rise,z],[B.x+s*half,roofY,z],.15,.17,'Footbridge · capped end fascia')
 // The staircase bears on stringers rather than isolated floating blocks.
 for(const p of INTERCITY_PLATFORMS)for(const s of [-1,1]){
  const z=p.z+s*(B.stairHalf-.10)
  beam('steel',[B.stairStart,p.height-.09,z],[B.stairEnd,deckY-.18,z],.16,.25,'Footbridge · continuous stair stringers')
  box('roofTrim',B.stairStart+.12,p.height+.035,z,.33,.07,.30,'Footbridge · anchored stair shoe')
  box('lightSteel',B.stairEnd-.08,deckY-.19,z,.23,.32,.24,'Footbridge · stair-to-deck bearing')
 }
}
// Actual floor-mounted kiosks, their exact approach and obstacle dimensions
// come from intercityStationLayout. The screen faces the public concourse.
export function addRailTicketKiosks({box,sign,palette,floorY=.24}){
 const m=palette
 for(const k of INTERCITY_TICKET_KIOSKS){
  const {x,z}=k,y=floorY
  box(m.base,x,y+.06,z,k.w,.12,k.d,'Ticket vending machine · bolted floor plinth')
  box(m.body,x,y+.89,z,.84,1.58,.66,'Ticket vending machine · brushed metal body')
  box(m.trim,x,y+1.72,z,.90,.12,.70,'Ticket vending machine · finished header')
  box(m.dark,x,y+1.22,z+.339,.64,.56,.055,'Ticket vending machine · inset display bezel')
  box(m.screen,x,y+1.22,z+.371,.54,.44,.012,'Ticket vending machine · illuminated touch display')
  box(m.dark,x,y+.69,z+.345,.50,.105,.055,'Ticket vending machine · ticket slot housing')
  box(m.trim,x,y+.69,z+.376,.43,.044,.015,'Ticket vending machine · visible ticket outlet')
  box(m.dark,x-.17,y+.91,z+.35,.23,.17,.045,'Ticket vending machine · contactless reader')
  box(m.screen,x-.17,y+.91,z+.378,.12,.085,.015,'Ticket vending machine · ready indicator')
  sign?.('TICKETS '+String(k.id).padStart(2,'0'),x,y+1.68,z+.38,.78,.16)
 }
}
// Shared bench support finishing: a continuous seat pan is mechanically
// connected to solid pedestal and back supports. Seat top is unchanged.
export function addRailBenchSupport({box,pole},x,z,y,w,seat,{metal='steel',trim='lightSteel'}={}){
 box(metal,x,y+seat.top-.14,z+seat.behind,w-.10,.10,seat.depth-.05,'Waiting seat · continuous supported pan')
 const feet=w>4?[-w*.355,0,w*.355]:[-w*.35,w*.35]
 for(const a of feet){
  box(trim,x+a,y+.045,z+seat.behind,.24,.09,.52,'Waiting seat · anchored steel floor plate')
  box(metal,x+a,y+.22,z+seat.behind,.13,.40,.22,'Waiting seat · solid steel pedestal')
  box(metal,x+a,y+.56,z+seat.backrest,.105,.63,.095,'Waiting seat · attached backrest support')
 }
 box(metal,x,y+.19,z+seat.behind,w-.35,.075,.12,'Waiting seat · connected pedestal stretcher')
}
