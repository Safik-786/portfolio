// Original procedural game sound effects, with continuous state-based pitch and
// volume. No downloaded audio or music. Each layer is generated once per visit.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
const tau=Math.PI*2
export function rotorSoundState(flight){
 const rotor=clamp(flight.rotor||0),load=clamp(Math.abs(flight.verticalSpeed||0)/8+Math.abs(flight.speed||0)/45)
 return {rate:.32+.85*rotor,blade:.44*rotor**1.25*(.85+.15*load),turbine:.12*rotor*(.7+.3*load),wind:.12*rotor*load}
}
export function skiSoundState(ski,throttle=0){
 const speed=clamp(Math.abs(ski.speed||0)/19),load=clamp(Math.abs(throttle)),rpm=clamp(.12+.57*speed+.31*load)
 return {rate:.65+1.78*rpm,engine:.18+.22*rpm,hiss:.025+.23*speed**1.3,cutoff:500+2200*rpm}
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
  }else buffer[i]=.62*fast+.25*slow
 }
 // Crossfade the join, including the noise layers, to avoid audible loop clicks.
 const fade=Math.max(2,Math.round(sampleRate*.016));for(let i=0;i<fade;i++){const a=i/(fade-1);buffer[length-fade+i]=buffer[length-fade+i]*(1-a)+buffer[fade-1-i]*a}
 return buffer
}
export function createWorldAudio(){
 let ctx=null,parts=null,active=null,muted=false,paused=false,disposed=false;const chimes=new Set()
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
   parts={master,blades:layer('blades','lowpass',650),turbine:layer('turbine','lowpass',2200),wind:layer('spray','bandpass',1000),marine:layer('marine','lowpass',1200),water:layer('spray','highpass',640)}
   ctx.resume().catch(()=>{})
  }catch{ctx?.close().catch(()=>{});ctx=null;parts=null}
 }
 function quiet(){if(parts)for(const key of ['blades','turbine','wind','marine','water'])gain(parts[key].volume,0)}
 function cancelChimes(){for(const voice of chimes){try{voice.stop()}catch{}}chimes.clear()}
 function start(kind){active=kind;unlock();quiet()}
 function stop(){active=null;quiet()}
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
 function arrival(){
  // A single soft two-strike elevator bell: metallic attack, decaying tail.
  if(!parts||muted||paused||ctx.state!=='running')return
  const at=ctx.currentTime+.008
  for(const [offset,hz,amp] of [[0,1320,.22],[.17,990,.17]])for(const [ratio,strength,decay] of [[1,1,.47],[2.01,.20,.16],[2.73,.07,.09]]){
   const osc=ctx.createOscillator(),env=ctx.createGain(),t=at+offset;osc.type='sine';osc.frequency.value=hz*ratio
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp*strength,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+decay)
   osc.connect(env);env.connect(parts.master);chimes.add(osc);osc.onended=()=>{chimes.delete(osc);osc.disconnect();env.disconnect()};osc.start(t);osc.stop(t+decay+.01)
  }
 }
 function pause(){paused=true;quiet();cancelChimes();if(parts)parts.master.gain.value=0;ctx?.suspend().catch(()=>{})}
 function resume(){paused=false;if(parts&&!muted){parts.master.gain.value=1;ctx.resume().catch(()=>{})}}
 function setMuted(value){muted=!!value;if(muted){quiet();cancelChimes();if(parts)parts.master.gain.value=0}else{unlock();if(parts)parts.master.gain.value=1}return muted}
 function dispose(){disposed=true;cancelChimes();if(ctx)ctx.close().catch(()=>{});ctx=null;parts=null;active=null}
 return {unlock,start,stop,updateHelicopter,updateSki,arrival,pause,resume,setMuted,dispose}
}
