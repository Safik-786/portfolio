// Recorded railway SFX, not synthesized train tones or music. The four
// source recordings and edits are credited in public/audio/intercity.
// Attach this player to the world's *existing* AudioContext and master bus.
export const RECORDED_INTERCITY_SFX=Object.freeze({
 wheels:Object.freeze({loop:true,seconds:17.3,offset:1.8,filter:'lowpass'}),
 electric:Object.freeze({loop:true,seconds:15.8,offset:2.6,filter:'lowpass'}),
 rolling:Object.freeze({loop:true,seconds:10.8,offset:.45,filter:'lowpass'}),
 horn:Object.freeze({loop:false,seconds:3.82})
})
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v))
const smooth=(v)=>v*v*(3-2*v)
export function recordedIntercityMix(train={}){
 const speed=clamp(Math.abs(Number(train.speed)||0)/70)
 const roll=smooth(clamp(speed*7)),blue=train.type==='blue'
 const acceleration=clamp(Math.max(0,Number(train.acceleration)||0)/1.5)
 // Real recordings have natural spectral content; speed-dependent playback
 // rates remain conservative (no synthetic chipmunk pitch or abrupt jump).
 return {
  wheels:{rate:.55+1.12*speed,gain:roll*(blue?.22+.33*speed:.16+.29*speed),cutoff:700+3500*speed},
  electric:{rate:.63+.77*speed,gain:roll*((blue?.13:.16)+.31*speed+.10*acceleration),cutoff:1050+4200*speed},
  rolling:{rate:.80+.48*speed,gain:roll*(blue?.17+.31*speed:.14+.30*speed),cutoff:480+770*speed}
 }
}
const assetNames=Object.keys(RECORDED_INTERCITY_SFX)
export function recordedIntercityAssetUrl(name,format='ogg'){
 if(!Object.hasOwn(RECORDED_INTERCITY_SFX,name)||!['ogg','mp3'].includes(format))return null
 return '/audio/intercity/'+name+'.'+format
}
export function createRecordedIntercityAudio({fetcher=(...args)=>globalThis.fetch(...args)}={}){
 let context=null,master=null,controller=null,loading=null,currentTrain=null,disposed=false,horn=null
 const layers={},buffers={}
 const disconnect=node=>{try{node?.disconnect()}catch{/* already closed */}}
 function ramp(parameter,value,time=.12){
  if(context&&Number.isFinite(value))parameter.setTargetAtTime(value,context.currentTime,time)
 }
 function stopHorn(){
  if(!horn)return
  const {voice,volume}=horn;horn=null;voice.onended=null
  try{voice.stop()}catch{/* already ended */}
  disconnect(voice);disconnect(volume)
 }
 function clear(){
  controller?.abort();controller=null
  stopHorn();currentTrain=null
  for(const key of Object.keys(layers)){
   const {voice,volume,filter}=layers[key]
   try{voice.stop()}catch{/* already ended */}
   disconnect(voice);disconnect(filter);disconnect(volume);delete layers[key]
  }
  for(const key of Object.keys(buffers))delete buffers[key]
  context=null;master=null;loading=null
 }
 // Asset files are small and loaded once per world AudioContext. Prefer
 // gapless Vorbis; MP3 fallback covers browsers without Vorbis decoding.
 async function decode(name,ctx,signal){
  for(const format of ['ogg','mp3']){
   if(signal.aborted)return null
   try{
    const response=await fetcher(recordedIntercityAssetUrl(name,format),{signal})
    if(!response.ok)continue
    const raw=await response.arrayBuffer()
    if(signal.aborted)return null
    const buffer=await ctx.decodeAudioData(raw)
    if(signal.aborted)return null
    if(Number.isFinite(buffer.duration)&&buffer.duration>.25)return buffer
   }catch{if(signal.aborted)return null}
  }
  return null
 }
 function apply(train){
  const mix=recordedIntercityMix(train)
  for(const [name,layer] of Object.entries(layers)){
   const target=mix[name];if(!target)continue
   ramp(layer.voice.playbackRate,target.rate,.15)
   ramp(layer.filter.frequency,target.cutoff,.2)
   ramp(layer.volume.gain,target.gain,.12)
  }
 }
 function attach(ctx,bus){
  if(disposed||!ctx||!bus)return Promise.resolve(status())
  if(ctx===context&&bus===master)return loading??Promise.resolve(status())
  clear();context=ctx;master=bus
  if(typeof ctx.decodeAudioData!=='function')return Promise.resolve(status())
  controller=new AbortController()
  const token=controller,signal=token.signal
  loading=Promise.all(assetNames.map(async name=>{
   const buffer=await decode(name,ctx,signal)
   if(!buffer||disposed||signal.aborted||token!==controller||context!==ctx)return
   const spec=RECORDED_INTERCITY_SFX[name]
   buffers[name]=buffer
   if(!spec.loop)return
   const voice=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain()
   voice.buffer=buffer;voice.loop=true
   // Decoder duration may differ by a few samples. The actual buffer
   // duration is authoritative and points were crossfaded before encoding.
   voice.loopStart=0;voice.loopEnd=buffer.duration
   filter.type=spec.filter;filter.frequency.value=1000;filter.Q.value=.5
   voice.playbackRate.value=1;volume.gain.value=0
   voice.connect(filter);filter.connect(volume);volume.connect(bus)
   try{
    voice.start(ctx.currentTime,Math.min(spec.offset,buffer.duration*.5))
    layers[name]={voice,filter,volume}
    if(currentTrain)apply(currentTrain)
   }catch{
    delete buffers[name];disconnect(voice);disconnect(filter);disconnect(volume)
   }
  })).then(()=>status())
  return loading
 }
 function status(){
  return Object.freeze({wheels:!!layers.wheels,electric:!!layers.electric,rolling:!!layers.rolling,horn:!!buffers.horn})
 }
 function update(train){
  if(!train){stop();return status()}
  if(disposed)return status()
  currentTrain=train
  if(context&&master)apply(train)
  return status()
 }
 function stop(){
  currentTrain=null
  if(context)for(const layer of Object.values(layers))ramp(layer.volume.gain,0,.055)
  stopHorn()
 }
 // Called only on a simulated departure (or an explicit horn control).
 // No speculative delayed horn after a loading failure or leaving a train.
 function playHorn(){
  if(disposed||!context||!master||context.state!=='running'||!buffers.horn)return false
  stopHorn()
  const voice=context.createBufferSource(),volume=context.createGain()
  voice.buffer=buffers.horn;volume.gain.value=.92
  voice.connect(volume);volume.connect(master)
  const current={voice,volume}
  horn=current
  voice.onended=()=>{
   if(horn===current)horn=null
   disconnect(voice);disconnect(volume)
  }
  try{voice.start(context.currentTime+.008);return true}
  catch{stopHorn();return false}
 }
 return {attach,update,status,playHorn,stop,dispose(){if(disposed)return;disposed=true;clear()}}
}
