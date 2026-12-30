import {createAirportWayfinding} from './airportWayfinding.js'
// The same lightweight ground-path arrow used at airports, but fed only
// the ticket's real station gate and the assigned platform coordinates.
export function metroGuideWaypoint({zone,ticket,station,paid,scanOpen,gate,boarding}){
 if(zone!=='platform'||ticket?.station!==station||!ticket.plan)return null
 const track=ticket.plan.trackNumber
 const target=paid||scanOpen?boarding:gate
 return {id:(paid||scanOpen?'metro-platform-':'metro-gate-')+station+'-'+track,point:[target.x,target.z],label:paid||scanOpen?'Track '+track+' · '+ticket.plan.nextName:'Scan ticket · Track '+track,radius:1.2}
}
export function makeMetroDirectionalGuide(scene,walkable,height){const guide=createAirportWayfinding(scene,walkable,height);guide.root.name='Metro ticket direction wayfinding';const arrow=guide.root.getObjectByName('Collision-aware airport direction arrow'),ring=guide.root.getObjectByName('Airport step destination marker');if(arrow)arrow.name='Metro direction arrow';if(ring)ring.name='Metro assigned platform marker';return guide}
