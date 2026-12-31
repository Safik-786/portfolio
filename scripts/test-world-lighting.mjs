import assert from 'node:assert/strict'
import * as THREE from 'three'
import {heightAt,worldGroundHeight} from '../src/three-world/coastalLandscape.js'
import {compactPointLights,renderWorld,queueVisiblePrograms} from '../src/three-world/worldLighting.js'

function reference(x,z){
 const near=x>=-700&&x<=700&&z>=-817&&z<=183
 const [w,h,left,top,dx,dz]=near?[260,250,-700,-817,1400/260,4]:[132,76,-1320,-1345,20,1510/76]
 const gx=THREE.MathUtils.clamp((x-left)/dx,0,w),gz=THREE.MathUtils.clamp((z-top)/dz,0,h)
 const ix=Math.min(w-1,Math.floor(gx)),iz=Math.min(h-1,Math.floor(gz))
 const fx=gx-ix,fz=gz-iz,x0=left+ix*dx,z0=top+iz*dz
 const sample=near?heightAt:(x,z)=>heightAt(x,z)-THREE.MathUtils.lerp(.75,.04,THREE.MathUtils.smoothstep(Math.max(Math.abs(x)-700,-817-z),0,40))
 const a=sample(x0,z0),b=sample(x0,z0+dz),c=sample(x0+dx,z0+dz),d=sample(x0+dx,z0)
 return fx+fz<=1?a+(d-a)*fx+(b-a)*fz:c+(b-c)*(1-fx)+(d-c)*(1-fz)
}
for(let i=0;i<50000;i++){
 const x=-1320+(i*1193.5)%2640,z=-1345+(i*131.25)%1510
 assert.equal(worldGroundHeight(x,z),reference(x,z))
 assert.equal(worldGroundHeight(x,z),reference(x,z))
}
const original=THREE.ShaderChunk.lights_fragment_begin
const compact=compactPointLights(original)
assert.match(compact,/NUM_POINT_LIGHT_SHADOWS == 0/)
assert.match(compact,/lightIndex/)
assert.equal(compactPointLights('future version'),'future version')
assert.throws(()=>renderWorld({render(){assert.equal(THREE.ShaderChunk.lights_fragment_begin,compact);throw Error('interrupted')}},null,null),/interrupted/)
assert.equal(THREE.ShaderChunk.lights_fragment_begin,original)
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),mesh=new THREE.Mesh(new THREE.BoxGeometry()),other=mesh.clone()
mesh.position.z=-5
other.position.z=5
scene.add(mesh,other)
scene.updateMatrixWorld()
const renderer={extensions:{has:()=>true},compile(batch,c,target){
 assert.equal(target,scene)
 assert.equal(c,camera)
 assert.deepEqual(batch.children,[mesh])
}}
queueVisiblePrograms(renderer,scene,camera)
assert.equal(mesh.parent,scene)
console.log('PASS: 100,000 exact terrain checks, shader restoration, visible shader queue')
