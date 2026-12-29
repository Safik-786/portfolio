import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry,TEMPLE_MAIN_HEIGHT,TEMPLE_PLATFORM_HEIGHT,TEMPLE_HALL_SCALE_X,TEMPLE_HALL_SCALE_Z} from '../src/three-world/districtGeometry.js'
import {TEMPLE_COMPOUND} from '../src/three-world/districtLayout.js'
import {METRO_STATIONS,metroStreetPoint} from '../src/three-world/metroLayout.js'
const station=id=>METRO_STATIONS.filter(s=>s.id===id)
const root=new THREE.Group(),temple=makeDistrictGeometry(root,station('heritage')),site=temple.districts[0]
let peak=-Infinity;for(const o of temple.districtRoot.children)if(o.isInstancedMesh)peak=Math.max(peak,o.boundingBox.max.y)
const plinth=site.y+TEMPLE_PLATFORM_HEIGHT,actual=peak-plinth
assert(Math.abs(actual-120*.3048)<1e-5);assert.equal(TEMPLE_MAIN_HEIGHT,120*.3048)
const halls=temple.districtFootprints.filter(f=>Math.abs(f.x-site.x)<.01&&Math.abs(f.z-site.z)<17*TEMPLE_HALL_SCALE_Z&&f.h>site.y+6).sort((a,b)=>a.z-b.z)
assert.equal(halls.length,4);assert(halls[0].h>halls[1].h&&halls[1].h>halls[2].h&&halls[2].h>halls[3].h)
for(let i=1;i<halls.length;i++)assert(halls[i-1].z+halls[i-1].d/2>=halls[i].z-halls[i].d/2,'axial buildings touch')
const tc=(x,z)=>temple.coastalObstacles.some(b=>site.x+x>b[0]&&site.x+x<b[1]&&site.z+z>b[2]&&site.z+z<b[3])
const W=TEMPLE_COMPOUND.halfWidth,D=TEMPLE_COMPOUND.halfDepth
for(const [x,z] of [[24,D],[-W,24],[W,-24],[-24,-D],[20,36],[-35,20],[35,-20],[-20,-36]])assert(tc(x,z),'solid compound enclosure '+x+','+z)
for(const [x,z] of [[0,D],[0,-D],[W,0],[-W,0],[0,36],[0,-36],[35,0],[-35,0]])assert(!tc(x,z),'open gateway '+x+','+z)
for(let z=D;z>=-6.9*TEMPLE_HALL_SCALE_Z;z-=.08)assert(!tc(0,z),'clear public approach and darshan aisle '+z)
assert(tc(0,-7.86*TEMPLE_HALL_SCALE_Z),'sanctum barrier collision');assert(tc(3.87*TEMPLE_HALL_SCALE_X,-12.5*TEMPLE_HALL_SCALE_Z),'sanctum side wall collision')
assert(temple.coastalSurfaces.some(s=>s.w>=2*W-1&&s.d>=2*D-1),'continuous compound courtyard')
assert(temple.districtRoot.children.some(o=>o.material?.color?.getHex()===0x191814),'original Jagannath devotional form')
console.log(`Temple: measured highest actual rendered mesh ${actual.toFixed(6)}m from platform; four connected halls, double enclosure, open gateways and protected darshan.`)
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
