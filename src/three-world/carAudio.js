import {driveProfile,engineRpm} from './drivetrain.js'
// CC0 sample-based racing exhaust, with RPM crossfades and model tuning.
const models=[
 {cyl:4,idle:780,max:6700,weight:.8,rasp:.27,cut:1300,turbo:.27,bass:.65},
 {cyl:10,idle:900,max:8500,weight:.95,rasp:.65,cut:2700,turbo:0,bass:.47},
 {cyl:8,idle:655,max:6100,weight:1.1,rasp:.37,cut:1000,turbo:.21,bass:1.02},
 {cyl:10,idle:850,max:8200,weight:.92,rasp:.45,cut:2050,turbo:0,bass:.57},
 {cyl:12,idle:630,max:5650,weight:.62,rasp:.16,cut:940,turbo:.06,bass:.95},
 {cyl:4,idle:1300,max:14000,weight:.8,rasp:.70,cut:3100,turbo:0,bass:.44},
 {cyl:1,idle:1050,max:6100,weight:1.1,rasp:.24,cut:760,turbo:0,bass:1.1},
 {cyl:4,idle:1100,max:11000,weight:.9,rasp:.54,cut:2100,turbo:0,bass:.72},
]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function engineState(index,speed,throttle,selectedGear=1,simulatedRpm=null){
 const m=models[index]||models[0],profile=driveProfile(index),v=Math.abs(speed),gear=selectedGear??1
 const load=clamp(Math.max(0,throttle),0,1),rpm=simulatedRpm??engineRpm(profile,speed,gear,load)
 return {m,gear,rpm,load,speed:v}
}
const samples=[
 new URL('./assets/engine/loop_0.wav',import.meta.url).href,
 new URL('./assets/engine/loop_1_0.wav',import.meta.url).href,
 new URL('./assets/engine/loop_2_0.wav',import.meta.url).href,
 new URL('./assets/engine/loop_3_0.wav',import.meta.url).href,
 new URL('./assets/engine/loop_4_0.wav',import.meta.url).href,
 new URL('./assets/engine/loop_5_0.wav',import.meta.url).href
]
// Five separately rendered, vehicle-character shift shots. Each is made
// from a different CC0 engine recording and a custom exhaust accent.
const bikeSampleSets=[
 [new URL('./assets/engine/bike-ss1000-idle.wav',import.meta.url).href,new URL('./assets/engine/bike-ss1000-rev.wav',import.meta.url).href],
 [new URL('./assets/engine/bike-classic350-idle.wav',import.meta.url).href,new URL('./assets/engine/bike-classic350-rev.wav',import.meta.url).href],
 [new URL('./assets/engine/bike-z900-idle.wav',import.meta.url).href,new URL('./assets/engine/bike-z900-rev.wav',import.meta.url).href]
]
const bikeBaseRpm=[[1500,6600],[1200,3600],[1500,5400]]
export function motorcycleMix(index,rpm,load){const b=bikeBaseRpm[index-5];if(!b)return null;const t=clamp((rpm-b[0])/(b[1]-b[0]),0,1),gain=.48+.52*load;return [{rate:clamp(rpm/b[0],.4,4),gain:Math.cos(t*Math.PI/2)*gain},{rate:clamp(rpm/b[1],.4,4),gain:Math.sin(t*Math.PI/2)*gain}]}
const shiftSamples=[
 new URL('./assets/engine/shift-bmw.wav',import.meta.url).href,
 new URL('./assets/engine/shift-lambo.wav',import.meta.url).href,
 new URL('./assets/engine/shift-gwagon.wav',import.meta.url).href,
 new URL('./assets/engine/shift-audi.wav',import.meta.url).href,
 new URL('./assets/engine/shift-phantom.wav',import.meta.url).href,
]
export const SHIFT_VOICES=[
 {gain:1.12,click:2250,clickGain:.19},
 {gain:1.15,click:2950,clickGain:.13},
 {gain:1.03,click:710,clickGain:.24},
 {gain:1.08,click:3600,clickGain:.16},
 {gain:.87,click:1100,clickGain:.12},
]
const referenceHz=[43,60,65,70,73,76],tuning=[1.03,1.39,.80,1.25,.86]
export function sampleMix(index,rpm,load,shift=0){
 const m=models[index]||models[0],n=clamp((rpm-m.idle)/(m.max-m.idle),0,1),v=clamp(n*4.95+load*.28,0,5),lo=Math.floor(v),hi=Math.min(5,lo+1),t=v-lo
 const fundamental=(43+146*n)*(tuning[index]??1)*(1-shift*.47)
 return referenceHz.map((hz,i)=>({rate:clamp(fundamental/hz,.48,3.7),gain:i===lo?Math.cos(t*Math.PI/2):i===hi?Math.sin(t*Math.PI/2):0}))
}
export function createEngineAudio(){
 let ctx=null,parts=null,muted=false,active=null,shift=0,lastGear=1,lastBurst=0,ready=false,disposed=false
 const ramp=(param,value,t=.07)=>{if(ctx&&Number.isFinite(value))param.setTargetAtTime(value,ctx.currentTime,t)}
 function unlock(){
  if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return
  try{
   ctx=new Context();const audioContext=ctx
   const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor()
   master.gain.value=0;limiter.threshold.value=-13;limiter.knee.value=15;limiter.ratio.value=3.2;master.connect(limiter);limiter.connect(ctx.destination)
   const engine=ctx.createGain();engine.gain.value=1.03
   const bass=ctx.createBiquadFilter();bass.type='lowshelf';bass.frequency.value=155;bass.gain.value=5
   const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=2600;low.Q.value=.6
   const bite=ctx.createBiquadFilter();bite.type="peaking";bite.frequency.value=1050;bite.Q.value=.75;bite.gain.value=1.5
   engine.connect(bass);bass.connect(bite);bite.connect(low);low.connect(master)
   const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buffer.getChannelData(0);let prev=0,seed=12345
   for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;prev=.65*prev+.35*(seed/2147483648-1);data[i]=prev}
   const noise=ctx.createBufferSource();noise.buffer=buffer;noise.loop=true
   const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=430;band.Q.value=.65
   const road=ctx.createGain();road.gain.value=0;noise.connect(band);band.connect(road);road.connect(master);noise.start()
   parts={master,engine,bass,bite,low,noise,band,road,buffer,loops:[],bikeLoops:[],shiftSounds:[]}
   Promise.all(samples.map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()}).then(b=>audioContext.decodeAudioData(b)))).then(buffers=>{
    if(disposed||ctx!==audioContext||!parts)return
    parts.loops=buffers.map(b=>{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(engine);source.start();return {source,gain}})
    ready=true
   }).catch(()=>{})
   bikeSampleSets.forEach((urls,j)=>Promise.all(urls.map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Motorcycle audio unavailable');return r.arrayBuffer()}).then(b=>audioContext.decodeAudioData(b)))).then(buffers=>{if(disposed||ctx!==audioContext||!parts)return;parts.bikeLoops[j]=buffers.map(b=>{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;source.loop=true;gain.gain.value=0;source.connect(gain);gain.connect(engine);source.start();return {source,gain}})}).catch(()=>{}))
   shiftSamples.forEach((url,index)=>fetch(url).then(r=>{if(!r.ok)throw Error("Shift asset unavailable");return r.arrayBuffer()}).then(b=>audioContext.decodeAudioData(b)).then(b=>{if(!disposed&&ctx===audioContext&&parts)parts.shiftSounds[index]=b}).catch(()=>{}))
   ctx.resume().catch(()=>{})
  }catch{ctx=null;parts=null}
 }
 function pop(index){
  if(!parts||!ctx||muted)return
  const now=ctx.currentTime,voice=SHIFT_VOICES[index]??SHIFT_VOICES[0]
  // Vehicle-specific mechanical engagement and an actual custom one-shot.
  const click=ctx.createBufferSource(),metal=ctx.createBiquadFilter(),clickGain=ctx.createGain()
  click.buffer=parts.buffer;metal.type='bandpass';metal.frequency.value=voice.click;metal.Q.value=.82
  clickGain.gain.setValueAtTime(voice.clickGain,now);clickGain.gain.exponentialRampToValueAtTime(.001,now+.045)
  click.connect(metal);metal.connect(clickGain);clickGain.connect(parts.master);click.start(now,.14,.05)
  const src=ctx.createBufferSource(),gain=ctx.createGain(),at=now+.018
  const custom=parts.shiftSounds[index]
  if(custom){
   src.buffer=custom;gain.gain.value=voice.gain
   src.connect(gain);gain.connect(parts.master);src.start(at)
  }else{
   // Rare offline/decode fallback, still varies by vehicle type.
   src.buffer=parts.buffer;const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=voice.click*.55;filter.Q.value=.65
   gain.gain.setValueAtTime(voice.gain*.60,at);gain.gain.exponentialRampToValueAtTime(.001,at+.185)
   src.connect(filter);filter.connect(gain);gain.connect(parts.master);src.start(at,.30,.19)
  }
 }
 function start(car){active=car;lastGear=car.lastGear??1;lastBurst=car.burstId??0;shift=0;unlock();if(parts)ramp(parts.master.gain,muted?0:.70,.16)}
 function stop(){active=null;if(parts)ramp(parts.master.gain,0,.06)}
 function pause(){if(parts)ramp(parts.master.gain,0,.02);ctx?.suspend().catch(()=>{})}
 function resume(){if(active&&!muted){unlock();if(parts)ramp(parts.master.gain,.70,.12)}}
 function setMuted(value){muted=!!value;if(parts){if(muted)ramp(parts.master.gain,0,.04);else if(active)resume()}return muted}
 function update(car,throttle,dt){
  if(!parts||muted||!car||active!==car)return
  const {m,gear,rpm,load,speed}=engineState(car.index,car.speed,throttle,car.lastGear,car.rpm)
  if(lastGear!==gear){shift=.32;lastGear=gear}
  if((car.burstId??0)!==lastBurst){lastBurst=car.burstId??0;pop(car.index)}
  shift=Math.max(0,shift-dt);const bike=car.kind==='motorcycle',bikeMix=bike?motorcycleMix(car.index,rpm,load):null,mix=bike?null:sampleMix(car.index,rpm,load,shift)
  if(ready)for(let i=0;i<parts.loops.length;i++){const loop=parts.loops[i];if(mix)ramp(loop.source.playbackRate,mix[i].rate,.07);ramp(loop.gain.gain,mix?mix[i].gain*(.50+.60*load)*(1-shift*1.25):0,.07)}
  for(let j=0;j<parts.bikeLoops.length;j++)for(const [i,loop] of (parts.bikeLoops[j]??[]).entries()){const activeBike=bike&&j===car.index-5&&bikeMix;if(activeBike)ramp(loop.source.playbackRate,bikeMix[i].rate,.055);ramp(loop.gain.gain,activeBike?bikeMix[i].gain*(1-shift*.7):0,.065)}
  ramp(parts.low.frequency,Math.max(950,m.cut*(1.2+1.04*load)+rpm*.24),.1);ramp(parts.bite.gain,1.8+4.3*load*(rpm/m.max),.13);ramp(parts.bass.gain,car.index===6?7.5:car.index===5?1.9:car.index===7?4.5:car.index===2?8:car.index===4?7:3.5,.15)
  ramp(parts.band.frequency,260+speed*29+load*250,.10);ramp(parts.road.gain,.02+speed*.003+Math.abs(car.steer)*speed*.001+(car.braking&&speed>8?.07:0),.08)
  ramp(parts.master.gain,.61+.19*load,.11)
 }
 function dispose(){disposed=true;if(ctx){ctx.close().catch(()=>{});ctx=null;parts=null;active=null}}
 return {start,stop,pause,resume,setMuted,update,dispose}
}
