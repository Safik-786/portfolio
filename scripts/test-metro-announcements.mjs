import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {createMetroAnnouncements,METRO_ANNOUNCEMENT_IDS,metroAnnouncementUrl} from '../src/three-world/metroAnnouncements.js'
const dir=new URL('../public/audio/metro/',import.meta.url)
const manifest=JSON.parse(readFileSync(new URL('announcements.json',dir)))
const timing=JSON.parse(readFileSync(new URL('timing.json',dir)))
assert.deepEqual(manifest.languages,['or-IN','en-IN','hi-IN'])
assert.equal(manifest.voice,'female')
const allStations=[...METRO_STATIONS,{id:"esplanade",name:"Nexus Esplanade One"},{id:"rasulgarh",name:"Rasulgarh Chowk"}]
assert.deepEqual(METRO_ANNOUNCEMENT_IDS,allStations.map(s=>s.id))
for(const {id,name} of allStations){
 const lines=manifest.stations[id]
 assert.equal(lines.length,3)
 assert.match(lines[0],/[\u0b00-\u0b7f]/u,'Odia native script')
 assert.equal(lines[1],`We have arrived at ${name} station.`)
 assert.match(lines[2],/[\u0900-\u097f]/u,'Hindi native script')
 const clip=new URL(id+'.mp3',dir)
 assert.equal(metroAnnouncementUrl(id),'/audio/metro/'+id+'.mp3')
 assert(statSync(clip).size>30000,'rendered MP3')
 assert(timing[id].segmentSeconds.length===3&&timing[id].segmentSeconds.every(s=>s>1&&s<6))
 assert(Math.abs(timing[id].segmentSeconds.reduce((a,b)=>a+b,0)+.8-timing[id].totalSeconds)<.005)
 // If FFmpeg is installed verify all three actual decoded speech windows,
 // not merely the presence of a placeholder file.
 const decoded=spawnSync('ffmpeg',['-nostdin','-v','error','-i',clip.pathname,'-f','f32le','-ar','24000','-ac','1','-'],{maxBuffer:4_000_000})
 if(decoded.error?.code!=='ENOENT'){
  assert.equal(decoded.status,0,decoded.stderr?.toString())
  assert(Math.abs(decoded.stdout.length/4/24000-timing[id].totalSeconds)<.10)
  let offset=.15
  for(const seconds of timing[id].segmentSeconds){
   let sum=0,peak=0,n=0
   for(let k=Math.ceil(offset*24000);k<Math.floor((offset+seconds)*24000);k++){
    const sample=decoded.stdout.readFloatLE(k*4)
    assert(Number.isFinite(sample));sum+=sample*sample;peak=Math.max(peak,Math.abs(sample));n++
   }
   assert(sum/n>.002&&peak>.08&&peak<1,'non-silent, unclipped speech segment')
   offset+=seconds+.25
  }
 }
}
assert.equal(metroAnnouncementUrl('unknown'),null)
let plays=[]
const announcements=createMetroAnnouncements({play:(id,signal)=>{
 plays.push({id,signal})
 return new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
}})
const at=(eventId,stationId='tower',audible=true)=>({eventId,stationId,audible})
assert.equal(announcements.update(at('one', 'tower',false)),false)
assert.equal(announcements.update(at('one')),false,'cannot replay old arrival while boarding')
assert.equal(announcements.update(at('two','coastal')),true)
for(let i=0;i<1000;i++)assert.equal(announcements.update(at('two','coastal')),false,'once per stop')
assert.equal(plays.length,1)
assert.equal(announcements.update(at('three','heritage')),true)
assert(plays[0].signal.aborted,'new stop cancels older pending speech')
announcements.setMuted(true);assert(plays[1].signal.aborted)
assert.equal(announcements.update(at('four','mosque')),false)
announcements.setMuted(false);assert.equal(announcements.update(at('four','mosque')),false,'no stale announcement on unmute')
assert.equal(announcements.update(at('five','innovation')),true)
announcements.pause();assert(plays.at(-1).signal.aborted)
assert.equal(announcements.update(at('six','entertainment')),false)
announcements.resume();assert.equal(announcements.update(at('six','entertainment')),false,'no stale announcement on resume')
assert.equal(announcements.update(at('seven','railway')),true)
announcements.update(at('seven','railway',false));assert(plays.at(-1).signal.aborted,'leaving train and platform cancels')
assert.equal(announcements.update(at('seven','railway')),false)
assert.equal(announcements.update(at('eight','airport')),true)
assert.equal(announcements.update(at("esplanade-arrival","esplanade")),true)
assert.equal(announcements.update(at("esplanade-arrival","esplanade")),false)
assert.equal(announcements.update(at("rasulgarh-arrival","rasulgarh")),true)
announcements.dispose();assert(plays.at(-1).signal.aborted)
assert.equal(announcements.update(at('nine')),false,'disposed')
assert.deepEqual(plays.map(p=>p.id),['coastal','heritage','innovation','railway','airport','esplanade','rasulgarh'])
console.log('PASS: 10 actual station names with 3 female language segments, MP3 decode/duration/audio levels when FFmpeg available, actual stop events, one play per arrival, mute/pause/exit/dispose cancellation')
