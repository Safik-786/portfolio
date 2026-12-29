import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {DISTRICT_PLACEMENTS,religiousAttireAt} from '../src/three-world/districtLayout.js'
const [cx,cz,a]=DISTRICT_PLACEMENTS.mosque
const world=(x,z)=>[cx+x*Math.cos(a)+z*Math.sin(a),cz-x*Math.sin(a)+z*Math.cos(a)]
const d=makeDistrictGeometry(new THREE.Group(),METRO_STATIONS.filter(s=>s.id==='mosque'))
const collision=(x,z,r=.32)=>{const [wx,wz]=world(x,z);return d.coastalObstacles.some(b=>wx+r>b[0]&&wx-r<b[1]&&wz+r>b[2]&&wz-r<b[3])}
for(let z=58;z>=-47;z-=.25)assert(!collision(0,z),'clear walk from entrance into hall '+z)
for(const [x,z] of [[7.15,55.4],[-7.15,55.4],[12,-28.5],[24,-42.5],[-33.7,-36],[33.7,-35],[10,-21.5],[0,-49.5]])assert(collision(x,z), 'wall or pillar solid '+x+','+z)
const [x,z]=world(0,-35.5)
assert(d.coastalSurfaces.some(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01&&s.y>d.districts[0].y+.65))
const options={onFoot:true,street:true}
for(const lz of [47,20,-35,-55])assert.equal(religiousAttireAt(...world(0,lz),options),'mosque')
assert.equal(religiousAttireAt(...world(0,48.3),{...options,previous:'mosque'}),null)
assert.equal(religiousAttireAt(...world(0,48.1),{...options,previous:'mosque'}),'mosque')
assert.equal(religiousAttireAt(...world(0,20),{...options,onFoot:false}),null)
assert.equal(religiousAttireAt(...world(0,20),{...options,street:false}),null)
assert.equal(religiousAttireAt(...DISTRICT_PLACEMENTS.temple.slice(0,2),options),'temple')
d.release()
console.log('Mosque: open main entrance and prayer aisle, solid wall/column collision, walkable blue carpet, wardrobe threshold and vehicle/elevated exclusions PASS')
