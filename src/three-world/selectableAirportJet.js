import {newJet} from './jetFlight.js'
// The pilot may reserve either aircraft at the SAME assigned airport stand.
// The current selection (not the airport's other functions) follows the
// player across scenery changes. Inactive geometry is never drawn.
import {makePrivateJet} from './jetGeometry.js'
import {makeSportJet} from './sportJetGeometry.js'
import {attachPrivateJetBoarding} from './privateJetBoarding.js'
export const normalizeAircraftStyle=style=>style==='sport'?'sport':'executive'
export const aircraftLabel=style=>style==='sport'?'Asteria Sport Jet':'Private executive jet'
export function makeSelectableAirportJet(parent,style='executive'){
 const initial=normalizeAircraftStyle(style)
 let active=initial==='sport'?makeSportJet(parent):makePrivateJet(parent)
 const flight=active.flight;flight.aircraftStyle=initial
 attachPrivateJetBoarding(active)
 const models=new Map([[initial,active]]),facade={}
 const properties=['rig','body','anchor','camera','cabinCamera','grips','feet','parts','gears','cockpitFloor','cockpit','boarding','cockpitPose']
 for(const key of properties)Object.defineProperty(facade,key,{enumerable:true,get:()=>active[key]})
 Object.assign(facade,{flight,update(time){if(active.flight!==flight)Object.assign(active.flight,flight);active.update(time)},selectStyle(value){
  const next=normalizeAircraftStyle(value)
  if(next===flight.aircraftStyle)return true
  let model=models.get(next)
  if(!model){
   if(next==='sport')model=makeSportJet(parent,flight)
   else {model=makePrivateJet(parent);Object.assign(model.flight,flight)}
   attachPrivateJetBoarding(model);models.set(next,model)
  }
  // The original executive model closes around its own state. Mirror the
  // shared state only for that model; the public reference stays stable.
  active.rig.visible=false
  active=model;flight.aircraftStyle=next;active.rig.visible=true;facade.update(0);active.boarding.update(false);return true
 }})
 return facade
}

// Keep the flight state usable for routing and the HUD before the stand
// comes into view. Direct boarding and aircraft selection also force a load.
export function streamedAirportJet(parent,style,stream,bounds){
 const flight={...newJet(),aircraftStyle:normalizeAircraftStyle(style)}
 let model
 const load=stream.defer(bounds,()=>{
  model=makeSelectableAirportJet(parent,flight.aircraftStyle)
  Object.assign(model.flight,flight)
  model.update(0)
  model.boarding.update(false)
 })
 const jet={flight,update(time,occupied){
  if(!model&&!occupied)return
  load()
  Object.assign(model.flight,flight)
  model.update(time)
  model.boarding.update(occupied)
 },selectStyle(value){
  load()
  const selected=model.selectStyle(value)
  flight.aircraftStyle=model.flight.aircraftStyle
  return selected
 }}
 for(const key of ['rig','body','anchor','camera','cabinCamera','grips','feet','parts','gears','cockpitFloor','cockpit','boarding','cockpitPose']){
  Object.defineProperty(jet,key,{enumerable:true,get(){load();return model[key]}})
 }
 return jet
}
