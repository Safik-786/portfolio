import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {createRegionalFlightRide} from '../src/three-world/regional/regionalFlightRide.js'
import {acquireAirportAerialGround,airportGroundUV} from '../src/three-world/airportAerialGround.js'
import {makeAirportCampus} from '../src/three-world/airportCampusGeometry.js'
import {AIRPORT_Y,RUNWAY,AIRPORT_CAMPUS} from '../src/three-world/airportLayout.js'
const a=acquireAirportAerialGround(),b=acquireAirportAerialGround()
assert.equal(a.farmland,b.farmland)
assert(a.farmland.generateMipmaps&&a.farmland.wrapS===THREE.RepeatWrapping)
assert(a.turf!==a.farmland)
const colorCount=t=>new Set(Array.from({length:t.image.data.length/4},(_,i)=>t.image.data.slice(i*4,i*4+3).join(','))).size
assert(colorCount(a.farmland)>180,'rich land-cover variation')
assert(colorCount(a.turf)>12,'restrained turf color variation')
const o=new THREE.Group(),campus=makeAirportCampus(o)
campus.update({x:-2050,z:-2800,y:161},1500)
const pos=campus.skirt.geometry.attributes.position,uv=campus.skirt.geometry.attributes.uv
assert.equal(pos.count,uv.count)
for(let i=0;i<pos.count;i++){const [u,v]=airportGroundUV(pos.getX(i),pos.getZ(i));assert(Math.abs(uv.getX(i)-u)<1e-6&&Math.abs(uv.getY(i)-v)<1e-6)}
assert.equal(campus.ground.material.map,a.turf)
assert.equal(campus.skirt.material.map,a.farmland)
assert(campus.stats.staticDraws<=10)
const geometry=campus.skirt.geometry
assert(!campus.update({x:-2050,z:-2800,y:161},1500))
assert.equal(campus.skirt.geometry,geometry)
const ray=new THREE.Raycaster(new THREE.Vector3(RUNWAY.x,10,-1800),new THREE.Vector3(0,-1,0))
campus.update({x:RUNWAY.x,z:-1800,y:161},1500);o.updateMatrixWorld(true)
assert(ray.intersectObject(campus.ground).some(h=>Math.abs(h.point.y-AIRPORT_Y)<.03))
let disposed=0;a.farmland.addEventListener('dispose',()=>disposed++)
campus.release();a.release();assert.equal(disposed,0);b.release();assert.equal(disposed,1)
// A regional journey owns additional leases; leaving it must not invalidate
// the GPU textures retained by the local game airport.
const localLease=acquireAirportAerialGround();let localDisposals=0
localLease.turf.addEventListener('dispose',()=>localDisposals++)
const ride=createRegionalFlightRide(new THREE.Group(),{scenery:false,autopilot:false})
ride.release();assert.equal(localDisposals,0,'regional exit must not dispose local airport texture')
localLease.release();assert.equal(localDisposals,1)
// Browser-path fixture: the baked images replace a tiny placeholder via
// asynchronous loader rather than generating a 1M-pixel image synchronously.
globalThis.window={}
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){}})})}
const calls=[],old=THREE.ImageLoader.prototype.load
THREE.ImageLoader.prototype.load=function(url,done){calls.push({url,done});return this}
const c=acquireAirportAerialGround()
assert.equal(c.farmland.image.width,2);assert.equal(c.turf.image.width,2)
assert.deepEqual(calls.map(x=>x.url),['/assets/airport-aerial/farmland.webp','/assets/airport-aerial/turf.webp'])
for(let i=0;i<calls.length;i++)calls[i].done({width:i?256:1024,height:i?256:1024})
assert.equal(c.farmland.image.width,1024)
c.release();THREE.ImageLoader.prototype.load=old
const bytes=['farmland','turf'].reduce((n,k)=>n+fs.statSync(new URL('../public/assets/airport-aerial/'+k+'.webp',import.meta.url)).size,0)
assert(bytes<220000)
console.log('PASS exact airport terrain textures, shared lease/disposal, world UVs, unchanged solid runway ground, unchanged draw and stream budget, baked browser load ('+bytes+' bytes)')
