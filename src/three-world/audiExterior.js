// Licensed Audi R8 by lotus_overlord, adapted from the original full
// coachwork model to our mobile game. The independent cockpit and controls
// are preserved; see scripts/bake-audi.py and ASSET_CREDITS.md.
import * as THREE from 'three'
import data from './assets/audiMeshData.js'
import {addAudiConvertibleRoof} from './audiRoof.js'

const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
function geometry(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v/10000),3))
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3))
 g.setIndex(new THREE.BufferAttribute(decode(d.i,d.wide?Uint32Array:Uint16Array),1))
 g.computeBoundingBox();g.computeBoundingSphere()
 return g
}

function materials(){
 const physical=(name,color,settings={})=>new THREE.MeshPhysicalMaterial({name,color,roughness:.38,metalness:.42,side:THREE.DoubleSide,...settings})
 return {
  paint:physical('Floret silver-blue metallic Audi paint',0x7795af,{metalness:.72,roughness:.27,clearcoat:1,clearcoatRoughness:.13,envMapIntensity:1.15}),
  chrome:physical('Polished actual Audi rings',0x424b53,{metalness:.88,roughness:.17}),
  glass:physical('Audi dark recessed window glazing',0x203443,{metalness:.12,roughness:.12,transparent:true,opacity:.68,depthWrite:false,clearcoat:1,clearcoatRoughness:.10}),
  headlens:physical('Clear smoked headlamp lens',0xa7bdcd,{metalness:.08,roughness:.12,transparent:true,opacity:.25,depthWrite:false,clearcoat:1}),
  headlight:physical('Factory LED headlamp modules',0xebf6ff,{emissive:0xb6d3ff,emissiveIntensity:.65,metalness:.15,roughness:.13}),
  brakelight:physical('Distinct original R8 rear lamp assembly',0xc9091f,{emissive:0x450008,emissiveIntensity:.30,metalness:.08,roughness:.19,clearcoat:1}),
  carbon:physical('Dark carbon signature R8 side blade',0x13191f,{metalness:.35,roughness:.34,clearcoat:.72}),
  mirror:physical('Gloss-black exterior mirror housing',0x10171f,{metalness:.34,roughness:.23,clearcoat:1}),
  grille:physical('Black hex grille and vent inserts',0x11171b,{metalness:.28,roughness:.49}),
  trim:physical('Dark rubber, fascia and window seals',0x13191c,{metalness:.08,roughness:.66}),
  metaltrim:physical('Machined lamp and narrow grille accents',0x555f69,{metalness:.76,roughness:.32}),
  exhaust:physical('Titanium dual exhaust openings',0x697781,{metalness:.85,roughness:.28}),
  tire:physical('High-detail rubber tyre tread',0x101214,{metalness:0,roughness:.94}),
  alloy:physical('Anthracite machined multi-spoke Audi alloy',0x454c55,{metalness:.75,roughness:.34,clearcoat:.28})
 }
}
const labels={paint:'Licensed sculpted Audi solid coachwork and roof',chrome:'Original front and rear Audi four-ring emblems',glass:'Dark shaped Audi cabin windows',headlens:'Original angular front lamp lenses',headlight:'Original front headlamp internal optics',brakelight:'Original narrow rear lamp lenses',carbon:'Signature R8 side blade and carbon accents',mirror:'Proper attached Audi side mirrors',grille:'Contoured black Audi front and rear radiator grille',trim:'Integrated bumper, sill and window seals',metaltrim:'Precision Audi trim',exhaust:'Actual twin exhaust tips'}
function namedMesh(data,mat,label){const o=new THREE.Mesh(geometry(data),mat);o.name=label;return o}
// Hide the old visual proxy only. It still defines the tested envelope and
// named controls; the actual body mesh is the contact/scratch ray surface.
export function finishAudi(car,exteriorChildren){
 const m=materials(),body=car.body
 for(const o of exteriorChildren)if(!car.flames.includes(o))o.visible=false
 const exterior={}
 for(const [key,meshData] of Object.entries(data.body)){
  const mesh=namedMesh(meshData,m[key],labels[key]??key)
  body.add(mesh);exterior[key]=mesh
 }
 car.coachwork.contactMesh=exterior.paint
 // The source's tiny bonnet emblem sat nearly coplanar with the paint.
 // Lift the recognizable linked rings by a few millimeters from the actual
 // bonnet, so they stay crisp in the game's lower-resolution mobile view.
 body.updateWorldMatrix(true,true)
 const ray=new THREE.Raycaster(),normalUp=new THREE.Vector3(0,1,0),badgeMat=m.chrome
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.058,z=2.35,origin=body.localToWorld(new THREE.Vector3(x,3,z)),base=body.localToWorld(new THREE.Vector3(x,0,z))
  ray.set(origin,base.sub(origin).normalize())
  const hit=ray.intersectObject(exterior.paint,false)[0]
  if(!hit)continue
  const n=hit.face.normal.clone().normalize();if(n.dot(normalUp)<0)n.negate()
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.033,.0055,8,24),badgeMat)
  ring.position.copy(body.worldToLocal(hit.point.clone())).addScaledVector(n,.009)
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n)
  ring.name='Raised original-model Audi bonnet ring '+(i+1);body.add(ring)
 }
 // In the real R8 the rear quarter glass overlooks a mid-engine bay, not
 // another pair of seats. A shallow partition and sculpted engine cover
 // sit beneath the original curved glass with no silhouette changes.
 const engineMat=new THREE.MeshStandardMaterial({color:0x161b1e,metalness:.28,roughness:.54})
 const ribMat=new THREE.MeshStandardMaterial({color:0x525d63,metalness:.64,roughness:.44})
 const engineFloor=new THREE.Mesh(new THREE.BoxGeometry(1.1,.10,.91),engineMat)
 engineFloor.position.set(0,.76,-1.35);engineFloor.name='Audi recessed mid-engine bay';body.add(engineFloor)
 const partition=new THREE.Mesh(new THREE.BoxGeometry(1.13,.44,.065),engineMat)
 partition.position.set(0,.85,-.92);partition.name='Audi cabin-to-engine bulkhead';body.add(partition)
 const coverGeom=new THREE.BufferGeometry()
 coverGeom.setAttribute('position',new THREE.Float32BufferAttribute([-.48,.88,-1.82,.48,.88,-1.82,.39,.99,-1.03,-.39,.99,-1.03],3))
 coverGeom.setIndex([0,1,2,0,2,3]);coverGeom.computeVertexNormals()
 const coverMat=engineMat.clone();coverMat.side=THREE.DoubleSide
 const cover=new THREE.Mesh(coverGeom,coverMat);cover.name='Sloped dark V10 engine cover';body.add(cover)
 for(const side of [-1,1])for(let n=0;n<5;n++){
  const rib=new THREE.Mesh(new THREE.BoxGeometry(.035,.026,.56),ribMat)
  rib.position.set(side*(.12+n*.057),.95,-1.43);rib.rotation.x=-.132;rib.name='Low raised engine cooling fin';body.add(rib)
 }
 // Original model’s wheel arches are located by measured wheel centers.
 // Each complete high-detail source wheel is independently steered/spun by
 // the preexisting wheel pivot rather than faking rotation of a body atlas.
 for(const w of car.wheels){
  const i=(w.front?2:0)+(w.pivot.position.x>0?1:0)
  w.pivot.position.fromArray(data.wheelPivots[i])
  for(const c of w.spin.children)c.visible=false
  for(const [key,meshData] of Object.entries(data.wheels[i])){
   w.spin.add(namedMesh(meshData,m[key],key==='alloy'?'Original dark alloy wheel spokes':'Original detailed Audi rubber tyre'))
  }
 }
 car.lamps=[exterior.brakelight]
 // Match exhaust particle emission with the actual bores of source tips.
 for(const [i,flame] of car.flames.entries())flame.position.set((i===0?-1:1)*.77,.402,-2.17)
 // Preserve the conservative collision dimensions while allowing the proper
 // original longer nose and attached exterior mirrors.
 car.halfWidth=Math.max(car.halfWidth,1.17*body.scale.x)
 car.halfLength=Math.max(car.halfLength,2.49*body.scale.z)
 car.exterior=exterior
 addAudiConvertibleRoof(car,m)
 car.licensedExterior=exterior.paint
 return car
}
