// CC BY 4.0 AlexMatei, Rolls Royce Phantom. Original high-poly shape,
// individually simplified surfaces and bespoke black/gold PBR treatment.
// See ASSET_CREDITS.md and scripts/bake-phantom.py.
import * as THREE from 'three'
import data from './assets/phantomMeshData.js'
import {sweepTrim} from './vehicleSurfaces.js'

function decode(s,T){return new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)}
function geometry(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v/10000),3))
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3))
 g.setIndex(new THREE.BufferAttribute(decode(d.i,Uint32Array),1))
 g.computeBoundingBox();g.computeBoundingSphere();return g
}
const material=(name,color,options={})=>new THREE.MeshPhysicalMaterial({name,color,roughness:.3,metalness:.52,side:THREE.DoubleSide,...options})
function materials(){
 return [
  material('Deep onyx Phantom lacquer',0x141719,{metalness:.55,roughness:.22,clearcoat:1,clearcoatRoughness:.09}),
  material('Shadowline lower intake and bumper',0x0d1012,{metalness:.10,roughness:.50}),
  material('Polished Pantheon grille and metallic details',0xd7dce0,{metalness:.91,roughness:.19}),
  material('Projector headlamp lens',0xe2e8eb,{metalness:.15,roughness:.15,emissive:0xaccbde,emissiveIntensity:.23,clearcoat:1}),
  material('Deep red tail lamp',0xb31322,{metalness:.12,roughness:.17,emissive:0x450008,emissiveIntensity:.32,clearcoat:1}),
  material('Tinted separate cabin glazing',0x45606d,{metalness:.05,roughness:.09,transparent:true,opacity:.42,depthWrite:false,clearcoat:1}),
  material('Black rubber sidewalls',0x151719,{metalness:0,roughness:.87}),
  material('Dark machined wheel internals',0x24272c,{metalness:.40,roughness:.47}),
 ]
}
function makePart(d,m,parent){
 const part=new THREE.Mesh(geometry(d),m[d.material]);part.name=m[d.material].name;parent.add(part);return part
}
export function finishPhantom(car,exteriorChildren){
 const {body,wheels,coachwork,flames}=car,m=materials()
 for(const o of exteriorChildren)if(!flames.includes(o))o.visible=false
 const exterior=data.body.map(d=>makePart(d,m,body))
 const shell=exterior.find(o=>o.material===m[0]);coachwork.contactMesh=shell
 // Existing real driver cabin and steering/footwell remain independent.
 // Mount imported actual wheels on the existing rotation and steering pivots.
 const radius=data.wheelRadius;car.wheelRadius=radius
 for(const [i,w] of wheels.entries()){
  const side=w.pivot.position.x<0?-1:1,axle=w.front?0:1
  const center=data.wheelCenters[(side<0?0:2)+axle]
  w.pivot.position.set(...center)
  for(const o of w.spin.children)o.visible=false
  for(const d of data.wheels[axle+':'+side])makePart(d,m,w.spin)
  w.pivot.name='Phantom steerable wheel '+i
 }
 car.lamps=exterior.filter(o=>o.material===m[4])
 // Separate vertical rear lamp lenses fitted to the source tailgate
 // surface. The full bumper is painted bodywork, not an oversized light bar.
 body.updateMatrixWorld(true)
 for(const side of [-1,1]){
  const pos=[],idx=[],rows=12,cols=4
  for(let iy=0;iy<=rows;iy++){
   const t=iy/rows,y=.79+t*.22,center=side*(.745-.012*t),width=.044*(.72+.28*Math.sin(Math.PI*t))
   for(let ix=0;ix<=cols;ix++){
    const x=center+(ix/cols-.5)*2*width
    const a=body.localToWorld(new THREE.Vector3(x,y,-3.1)),z=body.localToWorld(new THREE.Vector3(x,y,0))
    const h=new THREE.Raycaster(a,z.sub(a).normalize(),0,4).intersectObject(shell,false)[0]
    if(h&&Math.abs(h.face?.normal.z??0)>.48){const p=body.worldToLocal(h.point.clone());pos.push(p.x,p.y,p.z-.007)}
    else pos.push(NaN,NaN,NaN)
   }
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const a=y*(cols+1)+x,b=a+cols+1
   if([a,a+1,b,b+1].every(i=>Number.isFinite(pos[i*3])))idx.push(a,b,a+1,b,b+1,a+1)
  }
  if(idx.length){
   for(let i=0;i<pos.length;i++)if(!Number.isFinite(pos[i]))pos[i]=0
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   const lamp=new THREE.Mesh(g,m[4]);lamp.name='Fitted upright Phantom rear LED';body.add(lamp);car.lamps.push(lamp)
  }
 }
 // Precise thin silver window outlines enhance the black coachwork without
 // painting over the glazed roof/doors or making the interior opaque.
 const glazing=exterior.find(o=>o.material===m[5])
 if(glazing){
  const frame=new THREE.LineSegments(new THREE.EdgesGeometry(glazing.geometry,25),new THREE.LineBasicMaterial({color:0xa7aeb3,transparent:true,opacity:.70}))
  frame.name='Subtle polished window perimeter';body.add(frame)
 }
 // Very narrow gold coachline follows actual curved paint, never floats
 // off the sculpted panel. Trace against the actual licensed surface.
 const gold=material('Fine hand-painted champagne coachline',0xc9a15a,{metalness:.62,roughness:.28})
 body.updateMatrixWorld(true)
 for(const side of [-1,1]){
  let points=[]
  const flush=()=>{if(points.length>2)sweepTrim(body,points,gold,.008,'Gold pinstripe traced on Phantom coachwork');points=[]}
  for(let n=0;n<=76;n++){
   const z=-1.72+n*3.30/76,y=1.035+.025*Math.cos(z*.8)
   const start=body.localToWorld(new THREE.Vector3(side*1.7,y,z))
   const end=body.localToWorld(new THREE.Vector3(0,y,z))
   const hit=new THREE.Raycaster(start,end.sub(start).normalize(),0,2.5).intersectObject(shell,false)[0]
   if(!hit){flush();continue}
   const p=body.worldToLocal(hit.point.clone())
   if(Math.abs(p.x)<.60){flush();continue}
   p.x+=side*.007
   if(points.length&&Math.hypot(p.x-points.at(-1)[0],p.y-points.at(-1)[1],p.z-points.at(-1)[2])>.18)flush()
   points.push(p.toArray())
  }
  flush()
 }
 // Keep the twin exhaust fire aligned with the actual lower bumper outlets.
 for(const [i,flame] of flames.entries())flame.position.set((i===0?-1:1)*.65,.34,-2.205)
 car.halfLength=Math.max(car.halfLength,2.30*body.scale.z)
 car.halfWidth=Math.max(car.halfWidth,1.08*body.scale.x)
 car.exterior=exterior
 return car
}
