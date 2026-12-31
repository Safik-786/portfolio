import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {REGIONAL_AIRFIELDS} from '../src/three-world/regional/regionalFlight.js'
const scene=new THREE.Group(),ride=createRegionalFlightRide(scene,{scenery:true,autopilot:false})
const a=REGIONAL_AIRFIELDS.PURI.home,b=REGIONAL_AIRFIELDS.BBS.home,vals=[]
const terminal=ride.root.getObjectByName('Bhubaneswar Airport public visitor district');assert(terminal,'terminal is prepared before flying')
const was=terminal.visible,camera=new THREE.PerspectiveCamera(75,1.5,.1,2850);let draws=0
assert(ride.warmArrivalScenery(camera,()=>{draws++;assert(terminal.visible)}));assert.equal(draws,1);assert.equal(terminal.visible,was,'warmup must restore actual scene visibility')
for(let i=0;i<=100;i++){
 const f=i/100
 Object.assign(ride.flight,{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:i===0?12:160,speed:60,landed:false,stage:'cruise'})
 const t=performance.now();ride.update(0);vals.push(performance.now()-t)
 const s=ride.sceneryStatus();assert.equal(s.highwayTiles,0,'no heavyweight ground road streaming in flight');assert.equal(s.railTiles,0,'no heavyweight ground rail streaming in flight');assert.equal(s.terrainTiles,49,'stable opaque terrain coverage through altitude changes');assert.equal(ride.root.getObjectByName('Bhubaneswar Airport public visitor district'),terminal,'no mid-flight terminal construction')
}
vals.sort((a,b)=>a-b)
console.log('PASS flight scenery preparation, bounded streaming, fixed airborne terrain budget; sampled Node CPU p95',vals[Math.floor(vals.length*.95)].toFixed(1),'ms, max',vals.at(-1).toFixed(1),'ms (not device FPS)')
ride.release();assert.equal(scene.children.length,0)
