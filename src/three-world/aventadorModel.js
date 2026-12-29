// Adapted real-time Lamborghini Aventador model by Arion Digital (CC BY 4.0).
// The original UV atlas, coachwork, lamps, tyres and wheel hubs are preserved;
// the paint is recoloured Verde Mantis and the geometry adapted to our rig.
import * as THREE from 'three'
import meshes from './assets/aventador.geometry.js'
import {installAventadorOpenings} from './aventadorConvertible.js'

function decode(data,Type){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 return new Type(bytes.buffer)
}
function meshGeometry(data){
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(data.p,Int16Array),v=>v/10000),3))
 geometry.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(data.n,Int16Array),v=>v/32767),3))
 geometry.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(decode(data.uv,Uint16Array),v=>v/65535),2))
 geometry.setIndex(new THREE.BufferAttribute(decode(data.idx,Uint16Array),1))
 geometry.computeBoundingBox();geometry.computeBoundingSphere()
 return geometry
}
function texture(file,colorSpace){
 if(typeof Image==='undefined')return null
 const url=file==='verde'?new URL('./assets/aventador-verde.jpg',import.meta.url):file==='brake'?new URL('./assets/aventador-brake.png',import.meta.url):new URL('./assets/aventador-metal-rough.png',import.meta.url)
 const map=new THREE.TextureLoader().load(url.href);map.colorSpace=colorSpace;map.flipY=false;map.anisotropy=4
 return map
}
function mesh(parent,geo,mat,name){
 const m=new THREE.Mesh(geo,mat);m.name=name;parent.add(m);return m
}
function poly(parent,mat,name,points){
 const vertices=[],indices=[]
 for(const p of points)vertices.push(...p)
 for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1)
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
 return mesh(parent,g,mat,name)
}
// The closed procedural collision hull remains available for the existing
// physical-envelope checks, but is not drawn. Actual damage rays target the
// detailed source body, whose transforms are already in car-local space.
export function finishAventador(car,exteriorChildren){
 const {body,coachwork,wheels,flames}=car
 const exteriorSet=new Set(exteriorChildren),wheelPivots=new Set(wheels.map(w=>w.pivot))
 // The existing game's three door-lining pieces were constructed as
 // static cockpit furnishings. Identify only those exact pieces; the
 // seats, driver, footwell, dashboard, grips and controls remain fixed.
 const doorTrim=body.children.filter(o=>o.isMesh&&!exteriorSet.has(o)&&[
   [.77,-.18],[.736,-.16],[.727,-.25]
 ].some(([x,z])=>Math.abs(Math.abs(o.position.x)-x)<.0005&&Math.abs(o.position.z-z)<.0005))

 // Match the real source cockpit opening rather than putting the active
 // driver behind the door pillar. All IK targets and controls move together.
 for(const child of body.children)if(!exteriorSet.has(child)&&!wheelPivots.has(child))child.position.z+=.32
 for(const child of exteriorChildren)if(!flames.includes(child))child.visible=false
 const atlas=texture('verde',THREE.SRGBColorSpace),mr=texture('mr',THREE.NoColorSpace),brakes=texture('brake',THREE.SRGBColorSpace)
 const material=new THREE.MeshPhysicalMaterial({color:atlas?0xffffff:0x28ac42,map:atlas,metalnessMap:mr,roughnessMap:mr,metalness:.48,roughness:.48,
  emissiveMap:brakes,emissive:0x450008,emissiveIntensity:.30,clearcoat:.8,clearcoatRoughness:.18,envMapIntensity:.90,side:THREE.DoubleSide})
 const glazing=new THREE.MeshPhysicalMaterial({color:0x10191c,metalness:.18,roughness:.15,clearcoat:1,transparent:true,opacity:.48,depthWrite:false,side:THREE.DoubleSide})
 const openings=installAventadorOpenings(body,meshGeometry(meshes[0]),meshGeometry(meshes[1]),material,glazing)
 const {shell}=openings
 coachwork.contactMesh=shell;coachwork.contactMeshes=[shell,...openings.doors.map(d=>d.skin)]
 car.convertibleRoof=openings.roof;car.scissorDoors=openings.doors;car.scissorDoor=openings.doors.find(d=>d.side===-1)
 for(const trim of doorTrim){
  const door=openings.doors.find(d=>d.side===Math.sign(trim.position.x))
  if(Math.abs(Math.abs(trim.position.x)-.77)<.0005){trim.position.z=.33;trim.scale.z=1.29}
  if(Math.abs(Math.abs(trim.position.x)-.736)<.0005){trim.position.z=.33;trim.scale.z=1.20}
  trim.name='Aventador moving interior door lining'
  door.pivot.add(trim);trim.position.sub(door.hinge)
 }
 car.openingTriangleCounts=openings.triangleCounts
 for(const wheel of wheels){
  const side=wheel.pivot.position.x>0
  const data=meshes[wheel.front?(side?2:3):(side?4:5)]
  for(const child of wheel.spin.children)child.visible=false
  mesh(wheel.spin,meshGeometry(data),material,'Aventador detailed rotating wheel')
 }
 const carbon=new THREE.MeshPhysicalMaterial({color:0x111719,roughness:.32,metalness:.42,clearcoat:.55,side:THREE.DoubleSide})
 const metallic=new THREE.MeshStandardMaterial({color:0x686b6a,metalness:.86,roughness:.25})
 const black=new THREE.MeshStandardMaterial({color:0x090c0d,roughness:.82})
 // SVJ-inspired elevated rear wing and triangular support structures.
 // A shallow swept airfoil has a solid cross-section and angular end plates.
 const wingPoints=[[-.92,.985,-1.95],[-.53,1.01,-2.04],[.53,1.01,-2.04],[.92,.985,-1.95],[.91,.94,-1.71],[.49,.957,-1.79],[-.49,.957,-1.79],[-.91,.94,-1.71]]
 poly(body,carbon,'Swept carbon aerofoil upper skin',wingPoints)
 poly(body,carbon,'Swept carbon aerofoil lower skin',wingPoints.slice().reverse().map(([x,y,z])=>[x,y-.035,z]))
 for(let i=0;i<wingPoints.length;i++){
  const a=wingPoints[i],b=wingPoints[(i+1)%wingPoints.length]
  poly(body,carbon,'Closed carbon wing edge',[a,b,[b[0],b[1]-.035,b[2]],[a[0],a[1]-.035,a[2]]])
 }
 for(const side of [-1,1]){
  poly(body,carbon,'Sculpted wing support',[[side*.52,.72,-1.89],[side*.52,.76,-1.65],[side*.52,.98,-1.83],[side*.52,.98,-1.95]])
  poly(body,carbon,'Wing end plate',[[side*.92,1.025,-1.98],[side*.92,.91,-1.97],[side*.91,.91,-1.68],[side*.91,.99,-1.72]])
 }
 // Two high rear exhausts, at the centre of the matte black rear fascia.
 // Reference-style twin tips replace scattered outer exhausts. Flame anchors
 // follow the physical tips; game audio and gear control remain unchanged.
 for(const [i,flame] of flames.entries()){
  const x=(i===0?-1:1)*.135,y=.60,z=-2.10
  const rim=mesh(body,new THREE.CylinderGeometry(.086,.094,.085,20,1,true),metallic,'Central titanium exhaust rim')
  rim.rotation.x=Math.PI/2;rim.position.set(x,y,z+.04)
  const opening=mesh(body,new THREE.CircleGeometry(.08,20),black,'Recessed exhaust interior')
  opening.rotation.y=Math.PI;opening.position.set(x,y,z+.009)
  flame.position.set(x,y,z-.02)
 }
 // Brake emission follows the exact original UV-mapped tail lamp, not
 // protruding red primitives. Existing brake controls update this material.
 car.lamps=[shell]
 // Real tachometer, steering controls, footwell and original game interior
 // remain in their existing rig. Exterior badges are already textured.
 car.licensedExterior=shell
 return car
}
