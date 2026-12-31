// Original, game-scale noise and turbine textures. These are effects, not
// recordings or musical tracks. Flight sound follows the actual game state.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
const number=(v,otherwise=0)=>Number.isFinite(v)?v:otherwise
const tau=2*Math.PI
export const AIRCRAFT_LAYERS=Object.freeze(['aircraftFan','aircraftTurbine','aircraftAir','aircraftRoll'])

// All positions are virtual-world values; no flight model is modified.
export function localAircraftAudioFrame({zone,flight,charter,ground=0,interior=false}){
 if(zone==='jet'&&flight)return {mode:'private',style:flight.aircraftStyle??'executive',stage:flight.stage,speed:flight.speed,throttle:flight.throttle,landed:flight.landed,interior,automatic:!!flight.parking}
 if(zone!=='airportPassenger'||!charter||!['flying','arrived'].includes(charter.phase))return null
 const t=number(charter.elapsed)
 const landed=number(charter.y,ground)-ground<=.015
 const stage=charter.phase==='arrived'?'arrived':t<12?'taxi':t<19?'takeoff':t<40?'climb':t<82?'cruise':t<92?'descent':t<101?'approach':t<110?'rollout':'taxi-in'
 return {mode:'passenger',style:'charter',stage,speed:charter.speed,landed,interior,automatic:true}
}
export function regionalAircraftAudioFrame(flight,{onFoot=false,interior=true}={}){
 if(!flight||onFoot)return null
 return {mode:flight.mode==='passenger'?'passenger':'private',style:flight.aircraftStyle??'executive',stage:flight.stage,speed:flight.speed,throttle:flight.throttle,landed:flight.landed,interior,automatic:flight.mode==='passenger'||!!flight.autopilot}
}

// Thrust, wheel and air layers are independent so landing is a genuine
// transition from air rush to runway rumble, not one speed-shifted loop.
// Passenger cabin and cockpit are acoustically different from chase view.
export function aircraftSoundState(frame,touchdown=0){
 const passenger=frame.mode==='passenger',sport=!passenger&&frame.style==='sport'
 const speed=Math.abs(number(frame.speed)),airSpeed=clamp(speed/(passenger?92:86)),groundSpeed=clamp(speed/43)
 const parked=['arrived','parked','waiting'].includes(frame.stage)&&speed<.45
 const onGround=frame.landed===true
 let power
 if(parked)power=.065
 else if(onGround){
  power=frame.stage==='takeoff'||frame.stage==='takeoff-ready'?.38+.58*groundSpeed:.13+.32*groundSpeed
  if(frame.stage==='rollout')power=.17+.18*groundSpeed
 }else if(['climb','return-climb'].includes(frame.stage))power=.68+.28*airSpeed
 else if(['descent','approach','final-turn','holding'].includes(frame.stage))power=.25+.34*airSpeed
 else power=.42+.32*airSpeed
 // Manual control uses real throttle, while speed prevents the sound
 // jumping instantly to idle at takeoff/landing model transition.
 if(!passenger&&!frame.automatic&&!parked)power=.62*power+.38*clamp(number(frame.throttle))
 power=clamp(power,.055,1)
 const cabin=!!frame.interior,view=cabin?(passenger?.68:.76):1
 const contact=onGround?clamp(number(touchdown)):0
 return {
  fanRate:(passenger?.66:sport?.89:.78)+power*(passenger?.76:sport?1.16:.98),
  fanGain:(.052+.27*power)*view*(passenger?1.06:1),
  fanCutoff:(cabin?690:1450)+power*(cabin?760:1300),
  turbineRate:(passenger?.68:sport?.91:.78)+1.01*power,
  turbineGain:(.025+.145*power)*view*(cabin?.72:1)*(sport?1.15:1),
  turbineCutoff:(cabin?950:2350)+power*(cabin?900:2300),
  airRate:.72+.68*airSpeed,
  airGain:(onGround?.023*groundSpeed:.025+.22*airSpeed**1.22)*(cabin?.53:1),
  airCutoff:(cabin?170:380)+airSpeed*(cabin?440:1000),
  rollRate:.55+1.30*groundSpeed,
  rollGain:onGround?(.145*groundSpeed**.7+.17*contact)*view:0,
  rollCutoff:330+850*groundSpeed+430*contact
 }
}

// Broadband, inharmonic engine and wheel textures. A deterministic noise
// source, slow beating between twin engines and mixed fan harmonics make
// the loops reproducible. A short crossfade keeps the seam inaudible.
export function makeAircraftSoundBuffer(kind,sampleRate=24000){
 const length=sampleRate*2,buffer=new Float32Array(length)
 let seed=0x6cdb1682,slow=0,mid=0,fast=0
 for(let i=0;i<length;i++){
  const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const n=seed/2147483648-1
  slow=.97*slow+.03*n;mid=.85*mid+.15*n;fast=.47*fast+.53*n
  const beat=.88+.12*Math.sin(tau*1.5*t)
  if(kind==='aircraftFan'){
   const body=.20*Math.sin(tau*52*t)+.15*Math.sin(tau*57*t)+.09*Math.sin(tau*104*t)+.045*Math.sin(tau*287*t)
   const blade=.65+.35*Math.sin(tau*156*t)*Math.sin(tau*6*t)
   buffer[i]=beat*(body+.34*mid+.12*fast*blade+.24*slow)
  }else if(kind==='aircraftTurbine'){
   const compressor=.095*Math.sin(tau*367*t+.38*Math.sin(tau*2.5*t))+.072*Math.sin(tau*383*t)+.038*Math.sin(tau*709*t)+.022*Math.sin(tau*1141*t)
   buffer[i]=beat*compressor+.38*(fast-mid)+.19*mid
  }else if(kind==='aircraftAir'){
   const gust=.84+.10*Math.sin(tau*1.0*t)+.06*Math.sin(tau*2.5*t)
   buffer[i]=gust*(.38*fast+.45*mid+.2*slow)
  }else if(kind==='aircraftRoll'){
   const seam=Math.exp(-((t*5)%1)*23),rough=.78+.22*Math.sin(tau*11*t)
   buffer[i]=.38*mid+.44*fast*rough+.16*slow+.11*seam*(Math.sin(tau*85*t)+fast)
  }
 }
 const fade=Math.max(2,Math.round(sampleRate*.022))
 for(let i=0;i<fade;i++){const a=i/(fade-1);buffer[length-fade+i]=buffer[length-fade+i]*(1-a)+buffer[fade-1-i]*a}
 return buffer
}
