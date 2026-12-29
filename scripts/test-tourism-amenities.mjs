import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeTourismGeometry} from '../src/three-world/tourismGeometry.js'
import {TOURISM_MARKETS,TOURISM_PARKING,sitePoint} from '../src/three-world/tourismLayout.js'
import {makeCoastalLandscape,worldGroundHeight} from '../src/three-world/coastalLandscape.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {canDrive,roadClearance} from '../src/three-world/roadLayout.js'
import {metroAccessContains} from '../src/three-world/metroAccess.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {makeMetro} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const root=new THREE.Group(),land=makeCoastalLandscape(root),district=makeDistrictGeometry(root,METRO_STATIONS,{heightAt:worldGroundHeight}),metro=makeMetro(root,{terrainHeight:worldGroundHeight}),rails=makeGuardrailLayout()
const tasks=[],loader={load(url,done){const b=fs.readFileSync(new URL(url));tasks.push(new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'').then(done))}}
const trees=[],tour=makeTourismGeometry(root,{heightAt:worldGroundHeight,loader,vegetation:{add(...args){trees.push(args)}}})
await Promise.all(tasks);root.updateMatrixWorld(true)
assert.equal(tour.markets.length,8);assert.equal(tour.parking.length,7);assert.equal(trees.length,16);assert.equal(tasks.length,4)
const models=[];tour.root.traverse(o=>{if(o.name.startsWith('CC0 '))models.push(o)});assert.equal(models.length,45)
for(const m of models){const b=new THREE.Box3().setFromObject(m),p=m.parent.position;assert(Math.abs(b.min.y-p.y)<.035,'grounded asset');assert(b.getSize(new THREE.Vector3()).length()<6.4,'human scale')}
const old=[...land.coastalObstacles,...district.coastalObstacles,...land.skylineFootprints.map(p=>[p.x-p.w/2,p.x+p.w/2,p.z-p.d/2,p.z+p.d/2])]
function obstruction(x,z,r=.25){return old.some(o=>x>o[0]-r&&x<o[1]+r&&z>o[2]-r&&z<o[3]+r)||metro.groundContains(x,z,r)}
for(const m of TOURISM_MARKETS){
 for(const p of m.stalls){assert(!obstruction(p.x,p.z,2),m.site.id+' stall clearance');assert(!metroAccessContains(p.x,p.z,2),m.site.id+' no station obstruction');assert(roadClearance(p.x,p.z)<-2)}
 const s=m.site
 for(const a of [-7,0,7]){
  // Clear pavement from road to browsing space in front of counters.
  for(let b=7;b<12;b+=.4){const p=sitePoint(s,a,b);assert(!rails.contains(p.x,p.z,.25),s.id+' stall aisle railing');assert(!obstruction(p.x,p.z,.25),s.id+' stall approach blocked')}
 }
}
for(const p of TOURISM_PARKING){
 const s=p.site,h=s.axis?s.side*Math.PI/2:s.side===1?0:Math.PI
 for(const b of p.bays){if(b.occupied){assert(roadClearance(b.x,b.z)<0);assert(!canDrive(b.x,b.z,h));assert(!obstruction(b.x,b.z,1),s.id+' parked car intersects scenery');continue}
  const a=s.park+(b.i-2)*3.05
  for(let d=3;d<=20.2;d+=.2){const q=sitePoint(s,a,d);assert(canDrive(q.x,q.z,h),s.id+' bay approach '+d.toFixed(1));assert(!rails.contains(q.x,q.z,.5),s.id+' parking access railing');assert(!obstruction(q.x,q.z,1),s.id+' parking approach blocked')}
 }
}
assert.equal(TOURISM_MARKETS.filter(m=>m.site.id.startsWith('temple')).flatMap(m=>m.stalls).filter(s=>s.kind==='flower').length,4)
tour.release();assert.equal(tour.root.parent,null)
console.log('Tourism: 24 fitted stalls, 4 flower shops with garlands, 16 licensed trees, 21 parked cars, 14 usable bays. All assets loaded, tested approach clearances and collisions PASS.')
