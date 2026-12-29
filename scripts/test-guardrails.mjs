import assert from 'node:assert/strict'
import * as THREE from 'three'
import {TEMPLE_DROP_OFF,TEMPLE_FRONT_GATE} from '../src/three-world/templeSiteLayout.js'
import {metroAccessContains} from '../src/three-world/metroAccess.js'
import {LANDMARK_RAIL_OPENINGS,landmarkRailOpening} from '../src/three-world/landmarkRoads.js'
import {tourismRailOpening} from '../src/three-world/tourismLayout.js'
import {makeGuardrailLayout,makeGuardrails} from '../src/three-world/guardrails.js'
import {CITY_STREETS,ROAD_HALF,SIDEWALK,BEACH_ROAD_Z,CROSS_X,roadPoint,roadClearance,ROAD_LENGTH,STREET_HALF} from '../src/three-world/roadLayout.js'

const layout=makeGuardrailLayout(),{segments,contains}=layout
assert.ok(segments.length>5000&&segments.length<11000)
let min=Infinity,max=-Infinity
for(const s of segments){
 const x=(s.a.x+s.b.x)/2,z=(s.a.z+s.b.z)/2,d=roadClearance(x,z)
 min=Math.min(min,d);max=Math.max(max,d)
 assert.ok(d<-.035&&d>-.16,'rail center outside sidewalk')
 assert.ok(contains(x,z,0),'rail spatial index')
 assert.ok(!contains(x-s.n.x*.65,z-s.n.z*.65,.25),'clear sidewalk within barrier')
}
for(const x of [-240,-180,-100,-80,100,140,220,400])for(const side of [-1,1]){
 const z=BEACH_ROAD_Z+side*(ROAD_HALF+SIDEWALK)
 assert.ok(contains(x,z,.25),`both sides of perimeter ${x}, ${side}`)
 assert.ok(!contains(x,z-side*1,.25),'sidewalk remains freely walkable')
}
for(const d of [ROAD_LENGTH*.2,ROAD_LENGTH*.4,ROAD_LENGTH*.6,ROAD_LENGTH*.8])for(const side of [-1,1]){
 const p=roadPoint(d,side*(ROAD_HALF+SIDEWALK))
 assert.ok(contains(p.x,p.z,.25),'perimeter corner/straight')
}
for(const r of CITY_STREETS){
 if(r.access==='temple'){assert(!contains(TEMPLE_DROP_OFF.x,TEMPLE_FRONT_GATE.z+2.8,.25),'temple drop-off pedestrian exit is open');continue}
 const dx=r.x1-r.x0,dz=r.z1-r.z0,l=Math.hypot(dx,dz)
 let found=0,total=0
 for(let k=1;k<40;k++)for(const s of [-1,1]){
  const x=r.x0+dx*k/40+s*dz/l*(STREET_HALF+SIDEWALK),z=r.z0+dz*k/40-s*dx/l*(STREET_HALF+SIDEWALK)
  if(Math.abs(roadClearance(x,z))>.01||metroAccessContains(x,z,1.7)||landmarkRailOpening(x,z,2)||tourismRailOpening(x,z,2.5))continue
  total++;if(contains(x,z,.25))found++
 }
 assert.ok(found>=total*.67,`street rail coverage ${found}/${total}`)
}
// 2.2m clear pedestrian crossing; no fence through the parking lot.
for(let x=CROSS_X-1.1;x<=CROSS_X+1.1;x+=.2)for(let z=BEACH_ROAD_Z-12;z<=BEACH_ROAD_Z+12;z+=.2)assert.ok(!contains(x,z,.25),'zebra crossing blocked')
for(let x=20;x<48;x+=.5)for(let z=42;z<60;z+=.5)assert.ok(!contains(x,z,.25),'parking access blocked')
// Each public opening is fully clear across the entire frontage,
// including collision end caps, not just the path centre.
for(const p of LANDMARK_RAIL_OPENINGS){
 for(let dx=-p.radius;dx<=p.radius;dx+=.5)for(let dz=-p.radius;dz<=p.radius;dz+=.5){
  if(Math.hypot(dx,dz)>p.radius)continue
  assert(!contains(p.x+dx,p.z+dz,.25),p.id+' landmark frontage blocked')
 }
}
const root=new THREE.Group(),rails=makeGuardrails(root,(x,z)=>Math.sin(x*.01)*.1+Math.cos(z*.01)*.1)
const meshes=rails.group.children.filter(m=>!m.isInstancedMesh),vertices=meshes.reduce((s,m)=>s+m.geometry.attributes.position.count,0),tris=meshes.reduce((s,m)=>s+m.geometry.index.count/3,0)
assert.ok(meshes.length>10&&meshes.length<200,'bounded frustum-cullable tiles')
assert.ok(vertices<200000&&tris<210000,'bounded geometry budget')
assert.ok(rails.group.children.filter(m=>m.isInstancedMesh).length===2,'batched posts/reflectors')
console.log(`${segments.length} guardrail spans, ${meshes.length} tiles, ${vertices} beam vertices/${tris} triangles; rail center clearance ${min.toFixed(3)}–${max.toFixed(3)} m; crossing/parking clear, both sides, city streets, indexed collisions PASS`)
