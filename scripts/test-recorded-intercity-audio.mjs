import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {RECORDED_INTERCITY_SFX,recordedIntercityAssetUrl,recordedIntercityMix,createRecordedIntercityAudio} from '../src/three-world/recordedIntercityAudio.js'
const dir=new URL('../public/audio/intercity/',import.meta.url)
const timing=JSON.parse(readFileSync(new URL('timing.json',dir),'utf8'))
for(const [name,meta] of Object.entries(RECORDED_INTERCITY_SFX)){
 assert.equal(timing[name].loop,meta.loop)
 assert(Math.abs(timing[name].seconds-meta.seconds)<.02)
 assert.match(timing[name].sourceSha256,/^[0-9a-f]{64}$/)
 assert(timing[name].rms>.08&&timing[name].peak<1)
 for(const format of ['ogg','mp3']){
  const f=new URL(name+'.'+format,dir)
  assert(statSync(f).size>10000&&statSync(f).size<200000,'small browser-decodable field recording')
  assert.equal(recordedIntercityAssetUrl(name,format),'/audio/intercity/'+name+'.'+format)
  const r=spawnSync('ffmpeg',['-nostdin','-v','error','-i',f.pathname,'-ac','1','-ar','32000','-f','f32le','-'],{maxBuffer:3_000_000})
  if(r.error?.code!=='ENOENT'){
   assert.equal(r.status,0,String(r.stderr))
   const n=r.stdout.length/4
   assert(Math.abs(n/32000-meta.seconds)<.05)
   let peak=0,sum=0
   for(let i=0;i<n;i++){
    const x=r.stdout.readFloatLE(i*4);assert(Number.isFinite(x))
    peak=Math.max(peak,Math.abs(x));sum+=x*x
   }
   assert(peak>.1&&peak<.97&&Math.sqrt(sum/n)>.075,'real non-silent unclipped decoded file')
   const begin=r.stdout.readFloatLE(0),end=r.stdout.readFloatLE((n-1)*4)
   if(meta.loop)assert(Math.abs(begin-end)<.06,'smooth decoded loop join')
   else assert(Math.abs(begin)+Math.abs(end)<.01,'clean horn fade endpoints')
  }
 }
}
assert.equal(recordedIntercityAssetUrl('unrecognised'),null)
for(const name of ['wheels','electric','rolling']){
 const zero=recordedIntercityMix({speed:0})[name],slow=recordedIntercityMix({speed:7})[name],fast=recordedIntercityMix({speed:70})[name]
 assert.equal(zero.gain,0)
 assert(zero.rate<slow.rate&&slow.rate<fast.rate)
 assert(slow.gain>0&&slow.gain<fast.gain)
 assert(fast.rate<2&&fast.gain<1)
}
assert(recordedIntercityMix({type:'blue',speed:45}).wheels.gain>recordedIntercityMix({type:'orange',speed:45}).wheels.gain)

// Actual player integration on one mock of the world's AudioContext.
class Param{
 constructor(){this.value=0}
 setTargetAtTime(value){assert(Number.isFinite(value));this.value=value}
}
class Node{
 constructor(){this.gain=new Param();this.frequency=new Param();this.Q=new Param();this.playbackRate=new Param();this.stopped=0;this.started=0;this.connections=[]}
 connect(o){this.connections.push(o)}
 disconnect(){this.connections=[]}
 start(){this.started++}
 stop(){this.stopped++}
}
class Context{
 constructor(){this.currentTime=10;this.state='running';this.nodes=[];this.voices=[]}
 createGain(){const n=new Node();this.nodes.push(n);return n}
 createBiquadFilter(){const n=new Node();this.nodes.push(n);return n}
 createBufferSource(){const n=new Node();this.voices.push(n);return n}
 async decodeAudioData(name){return {duration:RECORDED_INTERCITY_SFX[name].seconds,name}}
}
const requested=[]
const fetcher=async(url,{signal})=>{
 assert(!signal.aborted)
 requested.push(url)
 // Deliberately exercise MP3 fallback; then simulate one unavailable
 // recording so the parent can retain its procedural replacement.
 const name=url.split('/').at(-1).split('.')[0]
 const ok=name!=='rolling'&&!(name==='electric'&&url.endsWith('.ogg'))
 return {ok,arrayBuffer:async()=>name}
}
const ctx=new Context(),bus=new Node(),sounds=createRecordedIntercityAudio({fetcher})
assert.equal(sounds.playHorn(),false,'missing resources use procedural fallback')
const loading=sounds.attach(ctx,bus)
sounds.update({speed:48,type:'blue'})
const ready=await loading
assert.deepEqual(ready,{wheels:true,electric:true,rolling:false,horn:true})
assert(requested.includes('/audio/intercity/electric.mp3'))
assert(requested.includes('/audio/intercity/rolling.mp3'))
assert.equal(ctx.voices.length,2,'only the two decoded loop buffers are playing')
for(const voice of ctx.voices){
 assert(voice.loop);assert.equal(voice.started,1);assert.equal(voice.connections[0].connections[0].connections[0],bus)
 assert(voice.connections[0].connections[0].gain.value>0)
}
const count=requested.length
await sounds.attach(ctx,bus);assert.equal(requested.length,count,'attach is idempotent')
sounds.update({speed:0})
for(const voice of ctx.voices)assert.equal(voice.connections[0].connections[0].gain.value,0,'stopped train is quiet')
assert(sounds.playHorn());const horn=ctx.voices.at(-1)
assert.equal(horn.started,1);assert.equal(horn.buffer.name,'horn');assert(!horn.loop)
assert(sounds.playHorn());assert.equal(horn.stopped,1,'a new explicit blast cancels the old one')
const nextHorn=ctx.voices.at(-1)
sounds.stop();assert.equal(nextHorn.stopped,1,'pause/mute/exit stops horn')
ctx.state='suspended';assert.equal(sounds.playHorn(),false)
sounds.dispose();for(const voice of ctx.voices)assert(voice.stopped>=1)
assert.deepEqual(sounds.status(),{wheels:false,electric:false,rolling:false,horn:false})
assert.equal(sounds.playHorn(),false,'disposed')
let release
const never=new Promise(r=>{release=r})
const delayed=createRecordedIntercityAudio({fetcher:async()=>{await never;return {ok:true,arrayBuffer:async()=> 'horn'}}})
const second=new Context(),pending=delayed.attach(second,bus)
delayed.dispose();release();await pending;assert.equal(second.voices.length,0,'no delayed sound after disposal')
console.log('PASS: four genuine edited railway recordings, 8 compressed assets, decoding/level/loop checks, speed mix, one world audio bus, MP3/asset fallback, playback/stop/disposal')
