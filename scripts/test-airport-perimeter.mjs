import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirportPerimeter,PURI_PERIMETER,BBI_PERIMETER} from '../src/three-world/airportPerimeter.js'
import {AIRPORT_APPROACH,AIRPORT_Y,airportReserved,canWalkAirport,taxiSurface} from '../src/three-world/airportLayout.js'
import {BBI_GAME_AIRFIELD,bbiFlightWalkSurface,regionalTaxiAt} from '../src/three-world/regional/regionalFlight.js'
const scene=new THREE.Scene()
function check(sections,options){
 const p=makeAirportPerimeter(scene,sections,options)
 assert.equal(p.root.children.length,4,'four static draws regardless of wall length')
 assert.equal(p.stats.draws,4)
 assert.equal(p.bounds.length,sections.length)
 assert.ok(p.stats.rounds>200)
 for(const o of p.root.children){
  o.geometry.computeBoundingBox()
  assert.ok(Number.isFinite(o.geometry.boundingBox.min.x))
  assert.ok(o.geometry.getAttribute('position').count>0)
  if(o.isInstancedMesh){assert.ok(o.count>0);assert.ok(o.boundingSphere.radius>0)}
 }
 const wall=p.root.children[0];assert.ok(wall.material.map.isDataTexture)
 assert.equal(wall.material.map.image.width,128)
 p.release();p.release()
 assert.equal(p.root.parent,null)
 return p.bounds
}
const bounds=check(PURI_PERIMETER,{ground:AIRPORT_Y})
for(const s of PURI_PERIMETER){
 for(let i=0;i<=100;i++){
  const f=i/100,x=s.x1+(s.x2-s.x1)*f,z=s.z1+(s.z2-s.z1)*f
  assert.equal(airportReserved(x,z),true)
  assert.equal(taxiSurface(x,z,.7),false)
  assert.equal(canWalkAirport(x,z,bounds),false)
 }
}
for(let x=AIRPORT_APPROACH.minX-.9;x>=AIRPORT_APPROACH.minX-6;x-=.5){
 assert.equal(canWalkAirport(x,AIRPORT_APPROACH.z,bounds),true,'public approach remains open')
}
const a=BBI_GAME_AIRFIELD
check(BBI_PERIMETER,{ground:a.ground,origin:{x:a.runwayX,z:a.home.z}})
for(const s of BBI_PERIMETER){
 for(let i=0;i<=100;i++){
  const f=i/100,x=s.x1+(s.x2-s.x1)*f,z=s.z1+(s.z2-s.z1)*f
  assert.equal(regionalTaxiAt(x,z,.7),null)
  assert.equal(bbiFlightWalkSurface(x,z),null)
  assert.ok(x>=-4112&&x<=-3792&&z>=a.minZ-35&&z<=a.maxZ+35)
 }
}
assert.equal(scene.children.length,0)
console.log('Airport perimeter: four batched draws per airport, textured solids, safe public openings, no paved overlap; release passed.')
