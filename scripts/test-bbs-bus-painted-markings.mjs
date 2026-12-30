import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildBbsDoubleDecker} from '../src/three-world/regional/bbsDoubleDeckerGeometry.js'
import {BBS_BUS_FLOOR,BBS_BUS_UPPER,BBS_BUS_SEATS} from '../src/three-world/regional/bbsCityTransit.js'
const canvases=[]
globalThis.document={createElement(){const calls=[];const ctx=new Proxy({}, {get(o,k){return o[k]??((...args)=>calls.push([k,...args]))},set(o,k,v){o[k]=v;return true}});const c={width:0,height:0,getContext:()=>ctx,calls};canvases.push(c);return c}}
const scene=new THREE.Group(),options={floor:BBS_BUS_FLOOR,upper:BBS_BUS_UPPER,seats:BBS_BUS_SEATS,stairBegin:-6.8,stairEnd:-3.8}
for(const traffic of [false,true]){
 const start=canvases.length,bus=buildBbsDoubleDecker(scene,{...options,traffic})
 const label=bus.root.children.filter(x=>x.name==='Original heritage painted marking')
 assert.equal(label.length,2)
 for(const [i,o] of label.entries()){
  assert(o.material.isMeshStandardMaterial&&o.material.alphaTest===.35&&!o.material.transparent&&o.material.depthWrite)
  assert.equal(Math.abs(o.position.x),1.789)
  const c=o.material.map.image;assert(c.calls.some(x=>x[0]==='clearRect'&&x[3]===1024&&x[4]===128))
  assert(c.calls.every(x=>!(x[0]==='fillRect'&&x[1]===0&&x[2]===0&&x[3]===1024&&x[4]===128)))
  assert(c.calls.some(x=>x[0]==='fillText'&&x[1]==='AMA BUS  •  ODISHA'))
 }
 const screen=bus.root.children.find(o=>o.isMesh&&o.material.isMeshBasicMaterial&&o.material.map?.image===canvases[start+2])
 assert(screen&&screen.material.transparent&&!screen.material.depthWrite)
 assert.equal(canvases.length-start,3)
 assert.equal(bus.root.children.filter(o=>o.name==='Rolling wheel').length,4)
 assert.equal(bus.root.children.filter(o=>o.name==='Sliding glazed passenger entry door').length,2)
 bus.release()
}
assert.equal(scene.children.length,0)
console.log('Two graphic-only painted markings per bus, lit alpha-cutout material, existing display and all wheels/doors retained for full and traffic models PASS')
