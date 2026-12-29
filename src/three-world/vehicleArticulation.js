// Shared deterministic game state for the three convertible roof rigs and
// the Aventador's scissor-door rig. Each rig owns its model-specific geometry.
// Only normalized progress is shared: 0 closed, 1 open.
export const ROOF_SECONDS=3.8
export const DOOR_SECONDS=1.15
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const ease=p=>p*p*(3-2*p)
const stateFor=(vehicle,key)=>vehicle[key+'Motion']??={progress:0,target:0}
export function articulationState(vehicle,key){
 if(!vehicle?.[key]?.setProgress)return null
 return stateFor(vehicle,key)
}
export function articulationBusy(vehicle,key){
 const m=articulationState(vehicle,key)
 return !!m&&Math.abs(m.target-m.progress)>1e-6
}
export function setArticulation(vehicle,key,open){
 const m=articulationState(vehicle,key);if(!m)return false
 m.target=open?1:0;return true
}
export function requestRoofToggle(vehicle){
 if(!vehicle?.convertibleRoof||Math.abs(vehicle.speed??0)>.55||articulationBusy(vehicle,'convertibleRoof')||articulationBusy(vehicle,'scissorDoor'))return false
 const m=articulationState(vehicle,'convertibleRoof')
 return setArticulation(vehicle,'convertibleRoof',m.target===0)
}
export function stepVehicleArticulation(vehicle,dt,reduced=false){
 for(const [key,seconds] of [['convertibleRoof',ROOF_SECONDS],['scissorDoor',DOOR_SECONDS]]){
  const m=articulationState(vehicle,key);if(!m||m.progress===m.target)continue
  const step=reduced?1:clamp(Number(dt)||0,0,.10)/seconds
  if(step<=0)continue
  const delta=m.target-m.progress
  m.progress=Math.abs(delta)<=step?m.target:m.progress+Math.sign(delta)*step
  vehicle[key].setProgress(ease(m.progress))
 }
}
export function roofUi(vehicle){
 const m=articulationState(vehicle,'convertibleRoof')
 return {roofAvailable:!!m,roofOpen:!!m&&m.target===1,roofMoving:!!m&&articulationBusy(vehicle,'convertibleRoof')}
}
// Steering and acceleration remain interlocked during articulation;
// a parked open-top car may be driven normally after the roof completes.
export const canMoveWithArticulation=vehicle=>!articulationBusy(vehicle,'convertibleRoof')&&!articulationBusy(vehicle,'scissorDoor')

// Shared sequence for entry/exit. The occupant transfer happens only when
// the door reaches fully open, then a short pause before closing.
export function advanceScissorSequence(sequence,dt,transfer){
 const state=articulationState(sequence.vehicle,'scissorDoor')
 if(!state)return true
 if(sequence.phase==='opening'&&state.progress===1){
  sequence.phase='holding';sequence.hold=.36;transfer(sequence)
 }else if(sequence.phase==='holding'){
  sequence.hold-=Math.max(0,dt)
  if(sequence.hold<=0){sequence.phase='closing';setArticulation(sequence.vehicle,'scissorDoor',false)}
 }else if(sequence.phase==='closing'&&state.progress===0)return true
 return false
}
