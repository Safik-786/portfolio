// BMW M4 Competition M Package (CC BY 4.0 by SRT Perfomance), reworked
// into an open-top 4 Series convertible. The source geometry uses the
// same deterministic controls, collision and seated player as our cars.
import * as THREE from 'three'
import data from './assets/bmwConvertibleMeshData.js'
import {sweepTrim} from './vehicleSurfaces.js'
import {makeBMWConvertibleRoof} from './bmwConvertibleRoof.js'

function typed(data,Type){return new Type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)}
function buildGeometry(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(typed(d.p,Int16Array),v=>v/10000),3))
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(typed(d.n,Int8Array),v=>v/127),3))
 g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(typed(d.uv,Int16Array),v=>v/8192),2))
 g.setIndex(new THREE.BufferAttribute(typed(d.i,d.wide?Uint32Array:Uint16Array),1))
 g.computeBoundingBox();g.computeBoundingSphere();return g
}
function texture(url){
 if(typeof Image==='undefined')return null
 const t=new THREE.TextureLoader().load(url.href);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4
 return t
}
function palette(){
 const grille=texture(new URL('./assets/bmw-grille.png',import.meta.url))
 const interior=texture(new URL('./assets/bmw-interior.png',import.meta.url))
 const logo=texture(new URL('./assets/bmw-logo.png',import.meta.url))
 const dash=texture(new URL('./assets/bmw-dash.png',import.meta.url))
 const lights=texture(new URL('./assets/bmw-lights.png',import.meta.url))
 const trim=texture(new URL('./assets/bmw-trim.png',import.meta.url))
 const led=texture(new URL('./assets/bmw-led.png',import.meta.url))
 const rim=texture(new URL('./assets/bmw-rim.png',import.meta.url))
 const tire=texture(new URL('./assets/bmw-tire.png',import.meta.url))
 const p=(name,color,metalness=.1,roughness=.4,extras={})=>new THREE.MeshPhysicalMaterial({name,color,metalness,roughness,side:THREE.DoubleSide,...extras})
 return {
  paint:p('BMW metallic Portimao blue coachwork',0x164b88,.37,.32,{clearcoat:.85,clearcoatRoughness:.13,envMapIntensity:.82}),
  dark:p('Black interior / window gasket',0x16191b,.12,.56),
  grille:p('Original textured dark kidney grille',grille?0xffffff:0x1d2228,.31,.48,{map:grille}),
  radiator:p('Matte radiator insert',0x1a1d1f,.23,.7),
  interior:p('Detailed interior upholstery and trim',interior?0xffffff:0x40372f,.07,.67,{map:interior}),
  leather:p('Saddle tan stitched leather',0xa56f45,.03,.66),
  headglass:p('Headlight lens',0x252d34,.13,.13,{transparent:true,opacity:.30,depthWrite:false,clearcoat:1}),
  logo:p('Source BMW emblem and labels',logo?0xffffff:0x8a969c,.25,.29,{map:logo}),
  dash:p('Original instrument display',dash?0xffffff:0x242b31,.10,.55,{map:dash}),
  chrome:p('Satin brightwork',0xb1b4b5,.84,.25),
  tail:p('Contoured red rear LED elements',0xd71322,.10,.23,{emissive:0x450008,emissiveIntensity:.30,clearcoat:.85}),
  lights:p('Original molded head / tail-lamp details',lights?0xffffff:0xc8d5de,.33,.28,{map:lights}),
  engine:p('Matte engine bay detail',0x252629,.08,.7),
  carbon:p('Carbon composite fascia and rocker',0x181b1c,.33,.35,{clearcoat:.75}),
  trim:p('Original textured black cabin trim',trim?0xffffff:0x1b1c1e,.11,.48,{map:trim}),
  glass:p('Single open-top windscreen',0x89a5b8,.06,.13,{transparent:true,opacity:.18,depthWrite:false,clearcoat:1}),
  led:p('Source tailored LED signature',led?0xffffff:0xb7d8ed,.12,.25,{map:led}),
  caliper:p('Metal brake caliper',0x99785a,.58,.38),
  rim:p('Detailed machined multi-spoke wheel',rim?0xffffff:0x777b80,.67,.32,{map:rim}),
  tire:p('Performance rubber tire',tire?0xffffff:0x141619,0,.94,{map:tire})
 }
}
function model(parent,d,m,label){
 const o=new THREE.Mesh(buildGeometry(d),m[d.material]);o.name=label+' – '+d.material;parent.add(o);return o
}
function addRearTips(car,m,exterior){
 car.body.updateWorldMatrix(true,true)
 for(const [i,flame] of car.flames.entries()){
  const side=i===0?-1:1,x=side*.66,y=.29
  const from=car.body.localToWorld(new THREE.Vector3(x,y,-2.9)),to=car.body.localToWorld(new THREE.Vector3(x,y,0))
  const hit=new THREE.Raycaster(from,to.sub(from).normalize()).intersectObjects(exterior,false)[0]
  const bumperZ=hit?car.body.worldToLocal(hit.point.clone()).z:-2.13,z=bumperZ+.055
  const tip=new THREE.Mesh(new THREE.CylinderGeometry(.070,.077,.145,24,1,true),m.chrome)
  tip.rotation.x=Math.PI/2;tip.position.set(x,y,z);tip.name='Recessed dual BMW exhaust tip';car.body.add(tip)
  const inner=new THREE.Mesh(new THREE.CircleGeometry(.065,24),m.dark)
  inner.rotation.y=Math.PI;inner.position.set(x,y,z-.074);inner.name='Exhaust opening';car.body.add(inner)
  flame.position.set(x,y,z-.085)
 }
}
export function finishBMW(car){
 const {body,wheels,steering,grips,feet,riderAnchor,flames}=car,m=palette()
 // Source convertible body and real interior completely replace the
 // temporary primitive body. Hidden floor/cushion preserve compatibility
 // with physical seat and contact-envelope checks.
 for(const o of body.children){
  if(o===steering||o===riderAnchor||feet.includes(o)||flames.includes(o)||wheels.some(w=>w.pivot===o))continue
  o.visible=false
 }
 for(const child of steering.children)if(!grips.includes(child))child.visible=false
 const exterior=data.body.map(d=>model(body,d,m,'BMW licensed open convertible'))
 car.coachwork.contactMesh=exterior.find(o=>o.material===m.paint)
 // Source driver controls are on the right-hand side of this particular
 // model. Relocate the rig, grips and pedals to that seat, not to empty space.
 steering.position.fromArray(data.steeringCenter)
 // Anchor places the hips at y=.66 and z=-.19, directly over the original seat.
 riderAnchor.position.set(.349,.49+.17-.552,-.19+.69/body.scale.z)
 const seat=body.getObjectByName('Driver seat cushion')
 if(seat)seat.position.set(.349,.49,-.19)
 for(const [i,pedal] of feet.entries())pedal.position.set(.349+(i===0?1:-1)*.11,.36,.27)
 for(const d of data.steering??[]){
  const o=model(body,d,m,'BMW detailed steering wheel')
  body.updateWorldMatrix(true,true);steering.attach(o)
 }
 // The realistic wheel hubs and tyres are split at the original source
 // axles. The existing steering and spin animate them without stretching.
 for(const w of wheels){
  const side=w.pivot.position.x<0?-1:1,front=w.front?1:-1,key=side+'_'+front
  const [x,y,z]=data.wheelCenters[key]
  w.pivot.position.set(x/body.scale.x,y,z/body.scale.z)
  for(const o of w.spin.children)o.visible=false
  for(const d of data['wheel_'+key]??[])model(w.spin,d,m,'BMW machined rotating road wheel')
  for(const d of data['brake_'+key]??[])model(w.pivot,d,m,'BMW stationary brake caliper')
 }
 // A continuous dark rubber seal follows the edge of the new folding-roof
 // tonneau; no opaque floating roof frame remains.
 const seal=[]
 for(let i=0;i<=20;i++){
  const t=i/20,x=(2*t-1)*.563
  seal.push([x,1.067+.014*(1-(2*t-1)**2),-1.219])
 }
 sweepTrim(body,seal,m.dark,.014,'BMW soft-top storage lid seam')
 addRearTips(car,m,exterior)
 car.lamps=exterior.filter(o=>o.material===m.tail)
 car.halfLength=Math.max(car.halfLength,2.57)
 car.halfWidth=Math.max(car.halfWidth,1.28)
 car.licensedExterior=exterior
 car.convertibleRoof=makeBMWConvertibleRoof(car,car.coachwork.contactMesh)
 // Convertible is parked open by default; UI state matches its geometry.
 car.convertibleRoof.setProgress(1);car.convertibleRoofMotion={progress:1,target:1}
 return car
}
