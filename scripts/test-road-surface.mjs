import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalLandscape,worldGroundHeight} from '../src/three-world/coastalLandscape.js'
import {DISTRICT_PLACEMENTS,templeSkylineHeight} from '../src/three-world/districtLayout.js'
import {CITY_STREETS, ROAD_LENGTH, ROAD_HALF, SIDEWALK, roadPoint, roadReserved} from '../src/three-world/roadLayout.js'

// Build the actual landscape, skipping only async texture downloads in Node.
const load=THREE.TextureLoader.prototype.load
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()}
const landscape=new THREE.Group()
let sceneData
try{sceneData=makeCoastalLandscape(landscape)}finally{THREE.TextureLoader.prototype.load=load}
landscape.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const positions=[]
// Original skyline-only road boxes crossed the real network at these sites.
for(const side of [-1,1]){
 for(let row=0;row<6;row++){
  const z=-49.5-row*49
  for(const x of [side*650,side*310])positions.push([x,z])
 }
 for(const z of [-32,-230])for(let col=0;col<12;col++)positions.push([side*(231+col*46),z])
}
for(const street of CITY_STREETS){
 for(const t of [.1,.3,.5,.7,.9])positions.push([THREE.MathUtils.lerp(street.x0,street.x1,t),THREE.MathUtils.lerp(street.z0,street.z1,t)])
}
for(let d=0;d<ROAD_LENGTH;d+=105){for(const side of [-1,0,1]){
 const p=roadPoint(d,side*(ROAD_HALF+SIDEWALK-.60));positions.push([p.x,p.z])
}}
let maxAbove=-Infinity,checked=0
for(const [x,z] of positions.filter(([x,z])=>roadReserved(x,z,0))){
 ray.set(new THREE.Vector3(x,7,z),down)
 // The ocean shader discards landward fragments, but CPU raycasts do not.
 const hit=ray.intersectObject(landscape,true).find(h=>h.point.y<7&&!h.object.material?.isShaderMaterial)
 checked++
 assert.ok(hit,`missing landscape at ${x},${z}`)
 const above=hit.point.y-worldGroundHeight(x,z)
 maxAbove=Math.max(maxAbove,above)
 assert.ok(above<.085,`landscape masks roadway at ${x.toFixed(1)},${z.toFixed(1)} by ${above.toFixed(3)}m`)
}
for(const p of sceneData.skylineFootprints)assert.ok(!roadReserved(p.x,p.z,Math.hypot(p.w+5,p.d+5)*.5+.75),'skyline pedestal intrudes into road reservation')
const [tx,tz]=DISTRICT_PLACEMENTS.temple
const nearHeritage=sceneData.skylineFootprints.filter(p=>Math.hypot(p.x-tx,p.z-tz)<=160)
assert(nearHeritage.length>0,'heritage surroundings populated')
for(const p of nearHeritage)assert(p.h<=16,'low-rise heritage skyline instead of towers dominating temple')
assert.equal(templeSkylineHeight(tx+500,tz,90),90,'distant skyline remains tall')
sceneData.release()
console.log(`Road surface: ${checked} center and sidewalk samples; maximum landscape above sampled terrain ${maxAbove.toFixed(4)}m; ${sceneData.skylineFootprints.length} clear building lots`)
