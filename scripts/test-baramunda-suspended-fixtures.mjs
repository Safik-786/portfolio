import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BARAMUNDA_TERMINAL as T} from '../src/three-world/regional/baramundaRoute.js'
import {BARAMUNDA_ENTRANCE as D,BARAMUNDA_FOYER as F,BARAMUNDA_PUBLIC_PATH,BARAMUNDA_BAYS,baramundaLobbyFixtures,buildBaramundaTerminal,terminalWalkable} from '../src/three-world/regional/baramundaTerminal.js'
import {pointInRing,ringDistance} from '../src/three-world/regional/binduSagarGeometry.js'
const fixtures=baramundaLobbyFixtures(),ring=T.building.slice(0,-1),ix=(F.x-D.x)/7,iz=(F.z-D.z)/7
assert.equal(fixtures.length,7);assert.equal(BARAMUNDA_BAYS.length,50)
assert(fixtures.slice(0,6).every(f=>f.length===6.7));assert(fixtures[6].length>5.9&&fixtures[6].length<6.1)
const parent=new THREE.Group(),site=buildBaramundaTerminal(parent,T.center);site.root.updateMatrixWorld(true)
const roof=site.root.getObjectByName('Terminal roof'),mesh=c=>site.root.children.filter(o=>o.name==='Batched terminal structure'&&o.material.color?.getHex()===c)
const steel=mesh(0xa0afb5),grey=mesh(0x9fa4a6),light=mesh(0xffefd5)
assert.equal(steel.length,1);assert.equal(grey.length,1);assert.equal(light.length,1)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0)
const hits=(p,y,d,objects)=>{ray.set(new THREE.Vector3(p.x-T.center.x,y,p.z-T.center.z),d);return ray.intersectObjects(objects).map(h=>h.point.y)}
const has=(p,y,d,objects,expected)=>assert(hits(p,y,d,objects).some(v=>Math.abs(v-expected)<1e-5),`missing actual contact ${expected}`)
let wallProbes=0,fixtureProbes=0,rodProbes=0
for(const f of fixtures){
 for(const a of [-f.length/2,0,f.length/2])for(const b of [-.09,.09]){
  const x=f.center.x+iz*a+ix*b,z=f.center.z-ix*a+iz*b
  assert(pointInRing(x,z,ring)&&ringDistance(x,z,ring)>.2,'fixture ends and corners avoid the actual wall')
  wallProbes++
 }
 for(const a of [-f.length/2+.2,0,f.length/2-.2]){
  const p={x:f.center.x+iz*a,z:f.center.z-ix*a}
  has(p,3,up,light,4.37);has(p,4.5,down,light,4.43)
  has(p,4.3,up,grey,4.42);has(p,4.7,down,grey,4.60)
  fixtureProbes+=4
 }
 for(const p of f.hangers){
  has(p,4.45,up,steel,4.59);has(p,4.7,down,steel,4.65)
  has(p,4.7,down,grey,4.60)
  has(p,13.7,down,steel,13.59);has(p,13.45,up,steel,13.51)
  has(p,13.4,up,[roof],13.58)
  fixtureProbes+=6
  for(const y of [4.8,6,8,10,12,13.4]){
   ray.set(new THREE.Vector3(p.x-T.center.x+.15,y,p.z-T.center.z),new THREE.Vector3(-1,0,0))
   assert(ray.intersectObjects(steel).some(h=>Math.abs(h.distance-.124)<.003),'continuous actual rod')
   rodProbes++
  }
 }
}
let routeProbes=0
for(let i=1;i<BARAMUNDA_PUBLIC_PATH.length;i++){
 const a=BARAMUNDA_PUBLIC_PATH[i-1],b=BARAMUNDA_PUBLIC_PATH[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.25)
 for(let j=0;j<=n;j++){const t=j/n;assert(terminalWalkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.32));routeProbes++}
}
site.release();assert.equal(parent.children.length,0)
console.log({fixtures:fixtures.length,rods:14,wallProbes,fixtureProbes,rodProbes,routeProbes,originalDiffuserHeight:4.4,shortenedLast:fixtures[6].length,materialBatches:[steel.length,grey.length,light.length]},'PASS')
