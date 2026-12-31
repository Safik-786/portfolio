import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES,bbiCanopyRibSpec} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1} from '../src/three-world/regional/bbiAirportRoute.js'
import {BBI_GRAND_HALL_EAVE,BBI_GRAND_HALL_CREST} from '../src/three-world/regional/bbiGrandHallRoof.js'
const parent=new THREE.Group(),site=makeBbiAirportScene(parent),l=BBI_PUBLIC_LOBBIES[0],origin=BBI_AIRPORT_T1.center
site.root.updateMatrixWorld(true)
const roof=site.root.getObjectByName(l.name+' airport roof'),skylight=site.root.getObjectByName('Batched vaulted daylight skylight strips'),fascia=site.root.getObjectByName('Continuous raised silver wave roof fascia')
assert(roof&&skylight&&fascia)
assert(l.width>=64&&l.depth>=56,'retain 3,584 m² playable main hall')
const bounds=new THREE.Box3().setFromObject(roof)
assert(bounds.min.y>=18.288&&bounds.max.y<=24.384&&bounds.max.y>=24.05)
assert(Math.abs(bounds.max.y-BBI_GRAND_HALL_CREST)<.02)
const canopy=bbiCanopyRibSpec(l),canopyMesh=site.root.children.find(o=>o.name==='Departure terminal sweeping silver canopy'),canopyBounds=new THREE.Box3().setFromObject(canopyMesh)
assert(canopy.span>175&&canopy.span<185)
assert(canopyBounds.min.y>=18.288-.001&&canopyBounds.max.y<=24.384&&canopyBounds.max.y>=23.4)
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=up.clone().negate()
let checks=0
for(const x of [-31,-20,-10,0,10,20,31])for(const z of [2,8,14,24,38,46,54]){
 const p=l.world(x,z)
 ray.set(new THREE.Vector3(p.x-origin.x,40,p.z-origin.z),down)
 const hit=ray.intersectObject(roof)[0];assert(hit&&hit.point.y>=BBI_GRAND_HALL_EAVE&&hit.point.y<=BBI_GRAND_HALL_CREST+.002)
 if(Math.abs(x)<=2)assert(l.walkable(p.x,p.z,.25),'central aisle stays walkable')
 checks++
}
const s=skylight.geometry.attributes.position
let skyChecks=0
for(let i=0;i<s.count;i+=6){
 const x=s.getX(i),y=s.getY(i),z=s.getZ(i)
 ray.set(new THREE.Vector3(x,y-.03,z),up)
 const top=ray.intersectObject(roof)[0];assert(top&&top.point.y-y>0&&top.point.y-y<1.25,'skylight lies below continuous roof');skyChecks++
}
const promenade=site.root.children.filter(o=>o.name==='Solid departure frontage pedestrian promenade')
assert.equal(promenade.length,2);let pavementProbes=0
for(let x=l.promenade.minX+1;x<l.promenade.maxX-1;x+=4){
 if(Math.abs(x)<6)continue
 const p=l.world(x,-2);assert(l.walkable(p.x,p.z,.28));ray.set(new THREE.Vector3(p.x-origin.x,2,p.z-origin.z),down);const hit=ray.intersectObjects(promenade)[0];assert(hit&&Math.abs(hit.point.y-.086)<.001,'real solid promenade floor');pavementProbes++
}
assert(pavementProbes>35)
const floor=site.root.getObjectByName(l.name+' floor')
assert(floor.material.roughness<1&&floor.material.roughnessMap&&floor.geometry.attributes.uv1)
const batches=site.root.children.filter(o=>o.name==='Batched airport facade and public foyer')
const meshes=[...batches,roof,skylight,fascia,...site.root.children.filter(o=>o.name==='Departure terminal sweeping silver canopy')]
const tris=meshes.reduce((a,m)=>a+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)
assert(batches.length<=24,'material-batched trusses, landscaping and fixtures')
assert(tris<160000,'bounded terminal structural triangles')
console.log({hallArea:l.width*l.depth,eave:BBI_GRAND_HALL_EAVE,crest:bounds.max.y,canopySpan:canopy.span,canopyMin:canopyBounds.min.y,canopyMax:canopyBounds.max.y,roofProbes:checks,skylightProbes:skyChecks,pavementProbes,materialBatches:batches.length,architectureTriangles:tris})
site.release();assert.equal(parent.children.length,0)
console.log('PASS reference-scale game hall, continuous roof, attached daylight strips, polished floor, open walking route and bounded materials')
