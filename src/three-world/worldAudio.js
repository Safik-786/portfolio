import {railAnnouncement,railPlatformNotices,createRailAnnouncements} from './intercity/railAnnouncements.js'
import {createRecordedIntercityAudio} from './recordedIntercityAudio.js'
import {createMetroAnnouncements,metroAnnouncementUrl} from './metroAnnouncements.js'
import {AIRCRAFT_LAYERS,aircraftSoundState,makeAircraftSoundBuffer} from './aircraftAudio.js'
// Original procedural game sound effects, with continuous state-based pitch and
// volume. No downloaded audio or music. Each layer is generated once per visit.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
const tau=Math.PI*2
const AIRCRAFT_CHANNELS=[['aircraftFan','fan'],['aircraftTurbine','turbine'],['aircraftAir','air'],['aircraftRoll','roll']]
export function rotorSoundState(flight){
 const rotor=clamp(flight.rotor||0),load=clamp(Math.abs(flight.verticalSpeed||0)/8+Math.abs(flight.speed||0)/45)
 return {rate:.32+.85*rotor,blade:.44*rotor**1.25*(.85+.15*load),turbine:.12*rotor*(.7+.3*load),wind:.12*rotor*load}
}
export function skiSoundState(ski,throttle=0){
 const speed=clamp(Math.abs(ski.speed||0)/19),load=clamp(Math.abs(throttle)),rpm=clamp(.12+.57*speed+.31*load)
 return {rate:.65+1.78*rpm,engine:.18+.22*rpm,hiss:.025+.23*speed**1.3,cutoff:500+2200*rpm}
}
export function intercitySoundState(train){
 const speed=clamp(Math.abs(train.speed||0)/70),running=speed>.002,blue=train.type==='blue',bridge=clamp(train.bridge||0)
 return {tractionRate:(blue?.62:.8)+speed*(blue?1.1:1.8),traction:running?(blue?.12:.06)+(blue?.14:.11)*speed:0,railRate:.55+speed*2.3,rail:running?(blue?.30:.20)*speed**.55:0,bridgeRate:.65+speed*1.85,bridge:running?bridge*(.12+.2*speed**.65):0,door:(train.phase==='opening'||train.phase==='closing')?.12:0}
}
export function metroSoundState(train){
 const speed=clamp(Math.abs(train.speed||0)/25),load=clamp(Math.abs(train.acceleration||0)/1.35)
 const moving=speed>.002||load>.02
 const doors=train.phase==='opening'||train.phase==='closing',travel=clamp(train.doors||0)
 return {motorRate:.55+speed*1.5+load*.22,motor:moving?.045+.14*speed+.065*load:0,
  railRate:.45+1.6*speed,rail:.20*speed**.72,door:doors?.14*(.2+.8*Math.sin(Math.PI*travel)):0,
  doorRate:train.phase==='closing'?.82:1.02}
}
// A short cyclic, textured sound bank. Rotor blade impacts, turbine whine,
// four-cylinder marine exhaust and sea spray are independent layers.
export function makeSoundBuffer(kind,sampleRate=24000){
 const length=sampleRate*2,buffer=new Float32Array(length);let seed=0x52ad43,slow=0,fast=0
 for(let i=0;i<length;i++){
  const t=i/sampleRate;seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const n=seed/2147483648-1;slow=.95*slow+.05*n;fast=.55*fast+.45*n
  if(kind==='blades'){
   const p=(t*16)%1,hit=Math.exp(-p*18),body=Math.sin(t*tau*32)+.42*Math.sin(t*tau*48)+.23*Math.sin(t*tau*80)
   buffer[i]=.28*body*(.33+.67*hit)+.48*hit*fast+.12*slow*Math.sin(t*tau*16)
  }else if(kind==='turbine'){
   buffer[i]=.24*Math.sin(t*tau*460)+.13*Math.sin(t*tau*690)+.055*Math.sin(t*tau*1150)+.30*fast
  }else if(kind==='marine'){
   const p=(t*48)%1,pulse=Math.exp(-p*12),body=Math.sin(t*tau*48)+.44*Math.sin(t*tau*96)+.22*Math.sin(t*tau*144)+.1*Math.sin(t*tau*240)
   buffer[i]=.29*body*(.60+.4*pulse)+.24*fast*(.18+pulse)+.10*slow
  }else if(kind==='metroMotor'){
   buffer[i]=.27*Math.sin(t*tau*96)+.13*Math.sin(t*tau*192)+.10*Math.sin(t*tau*288)+.14*slow
  }else if(kind==='metroRail'){
   const hit=Math.exp(-((t*5)%1)*24)
   buffer[i]=.45*slow+.33*fast+.16*hit*(Math.sin(t*tau*140)+fast)
  }else if(kind==='railClick'){
   const hit=Math.exp(-((t*4)%1)*40),hit2=Math.exp(-((t*4+.42)%1)*42);buffer[i]=.5*slow+.48*fast*(.3+hit+hit2)+.14*(hit+hit2)*Math.sin(t*tau*95)
  }else if(kind==='railBridge'){
   const hit=Math.exp(-((t*4)%1)*29),pair=Math.exp(-((t*4+.35)%1)*32);buffer[i]=.36*slow+.24*fast+(.24*Math.sin(t*tau*64)+.16*Math.sin(t*tau*136)+.25*fast)*(hit+pair)
  }else if(kind==='railTraction'){
   buffer[i]=.28*Math.sin(t*tau*48)+.17*Math.sin(t*tau*96)+.10*Math.sin(t*tau*144)+.30*slow+.08*fast
  }else if(kind==='metroDoor'){
   buffer[i]=.20*Math.sin(t*tau*180)+.10*Math.sin(t*tau*360)+.30*fast+.16*slow
  }else buffer[i]=.62*fast+.25*slow
 }
 // Crossfade the join, including the noise layers, to avoid audible loop clicks.
 const fade=Math.max(2,Math.round(sampleRate*.016));for(let i=0;i<fade;i++){const a=i/(fade-1);buffer[length-fade+i]=buffer[length-fade+i]*(1-a)+buffer[fade-1-i]*a}
 return buffer
}
export function createWorldAudio(){
 let ctx=null,parts=null,active=null,muted=false,paused=false,disposed=false,lastMetroStop=null,lastRailPhase=null,lastRailStop=null;
 let aircraft=null,lastAircraftLanded=null,touchdownAt=-Infinity;const aircraftBank=new Map(),retiringAircraft=new Set();const chimes=new Set(),announcementCache=new Map()
 // Use the existing unlocked AudioContext and master volume, so mobile
 // playback and the global sound toggle behave just like the other SFX.
 const announcements=createMetroAnnouncements({play:playStationAnnouncement}),recordedRail=createRecordedIntercityAudio()
 const railPA=createRailAnnouncements({play:(notice,signal)=>playAnnouncement(notice.url,signal,1.10),chime:()=>bell([[0,880,.19],[.19,660,.17],[.37,495,.13]])})
 let railBoardingType=null,railSession=0,railDirection=null,railPlatformVisit=null,privateRailMode=false;const railPlatformPlayed=new Set()
 function playStationAnnouncement(stationId,signal){return playAnnouncement(metroAnnouncementUrl(stationId),signal)}
 async function playAnnouncement(url,signal,rate=1){
  if(signal.aborted||!ctx||!parts||!url)return false
  const context=ctx,master=parts.master
  if(context.state!=='running'){try{await Promise.race([context.resume(),new Promise(r=>setTimeout(r,1600))])}catch{}if(context.state!=='running'||signal.aborted)return false}
  let buffer=announcementCache.get(url)
  if(!buffer){
   const response=await fetch(url,{signal});if(!response.ok)throw new Error('Metro announcement missing')
   buffer=await context.decodeAudioData(await response.arrayBuffer());if(signal.aborted||ctx!==context||disposed)return
   announcementCache.set(url,buffer)
  }
  if(signal.aborted||ctx!==context||disposed||muted||paused||context.state!=='running')return
  return new Promise(resolve=>{
   const voice=context.createBufferSource(),volume=context.createGain();voice.buffer=buffer;voice.playbackRate.value=rate;volume.gain.value=.90
   voice.connect(volume);volume.connect(master)
   let ended=false
   const finish=()=>{if(ended)return;ended=true;signal.removeEventListener('abort',abort);voice.onended=null;voice.disconnect();volume.disconnect();resolve(!signal.aborted)}
   const abort=()=>{try{voice.stop()}catch{/* source already ended */}finish()}
   signal.addEventListener('abort',abort,{once:true});voice.onended=finish
   if(signal.aborted)abort();else try{voice.start(context.currentTime+.30)}catch{finish()}
  })
 }
 const ramp=(p,value,time=.06)=>{if(ctx&&Number.isFinite(value))p.setTargetAtTime(value,ctx.currentTime,time)}
 const gain=(node,value)=>ramp(node.gain,value)
 function unlock(){
  if(disposed||muted||paused)return
  if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});return}
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return
  try{
   ctx=new Context();const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();master.gain.value=1
   limiter.threshold.value=-14;limiter.knee.value=12;limiter.ratio.value=4;master.connect(limiter);limiter.connect(ctx.destination)
   const layer=(kind,type,frequency)=>{
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),rate=24000,data=makeSoundBuffer(kind,rate),buffer=ctx.createBuffer(1,data.length,rate)
    buffer.getChannelData(0).set(data);source.buffer=buffer;source.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.65;volume.gain.value=0
    source.connect(filter);filter.connect(volume);volume.connect(master);source.start();return {source,filter,volume}
   }
   parts={master,blades:layer('blades','lowpass',650),turbine:layer('turbine','lowpass',2200),wind:layer('spray','bandpass',1000),marine:layer('marine','lowpass',1200),water:layer('spray','highpass',640),metroMotor:layer('metroMotor','lowpass',1100),metroRail:layer('metroRail','lowpass',1050),metroDoor:layer('metroDoor','lowpass',1400),railClick:layer('railClick','lowpass',1800),railTraction:layer('railTraction','lowpass',950),railBridge:layer('railBridge','lowpass',1000)}
   ctx.resume().catch(()=>{})
  }catch{ctx?.close().catch(()=>{});ctx=null;parts=null}
 }
 function quiet(){recordedRail.stop();if(parts)for(const key of ['blades','turbine','wind','marine','water','metroMotor','metroRail','metroDoor','railClick','railTraction','railBridge'])gain(parts[key].volume,0)
  if(aircraft)for(const layer of Object.values(aircraft)){gain(layer.volume,0);layer.targets={}}
  touchdownAt=-Infinity
 }
 // Aircraft buffers are generated once and the four looping nodes are
 // created only when entering a flight. Walking and other vehicles do not
 // keep extra processors running. No nodes or buffers are made per frame.
 function ensureAircraft(){
  if(aircraft||!parts||!ctx)return
  let graph={}
  try{
   for(const kind of AIRCRAFT_LAYERS){
    let buffer=aircraftBank.get(kind)
    if(!buffer){const data=makeAircraftSoundBuffer(kind),b=ctx.createBuffer(1,data.length,24000);b.getChannelData(0).set(data);buffer=b;aircraftBank.set(kind,b)}
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain()
    source.buffer=buffer;source.loop=true;filter.type=kind==='aircraftAir'?'highpass':'lowpass';filter.frequency.value=1000;filter.Q.value=.55;volume.gain.value=0
    graph[kind]={source,filter,volume,targets:{}}
    source.connect(filter);filter.connect(volume);volume.connect(parts.master);source.start()
   }
   aircraft=graph
  }catch{for(const layer of Object.values(graph)){try{layer.source.stop();layer.source.disconnect();layer.filter.disconnect();layer.volume.disconnect()}catch{}}}
 }
 function releaseAircraft(immediate=false){
  if(aircraft){for(const {source,filter,volume} of Object.values(aircraft)){
   gain(volume,0)
   const cleanup=()=>{retiringAircraft.delete(cleanup);source.onended=null;source.disconnect();filter.disconnect();volume.disconnect()}
   retiringAircraft.add(cleanup);source.onended=cleanup
   try{source.stop(ctx.currentTime+(immediate?0:.32))}catch{cleanup()}
   if(immediate&&source.onended)cleanup()
  }aircraft=null}
  lastAircraftLanded=null;touchdownAt=-Infinity
 }
 function aircraftTarget(layer,key,param,target,tolerance,time){
  if(!Number.isFinite(layer.targets[key])||Math.abs(layer.targets[key]-target)>tolerance){
   layer.targets[key]=target;ramp(param,target,time)
  }
 }
 function updateAircraft(frame){
  if(disposed)return
  if(!frame){if(active==='aircraft')stop();return}
  if(active!=='aircraft')start('aircraft')
  const landed=frame.landed===true
  if(lastAircraftLanded===false&&landed&&Math.abs(frame.speed||0)>7&&!muted&&!paused&&ctx?.state==='running')touchdownAt=ctx.currentTime
  lastAircraftLanded=landed
  if(!parts||muted||paused||disposed||ctx.state!=='running')return
  ensureAircraft();if(!aircraft)return
  const impact=Number.isFinite(touchdownAt)?Math.exp(-Math.max(0,ctx.currentTime-touchdownAt)*4.4):0
  const s=aircraftSoundState(frame,impact)
  for(const [kind,prefix] of AIRCRAFT_CHANNELS){
   const l=aircraft[kind]
   aircraftTarget(l,'rate',l.source.playbackRate,s[prefix+'Rate'],.008,.14)
   aircraftTarget(l,'gain',l.volume.gain,s[prefix+'Gain'],.0018,kind==='aircraftRoll'?.07:.16)
   aircraftTarget(l,'cutoff',l.filter.frequency,s[prefix+'Cutoff'],12,.16)
  }
 }
 function cancelChimes(){for(const voice of chimes){try{voice.stop()}catch{/* already ended */}}chimes.clear()}
 function start(kind){if(active==='aircraft'&&kind!=='aircraft')releaseAircraft();active=kind;unlock();quiet()}
 function stop(){if(active==='aircraft')releaseAircraft();active=null;lastMetroStop=null;quiet()}
 function updateHelicopter(flight){
  if(!parts||active!=='helicopter'||muted||paused)return
  const s=rotorSoundState(flight);ramp(parts.blades.source.playbackRate,s.rate,.10);ramp(parts.turbine.source.playbackRate,.60+s.rate*.48,.1)
  gain(parts.blades.volume,s.blade);gain(parts.turbine.volume,s.turbine);gain(parts.wind.volume,s.wind)
 }
 function updateSki(ski,throttle){
  if(!parts||active!=='jetski'||muted||paused)return
  const s=skiSoundState(ski,throttle);ramp(parts.marine.source.playbackRate,s.rate,.09);ramp(parts.marine.filter.frequency,s.cutoff,.12)
  gain(parts.marine.volume,s.engine);gain(parts.water.volume,s.hiss)
 }
 function updateMetro(train){
  if(!train){if(active==='metro')stop();return}
  if(active!=='metro'){start('metro');lastMetroStop=train.stationStops}
  const arrivalEvent=lastMetroStop!==null&&train.stationStops>lastMetroStop;lastMetroStop=train.stationStops
  if(!parts||muted||paused)return
  const s=metroSoundState(train)
  ramp(parts.metroMotor.source.playbackRate,s.motorRate,.1);gain(parts.metroMotor.volume,s.motor)
  ramp(parts.metroRail.source.playbackRate,s.railRate,.1);gain(parts.metroRail.volume,s.rail)
  ramp(parts.metroDoor.source.playbackRate,s.doorRate,.07);gain(parts.metroDoor.volume,s.door)
  if(arrivalEvent)bell([[0,820,.16]])
 }
 function queueRailPlatform(type=null,{station='PURI',direction=1}={}){
  if(privateRailMode)return
  const visit=station+':'+direction
  if(railPlatformVisit!==visit){railPlatformVisit=visit;railPlatformPlayed.clear();railSession++}
  if(type)railBoardingType=type
  if(muted||paused)return
  const notices=railPlatformNotices(type,station,direction)
  if(notices.every(n=>railPlatformPlayed.has(n.key)))return
  unlock()
  for(const n of notices)if(!railPlatformPlayed.has(n.key)&&railPA.enqueue('platform:'+railSession+':'+n.key,n))railPlatformPlayed.add(n.key)
 }
 function clearRailPlatform(){railBoardingType=null;railDirection=null;railPlatformVisit=null;railPlatformPlayed.clear();railPA.reset()}
 function updateIntercity(train){
  if(!train){if(active==='intercity')stop();lastRailPhase=null;lastRailStop=null;privateRailMode=false;clearRailPlatform();return}
  const driving=train.privateDriver===true
  if(driving!==privateRailMode){privateRailMode=driving;clearRailPlatform();cancelChimes();announcements.cancel()}
  if(active!=='intercity'){start('intercity');lastRailPhase=null;lastRailStop=train.stationStops}
  if(railDirection!==train.direction){railDirection=train.direction;railSession++;lastRailStop=train.stationStops;if(!driving&&train.station&&(!railBoardingType||train.direction===-1))railPA.enqueue('board:'+railSession,railAnnouncement(train.type,train.direction,train.station,true))}
  const prev=lastRailPhase,arrived=lastRailStop!==null&&train.stationStops>lastRailStop;lastRailPhase=train.phase;lastRailStop=train.stationStops
  if(!parts||muted||paused)return
  recordedRail.attach(ctx,parts.master);const actual=recordedRail.update(train),s=intercitySoundState(train);ramp(parts.railClick.source.playbackRate,s.railRate,.12);gain(parts.railClick.volume,actual.wheels||actual.rolling?0:s.rail);ramp(parts.railTraction.source.playbackRate,s.tractionRate,.15);gain(parts.railTraction.volume,actual.electric?0:s.traction);gain(parts.metroDoor.volume,s.door);ramp(parts.railBridge.source.playbackRate,s.bridgeRate,.2);gain(parts.railBridge.volume,s.bridge)
  if(arrived&&!driving){railPA.enqueue(railSession+':'+train.stationStops,railAnnouncement(train.type,train.direction,train.station));bell([[0,820,.14],[.18,620,.10]])}
  if(prev==='closing'&&train.phase==='moving'&&!recordedRail.playHorn())railwayHorn(train.type)
 }
 function playMetroHorn(){if(active!=='metro'||muted||paused||!parts||ctx.state!=='running')return false;railwayHorn('vande');return true}
 function playPrivateRailHorn(){if(!privateRailMode||active!=='intercity'||muted||paused||!parts||ctx.state!=='running')return false;if(!recordedRail.playHorn())railwayHorn('blue');return true}
 function railwayHorn(type){if(!parts||muted||paused||ctx.state!=='running')return;const t=ctx.currentTime;for(const hz of type==='blue'?[275,345,415]:[330,415,495]){const osc=ctx.createOscillator(),env=ctx.createGain();osc.type='triangle';osc.frequency.value=hz;env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(.045,t+.10);env.gain.exponentialRampToValueAtTime(.0001,t+.9);osc.connect(env);env.connect(parts.master);chimes.add(osc);osc.onended=()=>{chimes.delete(osc);osc.disconnect();env.disconnect()};osc.start(t);osc.stop(t+.92)}}
 function arrival(){bell([[0,1320,.22],[.17,990,.17]])}
 function bell(strikes){
  // Original metallic attack and decaying tail, a short game cue.
  if(!parts||muted||paused||ctx.state!=='running')return
  const at=ctx.currentTime+.008
  for(const [offset,hz,amp] of strikes)for(const [ratio,strength,decay] of [[1,1,.47],[2.01,.20,.16],[2.73,.07,.09]]){
   const osc=ctx.createOscillator(),env=ctx.createGain(),t=at+offset;osc.type='sine';osc.frequency.value=hz*ratio
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp*strength,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+decay)
   osc.connect(env);env.connect(parts.master);chimes.add(osc);osc.onended=()=>{chimes.delete(osc);osc.disconnect();env.disconnect()};osc.start(t);osc.stop(t+decay+.01)
  }
 }
 function pause(){paused=true;quiet();cancelChimes();announcements.pause();railPA.pause();if(parts)parts.master.gain.value=0;ctx?.suspend().catch(()=>{})}
 function resume(){paused=false;announcements.resume();railPA.resume();if(parts&&!muted){parts.master.gain.value=1;ctx.resume().catch(()=>{})}}
 function setMuted(value){muted=!!value;announcements.setMuted(muted);railPA.setMuted(muted);if(muted){quiet();cancelChimes();if(parts)parts.master.gain.value=0}else{unlock();if(parts)parts.master.gain.value=1}return muted}
 function dispose(){disposed=true;releaseAircraft(true);for(const cleanup of retiringAircraft)cleanup();aircraftBank.clear();cancelChimes();recordedRail.dispose();announcements.dispose();railPA.dispose();announcementCache.clear();if(ctx)ctx.close().catch(()=>{});ctx=null;parts=null;active=null}
 return {unlock,start,stop,updateHelicopter,updateSki,updateMetro,updateAircraft,updateIntercity,playPrivateRailHorn,playMetroHorn,queueRailPlatform,clearRailPlatform,updateMetroAnnouncement:announcements.update,arrival,pause,resume,setMuted,dispose}
}
