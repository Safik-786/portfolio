import assert from 'node:assert/strict'
import * as THREE from 'three'
import {FUEL_STOP,makeFuelStationGeometry} from '../src/three-world/fuelStationGeometry.js'
const root=new THREE.Group(),f=makeFuelStationGeometry(root,{heightAt:(x,z)=>.5+.001*x-.001*z})
assert.equal(f.coastalObstacles.length,8)
const inside=(x,z,b,r=0)=>x>=b[0]-r&&x<=b[1]+r&&z>=b[2]-r&&z<=b[3]+r
for(const pump of FUEL_STOP.pumps)assert(f.coastalObstacles.some(b=>inside(pump.x,pump.z,b)))
for(const column of FUEL_STOP.columns)assert(f.coastalObstacles.some(b=>inside(column.x,column.z,b)))
for(const x of [31.4,40,47.5,54,63])for(let z=-258.0;z<=-234;z+=.2)assert(!f.coastalObstacles.some(b=>inside(x,z,b,1.05)),`vehicle lane ${x},${z} obstructed`)
for(const x of [31.4,40,47.5,54,63])assert(x>FUEL_STOP.apron.minX+2&&x<FUEL_STOP.apron.maxX-2)
assert(!f.coastalSurfaces.some(s=>s.z>=FUEL_STOP.apron.minZ&&s.z<=FUEL_STOP.apron.maxZ),'no duplicate apron mesh')
f.root.traverse(o=>{if(o.isMesh){assert(o.geometry.attributes.position.count>0);assert(o.position.toArray().every(Number.isFinite))}})
f.release();assert.equal(root.children.length,0);console.log('Fuel station: two twin dispensers, four canopy support volumes, store and identifier; five clear drive-through paths, collision footprints verified.')
