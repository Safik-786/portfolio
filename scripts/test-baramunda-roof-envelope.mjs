import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BARAMUNDA_TERMINAL as T} from '../src/three-world/regional/baramundaRoute.js'
import {BARAMUNDA_PUBLIC_PATH,BARAMUNDA_BAYS,baramundaRoofBandPolygons,buildBaramundaTerminal,terminalWalkable} from '../src/three-world/regional/baramundaTerminal.js'
import {pointInRing,ringDistance} from '../src/three-world/regional/binduSagarGeometry.js'
const parent=new THREE.Group(),site=buildBaramundaTerminal(parent,T.center);site.root.updateMatrixWorld(true)
const roof=site.root.getObjectByName('Terminal roof'),ring=T.building.slice(0,-1).map(p=>({x:p.x-T.center.x,z:p.z-T.center.z})),bounds=new THREE.Box3().setFromObject(roof)
assert.equal(BARAMUNDA_BAYS.length,50)
assert(Math.abs(bounds.max.y-13.8)<1e-5&&Math.abs(bounds.min.y-13.58)<1e-5)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0)
let inside=0,outside=0,bandProbes=0
for(let x=bounds.min.x-2;x<=bounds.max.x+2;x+=3.13)for(let z=bounds.min.z-2;z<=bounds.max.z+2;z+=3.21){
 if(ringDistance(x,z,ring)<.01)continue
 const inRoof=pointInRing(x,z,ring)
 ray.set(new THREE.Vector3(x,2,z),up);const underside=ray.intersectObject(roof).filter(h=>Math.abs(h.point.y-13.58)<1e-5)
 ray.set(new THREE.Vector3(x,20,z),down);const top=ray.intersectObject(roof).filter(h=>Math.abs(h.point.y-13.8)<1e-5)
 assert.equal(underside.length>0,inRoof,'real interior ceiling with original roof footprint')
 assert.equal(top.length>0,inRoof,'original external roof height and extent')
 assert(underside.length<=1&&top.length<=1,'single solid roof face')
 if(inRoof)inside++;else outside++
}
const bands=baramundaRoofBandPolygons(),walls=site.root.children.filter(o=>o.name==='Batched terminal structure'&&[0xe8e6df,0x18354e].includes(o.material.color?.getHex()))
assert.equal(bands.length,ring.length)
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-7
for(let i=0;i<bands.length;i++){
 const j=(i+1)%bands.length
 assert(bands[i].filter(a=>bands[j].some(b=>near(a,b))).length===2,'shared mitered corners')
}
for(let i=0;i<ring.length;i++){
 const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)
 const n=new THREE.Vector3(-dz/l,0,dx/l),normal=n.clone().multiplyScalar(pointInRing((a.x+b.x)/2+n.x,(a.z+b.z)/2+n.z,ring)?1:-1)
 for(const t of [.03,.13,.31,.51,.73,.89,.97])for(const y of [12.74,12.94,13.10,13.24]){
  const x=a.x+dx*t,z=a.z+dz*t
  ray.set(new THREE.Vector3(x-normal.x,y,z-normal.z),normal)
  const hits=ray.intersectObjects(walls)
  assert(hits.some(h=>Math.abs(h.distance-.88)<1e-4),'physical inset outer band closes original perimeter gap')
  ray.set(new THREE.Vector3(x+normal.x,y,z+normal.z),normal.clone().negate())
  assert(ray.intersectObjects(walls).some(h=>Math.abs(h.distance-.88)<1e-4),'physical inner wall closure')
  bandProbes+=2
 }
}
let routeProbes=0
for(let i=1;i<BARAMUNDA_PUBLIC_PATH.length;i++){
 const a=BARAMUNDA_PUBLIC_PATH[i-1],b=BARAMUNDA_PUBLIC_PATH[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.25)
 for(let j=0;j<=n;j++){const t=j/n;assert(terminalWalkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.32));routeProbes++}
}
site.release();assert.equal(parent.children.length,0)
console.log({inside,outside,bandProbes,routeProbes,roofThickness:.22,miterBands:bands.length},'PASS')
