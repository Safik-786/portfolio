import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES,METRO_TRACK_SEPARATION,metroTrackDistance,metroStreetPoint,metroPoint} from '../src/three-world/metroLayout.js'
import {roadReserved} from '../src/three-world/roadLayout.js'
import {heightAt,shore} from '../src/three-world/coastalLandscape.js'
const root=new THREE.Group(),d=makeDistrictGeometry(root,METRO_STATIONS)
assert.equal(d.districts.length,6)
assert.deepEqual(d.districts.map(d=>d.station),['coastal','heritage','mosque','innovation','entertainment','railway'])
assert(d.coastalObstacles.length>180);assert(d.coastalSurfaces.length>45)
let triangles=0,draws=0,staffFaces=0,staffDraws=0,staffGroups=0;const precincts=new Map()
for(const mesh of d.districtRoot.children){if(mesh.isGroup&&mesh.userData.districtId==='central'){assert.equal(d.intercityYards.length,1);if(mesh.userData.counterStaff){staffGroups++;mesh.traverse(o=>{if(o.isMesh){assert(o.isInstancedMesh&&o.userData.counterStaff);staffDraws++;staffFaces+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});continue}assert(mesh.name.includes('four intercity platforms'));continue}assert(mesh.isInstancedMesh);assert(mesh.boundingBox&&!mesh.boundingBox.isEmpty());const faces=mesh.count*(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)/3;triangles+=faces;draws++;const key=mesh.userData.districtId;assert(key);const data=precincts.get(key)??{faces:0,draws:0};data.faces+=faces;data.draws++;precincts.set(key,data)}
assert.equal(staffGroups,1,'one dedicated railway counter staff group');assert(staffDraws===1&&staffFaces>0&&staffFaces<26000,'bounded new staff independent of existing landmark budget');assert(triangles+staffFaces<276000,'combined architecture and staff triangle budget');assert(triangles<250000,`landmark asset budget: ${triangles}`);for(const [name,p] of precincts){assert(p.faces<85000,`${name} visible triangle budget: ${p.faces}`);assert(p.draws<75,`${name} visible draw calls: ${p.draws}`)}
for(const district of d.districts){const {x,z,w,d:depth,y,entrance,station}=district
 assert(Number.isFinite(y));assert(d.coastalSurfaces.some(s=>Math.abs(s.x-x)<.01&&Math.abs(s.z-z)<.01&&Math.abs(s.w-w)<.01&&Math.abs(s.d-depth)<.01))
 const overlaps=(a,b,p,q)=>p>=a[0]&&p<=a[1]&&q>=a[2]&&q<=a[3]
 assert(!d.coastalObstacles.some(b=>overlaps(b,null,entrance.x,entrance.z)),`${district.id}: entrance must be walkable`)
 for(let u=-w/2;u<=w/2+.001;u+=w/10)for(let v=-depth/2;v<=depth/2+.001;v+=depth/10){assert(y>=heightAt(x+u,z+v)-.10);if(roadReserved(x+u,z+v,1)){const px=x+u,pz=z+v;assert(!d.coastalObstacles.some(b=>px>b[0]&&px<b[1]&&pz>b[2]&&pz<b[3]),district.id+': road/plaza edge remains free of physical obstruction')};assert(z+v<shore(x+u)-2);if(metroTrackDistance(x+u,z+v)<8){const px=x+u,pz=z+v,foot=d.districtFootprints.filter(f=>Math.abs(f.x-px)<f.w/2+2&&Math.abs(f.z-pz)<f.d/2+2),top=Math.max(y,...foot.map(f=>f.h));const nearby=METRO_ROUTE_SAMPLES.filter((_,i)=>i%5===0).flatMap(p=>[metroPoint(p.distance),metroPoint(p.distance,METRO_TRACK_SEPARATION)]).filter(p=>Math.hypot(p.x-px,p.z-pz)<10);assert(nearby.every(p=>p.y-top>5),district.id+': actual vertical rolling stock clearance')}}
 const e=metroStreetPoint(METRO_STATIONS.find(s=>s.id===station));assert(Math.hypot(e.x-entrance.x,e.z-entrance.z)<175)
 assert(!d.coastalObstacles.some(b=>overlaps(b,null,e.x,e.z)),`${district.id}: metro exit collision`)
}
assert(d.districtFootprints.some(f=>f.h>90),'corporate high-rise')
d.release();assert.equal(root.children.length,0)
console.log(`Districts: all six aligned, entrance/rail/road clearance verified; ${triangles.toLocaleString()} triangles / ${draws} instanced draw calls; ${d.coastalObstacles.length} collision volumes / ${d.coastalSurfaces.length} walking surfaces.`)
