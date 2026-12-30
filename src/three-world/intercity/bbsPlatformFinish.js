import {INTERCITY_CANOPY_BOUNDS,INTERCITY_CANOPY_COLUMNS} from './railStationStructure.js'

// Same solid platform slab, existing canopy and reserved columns: BBS-only
// trim and connection plates inside the existing frame envelopes.
export function addBbsPlatformFinish(p,{box,pole}){
 const y=p.height,half=p.width/2,z=p.z,{start,end}=INTERCITY_CANOPY_BOUNDS,c=(start+end)/2,len=end-start
 for(const side of [-1,1]){
  const edge=z+side*(half-.012)
  // Stone fascia beneath the actual walking plane, not a raised trip edge.
  box('platformStone',0,y-.24,edge,111.9,.44,.022,'BBS platform · continuous finished edge fascia')
  box('roofTrim',0,y-.047,edge,111.9,.078,.036,'BBS platform · sealed metal edge nosing')
  for(let x=-54;x<=54;x+=3)box('platformJoint',x,y-.24,edge,.022,.40,.04,'BBS platform · aligned fascia joints')
  // Connection shoes and continuous flashing occupy the existing roof line.
  const ez=z+side*(half-.30)
  box('lightSteel',c,y+3.68,ez,len,.075,.17,'BBS platform · connected eave flashing')
  for(const x of INTERCITY_CANOPY_COLUMNS){
   box('roofTrim',x,y+3.39,ez,.36,.10,.25,'BBS platform · finished crosshead connection plate')
   for(const delta of [-.115,.115])box('lightSteel',x+delta,y+3.326,ez,.035,.045,.038,'BBS platform · structural connection bolt')
  }
 }
 for(const x of [-55.96,55.96])for(let dz=-half+.22;dz<half-.14;dz+=.25)
  pole('lightSteel',x,y+.59,z+dz,.021,1.10,'BBS platform · finished end guard baluster')
}
