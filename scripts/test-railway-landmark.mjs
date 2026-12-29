import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS,metroStreetPoint} from '../src/three-world/metroLayout.js'
const s=METRO_STATIONS.find(x=>x.id==='railway'),root=new THREE.Group(),r=makeDistrictGeometry(root,[s]),d=r.districts[0];const world=(x,z)=>({x:d.x+Math.cos(d.yaw)*x+Math.sin(d.yaw)*z,z:d.z-Math.sin(d.yaw)*x+Math.cos(d.yaw)*z}),inside=(p,b,t=.26)=>p.x>b[0]-t&&p.x<b[1]+t&&p.z>b[2]-t&&p.z<b[3]+t;const hit=(x,z)=>r.coastalObstacles.some(b=>inside(world(x,z),b));
for(const x of [-6.25,0,6.25])for(let z=40;z>-27;z-=.3)assert(!hit(x,z),`open public station concourse route ${x}/${z}`)
assert(hit(15,-4),'front wall collision');assert(hit(29.5,-18),'side wall collision');assert(!hit(0,-32),'open rear passage to railway platforms');assert(hit(15,-32),'rear wall outside the passages solid');assert(hit(36.25,-16.2),'corner tower collision');
const exit=metroStreetPoint(s);assert(!r.coastalObstacles.some(b=>inside(exit,b)),'station lift exit clear');assert(r.coastalSurfaces.some(f=>f.y>d.y+.2&&f.w>=59&&f.d>=28),'raised public concourse floor');assert.equal(r.districtFootprints.filter(f=>f.h>d.y+25).length,2,'twin corner tower volumes');
const materialColors=new Set(r.districtRoot.children.map(o=>o.material?.color?.getHexString()));assert(materialColors.has('a45642')&&materialColors.has('414c59')&&materialColors.has('f2e6d0'),'brick, slate and clock materials');r.release();assert.equal(root.children.length,0);console.log('Railway: three walkable entrance lanes to station concourse, wall and twin tower collision, clear metro lift, heritage brick/slate/clock geometry.')
