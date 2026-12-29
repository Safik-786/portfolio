import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BYPASS_SLIP_LENGTH,bypassSlipAt,BYPASS_ISLAND_OUTLINE,BYPASS_ISLAND_CENTER,islandClearance,NH_APPROACH_HALF,junctionReserved} from '../src/three-world/highwayJunctionLayout.js'
import {makeHighwayJunction} from '../src/three-world/highwayJunctionGeometry.js'
import {canDrive,roadClearance,roadReserved,CITY_STREETS} from '../src/three-world/roadLayout.js'
import {PURI_HIGHWAY_GATE as G,atPuriHighwayGate} from '../src/three-world/regional/regionalGateway.js'
import {planDrivingRoute} from '../src/three-world/cityDirections.js'
import {makeGuardrailLayout} from '../src/three-world/guardrails.js'
import {roadHeight} from '../src/three-world/coastalDrive.js'
const r=CITY_STREETS.find(s=>s.access==='regional')
assert.equal(r.half,NH_APPROACH_HALF);assert(NH_APPROACH_HALF>=10)
for(const offset of [-6.45,-2.95,2.95,6.45]){
 for(let z=-855;z>=G.z;z-=4)assert(canDrive(G.x+offset,z,Math.PI),'four unobstructed lanes')
 assert(atPuriHighwayGate(G.x+offset,G.z,Math.PI),'entrance usable from each lane')
}
const guards=makeGuardrailLayout()
for(let d=3;d<BYPASS_SLIP_LENGTH-3;d+=1)for(const lateral of [-3.5,0,3.5]){
 const p=bypassSlipAt(d,lateral)
 assert(canDrive(p.x,p.z,p.heading),'slip road car footprint '+d+' '+lateral)
 assert(!guards.contains(p.x,p.z,.8),'guardrail does not obstruct slip road')
}
assert(BYPASS_ISLAND_OUTLINE.length>=24&&junctionReserved(BYPASS_ISLAND_CENTER.x,BYPASS_ISLAND_CENTER.z))
assert(roadReserved(BYPASS_ISLAND_CENTER.x,BYPASS_ISLAND_CENTER.z))
assert(islandClearance(BYPASS_ISLAND_CENTER.x,BYPASS_ISLAND_CENTER.z)<-3)
assert(roadClearance(BYPASS_ISLAND_CENTER.x,BYPASS_ISLAND_CENTER.z)<0)
assert(!canDrive(BYPASS_ISLAND_CENTER.x,BYPASS_ISLAND_CENTER.z,0),'no driving through statue')
const route=planDrivingRoute({x:650,z:-605},G)
assert(route&&route.points.at(-1).x===G.x&&route.points.at(-1).z===G.z)
const root=new THREE.Group(),asphalt=new THREE.MeshStandardMaterial(),pavement=new THREE.MeshStandardMaterial(),ivory=new THREE.MeshStandardMaterial(),yellow=new THREE.MeshStandardMaterial()
const junction=makeHighwayJunction(root,roadHeight,{asphalt,pavement,ivory,yellow})
assert(junction.getObjectByName('Bronze civic heritage statue'))
assert(junction.getObjectByName('Rounded triangular landscaped traffic island'))
assert(junction.getObjectByName('Black and white raised traffic island kerbs'))
const geometry=junction.getObjectByName('Bypass asphalt slip lanes')
root.updateMatrixWorld(true)
for(let d=6;d<BYPASS_SLIP_LENGTH-6;d+=5){const p=bypassSlipAt(d),ray=new THREE.Raycaster(new THREE.Vector3(p.x,20,p.z),new THREE.Vector3(0,-1,0)),hit=ray.intersectObject(geometry)[0];assert(hit&&Math.abs(hit.point.y-roadHeight(p.x,p.z))<.22,'solid graded slip surface '+d)}
console.log('PASS: wide 4-lane NH, independent two-lane bypass, rounded triangle statue collision, no blocking railings, connected car routes and solid terrain-following mesh')
