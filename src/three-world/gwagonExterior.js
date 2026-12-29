// Original CC BY 4.0 vehicle mesh by Lexyc16, optimized by WareTrack;
// adapted to this game's independent cockpit, wheels and driving controls.
// Source, licence and reproducible bake: scripts/vehicle-source/README.md.
import * as THREE from 'three'
import data from './assets/gwagonMeshData.js'

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
function float(s){return new Float32Array(bytes(s).buffer)}
function geometry(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(float(d.p),3))
 g.setAttribute('normal',new THREE.BufferAttribute(float(d.n),3))
 if(d.uv)g.setAttribute('uv',new THREE.BufferAttribute(float(d.uv),2))
 g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer),1))
 g.computeBoundingBox();g.computeBoundingSphere();return g
}
function materials(){
 const logo=new THREE.DataTexture(bytes(data.logo),...data.logoSize)
 logo.colorSpace=THREE.SRGBColorSpace;logo.magFilter=THREE.LinearFilter;logo.minFilter=THREE.LinearMipmapLinearFilter;logo.generateMipmaps=true;logo.needsUpdate=true
 const phys=(color,extra={})=>new THREE.MeshPhysicalMaterial({color,roughness:.38,metalness:.58,...extra})
 return [
  // Solid modern black lacquer. Paint, door skins, rear frame and roof are
  // the genuine connected source surface, not a separate transparent canopy.
  phys(0x16191c,{name:'Obsidian black metallic G-Class',roughness:.27,metalness:.45,clearcoat:1,clearcoatRoughness:.11,side:THREE.DoubleSide}),
  phys(0xd5d7d9,{name:'Polished spare surround and chrome grille',roughness:.24,metalness:.69,side:THREE.DoubleSide}),
  phys(0x142028,{name:'Dark tinted inset G-Class window assembly',transparent:true,opacity:.76,depthWrite:false,roughness:.14,metalness:.10,clearcoat:.85,clearcoatRoughness:.10,side:THREE.DoubleSide}),
  phys(0x141517,{name:'Black textured body trim',roughness:.62,metalness:.12,side:THREE.DoubleSide}),
  phys(0x0a0c0d,{name:'Recessed grille apertures',roughness:.56,metalness:.20,side:THREE.DoubleSide}),
  phys(0x151719,{name:'Underbody and interior shadow trim',roughness:.80,metalness:.07,side:THREE.DoubleSide}),
  phys(0xb80a18,{name:'Narrow rear LED tail lamps',roughness:.21,metalness:.04,emissive:0x58000c,emissiveIntensity:.3,clearcoat:1,side:THREE.DoubleSide}),
  phys(0xf19a36,{name:'Amber signal lamps',roughness:.22,metalness:.03,emissive:0x3f1c02,side:THREE.DoubleSide}),
  phys(0xe8f5ff,{name:'Headlight lenses',roughness:.15,metalness:.08,emissive:0xadcddd,emissiveIntensity:.32,clearcoat:1,side:THREE.DoubleSide}),
  phys(0xffffff,{name:'Original G-Class star badges',map:logo,alphaTest:.04,roughness:.24,metalness:.36,side:THREE.DoubleSide}),
  phys(0x777f86,{name:'Machined five-spoke G-Class wheels',roughness:.29,metalness:.74}),
  phys(0x17191a,{name:'Rubber tire sidewalls and tread',roughness:.94,metalness:0}),
  phys(0x24272a,{name:'Wheel hub and brake housing',roughness:.56,metalness:.38})
 ]
}
const labels=['Solid G-Class coachwork / roof and tailgate','Polished grille and spare cover','Dark rectangular inset glazing','Bumper and window trim','Grille insert','Underbody','G-Class horizontal rear brake lamps','Amber signal lights','G-Class forward lenses','Original front / rear round Mercedes badge']
function mesh(d,m,name){const o=new THREE.Mesh(geometry(d),m[d.material]);o.name=name;return o}
export function finishGWagon(car,exteriorChildren){
 const m=materials(),body=car.body
 // The deterministic collision/fit shell remains available to established
 // cockpit tests; the visually rendered vehicle is exclusively the licensed
 // shape, never a double-stacked body. Original moving exhausts stay active.
 for(const o of exteriorChildren)if(o.name!=='Exhaust backfire flame')o.visible=false
 const exterior=data.body.map((d,i)=>mesh(d,m,labels[i]))
 for(const o of exterior)body.add(o)
 car.coachwork.contactMesh=exterior[0]
 // LED daylight-running rings sit against the original circular recesses.
 // Sample the actual licensed front surface rather than floating a flat
 // modern-looking decal out from the bumper.
 body.updateWorldMatrix(true,true)
 const daytime=new THREE.MeshStandardMaterial({color:0xddebf0,roughness:.25,metalness:.12,emissive:0x96b9d0,emissiveIntensity:.45})
 for(const side of [-1,1]){
  const points=[]
  for(let i=0;i<32;i++){
   const angle=i*Math.PI*2/32,x=side*.737+.109*Math.cos(angle),y=.912+.109*Math.sin(angle)
   const from=body.localToWorld(new THREE.Vector3(x,y,3)),to=body.localToWorld(new THREE.Vector3(x,y,0))
   const ray=new THREE.Raycaster(from,to.sub(from).normalize()),hit=ray.intersectObjects(exterior,false)[0]
   if(!hit)continue
   const p=body.worldToLocal(hit.point.clone());p.z+=.009;points.push(p)
  }
  if(points.length!==32)continue
  const ring=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),48,.008,5,true),daytime)
  ring.name='G-Class flush round daytime running lamp';body.add(ring)
 }
 // Source wheelbase mapped exactly to the four established pivot centers;
 // scale cancellation on existing pivots still keeps tires perfectly round.
 for(const w of car.wheels){
  for(const o of w.spin.children)o.visible=false
  const parts=data.wheels[w.pivot.position.x<0?0:1].map((d,i)=>mesh(d,m,['Machined alloy rim','G-Class rubber tire','Wheel hub'][i]))
  w.spin.add(...parts)
 }
 car.lamps=[exterior[6]]
 car.halfWidth=Math.max(car.halfWidth,1.23*body.scale.x)
 car.halfLength=Math.max(car.halfLength,2.51*body.scale.z)
 car.exterior=exterior
 return car
}
