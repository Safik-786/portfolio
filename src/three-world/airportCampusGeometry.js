import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {makeAirportSurfaceMaterials,airportPavedUV} from './airportSurfaceMaterials.js'
import {AIRPORT_CAMPUS,AIRPORT_FLIGHT_TERRAIN,AIRPORT_Y,AIRPORT_TAXIWAYS,AIRPORT_WEST_SERVICE,AIRPORT_WEST_PLAZA} from './airportLayout.js'
import {acquireAirportAerialGround,airportGroundUV} from './airportAerialGround.js'
import {worldGroundHeight} from './coastalLandscape.js'
// Geometry stays in the existing Puri coordinate frame. This layer is
// deliberately independent of terminal, shuttle, airline and pilot logic.
export const AIRPORT_TILE_SIZE=256
const terrainTile=384
function split(rect,size){const result=[];for(let x=rect.minX;x<rect.maxX;x+=size)for(let z=rect.minZ;z<rect.maxZ;z+=size)result.push({minX:x,maxX:Math.min(rect.maxX,x+size),minZ:z,maxZ:Math.min(rect.maxZ,z+size)});return result}
export const AIRPORT_GROUND_TILES=Object.freeze(AIRPORT_CAMPUS.flatMap(p=>split(p,AIRPORT_TILE_SIZE)).map(Object.freeze))
const skirtTiles=AIRPORT_FLIGHT_TERRAIN.flatMap(p=>split(p,terrainTile))
const extent=t=>[(t.minX+t.maxX)/2,(t.minZ+t.maxZ)/2,t.maxX-t.minX,t.maxZ-t.minZ]
const distance=(p,t)=>Math.hypot(Math.max(t.minX-p.x,p.x-t.maxX,0),Math.max(t.minZ-p.z,p.z-t.maxZ,0))
const colorAt=(x,z)=>.96+.035*Math.sin(x*.012+z*.015)+.015*Math.sin(x*.037-z*.029)
const top=AIRPORT_Y-.012
export function makeAirportCampus(parent,{heightAt=worldGroundHeight,paving:sharedPaving}={}){
 const root=new THREE.Group();root.name='Streamed 999 acre airport airfield and west apron';parent.add(root)
 const box=new THREE.BoxGeometry(),dummy=new THREE.Object3D(),mats=[],geos=new Set([box]),batches=[],obstacles=[],surfaces=[]
 const mat=(color,props={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.9,...props});mats.push(m);return m}
 const surfaceLease=sharedPaving??makeAirportSurfaceMaterials()
 const aerial=acquireAirportAerialGround()
 const grass=mat(0xffffff,{map:aerial.turf,polygonOffset:true,polygonOffsetFactor:3,polygonOffsetUnits:3}),terrain=mat(0xffffff,{vertexColors:true,map:aerial.farmland}),paving=surfaceLease.concrete,trim=mat(0x40535c),cladding=mat(0xc9d0ca),glazing=mat(0x6d8a9a,{roughness:.28,metalness:.25}),roof=mat(0x344646),paint=mat(0xf2d37a,{emissive:0x7a571a,emissiveIntensity:.13,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})
 const ground=new THREE.InstancedMesh(box,grass,AIRPORT_GROUND_TILES.length);ground.name='Streamed solid airfield ground tiles';ground.instanceMatrix.setUsage(THREE.DynamicDrawUsage);ground.frustumCulled=false;root.add(ground)
 // Low-poly surrounding terrain extends the old coastal edge; only the
 // current camera neighbourhood is merged into this single mesh. The
 // airport itself is a separately exact flat, solid gameplay surface.
 const skirt=new THREE.Mesh(new THREE.BufferGeometry(),terrain);skirt.name='Streamed western and northern terrain extension';root.add(skirt)
 let signature='',active=[],activeSkirt=0,updates=0,released=false
 function makeSkirt(tiles){
  const vertices=[],colors=[],uvs=[],indices=[]
  for(const t of tiles){const [, ,w,d]=extent(t),nx=Math.max(1,Math.ceil(w/48)),nz=Math.max(1,Math.ceil(d/48)),start=vertices.length/3
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=t.minX+w*i/nx,z=t.minZ+d*j/nz;vertices.push(x,heightAt(x,z),z);const c=colorAt(x,z);colors.push(c,c,c);uvs.push(...airportGroundUV(x,z))}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=start+j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;indices.push(a,c,b,b,c,d)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();return geo
 }
 function update(camera={x:-796,z:-540,y:3},range=1100){
  if(released)return false
  // Quantize to tile-size camera buckets and include a conservative buffer
  // exceeding any possible movement during the visibility update interval.
  const p={x:Math.floor(camera.x/AIRPORT_TILE_SIZE)*AIRPORT_TILE_SIZE+AIRPORT_TILE_SIZE/2,z:Math.floor(camera.z/AIRPORT_TILE_SIZE)*AIRPORT_TILE_SIZE+AIRPORT_TILE_SIZE/2}
  const radius=Math.max(900,Math.min(1550,range))+AIRPORT_TILE_SIZE*.75,key=[p.x,p.z,radius].join(':')
  if(key===signature)return false;signature=key;updates++
  active=AIRPORT_GROUND_TILES.filter(t=>distance(p,t)<=radius)
  for(let i=0;i<active.length;i++){const [x,z,w,d]=extent(active[i]);dummy.position.set(x,top/2,z);dummy.scale.set(w,top,d);dummy.updateMatrix();ground.setMatrixAt(i,dummy.matrix);ground.setColorAt(i,new THREE.Color().setScalar(colorAt(x,z)))}
  ground.count=active.length;ground.instanceMatrix.needsUpdate=true;if(ground.instanceColor)ground.instanceColor.needsUpdate=true;ground.computeBoundingSphere()
  const selected=skirtTiles.filter(t=>distance(p,t)<=radius+120);activeSkirt=selected.length
  const next=makeSkirt(selected);skirt.geometry.dispose();skirt.geometry=next;skirt.visible=selected.length>0
  return true
 }
 const add=(name,material,items)=>{if(!items.length)return;const mesh=new THREE.InstancedMesh(box,material,items.length);mesh.name=name;for(const [i,v] of items.entries()){dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}mesh.computeBoundingSphere();root.add(mesh);batches.push(mesh);return mesh}
 // One merged static geometry per original paving batch. The actual bounds
 // and draw count remain unchanged; each slab retains world-scale UVs.
 const addPaving=(name,material,items)=>{const parts=items.map(v=>{const geo=airportPavedUV(box.clone(),material,v);geo.scale(v.w,v.h,v.d);geo.translate(v.x,v.y,v.z);return geo});const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());geos.add(geo);const mesh=new THREE.Mesh(geo,material);mesh.name=name;root.add(mesh);batches.push(mesh);return mesh}
 const slab=(b,y=AIRPORT_Y+.011)=>{const [x,z,w,d]=extent(b);surfaces.push({x,z,w,d,y});return {x,z,w,d,y:y-.045,h:.09}}
 addPaving('Connected western apron and parallel taxiway · paved surfaces',paving,AIRPORT_TAXIWAYS.map(b=>slab(b)))
 addPaving('Western service forecourt · solid paving',paving,[slab(AIRPORT_WEST_PLAZA,AIRPORT_Y+.014)])
 // Geometry and collision share the actual service-building bounds. These
 // low, non-operational scenic facilities lie well west of all taxi paths.
 const walls=[],roofs=[],glass=[],frames=[],mark=[]
 for(const b of AIRPORT_WEST_SERVICE){const {x,z,w,d,h}=b;obstacles.push([x-w/2-.3,x+w/2+.3,z-d/2-.3,z+d/2+.3]);walls.push({x,z,w,h,d,y:AIRPORT_Y+h/2});roofs.push({x,z,w:w+.45,h:.30,d:d+.45,y:AIRPORT_Y+h+.14});
  if(b.id==='west-observation'){
   walls.push({x,z,w:w+2.2,h:2.6,d:d+2.2,y:AIRPORT_Y+h-2.0});for(const s of [-1,1]){glass.push({x:x+s*(w/2+1.12),z,w:.10,h:1.65,d:d+1.2,y:AIRPORT_Y+h-1.65});glass.push({x,z:z+s*(d/2+1.12),w:w+1.2,h:1.65,d:.10,y:AIRPORT_Y+h-1.65})}roofs.push({x,z,w:w+2.8,h:.45,d:d+2.8,y:AIRPORT_Y+h-.24})
  }else{
   // Large service-door bands face the apron; they remain painted scenery,
   // not invented walkable secure hangar interiors.
   for(const sign of [-1,1]){glass.push({x:x+w/2+.03,z:z+sign*d*.24,w:.08,h:h*.57,d:d*.43,y:AIRPORT_Y+h*.40});frames.push({x:x+w/2+.10,z:z+sign*d*.24,w:.13,h:.16,d:d*.44,y:AIRPORT_Y+h*.70})}
   for(let dz=-d*.38;dz<d*.4;dz+=d*.24)frames.push({x:x+w/2+.10,z:z+dz,w:.14,h:h*.69,d:.15,y:AIRPORT_Y+h*.35})
  }
 }
 // Continuous painted taxi guidance, including stop lines and apron bays.
 const line=(x,z,w,d)=>({x,z,w,d,y:AIRPORT_Y+.035,h:.012})
 mark.push(line(-946,-1498,.22,1880));for(const b of AIRPORT_TAXIWAYS.filter(p=>p.id.startsWith('connector'))){const [x,z,w]=extent(b);mark.push(line(x,z,w-.5,.22));mark.push(line(b.maxX-4,z,.27,16))}
 for(let z=-750;z<=-588;z+=40){mark.push(line(-1091,z,.22,22));mark.push(line(-1070,z+11,42,.22));mark.push(line(-1070,z-11,42,.22))}
 add('West service building walls and observation tower',cladding,walls);add('West service buildings roof bands',roof,roofs);add('West service glazed facade',glazing,glass);add('West service door frames',trim,frames);add('Batched western taxi and apron guidance',paint,mark)
 update()
 return {root,ground,skirt,surfaces,obstacles,update,get stats(){return {groundTiles:active.length,totalGroundTiles:AIRPORT_GROUND_TILES.length,terrainTiles:activeSkirt,updates,staticDraws:batches.length+2}},release(){if(released)return;released=true;root.removeFromParent();ground.dispose();batches.forEach(m=>m.isInstancedMesh&&m.dispose());skirt.geometry.dispose();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());aerial.release();if(!sharedPaving)surfaceLease.release()}}
}
