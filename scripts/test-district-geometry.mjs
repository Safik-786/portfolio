import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS,metroTrackDistance,metroStreetPoint} from '../src/three-world/metroLayout.js'
import {roadReserved} from '../src/three-world/roadLayout.js'
import {heightAt,shore} from '../src/three-world/coastalLandscape.js'
const root=new THREE.Group(),d=makeDistrictGeometry(root,METRO_STATIONS)
assert.equal(d.districts.length,6)
assert.deepEqual(d.districts.map(d=>d.station),['coastal','heritage','mosque','innovation','entertainment','railway'])
assert(d.coastalObstacles.length>180);assert(d.coastalSurfaces.length>45)
let triangles=0,draws=0;const precincts=new Map()
for(const mesh of d.districtRoot.children){assert(mesh.isInstancedMesh);assert(mesh.boundingBox&&!mesh.boundingBox.isEmpty());const faces=mesh.count*(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;triangles+=faces;draws++;const key=mesh.userData.districtId;assert(key);const data=precincts.get(key)??{faces:0,draws:0};data.faces+=faces;data.draws++;precincts.set(key,data)}
assert(triangles<250000,`landmark asset budget: ${triangles}`);for(const [name,p] of precincts){assert(p.faces<85000,`${name} visible triangle budget: ${p.faces}`);assert(p.draws<75,`${name} visible draw calls: ${p.draws}`)}
for(const district of d.districts){const {x,z,w,d:depth,y,entrance,station}=district
 assert(Number.isFinite(y));assert(d.coastalSurfaces.some(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01&&Math.abs(s.w-w)<.01&&Math.abs(s.d-depth)<.01))
 const overlaps=(a,b,p,q)=>p>=a[0]&&p<=a[1]&&q>=a[2]&&q<=a[3]
 assert(!d.coastalObstacles.some(b=>overlaps(b,null,entrance.x,entrance.z)),`${district.id}: entrance must be walkable`)
 for(let u=-w/2;u<=w/2+.001;u+=w/10)for(let v=-depth/2;v<=depth/2+.001;v+=depth/10){assert(y>=heightAt(x+u,z+v)-.10);assert(!roadReserved(x+u,z+v,1),`${district.id}: road reservation`);assert(z+v<shore(x+u)-2);assert(metroTrackDistance(x+u,z+v)>=8,`${district.id}: track clearance`)}
 const e=metroStreetPoint(METRO_STATIONS.find(s=>s.id===station));assert(Math.hypot(e.x-entrance.x,e.z-entrance.z)<175)
 assert(!d.coastalObstacles.some(b=>overlaps(b,null,e.x,e.z)),`${district.id}: metro exit collision`)
}
assert(d.districtFootprints.some(f=>f.h>90),'corporate high-rise')
d.release();assert.equal(root.children.length,0)
console.log(`Districts: all six aligned, entrance/rail/road clearance verified; ${triangles.toLocaleString()} triangles / ${draws} instanced draw calls; ${d.coastalObstacles.length} collision volumes / ${d.coastalSurfaces.length} walking surfaces.`)
