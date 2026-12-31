import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {enterGameFullscreen,unlockGameOrientation} from '../src/three-world/nativeFullscreen.js'
const doc={fullscreenElement:null},events=[]
const element={requestFullscreen:async()=>{events.push('fullscreen');doc.fullscreenElement=element}}
const orientation={lock:async a=>{events.push('lock:'+a);assert.equal(doc.fullscreenElement,element)},unlock:()=>events.push('unlock')}
assert.deepEqual(await enterGameFullscreen(element,{doc,orientation,landscape:true}),{fullscreen:true,locked:true})
assert.deepEqual(events,['fullscreen','lock:landscape'])
unlockGameOrientation(orientation);assert.equal(events.at(-1),'unlock')
doc.fullscreenElement=null;events.length=0
assert.deepEqual(await enterGameFullscreen(element,{doc,orientation,landscape:false}),{fullscreen:true,locked:false});assert.deepEqual(events,['fullscreen'])
doc.fullscreenElement=null
const broken={lock:async()=>{throw Error('unsupported')}}
assert.deepEqual(await enterGameFullscreen(element,{doc,orientation:broken,landscape:true}),{fullscreen:true,locked:false})
doc.fullscreenElement=null;const denied={requestFullscreen:async()=>{throw Error('activation required')}}
await assert.rejects(enterGameFullscreen(denied,{doc,orientation,landscape:true}))
assert.deepEqual(await enterGameFullscreen(null,{doc,orientation,landscape:true}),{fullscreen:false,locked:false})
const page=readFileSync(new URL('../src/three-world/PortfolioWorld.jsx',import.meta.url),'utf8')
assert(page.includes("localStorage.getItem('odisha-landscape-lock')==='on'"),'landscape opt-in by default, explicit user setting persisted')
assert(page.includes('aria-label="Landscape lock"'));assert(page.includes('!error&&!ready&&<GameLoadingScreen'));assert(!page.includes('onEnter='));assert(!page.includes('orientationDismissed'))
assert(!page.includes('<OrientationPrompt'),'no separate portrait orientation modal')
assert(page.includes("window.addEventListener('pointerup',onGesture,true)"))
assert(page.includes('unlockGameOrientation();if(document.fullscreenElement===game)'))
console.log('PASS: fullscreen before orientation lock, optional persisted settings toggle, portrait gameplay enabled, native gesture fallback and unlock on exit')
