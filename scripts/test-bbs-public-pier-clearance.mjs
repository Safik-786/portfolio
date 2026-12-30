import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {BBI_PUBLIC_LOBBIES} from '../src/three-world/regional/bbiAirportVisit.js'
import {ESPLANADE_WALK} from '../src/three-world/regional/rasulgarhVisit.js'
import {SQUARE_METRO_WALK} from '../src/three-world/regional/rasulgarhMetro.js'
import {bbsMetroPoint} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
const scene=new THREE.Group(),t=createBbsCityTransit(scene)
const axis=bbsMetroPoint(19327.5,2),old={x:axis.x,z:axis.z},shifted={x:axis.x-Math.cos(axis.heading)*3,z:axis.z+Math.sin(axis.heading)*3}
const segmentDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*u,z-a.z-dz*u)}
assert(!t.blocksFoot(old.x,old.z,.25),'former walkway-adjacent pier position physically cleared')
assert(t.blocksFoot(shifted.x,shifted.z,.25),'relocated real pier still has solid footprint')
assert(openFootClearance(shifted.x,shifted.z,0)<-1.65,'new footing clear of road/sidewalk')
const clearance=Math.min(...ESPLANADE_WALK.slice(1).map((b,i)=>segmentDistance(shifted.x,shifted.z,ESPLANADE_WALK[i],b)))
assert(clearance>3.1+1.45+.12,'full-width actual mall approach clear of pier')
const corridors=[
 ...BBI_PUBLIC_LOBBIES.map(l=>({id:l.id,points:l.path,half:5.2})),
 {id:'Esplanade mall',points:ESPLANADE_WALK,half:3.1},{id:'Rasulgarh square metro',points:SQUARE_METRO_WALK,half:3.0}
]
let samples=0
function assertAccess(c,blocked=t.blocksFoot){for(let j=1;j<c.points.length;j++){
 const a=c.points[j-1],b=c.points[j],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),n=Math.ceil(len/.3)
 for(let i=0;i<=n;i++)for(const lateral of [-c.half+.25,0,c.half-.25]){const x=a.x+dx*i/n-dz/len*lateral,z=a.z+dz*i/n+dx/len*lateral;assert(!blocked(x,z,.25),c.id+' clear to true pavement edge');samples++}
}}
for(const c of corridors)assertAccess(c)
// Stream each destination's station kit, then check the same public walk
// against real static supports. Actual moving coaches may cross a public
// road temporarily; the original fresh blocksFoot test remains unchanged.
for(const c of corridors){const p=c.points[0];t.update(0,{x:p.x,z:p.z},{...p,y:.16});assertAccess(c,t.infrastructureBlocked)}
t.update(0,old,{...old,y:.16});scene.updateMatrixWorld(true)
const piers=[];scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.geometry.type==='CylinderGeometry'&&o.parent.name.startsWith('Metro structural tile'))piers.push(o)})
const ray=new THREE.Raycaster(new THREE.Vector3(shifted.x-old.x+3,.26,shifted.z-old.z),new THREE.Vector3(-1,0,0),0,2.5)
assert(ray.intersectObjects(piers,false).some(h=>h.distance<2.5),'actual rendered moved plinth intercepted at its footing height')
ray.set(new THREE.Vector3(2,.26,0),new THREE.Vector3(-1,0,0));ray.far=2.0;assert(!ray.intersectObjects(piers,false).length,'old footing geometry removed from the public corridor')
assert(t.blocksFoot(shifted.x,shifted.z,.25),'rendered new pier remains collidable')
t.release();assert.equal(scene.children.length,0)
console.log('PASS moved Esplanade structural footing, exact visible geometry, physical collision and full BBI/mall/metro/public access',{samples,clearance,old,shifted})
