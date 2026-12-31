import assert from 'node:assert/strict'
import {prepareTeleportViews} from '../src/three-world/startupVisibility.js'
const events=[];let t=0,active=true
const run=opts=>prepareTeleportViews({active:()=>active,nextFrame:async()=>{t+=16;events.push('frame')},now:()=>t,move:()=>{events.push('move');return true},draw:o=>events.push('draw:'+o),finish:()=>events.push('finish'),progress:(n,s)=>events.push('progress:'+n),...opts})
assert(await run({}))
assert.deepEqual(events.slice(0,4),['progress:5','frame','frame','move'])
assert.deepEqual(events.filter(x=>x.startsWith('draw:')),[0,-Math.PI/2,Math.PI/2,Math.PI].map(o=>'draw:'+o))
assert(events.indexOf('finish')>events.indexOf('draw:'+Math.PI))
assert.deepEqual(events.slice(-3),['finish','progress:100','frame'])
events.length=0;t=0;assert.equal(await run({move:()=>false}),false);assert(!events.some(x=>x.startsWith('draw:')||x==='finish'))
events.length=0;t=0;active=true;assert.equal(await run({nextFrame:async()=>{active=false}}),false);assert(!events.includes('move'))
events.length=0;t=0;active=true;assert(await run({draw:o=>{events.push('draw:'+o);t+=5000}}));assert.equal(events.filter(e=>e.startsWith('draw:')).length,1);assert(events.includes('finish'))
events.length=0;t=0;active=true;await assert.rejects(run({draw:()=>{throw Error('GPU failure')}}),/GPU failure/);assert(!events.includes('finish'))
console.log('PASS real teleport transition ordering, cover before location change, four bounded destination views, final view before input, failed/cancelled prep')
