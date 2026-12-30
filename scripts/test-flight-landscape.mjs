import assert from 'node:assert/strict'
import {aerialDetailReserved} from '../src/three-world/regional/flightLandscape.js'
import {BBI_GAME_AIRFIELD} from '../src/three-world/regional/regionalFlight.js'
import {bbsTerminalWorld} from '../src/three-world/intercity/bbsStationRoad.js'
for(const p of BBI_GAME_AIRFIELD.walkPath)assert(aerialDetailReserved(p.x,p.z),'public route free of aerial props')
const railPt=bbsTerminalWorld(0,0);assert(aerialDetailReserved(railPt.x,railPt.z),'station yard reserved')
import * as THREE from 'three'
import {makeFlightTerrain,FLIGHT_LAND_TILE,FLIGHT_LAND_TEXTURE,FLIGHT_LAND_Y} from '../src/three-world/regional/flightLandscape.js'
import {highwayAt,HIGHWAY_LENGTH} from '../src/three-world/regional/regionalRoute.js'
import {DHAULI_RIVER} from '../src/three-world/regional/dhauliRoute.js'
import {OLD_TOWN_BINDU_SAGAR} from '../src/three-world/regional/oldTownRoute.js'
import frontages from '../src/three-world/regional/data/flight-frontages.json' with {type:'json'}
import {frontageTileLayout,FRONTAGE_TILE} from '../src/three-world/regional/bbsStreetFrontage.js'
const scene=new THREE.Group(),terrain=makeFlightTerrain(scene),T=FLIGHT_LAND_TILE
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),originFor=p=>({x:Math.round(p.x/T)*T,z:Math.round(p.z/T)*T})
const meshes=()=>{const all=[];terrain.group.traverse(o=>{if(o.isMesh)all.push(o)});return all}
const hit=(x,z,o,where)=>{scene.updateMatrixWorld(true);ray.set(new THREE.Vector3(x-o.x,800,z-o.z),down);return ray.intersectObjects(meshes().filter(where),false)[0]}
const surfaces=()=>meshes().filter(o=>o.name==='Continuous opaque aerial land/water surface')
const countRefined=()=>surfaces().filter(m=>m.material.map.image.width===FLIGHT_LAND_TEXTURE).length
const first={...highwayAt(HIGHWAY_LENGTH*.43),y:260},origin=originFor(first)
terrain.update(first,origin);assert.equal(terrain.activeTiles,49);assert.equal(countRefined(),1,'coarse coverage before bounded refinements')
for(let k=0;k<24;k++){const before=countRefined();terrain.update(first,origin);assert(countRefined()-before<=1,'at most one detailed tile per update')}
assert.equal(countRefined(),25)
for(const m of surfaces()){assert.equal(m.material.transparent,false);assert.equal(m.material.depthWrite,true);assert(m.material.map.image.data.every((a,i)=>i%4!==3||a===255),'every aerial texel opaque')}
const nearest=surfaces().find(m=>Math.floor((first.x)/T)*T-origin.x===m.parent.position.x&&Math.floor((first.z)/T)*T-origin.z===m.parent.position.z);assert(nearest)
// Ground underneath every point including the exact adjacent tile seam,
// plus a deeper distant horizon underlay if the camera looks farther out.
for(const d of [-.02,0,.02])for(const x of [-T,0,T])for(const z of [-T,0,T]){const h=hit(origin.x+x+d,origin.z+z,origin,m=>m.name==='Continuous opaque aerial land/water surface');assert(h,'tile boundary had a hole');assert(Math.abs(h.point.y-FLIGHT_LAND_Y)<1e-4)}
assert(hit(first.x+2600,first.z+2300,origin,m=>m.name.includes('horizon fallback')))
const highway=hit(first.x,first.z,origin,m=>m.name==='Batched mapped road and railway continuation');assert(highway,'mapped highway centerline should be visible from above')
for(const p of [{...DHAULI_RIVER[Math.floor(DHAULI_RIVER.length/2)],y:240},{...OLD_TOWN_BINDU_SAGAR.center,y:240}]){const o=originFor(p);terrain.update(p,o);assert.equal(terrain.activeTiles,49);assert(hit(p.x,p.z,o,m=>m.name==='Continuous opaque aerial land/water surface'))}
const river={...DHAULI_RIVER[Math.floor(DHAULI_RIVER.length/2)],y:240},riverOrigin=originFor(river);terrain.update(river,riverOrigin);assert(hit(river.x,river.z,riverOrigin,m=>m.name==='Batched mapped road and railway continuation'),'existing mapped river strip')
for(let k=0;k<16;k++){const p={x:-2000-k*200,z:-2000-k*512,y:210},o=originFor(p);terrain.update(p,o);assert(terrain.activeTiles<=49);assert(hit(p.x,p.z,o,m=>m.name==='Continuous opaque aerial land/water surface'),'continuous stream across floating-origin updates')}
// Existing playable city building footprint, height and heading must match
// the inexpensive aerial snapshot, rather than invent another city layout.
assert(frontages.buildings.length>5000);const sample=frontages.buildings.find(b=>b[0]<-5200&&b[0]>-6200&&b[1]<-14000&&b[1]>-15000);assert(sample)
const [bx,bz,bw,bd,bh,heading]=sample,match=frontageTileLayout(Math.floor(bx/FRONTAGE_TILE),Math.floor(bz/FRONTAGE_TILE)).find(b=>Math.hypot(b.x-bx,b.z-bz)<.02);assert(match&&Math.abs(match.h-bh)<.02&&Math.abs(match.w-bw)<.02&&Math.abs(match.d-bd)<.02&&Math.abs(match.heading-heading)<.02)
const city={x:bx,z:bz,y:250},cityOrigin=originFor(city);terrain.update(city,cityOrigin);scene.updateMatrixWorld(true);const matrix=new THREE.Matrix4(),v=new THREE.Vector3();let found=false;for(const mesh of meshes().filter(m=>m.name==='Grounded existing game frontage and rural building massing'))for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);v.setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld);if(Math.hypot(v.x+cityOrigin.x-bx,v.z+cityOrigin.z-bz)<.02){found=true;break}}assert(found,'existing street frontage rendered at the same aerial world coordinate')
terrain.update({...city,y:.16},cityOrigin);assert(!meshes().filter(m=>m.name==='Grounded existing game frontage and rural building massing').some(m=>m.parent.visible),'aerial roof LOD must not duplicate the real ground city when the visitor walks')
terrain.update(city,cityOrigin);assert(meshes().filter(m=>m.name==='Grounded existing game frontage and rural building massing').some(m=>m.parent.visible),'aerial roof LOD restored in flight')
terrain.release();assert.equal(scene.children.length,0)
console.log('PASS: opaque tile seams, horizon fallback, real mapped highway/river ribbons, bounded progressive refinement, floating-origin coverage, exact game-city rooftops and cleanup')
