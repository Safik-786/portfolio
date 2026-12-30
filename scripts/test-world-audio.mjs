import assert from 'node:assert/strict'
import {makeSoundBuffer,rotorSoundState,skiSoundState,metroSoundState,createWorldAudio} from '../src/three-world/worldAudio.js'
import {LIFT_FLOORS,newJourney,beginLift,tickLift,CALL_MARKER,CAB_MARKER,finishLanding} from '../src/three-world/towerJourney.js'
let trips=0
for(const origin of LIFT_FLOORS)for(const dest of LIFT_FLOORS){
 if(origin===dest)continue
 for(const reduced of [false,true]){
  const j=newJourney(origin.id!=='G');Object.assign(j,{floor:origin.id,phase:origin.stable,height:origin.height})
  const arrivals=[];assert(beginLift(j,'call',CALL_MARKER));tickLift(j,2,reduced,id=>arrivals.push(id));assert.equal(j.phase,'board');assert.equal(arrivals.length,0)
  assert(beginLift(j,'choose',CAB_MARKER,dest.id));tickLift(j,60,reduced,id=>arrivals.push(id));assert.equal(j.phase,'exit');assert.deepEqual(arrivals,[dest.id]);tickLift(j,60,reduced,id=>arrivals.push(id));assert.deepEqual(arrivals,[dest.id]);assert(finishLanding(j,{z:35}));trips++
 }
}
const empty=newJourney();const emptyArrivals=[];assert(beginLift(empty,'call',CALL_MARKER));tickLift(empty,60,false,id=>emptyArrivals.push(id));assert.deepEqual(emptyArrivals,['G']);assert.equal(empty.phase,'board')
for(const kind of ['blades','turbine','marine','spray','metroMotor','metroRail','metroDoor']){const data=makeSoundBuffer(kind,12000);assert.equal(data.length,24000);let peak=0,sum=0;for(const x of data){assert(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x*x}assert(peak>.05&&peak<1);assert(sum/data.length>.0001);assert.equal(data[0],data.at(-1))}
const idle=rotorSoundState({rotor:.28,speed:0,verticalSpeed:0}),flight=rotorSoundState({rotor:1,speed:27,verticalSpeed:6});assert(flight.rate>idle.rate&&flight.blade>idle.blade&&flight.wind>idle.wind)
const slow=skiSoundState({speed:0},0),fast=skiSoundState({speed:19},1);assert(fast.rate>slow.rate&&fast.engine>slow.engine&&fast.hiss>slow.hiss)
const metroIdle=metroSoundState({speed:0,phase:'stationStop',doors:0}),metroMoving=metroSoundState({speed:23,acceleration:1,phase:'moving',doors:0})
assert.equal(metroIdle.motor,0);assert.equal(metroIdle.rail,0);assert(metroMoving.motor>0&&metroMoving.rail>0&&metroMoving.motorRate>metroIdle.motorRate)
assert(metroSoundState({phase:'closing',doors:.5}).door>0);assert.equal(metroSoundState({phase:'dwelling',doors:1}).door,0)
// Browser audio graph lifecycle without relying on real speaker access.
let contexts=0,oscillators=0,stopped=0,closed=0,params=[]
class Param{constructor(){this.value=0;params.push(this)}setTargetAtTime(v){assert(Number.isFinite(v));this.value=v}setValueAtTime(v){this.value=v}exponentialRampToValueAtTime(v){assert(v>0);this.value=v}}
class Node{constructor(){for(const k of ['gain','threshold','knee','ratio','frequency','Q','playbackRate'])this[k]=new Param()}connect(){}disconnect(){}start(){}stop(){stopped++}}
class MockAudioContext{constructor(){contexts++;this.state='running';this.currentTime=0;this.destination=new Node()}createGain(){return new Node()}createDynamicsCompressor(){return new Node()}createBiquadFilter(){return new Node()}createBufferSource(){return new Node()}createBuffer(ch,n){const a=new Float32Array(n);return {getChannelData:()=>a}}createOscillator(){oscillators++;return new Node()}resume(){this.state='running';return Promise.resolve()}suspend(){this.state='suspended';return Promise.resolve()}close(){closed++;this.state='closed';return Promise.resolve()}}
globalThis.AudioContext=MockAudioContext
const audio=createWorldAudio();audio.updateSki({speed:1},1);assert.equal(contexts,0);audio.unlock();assert.equal(contexts,1);audio.start('helicopter');audio.updateHelicopter({rotor:1,speed:20,verticalSpeed:5});audio.stop();audio.start('jetski');audio.updateSki({speed:14},1);audio.arrival();assert.equal(oscillators,6);audio.setMuted(true);audio.arrival();assert.equal(oscillators,6);audio.setMuted(false);audio.pause();audio.arrival();assert.equal(oscillators,6);audio.resume();audio.arrival();assert.equal(oscillators,12);audio.updateMetro({speed:5,phase:'moving',stationStops:0});audio.updateMetro({speed:0,phase:'stationStop',stationStops:1});assert.equal(oscillators,15);audio.updateMetro({speed:0,phase:'stationStop',stationStops:1});assert.equal(oscillators,15,'station cue once');audio.setMuted(true);audio.updateMetro({speed:0,phase:'stationStop',stationStops:2});audio.setMuted(false);audio.updateMetro({speed:0,phase:'stationStop',stationStops:2});assert.equal(oscillators,15,'no stale cue on unmute');audio.updateMetro(null);audio.stop();
// Private driver mode retains traction/wheel SFX but never queues platform
// or passenger PA, even at a direction change or terminal arrival.
const originalFetch=globalThis.fetch,requests=[];globalThis.fetch=async url=>{requests.push(String(url));return {ok:false}}
const beforeDriver=oscillators,privateFrame={privateDriver:true,type:'blue',direction:1,station:'PURI',stationStops:0,phase:'boarding',doors:0,speed:5}
audio.updateIntercity(privateFrame);audio.queueRailPlatform('blue');audio.updateIntercity({...privateFrame,stationStops:1,phase:'arrived',station:'BBS'});audio.updateIntercity({...privateFrame,direction:-1,stationStops:1,station:'BBS'});await new Promise(r=>setTimeout(r,0));assert(!requests.some(u=>u.includes('/announcements/')),'no platform PA in private driver');assert.equal(oscillators,beforeDriver,'no passenger arrival chime in private driver')
assert(audio.playPrivateRailHorn(),'manual private train horn plays');assert.equal(oscillators,beforeDriver+3);audio.setMuted(true);assert.equal(audio.playPrivateRailHorn(),false);audio.setMuted(false);audio.updateIntercity(null);assert.equal(audio.playPrivateRailHorn(),false);audio.updateIntercity({...privateFrame,privateDriver:false,direction:1,station:'PURI'});await new Promise(r=>setTimeout(r,0));assert(requests.some(u=>u.includes('/announcements/')),'normal passenger announcements preserved');audio.updateIntercity(null);globalThis.fetch=originalFetch
audio.dispose();assert.equal(closed,1);assert(stopped>=12);delete globalThis.AudioContext
assert.equal(JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../vercel.json',import.meta.url),'utf8')).trailingSlash,false)
console.log(`PASS: ${trips} lift trips + empty pickup, single arrival, seven seamless sound-bank types with metro traction, rails and doors, vehicle sound dynamics, mute/pause/dispose, trailing slash config`)
