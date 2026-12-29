import assert from 'node:assert/strict'
import {intercitySoundState,makeSoundBuffer} from '../src/three-world/worldAudio.js'
for(const kind of ['railClick','railTraction']){
 const data=makeSoundBuffer(kind,24000)
 assert.equal(data.length,48000);assert(data.every(Number.isFinite));const peak=data.reduce((a,b)=>Math.max(a,Math.abs(b)),0);assert(peak>.05&&peak<1.4)
}
const idle=intercitySoundState({type:'blue',speed:0,phase:'arrived'}),blue=intercitySoundState({type:'blue',speed:40,phase:'moving'}),fast=intercitySoundState({type:'vande',speed:65,phase:'moving'})
assert.equal(idle.rail,0);assert.equal(idle.traction,0);assert(blue.rail>0&&fast.rail>0&&fast.railRate>blue.railRate)
assert(intercitySoundState({type:'vande',speed:0,phase:'opening'}).door>0)
console.log('Intercity audio: original rhythmic wheel clatter, traction, door states and differentiated blue/express sound PASS')
