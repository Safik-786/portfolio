import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirportSurfaceMaterials,airportPavedUV} from '../src/three-world/airportSurfaceMaterials.js'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {makeBbiGameAirfield} from '../src/three-world/regional/regionalFlightScenery.js'
const a=makeAirportSurfaceMaterials(),b=makeAirportSurfaceMaterials(),keys=['asphalt','shoulder','concrete','walkway','floor']
let rawBytes=0,disposed=0
for(const key of keys){
 const m=a[key],n=b[key]
 assert(m.isMeshStandardMaterial&&m.metalness===0&&m.roughness===1)
 assert(m.map.colorSpace===THREE.SRGBColorSpace&&m.normalMap.colorSpace===THREE.NoColorSpace)
 assert.equal(m.aoMap,m.roughnessMap)
 for(const t of new Set([m.map,m.normalMap,m.roughnessMap])){
  assert.equal(t.image.width,128);assert.equal(t.image.height,128)
  assert(t.generateMipmaps&&t.wrapS===THREE.RepeatWrapping&&t.minFilter===THREE.LinearMipmapLinearFilter)
  rawBytes+=t.image.data.byteLength;t.addEventListener('dispose',()=>disposed++)
 }
 assert.deepEqual(m.map.image.data,n.map.image.data);assert.notEqual(m.map,n.map);assert.equal(m.map.image.data,n.map.image.data,'no repeated generation of identical immutable pixels')
 const r=m.roughnessMap.image.data;assert(r.every((v,i)=>i%4!==1||v>=125&&v<=245))
 const z=m.normalMap.image.data;// Raw normals remain in the upper hemisphere; runtime strength is only .55.
 assert(z.every((v,i)=>i%4!==2||v>=210));assert(m.normalScale.x<=.55)
}
assert(rawBytes*4/3<1.4*1024*1024,'bounded complete mip footprint per airport')
const geo=airportPavedUV(new THREE.BoxGeometry(),a.asphalt,{x:100,z:-500,w:36,h:.09,d:2030})
const uv=geo.attributes.uv,p=geo.attributes.position,n=geo.attributes.normal
for(let i=0;i<p.count;i++)if(n.getY(i)>.5){assert(Math.abs(uv.getX(i)-(100+36*p.getX(i))/4)<1e-4);assert(Math.abs(uv.getY(i)-(-(-500+2030*p.getZ(i))/4))<1e-4)}
a.release();a.release();assert.equal(disposed,15);b.release();geo.dispose()
const scene=new THREE.Group(),airport=makeAirport(scene)
scene.updateMatrixWorld(true)
let surfaces=0
airport.root.traverse(o=>{
 if(!o.isMesh||!o.material?.userData?.airportTileMeters)return
 surfaces++;const positions=o.geometry.attributes.position,uv=o.geometry.attributes.uv
 assert(uv&&positions.count===uv.count&&uv.array.every(Number.isFinite),o.name)
})
assert(surfaces>=13)
const runway=airport.root.getObjectByName('Executive runway • 2030m virtual strip')
assert(runway.material.map&&runway.material.userData.airportTileMeters===4)
assert.equal(runway.scale.z,2030)
assert(airport.root.getObjectByName('Premium terminal porcelain floor').material.normalMap)
const edge=airport.root.getObjectByName('Blue edge light markers');assert(edge.material.isMeshBasicMaterial&&!edge.material.map)
assert(airport.campus.stats.staticDraws<=10)
airport.release()
console.log('PASS deterministic original PBR profiles, world-metre UVs, preserved runway dimensions and light materials,',surfaces,'textured mesh surfaces,',rawBytes,'texture bytes before mipmaps, bounded campus batch count and resource disposal.')

const bbi=makeBbiGameAirfield(scene)
for(const name of ['Long north/south game runway','Connected taxiway and aircraft arrival stand','Grand arrivals hall solid polished floor','Solid continuous graded pedestrian terminal connection']){
 const mesh=bbi.root.getObjectByName(name);assert(mesh, name);assert(mesh.material.map&&mesh.material.normalMap&&mesh.material.roughnessMap, name);assert(mesh.geometry.attributes.uv.array.every(Number.isFinite),name)
}
bbi.root.updateMatrixWorld(true)
const top=name=>new THREE.Box3().setFromObject(bbi.root.getObjectByName(name)).max.y
assert(top('Connected taxiway and aircraft arrival stand')>top('Long north/south game runway'))
assert(top('Arrival walking apron')>top('Connected taxiway and aircraft arrival stand'))
assert(top('Grand arrivals hall solid polished floor')>top('Connected taxiway and aircraft arrival stand'))
const roof=bbi.root.getObjectByName('Sweeping silver arrivals roof').geometry,edgeCounts=new Map(),index=roof.index.array
for(let i=0;i<index.length;i+=3)for(const [u,v] of [[index[i],index[i+1]],[index[i+1],index[i+2]],[index[i+2],index[i]]]){const key=[Math.min(u,v),Math.max(u,v)].join(':');edgeCounts.set(key,(edgeCounts.get(key)||0)+1)}
assert([...edgeCounts.values()].every(n=>n===2),'arrival roof is watertight, no paper-flat free edges')
bbi.release();console.log('PASS BBI textured runway, apron, graded walkway and floor, closed curved roof, shared CPU texture generation with independent lease disposal.')
