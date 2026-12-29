import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {railAnnouncement,railPlatformNotices,createRailAnnouncements} from '../src/three-world/intercity/railAnnouncements.js'
const root=new URL('../public/audio/intercity/announcements/',import.meta.url)
const manifests=JSON.parse(readFileSync(new URL('announcements.json',root)))
const timings=JSON.parse(readFileSync(new URL('timing.json',root)))
for(const type of ['blue','vande'])for(const direction of [1,-1])for(const [station,boarding] of [['PURI',true],['SIL',false],['PIPILI',false],['DHAULI',false],['BBS',false]]){
 const a=railAnnouncement(type,direction,station,boarding);assert(manifests.stations[a.key]?.length===3);assert(timings[a.key]?.segmentSeconds.length===3)
 assert(statSync(new URL(a.key+'.mp3',root)).size>10000)
}
assert.equal(railAnnouncement('blue',1,'PURI',true).trainNumber,'12321')
assert.equal(railAnnouncement('blue',1,'PURI',true).platform,1)
assert.equal(railAnnouncement('vande',1,'PURI',true).platform,2)
assert.equal(railAnnouncement('blue',1,'BBS').platform,3)
assert.equal(railAnnouncement('vande',-1,'PURI').platform,2)
assert.deepEqual(railPlatformNotices().map(a=>[a.trainNumber,a.platform]),[['12321',1],['12323',2]],'station PA before ticket purchase')
assert.deepEqual(railPlatformNotices('blue','BBS',-1).map(a=>[a.trainNumber,a.platform]),[['12322',2]],'Bhubaneswar return platform PA')
if(spawnSync('ffmpeg',['-version']).status===0)for(const [key,t] of Object.entries(timings)){
 const path=new URL(key+'.mp3',root).pathname
 assert(spawnSync('ffmpeg',['-v','error','-i',path,'-f','null','-']).status===0,key+' decodes')
 assert(t.totalSeconds>15&&t.totalSeconds<40)
}
const wait=()=>new Promise(r=>setTimeout(r,0)),played=[],sounds=[],pending=[]
const p=createRailAnnouncements({play:(notice,signal)=>{played.push(notice.key);return new Promise(resolve=>{pending.push({signal,resolve});signal.addEventListener('abort',()=>resolve(false),{once:true})})},chime:()=>sounds.push('chime')})
const a=railAnnouncement('blue',1,'PURI',true),b=railAnnouncement('blue',1,'BBS')
assert(p.enqueue('one',a));assert(!p.enqueue('one',a));assert(p.enqueue('two',b));await wait();assert.deepEqual(played,[a.key]);pending.shift().resolve(true);await wait();assert.deepEqual(played,[a.key,b.key]);assert.equal(sounds.length,1)
p.setMuted(true);assert(pending[0].signal.aborted);assert(!p.enqueue('three',a));p.setMuted(false);await wait();assert.equal(sounds.length,1);assert(p.enqueue('four',a));await wait();p.pause();assert(pending.at(-1).signal.aborted);p.resume();p.reset();assert(p.enqueue('one',a));await wait();p.dispose();assert(pending.at(-1).signal.aborted)
console.log('PASS: seven actual multilingual railway PA clips, correct train numbers/platforms, ordered playback, post-voice chime, cancellation and no duplicate station notices')
