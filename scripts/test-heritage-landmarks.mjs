import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry,TEMPLE_MAIN_HEIGHT,TEMPLE_PLATFORM_HEIGHT} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS,metroStreetPoint} from '../src/three-world/metroLayout.js'
const station=id=>METRO_STATIONS.filter(s=>s.id===id)
const root=new THREE.Group(),temple=makeDistrictGeometry(root,station('heritage')),site=temple.districts[0]
let peak=-Infinity;for(const o of temple.districtRoot.children)if(o.isInstancedMesh)peak=Math.max(peak,o.boundingBox.max.y)
const plinth=site.y+TEMPLE_PLATFORM_HEIGHT,actual=peak-plinth
assert(Math.abs(actual-56*.3048)<1e-5);assert.equal(TEMPLE_MAIN_HEIGHT,56*.3048)
const halls=temple.districtFootprints.filter(f=>f.h>site.y+5).sort((a,b)=>a.z-b.z)
assert.equal(halls.length,3);assert(halls[0].h>halls[1].h&&halls[1].h>halls[2].h)
for(let i=1;i<halls.length;i++)assert(halls[i-1].z+halls[i-1].d/2>=halls[i].z-halls[i].d/2,'axial buildings touch')
console.log(`Temple: measured highest actual rendered mesh ${actual.toFixed(6)}m from platform; three connected axial structures.`)
temple.release();const mosque=makeDistrictGeometry(root,station('mosque')),m=mosque.districts[0]
const tall=mosque.districtFootprints.filter(f=>f.h>m.y+40);assert.equal(tall.length,4,'four minarets')
assert(mosque.coastalSurfaces.some(s=>s.w>=90&&s.d>=90&&s.y>m.y),'walkable raised marble court')
assert(!mosque.districtRoot.children.some(o=>o.material?.color?.getHex()===0x5897a8),'no dominant rectangular pool')
const e=metroStreetPoint(station('mosque')[0]);assert(!mosque.coastalObstacles.some(b=>e.x>b[0]&&e.x<b[1]&&e.z>b[2]&&e.z<b[3]))
mosque.release();assert.equal(root.children.length,0);console.log('Mosque: four tall minarets, marble court, no pool, clear metro exit.')
const innovation=makeDistrictGeometry(root,station('innovation')),city=innovation.districts[0],twins=innovation.districtFootprints.filter(f=>Math.abs(f.h-city.y-90)<.001)
assert.equal(twins.length,2);assert.equal(twins[0].w,twins[1].w);assert.equal(twins[0].d,twins[1].d)
const collide=(x,z)=>innovation.coastalObstacles.some(b=>x>b[0]&&x<b[1]&&z>b[2]&&z<b[3])
assert(!collide(city.x,city.z+70.8),'front gate clear');assert(!collide(city.x,city.z-70.8),'rear gate clear')
assert(collide(city.x+60,city.z+70.8)&&collide(city.x+70.8,city.z),'perimeter solid')
assert(collide(city.x-18.5,city.z+53.5)&&collide(city.x+18.5,city.z+66),'arch pedestals solid')
innovation.release();assert.equal(root.children.length,0);console.log('Innovation City: twin 90m towers, solid boundary and arch bases, clear front/rear access.')
