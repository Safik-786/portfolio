import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry,TEMPLE_MAIN_HEIGHT,TEMPLE_PLATFORM_HEIGHT,TEMPLE_HALL_SCALE_X,TEMPLE_HALL_SCALE_Z} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
const root=new THREE.Group(),r=makeDistrictGeometry(root,METRO_STATIONS.filter(s=>s.id==='heritage')),site=r.districts[0]
root.updateMatrixWorld(true)
const h=site.y+TEMPLE_PLATFORM_HEIGHT
// Three eye-level centerline rays must traverse the open public halls without
// intersecting any full-width moulding or misplaced wall.
for(const y of [.75,1.25,1.55]){
 const ray=new THREE.Raycaster(new THREE.Vector3(site.x,h+y,site.z+16*TEMPLE_HALL_SCALE_Z),new THREE.Vector3(0,0,-1),0,22*TEMPLE_HALL_SCALE_Z)
 assert.equal(ray.intersectObject(r.districtRoot,true).length,0,'open public aisle at '+y)
}
const steps=r.coastalSurfaces.filter(s=>Math.abs(s.x-site.x)<.01&&Math.abs(s.w-9.5*TEMPLE_HALL_SCALE_X)<.01&&s.d<.51*TEMPLE_HALL_SCALE_Z).sort((a,b)=>a.z-b.z)
assert.equal(steps.length,22)
for(let i=1;i<steps.length;i++)assert(steps[i-1].y>steps[i].y,'descending steps')
assert(Math.abs(steps[0].y-h)<1e-6)
assert(r.coastalSurfaces.some(s=>s.w>=18.4*TEMPLE_HALL_SCALE_X&&s.d>=37.5*TEMPLE_HALL_SCALE_Z&&Math.abs(s.y-h)<.001),'expanded elevated plinth')
assert(Math.abs(TEMPLE_MAIN_HEIGHT/(5*.3048)-24)<1e-10)
const colors=new Set(r.districtRoot.children.map(o=>o.material?.color?.getHex()))
for(const c of [0xdcd7cb,0xbb8068,0x46605a,0xffd224])assert(colors.has(c),'reference crown/flag finish')
const hit=(x,z)=>r.coastalObstacles.some(b=>site.x+x>b[0]&&site.x+x<b[1]&&site.z+z>b[2]&&site.z+z<b[3])
assert(hit(0,-7.86*TEMPLE_HALL_SCALE_Z),'sanctum remains closed')
assert(!hit(0,22*TEMPLE_HALL_SCALE_Z),'approach open')
assert(hit(42,10),'border planter collision')
r.release()
console.log('Temple interior: 22 stair surfaces, larger plinth, clear physical hall geometry, restricted sanctum, planted border and exact 120:5 tower ratio PASS.')
