import assert from 'node:assert/strict'
import * as THREE from 'three'
import {TEMPLE_PRECINCT_REFERENCE as ref,TEMPLE_MAPPED_LANDMARKS as sites} from '../src/three-world/templePrecinctReference.js'
import {TEMPLE_SITE} from '../src/three-world/templeSiteLayout.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
assert.equal(ref.outerWayId,90630369);assert(ref.eastWestMeters>200&&ref.eastWestMeters<210);assert(ref.northSouthMeters>190&&ref.northSouthMeters<200)
assert.deepEqual(ref.gameOuterMeters,[168,164]);assert.equal(ref.realSpireMeters,65)
assert.equal(sites.anandaBazaar.wayId,719282179);assert.equal(sites.snanBedi.wayId,719282180)
assert(sites.anandaBazaar.x<0&&sites.anandaBazaar.z>0);assert(sites.snanBedi.x<0&&sites.snanBedi.z>sites.anandaBazaar.z)
const root=new THREE.Group(),m=makeDistrictGeometry(root,METRO_STATIONS.filter(s=>s.id==='heritage')),site=m.districts[0]
const blocked=(x,z,r=.25)=>m.coastalObstacles.some(b=>site.x+x>b[0]-r&&site.x+x<b[1]+r&&site.z+z>b[2]-r&&site.z+z<b[3]+r)
const b=sites.snanBedi,a=sites.anandaBazaar
assert(blocked(b.x,b.z));assert(blocked(a.x,a.z+2.1))
for(let x=b.x-7;x<=b.x+7;x+=.25)assert(!blocked(x,b.z-5.2),'continuous ceremonial platform bypass')
for(const d of [-1,1])for(let t=76;t<=85;t+=.25)assert(!blocked(0,t*d),'east and west gate centerline')
for(const d of [-1,1])for(let t=78;t<=88;t+=.25)assert(!blocked(t*d,0),'north and south gate centerline')
assert(m.districtFootprints.some(f=>Math.abs(f.z-site.z-TEMPLE_SITE.halfDepth)<.1&&f.h-site.y>5.5),'taller reference-inspired perimeter masonry')
m.release();console.log('PASS: public OSM reference dimensions, map-anchored exterior landmark collisions, uninterrupted gateway axes and platform bypass')
