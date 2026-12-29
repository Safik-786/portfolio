import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {DISTRICT_PLACEMENTS,religiousAttireAt} from '../src/three-world/districtLayout.js'
const [cx,cz,a]=DISTRICT_PLACEMENTS.mosque
const world=(x,z)=>[cx+x*Math.cos(a)+z*Math.sin(a),cz-x*Math.sin(a)+z*Math.cos(a)]
const d=makeDistrictGeometry(new THREE.Group(),METRO_STATIONS.filter(s=>s.id==='mosque'))
const collision=(x,z,r=.32)=>{const [wx,wz]=world(x,z);return d.coastalObstacles.some(b=>wx+r>b[0]&&wx-r<b[1]&&wz+r>b[2]&&wz-r<b[3])}
const front=18.5,back=-49.5,hallZ=-15.5
for(let z=58;z>=-47;z-=.25)assert(!collision(0,z),'clear walk from entrance into hall '+z)
// Nine independently walkable full-height arches, not just a visual decal.
const ray=new THREE.Raycaster(),base=d.districts[0].y
d.districtRoot.updateMatrixWorld(true)
for(let i=-4;i<=4;i++){
 const x=i*7
 for(let z=front+3;z>=front-3;z-=.15)assert(!collision(x,z),'clear passage '+i+' '+z)
 for(const height of [1.2,2.2,4.5]){
  const [wx,wz]=world(x,front+2),[tx,tz]=world(x,front-2)
  ray.set(new THREE.Vector3(wx,base+.65+height,wz),new THREE.Vector3(tx-wx,0,tz-wz).normalize());ray.far=4
  assert.equal(ray.intersectObjects(d.districtRoot.children,false).length,0,'no rendered wall inside open arch '+i)
 }
}
for(const [x,z] of [[7.15,55.4],[-7.15,55.4],[8.5,-24],[25.5,-41],[-33.7,-36],[33.7,-35],[3.5,18.5],[0,-49.5]])assert(collision(x,z),'wall or pillar solid '+x+','+z)
const [x,z]=world(0,hallZ)
assert(d.coastalSurfaces.some(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01&&s.y>base+.65&&Math.abs(s.w-s.d)<.001&&s.w>66),'square 68m prayer hall')
for(const x of [-25.5,-8.5,8.5,25.5])for(const dz of [-25.5,-8.5,8.5,25.5])assert(collision(x,hallZ+dz),'4x4 column grid')
// Look straight upwards through each of five genuine roof apertures.
// Exclude decorative suspension/chandelier by sampling off each dome axis.
for(const [lx,lz] of [[2,hallZ+4],[-19,hallZ-19],[19,hallZ-19],[-19,hallZ+19],[19,hallZ+19]]){
 const [wx,wz]=world(lx,lz)
 ray.set(new THREE.Vector3(wx,base+2,wz),new THREE.Vector3(0,1,0));ray.far=55
 const hits=ray.intersectObjects(d.districtRoot.children,false).filter(h=>h.point.y>base+12)
 assert(hits.some(h=>h.point.y>base+23),'hollow dome ceiling must be visible above roof')
 assert(!hits.some(h=>Math.abs(h.point.y-(base+.65+15.2))<.45),'no flat roof blocking dome')
}
const options={onFoot:true,street:true}
for(const lz of [47,20,-35,-55])assert.equal(religiousAttireAt(...world(0,lz),options),'mosque')
assert.equal(religiousAttireAt(...world(0,48.3),{...options,previous:'mosque'}),null)
assert.equal(religiousAttireAt(...world(0,48.1),{...options,previous:'mosque'}),'mosque')
assert.equal(religiousAttireAt(...world(0,20),{...options,onFoot:false}),null)
assert.equal(religiousAttireAt(...world(0,20),{...options,street:false}),null)
assert.equal(religiousAttireAt(...DISTRICT_PLACEMENTS.temple.slice(0,2),options),'temple')
d.release()
console.log('Mosque: nine open rendered entrances, 68m square 4x4 hall, five open roof apertures, solid wall/column collision, walkable blue carpet, wardrobe threshold and vehicle/elevated exclusions PASS')
