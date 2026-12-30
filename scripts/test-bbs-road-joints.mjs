import assert from 'node:assert/strict'
import * as THREE from 'three'
import {bbsRoadJointFinishes,bbsRoadMarkingBounds,jointCoveredRadius,jointSurfaceY,roadEndKey,ROAD_JOINT_TOP} from '../src/three-world/regional/bbsRoadFinishing.js'
import {bbsMappedRoadSegments,mappedRoadClearance,mappedFootSurface} from '../src/three-world/regional/bbsRoadCorridors.js'
import {createBbsCityRoadScene} from '../src/three-world/regional/bbsCityRoadScene.js'
const joints=bbsRoadJointFinishes(),segments=bbsMappedRoadSegments(),junctionKeys=new Set(joints.filter(j=>j.junction).map(j=>roadEndKey(j.p)))
assert(joints.length>2000&&junctionKeys.size>500,'citywide mapped connection topology')
let trim=0
for(const s of segments){const b=bbsRoadMarkingBounds(s);if(junctionKeys.has(roadEndKey(s.a))){assert(b.start>0);trim++}if(junctionKeys.has(roadEndKey(s.b))){const len=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z);assert(b.end<len);trim++}}
assert(trim>1000,'junction stop of stripes, not across connected lanes')
const candidates=[]
for(const j of joints){
 let best=null
 for(let i=0;i<48;i++){
  const a=(i+.5)*Math.PI/24,c=jointCoveredRadius(j,a),gap=j.half-c
  if(gap<.8||best&&gap<best.gap)continue
  const d=(c+j.half-.35)/2,x=j.p.x+Math.cos(a)*d,z=j.p.z+Math.sin(a)*d,y=jointSurfaceY(j,x-j.p.x,z-j.p.z,ROAD_JOINT_TOP)
  const support=mappedFootSurface(x,z,.20,y+.01)
  if(!support||Math.abs(support.y-y)>.19)continue
  best={j,a,gap,x,z,y}
 }
 if(best)candidates.push(best)
}
const ground=candidates.filter(c=>!c.j.raised),raised=candidates.filter(c=>c.j.raised)
assert(ground.length>500&&raised.length>15,'real missing corner wedge samples exist')
const scene=new THREE.Group(),roads=createBbsCityRoadScene(scene,{includeHighway:false}),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let tests=0,peak=0,physicalGuard=0,normalChecks=0;const inspected=new WeakSet()
// Distribute samples across the full set, including real turns and merge
// nodes. Each is a road-collision-supported position outside all incident
// old rectangular strips, so a centerline-only test could never find it.
for(const group of [ground,raised]){
 const step=Math.max(1,Math.floor(group.length/(group===raised?24:44)))
 for(let i=0;i<group.length;i+=step){
  const c=group[i],p={x:c.x,z:c.z},origin=p
  roads.update(origin,p);scene.updateMatrixWorld(true)
  const carriageway=[],guards=[];scene.traverseVisible(o=>{if(o.name==='Connected mapped transit carriageway')carriageway.push(o);if(o.name==='Mapped flyover deck supports and parapets')guards.push(o)})
  ray.set(new THREE.Vector3(0,c.y+3,0),down);ray.far=6
  for(const mesh of carriageway)if(mesh.userData.roadJointFinish&&!inspected.has(mesh.geometry)){
   inspected.add(mesh.geometry);const n=mesh.geometry.attributes.normal
   for(let k=0;k<n.count;k++){const len=Math.hypot(n.getX(k),n.getY(k),n.getZ(k));assert(Number.isFinite(len)&&len>.99&&len<1.01,'no degenerate road-triangle normal');normalChecks++}
  }
  const hits=ray.intersectObjects(carriageway)
  assert(hits.some(h=>Math.abs(h.point.y-c.y)<.20),'physical corner surface '+JSON.stringify(c))
  if(c.j.raised){
   peak=Math.max(peak,c.y)
   const r=c.j.half+.4,gx=c.j.p.x+Math.cos(c.a)*r,gz=c.j.p.z+Math.sin(c.a)*r
   if(mappedRoadClearance(gx,gz,c.y)<-.15){
    ray.set(new THREE.Vector3(c.j.p.x-origin.x,c.y+.39,c.j.p.z-origin.z),new THREE.Vector3(Math.cos(c.a),0,Math.sin(c.a)));ray.far=c.j.half+.65
    if(ray.intersectObjects(guards).some(h=>h.distance>c.j.half-.2&&h.distance<c.j.half+.6))physicalGuard++
   }
  }
  tests++
 }
}
assert(normalChecks>1000,'checked merged surface normals');assert(peak>5&&physicalGuard>3,'multiple real raised corners have solid guard closure')
roads.release();assert.equal(scene.children.length,0)
console.log('PASS '+joints.length+' connection nodes, '+junctionKeys.size+' junctions, '+trim+' marking trims, '+tests+' distributed actual corner raycasts, '+physicalGuard+' elevated guard closures')
