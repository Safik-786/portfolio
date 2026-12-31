import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {AIRCRAFT_LAYERS,aircraftSoundState,localAircraftAudioFrame,regionalAircraftAudioFrame,makeAircraftSoundBuffer} from '../src/three-world/aircraftAudio.js'
import {createWorldAudio} from '../src/three-world/worldAudio.js'
import {createCharterState,charterAction,stepCharter,CHECK_IN,GATE,BOARD_POINT} from '../src/three-world/puriPassengerFlight.js'
import {newJet,stepJet} from '../src/three-world/jetFlight.js'
import {AIRPORT_Y,RUNWAY} from '../src/three-world/airportLayout.js'
import {createRegionalFlightState,stepRegionalFlight} from '../src/three-world/regional/regionalFlight.js'

test('four original, distinct, bounded seamless broadband sound layers',()=>{
 const fingerprints=new Set()
 for(const kind of AIRCRAFT_LAYERS){
  const data=makeAircraftSoundBuffer(kind,12000),again=makeAircraftSoundBuffer(kind,12000)
  assert.equal(data.length,24000);assert.equal(data[0],data.at(-1));assert.deepEqual(data,again)
  let peak=0,sum=0,dc=0
  for(const x of data){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x*x;dc+=x}
  const rms=Math.sqrt(sum/data.length)
  assert(peak>.08&&peak<.99,kind+' finite nonclipped sound');assert(rms>.018);assert(Math.abs(dc/data.length)<.02)
  fingerprints.add(data.slice(0,50).join(','))
  console.log(kind,'peak',peak.toFixed(3),'rms',rms.toFixed(3))
 }
 assert.equal(fingerprints.size,4)
})
test('real flight-state stages drive loudness, air rush, wheel rumble and cabin isolation',()=>{
 const base={mode:'private',style:'executive',stage:'parked',landed:true,speed:0,throttle:0,interior:false}
 const idle=aircraftSoundState(base),taxi=aircraftSoundState({...base,stage:'taxi',speed:10,throttle:.25})
 const takeoff=aircraftSoundState({...base,stage:'takeoff-ready',speed:39,throttle:1})
 const cruise=aircraftSoundState({...base,stage:'cruise',landed:false,speed:65,throttle:.65})
 const approach=aircraftSoundState({...base,stage:'approach',landed:false,speed:30,throttle:.3})
 const rollout=aircraftSoundState({...base,stage:'rollout',speed:26,throttle:0},1)
 assert(taxi.rollGain>0&&idle.rollGain===0)
 assert(takeoff.fanGain>taxi.fanGain&&takeoff.fanRate>idle.fanRate&&takeoff.rollGain>taxi.rollGain)
 assert(cruise.airGain>taxi.airGain&&cruise.rollGain===0&&approach.rollGain===0)
 assert(rollout.rollGain>aircraftSoundState({...base,stage:'rollout',speed:26}).rollGain)
 const cabin=aircraftSoundState({...base,stage:'cruise',landed:false,speed:65,throttle:.65,interior:true})
 assert(cabin.fanGain<cruise.fanGain&&cabin.airGain<cruise.airGain&&cabin.turbineCutoff<cruise.turbineCutoff)
 assert.notEqual(aircraftSoundState({...base,stage:'cruise',landed:false,speed:65,throttle:.65,style:'sport'}).fanRate,cruise.fanRate)
 assert.notEqual(aircraftSoundState({...base,mode:'passenger',stage:'cruise',landed:false,speed:65}).fanRate,cruise.fanRate)
 for(const malformed of [{},{speed:NaN,throttle:Infinity},{speed:-Infinity}])for(const v of Object.values(aircraftSoundState(malformed)))assert(Number.isFinite(v))
})
test('actual local charter circuit, manual local jet rotation, and regional passenger/private flight simulation',()=>{
 assert.equal(localAircraftAudioFrame({zone:'airport'}),null)
 const c=createCharterState();assert(charterAction(c,'ticket',...CHECK_IN));assert(charterAction(c,'scan',...GATE))
 assert.equal(localAircraftAudioFrame({zone:'airportPassenger',charter:c}),null)
 assert(charterAction(c,'board',...BOARD_POINT));const stages=new Set();let airborne=false,touchdown=false,wasLanded=true
 for(let i=0;i<1270;i++){
  stepCharter(c,.1);const f=localAircraftAudioFrame({zone:'airportPassenger',charter:c,ground:AIRPORT_Y,interior:true}),s=aircraftSoundState(f)
  stages.add(f.stage);if(!f.landed){airborne=true;assert.equal(s.rollGain,0)}if(!wasLanded&&f.landed)touchdown=true
  wasLanded=f.landed;assert(s.fanGain>0)
 }
 for(const stage of ['taxi','takeoff','climb','cruise','descent','approach','rollout','taxi-in','arrived'])assert(stages.has(stage))
 assert(airborne&&touchdown);assert.equal(localAircraftAudioFrame({zone:'airportPassenger',charter:c,ground:AIRPORT_Y}).stage,'arrived')
 const jet=newJet();Object.assign(jet,{x:RUNWAY.x,z:(RUNWAY.minZ+RUNWAY.maxZ)/2,heading:Math.PI,throttle:.75,speed:32})
 stepJet(jet,1,0,1,.05)
 const j=localAircraftAudioFrame({zone:'jet',flight:jet})
 assert(j&&!j.landed&&aircraftSoundState(j).rollGain===0)
 for(const mode of ['passenger','private']){
  const f=createRegionalFlightState({mode}),stages=new Set();let airborne=false,touchdown=false,wasLanded=f.landed
  for(let i=0;i<10000&&f.stage!=='arrived';i++){
   stepRegionalFlight(f,.05);const frame=regionalAircraftAudioFrame(f),s=aircraftSoundState(frame)
   stages.add(frame.stage);if(!frame.landed){airborne=true;assert.equal(s.rollGain,0)}
   if(!wasLanded&&frame.landed){touchdown=true;assert(s.rollGain>0)}
   wasLanded=frame.landed
  }
  assert.equal(f.stage,'arrived');assert(airborne&&touchdown&&stages.has('takeoff')&&stages.has('cruise')&&stages.has('rollout'))
  assert(regionalAircraftAudioFrame(f));assert.equal(regionalAircraftAudioFrame(f,{onFoot:true}),null)
 }
})
test('flight audio context, punctual touchdown, no per-frame node allocation, mute/pause/exit/re-entry lifecycle',()=>{
 const contexts=[],sources=[],buffers=[]
 class Param{constructor(){this.value=0}setTargetAtTime(v,t,s){assert(Number.isFinite(v)&&Number.isFinite(t)&&s>0);this.value=v}}
 class Node{
  constructor(){for(const k of ['gain','threshold','knee','ratio','frequency','Q','playbackRate'])this[k]=new Param();this.output=null;this.disconnected=false}
  connect(n){this.output=n}
  disconnect(){this.disconnected=true}
  start(){this.started=true}
  stop(time){this.stopTime=time}
 }
 class Context{
  constructor(){contexts.push(this);this.currentTime=0;this.state='running';this.destination=new Node()}
  createGain(){return new Node()}
  createDynamicsCompressor(){return new Node()}
  createBiquadFilter(){return new Node()}
  createBufferSource(){const n=new Node();sources.push(n);return n}
  createBuffer(ch,n){const a=new Float32Array(n),b={getChannelData:()=>a};buffers.push(b);return b}
  resume(){this.state='running';return Promise.resolve()}
  suspend(){this.state='suspended';return Promise.resolve()}
  close(){this.state='closed';return Promise.resolve()}
 }
 const old=globalThis.AudioContext;globalThis.AudioContext=Context
 const audio=createWorldAudio()
 const frame={mode:'passenger',stage:'taxi',landed:true,speed:10,automatic:true,interior:true}
 const level=source=>source.output.output.gain.value
 try{
  audio.unlock();assert.equal(contexts.length,1);const initial=sources.length,bufferCount=buffers.length,ctx=contexts[0]
  // Merely crossing the airport, train/boat or waiting at a gate adds no nodes.
  audio.updateAircraft(null);assert.equal(sources.length,initial)
  audio.updateAircraft(frame);assert.equal(sources.length,initial+4);assert.equal(buffers.length,bufferCount+4)
  const [fan,turbine,air,wheel]=sources.slice(initial)
  assert(level(fan)>0&&level(turbine)>0&&level(wheel)>0)
  const rendered={...frame,stage:'cruise',landed:false,speed:65}
  for(let i=0;i<600;i++){ctx.currentTime+=.03;audio.updateAircraft(rendered)}
  assert.equal(sources.length,initial+4);assert.equal(buffers.length,bufferCount+4);assert(level(air)>0&&level(wheel)===0)
  const landing={...frame,stage:'rollout',landed:true,speed:28}
  audio.updateAircraft(landing);const impact=level(wheel)
  assert(impact>aircraftSoundState(landing).rollGain);ctx.currentTime+=2;audio.updateAircraft(landing)
  assert(level(wheel)<impact*.8)
  audio.setMuted(true);assert([fan,turbine,air,wheel].every(v=>level(v)===0))
  audio.updateAircraft(rendered);audio.updateAircraft(landing);audio.setMuted(false);audio.updateAircraft(landing)
  assert(Math.abs(level(wheel)-aircraftSoundState(landing).rollGain)<.002,'muted landing cannot replay as stale touchdown')
  audio.pause();assert.equal(ctx.state,'suspended');assert([fan,turbine,air,wheel].every(v=>level(v)===0))
  audio.resume();audio.updateAircraft(rendered);assert(level(fan)>0&&level(air)>0)
  audio.updateAircraft(null);assert([fan,turbine,air,wheel].every(v=>level(v)===0&&v.stopTime>ctx.currentTime))
  for(const source of [fan,turbine,air,wheel]){source.onended();assert(source.disconnected)}
  audio.updateAircraft({...frame,mode:'private'});assert.equal(sources.length,initial+8);assert.equal(buffers.length,bufferCount+4,'second flight reuses four buffers')
  audio.updateMetro({speed:10,phase:'moving',stationStops:0});assert(sources.slice(initial+4).every(v=>v.stopTime>ctx.currentTime))
  audio.updateAircraft(rendered);assert.equal(sources.length,initial+12)
  const current=sources.slice(initial+8);audio.dispose();assert.equal(ctx.state,'closed');assert(current.every(v=>v.disconnected));assert(sources.slice(initial).every(v=>v.disconnected),'dispose disconnects current and fading flight sources')
 }finally{audio.dispose();if(old===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=old}
 // Frame loop must call both actual modes and release when switching away.
 const canvas=readFileSync(new URL('../src/three-world/ExperienceCanvas.jsx',import.meta.url),'utf8')
 assert(canvas.includes('worldAudio.updateAircraft(airRide.aircraftAudioState(!airExterior))'))
 assert(canvas.includes('worldAudio.updateAircraft(transport.aircraftAudioState())'))
 assert(canvas.includes('worldAudio.updateAircraft(null)'))
})
