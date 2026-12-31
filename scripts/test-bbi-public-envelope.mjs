import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES,bbiCanopyRibSpec} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1 as T1,BBI_AIRPORT_LINK_BUILDING as LINK} from '../src/three-world/regional/bbiAirportRoute.js'
import {bbiGrandRoofHeight} from '../src/three-world/regional/bbiGrandHallRoof.js'
import {pointInRing,ringDistance} from '../src/three-world/regional/binduSagarGeometry.js'
const scene=makeBbiAirportScene(new THREE.Group());scene.root.updateMatrixWorld(true)
const shells=scene.root.children.filter(o=>o.isMesh&&(o.name.endsWith('airport roof')||o.name==='Mapped link building roof'||o.name==='Departure terminal sweeping silver canopy'))
assert.equal(shells.length,5)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=up.clone().negate()
let rayCount=0,edges=0,triangles=0
function testRay(o,x,z,top,thickness,tolerance=.0005){
 ray.set(new THREE.Vector3(x,top+5,z),down);ray.far=10;const a=ray.intersectObject(o)[0]
 ray.set(new THREE.Vector3(x,top-5,z),up);const b=ray.intersectObject(o)[0]
 assert(a&&b,o.name+' missing face '+x+','+z)
 assert(Math.abs(a.point.y-top)<tolerance,o.name+' top height changed')
 assert(Math.abs(a.point.y-b.point.y-thickness)<.001,o.name+' wrong roof thickness '+(a.point.y-b.point.y))
 rayCount++
}
for(const o of shells){
 const g=o.geometry,p=g.attributes.position,idx=g.index?.array??Array.from({length:p.count},(_,i)=>i),counts=new Map()
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1e4)).join(',')
 for(let i=0;i<idx.length;i+=3){const t=[key(idx[i]),key(idx[i+1]),key(idx[i+2])];assert.equal(new Set(t).size,3,o.name+' degenerate triangle');for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],k=[a,b].sort().join('|'),v=counts.get(k)??[0,0];v[0]++;v[1]+=a<b?1:-1;counts.set(k,v)}}
 for(const [k,[count,winding]] of counts){assert.equal(count,2,o.name+' open edge '+k);assert.equal(winding,0,o.name+' inconsistent winding '+k)}
 edges+=counts.size;triangles+=idx.length/3
}
for(const [i,l] of BBI_PUBLIC_LOBBIES.entries()){
 const o=shells.filter(s=>s.name.endsWith('airport roof'))[i],ring=l.ring,top=i===0?23:18
 for(let x=Math.min(...ring.map(q=>q.x))+.71;x<Math.max(...ring.map(q=>q.x));x+=3.1)for(let z=Math.min(...ring.map(q=>q.z))+.87;z<Math.max(...ring.map(q=>q.z));z+=3.3)if(pointInRing(x,z,ring)&&ringDistance(x,z,ring)>.5)testRay(o,x-T1.center.x,z-T1.center.z,i===0?bbiGrandRoofHeight(l.local(x,z).x):top,.28,i===0?.4:.0005)
 const c=shells.filter(s=>s.name==='Departure terminal sweeping silver canopy')[i],spec=bbiCanopyRibSpec(l),span=spec.span,nx=spec.nx,nz=spec.nz,position=c.geometry.attributes.position,count=(nx+1)*(nz+1)
 assert.equal(position.count,count*2)
 // Test exact top grid positions and triangle centroid thickness against original analytic authored top.
 for(let u=0;u<=nx;u++)for(let w=0;w<=nz;w++){const x=spec.minX+u*span/nx,z=-9+w*9/nz,q=l.world(x,z),j=u*(nz+1)+w,expected=spec.height(x,z);assert(Math.abs(position.getX(j)-(q.x-T1.center.x))<.0001);assert(Math.abs(position.getZ(j)-(q.z-T1.center.z))<.0001);assert(Math.abs(position.getY(j)-expected)<.0001)}
 const ix=c.geometry.index.array
 for(let k=0;k<6*nx*nz*2;k+=6){const points=[ix[k],ix[k+1],ix[k+2]];testRay(c,points.reduce((n,j)=>n+position.getX(j)/3,0),points.reduce((n,j)=>n+position.getZ(j)/3,0),points.reduce((n,j)=>n+position.getY(j)/3,0),spec.thickness)}
}
const link=shells.find(s=>s.name==='Mapped link building roof'),r=LINK.footprint.slice(0,-1)
for(let x=Math.min(...r.map(q=>q.x))+.47;x<Math.max(...r.map(q=>q.x));x+=2.3)for(let z=Math.min(...r.map(q=>q.z))+.69;z<Math.max(...r.map(q=>q.z));z+=2.7)if(pointInRing(x,z,r)&&ringDistance(x,z,r)>.4)testRay(link,x-T1.center.x,z-T1.center.z,12,.28)
assert(rayCount>200);console.log({shells:shells.length,rayCount,edges,triangles});scene.release()
console.log('BBI public roof and canopy envelopes: closed, correctly wound, preserved top footprint and thickness PASS')
