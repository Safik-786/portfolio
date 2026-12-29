import assert from 'node:assert/strict'
import * as THREE from 'three'
import {TEMPLE_SITE,TEMPLE_METRO,TEMPLE_DROP_OFF,TEMPLE_FRONT_GATE,TEMPLE_EAST_GATE,TEMPLE_METRO_RAMP,TEMPLE_METRO_DROP_OFF} from '../src/three-world/templeSiteLayout.js'
import {DISTRICT_PLACEMENTS,TEMPLE_COMPOUND,districtReserved,insideTempleCompound} from '../src/three-world/districtLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES,metroStreetPoint,stationPoint} from '../src/three-world/metroLayout.js'
import {makeDistrictGeometry,TEMPLE_MAIN_HEIGHT} from '../src/three-world/districtGeometry.js'
import {planDrivingRoute,ROAD_DESTINATIONS} from '../src/three-world/cityDirections.js'
import {CITY_MAP_METRO_DESTINATIONS} from '../src/three-world/cityMapDestinations.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {readFileSync} from 'node:fs'
assert.deepEqual(DISTRICT_PLACEMENTS.temple,[TEMPLE_SITE.x,TEMPLE_SITE.z,TEMPLE_SITE.yaw])
assert(TEMPLE_SITE.x>0&&TEMPLE_SITE.x<310&&TEMPLE_SITE.z<-230&&TEMPLE_SITE.z>-440)
assert(TEMPLE_COMPOUND.halfWidth*2* TEMPLE_COMPOUND.halfDepth*2>90*108*2.7,'larger precinct')
assert(!insideTempleCompound(580,-113.5),'old site is not still a temple')
for(const x of [-TEMPLE_SITE.width/2,0,TEMPLE_SITE.width/2])for(const z of [-TEMPLE_SITE.depth/2,0,TEMPLE_SITE.depth/2])assert(districtReserved(TEMPLE_SITE.x+x,TEMPLE_SITE.z+z),'all plaza protected from procedural buildings')
const station=METRO_STATIONS.find(s=>s.id==='heritage')
assert.equal(station.x,TEMPLE_METRO.x);assert.equal(station.z,TEMPLE_METRO.z)
assert(METRO_ROUTE_SAMPLES.every(p=>Math.abs(p.x-TEMPLE_SITE.x)>TEMPLE_SITE.halfWidth+9||Math.abs(p.z-TEMPLE_SITE.z)>TEMPLE_SITE.halfDepth+9),'metro track never runs across the sacred precinct')
const a=planDrivingRoute({x:34,z:48},ROAD_DESTINATIONS.find(d=>d.id==='temple'))
assert(a&&a.length>0);assert.deepEqual(a.points.at(-1),TEMPLE_DROP_OFF)
const b=planDrivingRoute({x:34,z:48},CITY_MAP_METRO_DESTINATIONS.find(d=>d.id==='metro:heritage'))
assert(b&&b.length>0);assert.deepEqual(b.points.at(-1),TEMPLE_METRO_DROP_OFF)
const root=new THREE.Group(),model=makeDistrictGeometry(root,[station]),site=model.districts[0]
assert.equal(site.w,TEMPLE_SITE.width);assert.equal(site.d,TEMPLE_SITE.depth)
assert(model.coastalSurfaces.some(s=>s.w>160&&s.d>160),'large solid courtyard floor')
let peak=-Infinity;for(const mesh of model.districtRoot.children)if(mesh.isInstancedMesh)peak=Math.max(peak,mesh.boundingBox.max.y)
assert(Math.abs(peak-site.y-1.8-TEMPLE_MAIN_HEIGHT)<1e-5,'main temple height stays 120 feet')
model.release()
const guards=makeGuardrailLayout()
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return true}})
const walkable=(x,z)=>t.outdoorWalkable(x,z,.25)&&!guards.contains(x,z,.25)
const route=(a,b)=>{const path=findGroundRoute([a.x,a.z],[b.x,b.z],walkable,1);assert(path.length,JSON.stringify({a,b}));let p=[a.x,a.z];for(const q of path){const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.25);for(let i=1;i<=n;i++)assert(walkable(p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n),'unblocked pedestrian connection');p=q}return path}
route(TEMPLE_DROP_OFF,{x:TEMPLE_FRONT_GATE.x,z:TEMPLE_FRONT_GATE.z-4})
route(TEMPLE_METRO_DROP_OFF,TEMPLE_METRO_RAMP)
route(TEMPLE_METRO_RAMP,{x:TEMPLE_EAST_GATE.x-3,z:TEMPLE_EAST_GATE.z})
t.release()
const src=readFileSync(new URL('../src/three-world/PortfolioWorld.jsx',import.meta.url),'utf8')
assert(src.includes('unlockGameOrientation()'),'release orientation lock when leaving full screen or game')
assert(src.includes("orientationQuery.addEventListener?.('change',resizeView)"),'orientation media updates')
console.log('Central enlarged temple, clear road and metro routes, protected footprint, 120ft height and rotation lock release PASS')
