import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {STATION_SEAT as SEAT} from '../stationSeatPose.js'
import {INTERCITY_HALL_SEATS} from './intercityStationLayout.js'

// The seat centres, backs, floor and standing positions are the existing
// tested station datum. Nothing extends beyond the reserved bench footprint.
export function addBbsWaitingHall({add,box,sign,geos}){
 const y=.24
 const cushion=new RoundedBoxGeometry(1.46,.14,SEAT.depth,2,.028)
 const back=new RoundedBoxGeometry(1.46,.55,SEAT.backDepth,2,.026)
 const arm=new RoundedBoxGeometry(.10,.08,.49,1,.025)
 geos.push(cushion,back,arm)
 for(const o of INTERCITY_HALL_SEATS){
  const {x,z,w}=o
  box('steel',x,y+.25,z+SEAT.behind,w-.16,.13,.16,'BBS lounge · continuous steel chassis')
  for(const dx of [-1.65,0,1.65]){
   const cx=x+dx
   box('steel',cx,y+.20,z+SEAT.behind,.14,.40,.19,'BBS lounge · grounded chassis pedestal')
   box('roofTrim',cx,y+.035,z+SEAT.behind,.32,.07,.54,'BBS lounge · bolted steel foot')
   box('roofTrim',cx,y+SEAT.top-.155,z+SEAT.behind,1.44,.07,.59,'BBS lounge · formed seat pan')
   box('steel',cx,y+.61,z+SEAT.backrest,.13,.59,.085,'BBS lounge · linked back support')
   add(cushion,'loungeSeat',cx,y+SEAT.top-.07,z+SEAT.behind,1,1,1,0,0,0,'BBS lounge · rounded upholstery seat')
   add(back,'loungeSeat',cx,y+.78,z+SEAT.backrest,1,1,1,0,0,0,'BBS lounge · rounded back cushion')
   box('loungeStitch',cx,y+.79,z+SEAT.backrest-SEAT.backDepth/2-.001,1.24,.012,.004,'BBS lounge · recessed upholstery seam')
  }
  for(const a of [-2.44,-.825,.825,2.44]){
   const cx=x+a
   box('steel',cx,y+.42,z+SEAT.behind,.075,.32,.09,'BBS lounge · joined armrest brackets')
   add(arm,'loungeSeat',cx,y+.605,z+SEAT.behind,1,1,1,0,0,0,'BBS lounge · rounded padded armrest')
  }
 }
 for(const side of [-1,1]){
  // Flush, subdued inlaid outline indicates waiting zone without obstacles.
  const cx=side*19
  for(const x of [cx-4.4,cx+4.4])box('loungeInlay',x,y+.001,-17.8,.065,.002,11.8,'BBS lounge · flush stone border')
  for(const z of [-23.7,-11.9])box('loungeInlay',cx,y+.001,z,8.8,.002,.065,'BBS lounge · flush stone border')
  // The lounge sign is fixed against a continuous wall panel, rather than
  // floating unsupported in the middle of the hall.
  box('ceiling',side*28.93,3.05,-17.9,.24,2.04,7.3,'BBS lounge · wall-mounted stone signage panel')
  box('brass',side*28.79,4.07,-17.9,.055,.08,7.3,'BBS lounge · joined wall panel cap')
  box('brass',side*28.79,2.03,-17.9,.055,.08,7.3,'BBS lounge · joined wall panel sill')
  sign('WAITING LOUNGE',side*28.76,3.10,-17.9,5.9,.65,-side*Math.PI/2,.025)
 }
}
