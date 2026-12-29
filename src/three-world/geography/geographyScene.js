import * as THREE from 'three'
import {makeDistrictGeometry} from '../districtGeometry.js'
import {PURI_ROADS,PURI_WATER,PURI_PARKING,PURI_BUILDINGS,PURI_TEMPLE,PURI_ANCHORS,SAFFIX_PROPOSED,SAFFIX_DRIVEWAY,REGIONAL_HIGHWAY_POINTS,GEOGRAPHY_BRANCH_ROADS,trafficRoutes,poseOnPath} from './realPuriNetwork.js'
const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.9,side:THREE.DoubleSide})
// A single ribbon batch per material, rather than one mesh per OSM edge.
function ribbon(positions,points,width,y,offset=0){
 if(points.length<2)return
 const cleaned=points.filter((p,i)=>i===0||Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z)>.01)
 if(cleaned.length<2)return
 const normal=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;return {x:-dz/L,z:dx/L}}
 const edges=cleaned.map((p,i)=>{
  const a=normal(cleaned[Math.max(0,i-1)],cleaned[Math.max(1,i)]),b=normal(cleaned[Math.min(i,cleaned.length-2)],cleaned[Math.min(i+1,cleaned.length-1)])
  const l=Math.hypot(a.x+b.x,a.z+b.z),nx=l>.001?(a.x+b.x)/l:b.x,nz=l>.001?(a.z+b.z)/l:b.z
  const m=Math.min(1.65,1/Math.max(.15,nx*b.x+nz*b.z))
  const point=w=>[p.x+nx*(offset+w)*m,y,p.z+nz*(offset+w)*m]
  return [point(-width/2),point(width/2)]
 })
 for(let i=1;i<edges.length;i++){const [a,b]=edges[i-1],[c,d]=edges[i];positions.push(...a,...b,...c,...c,...b,...d)}
}
function mesh(root,vertices,material,name){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.name=name;root.add(m);return m}
function carMesh(root,color){
 const group=new THREE.Group()
 const box=(c,x,y,z,w,h,d)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);group.add(m)}
 box(color,0,.62,0,1.9,.67,4.35);box(0x304c56,0,1.17,-.20,1.68,.65,2.10)
 for(const x of [-.91,.91])for(const z of [-1.28,1.28]){
  const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.25,12),mat(0x222427));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.38,z);group.add(wheel)
 }
 for(const x of [-.65,.65]){box(0xfff4d1,x,.72,2.19,.43,.16,.07);box(0xb32824,x,.70,-2.19,.40,.16,.07)}
 root.add(group);return group
}
export function createGeographyScene(scene){
 const root=new THREE.Group();root.name='Geographic Puri road foundation';scene.add(root)
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(80000,80000),mat(0x9cab86));ground.rotation.x=-Math.PI/2;ground.position.set(0,-.08,-12000);root.add(ground)
 const asphalt=[],shoulders=[],paint=[],water=[],sand=[]
 const roads=[...PURI_ROADS,...PURI_PARKING.filter(p=>p.access.distance<20).map(p=>({points:[p.access.point,p.access.parkingPoint],width:5,direction:0})),{points:[SAFFIX_DRIVEWAY.point,SAFFIX_DRIVEWAY.stop],width:5,direction:0},{points:REGIONAL_HIGHWAY_POINTS,width:15,direction:0},...GEOGRAPHY_BRANCH_ROADS.flatMap(d=>[{points:d.points,width:7,direction:0},...(d.returnPoints?[{points:d.returnPoints,width:6,direction:0}]:[])])]
 for(const road of roads){
  ribbon(shoulders,road.points,road.width+1.2,.01)
  ribbon(asphalt,road.points,road.width,.04)
  if(road.width>=7){
   for(const side of [-1,1])ribbon(paint,road.points,.10,.057,side*(road.width/2-.34))
   // Painted dashed centre lines; use stroke-length sampling rather than
   // placing full stripes along every source node edge.
   for(let i=1;i<road.points.length;i++){
    const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)
    for(let s=2;s<L-1;s+=12){const t=Math.min(L,s+5);ribbon(paint,[{x:a.x+dx*s/L,z:a.z+dz*s/L},{x:a.x+dx*t/L,z:a.z+dz*t/L}],.13,.058)}
   }
  }
 }
 for(const w of PURI_WATER){
  if(w.kind==='river'){ribbon(water,w.points,18,.005);continue}
  // Open coastline, water extends south; shore geometry comes from OSM.
  ribbon(sand,w.points,65,.008)
  for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i];water.push(a.x,.002,a.z,b.x,.002,b.z,a.x,.002,a.z+6000,a.x,.002,a.z+6000,b.x,.002,b.z,b.x,.002,b.z+6000)}
 }
 mesh(root,water,mat(0x3995ac),'Ocean and Mangala river');mesh(root,sand,mat(0xe3c49a),'Coastal sand')
 mesh(root,shoulders,mat(0xb0ada1),'Continuous road shoulders')
 mesh(root,asphalt,mat(0x42484a),'Mapped asphalt network')
 mesh(root,paint,mat(0xf7e8ba),'Road edge and dashed lane markings')
 // Low-cost actual footprint massing (not surveyed facades). Use two
 // static batches rather than >1,000 individual building meshes.
 const walls=[],roofs=[]
 for(const b of PURI_BUILDINGS){
  const pts=b.points;if(pts.length<3)continue
  if(pts.some(p=>Math.abs(p.x-SAFFIX_PROPOSED.x)<23&&Math.abs(p.z-SAFFIX_PROPOSED.z)<23))continue
  const h=b.height,base=.03
  for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length];walls.push(a.x,base,a.z,c.x,base,c.z,a.x,h,a.z,a.x,h,a.z,c.x,base,c.z,c.x,h,c.z)}
  for(const tri of THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p.x,p.z)),[]))for(const i of tri){const q=pts[i];roofs.push(q.x,h,q.z)}
 }
 mesh(root,walls,mat(0xd5c6b1),'Mapped streetside building massing')
 mesh(root,roofs,mat(0xa89d87),'Mapped building roofs')
 // Mapped public parking polygons (no invented private parcel ownership).
 for(const p of PURI_PARKING){const outline=p.points.map(v=>new THREE.Vector2(v.x,-v.z));const shape=new THREE.Shape(outline);const floor=new THREE.Mesh(new THREE.ShapeGeometry(shape),mat(0x6c777b));floor.rotation.x=-Math.PI/2;floor.position.y=.045;floor.name='Public parking · '+p.id;root.add(floor)}
 // Reuse the existing detailed temple, at the mapped public precinct
 // position. The historic east-facing entrance points east toward Grand Road.
 const temple=makeDistrictGeometry(root,[{id:'heritage',x:PURI_TEMPLE.x,z:PURI_TEMPLE.z,exitX:PURI_TEMPLE.x+65,exitZ:PURI_TEMPLE.z,districtX:PURI_TEMPLE.x,districtZ:PURI_TEMPLE.z,districtYaw:Math.PI/2}],{heightAt:()=>0})
 // A separate, explicitly proposed tower massing marker, not a claim of a
 // surveyed building. Full portfolio tower migration follows the layout review.
 const tower=new THREE.Mesh(new THREE.BoxGeometry(31,74,26),mat(0x90b8b4));tower.position.set(SAFFIX_PROPOSED.x,37,SAFFIX_PROPOSED.z);root.add(tower)
 const cap=new THREE.Mesh(new THREE.BoxGeometry(33,2,28),mat(0xede0b4));cap.position.set(SAFFIX_PROPOSED.x,75,SAFFIX_PROPOSED.z);root.add(cap)
 const player=carMesh(root,0x2878b8)
 const traffic=trafficRoutes(),cars=[]
 const body=new THREE.InstancedMesh(new THREE.BoxGeometry(1.85,.70,4.25),mat(0xffffff),24)
 const cabin=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.60,2),mat(0x405d68),24)
 const wheel=new THREE.InstancedMesh(new THREE.CylinderGeometry(.33,.33,.24,10),mat(0x222427),96)
 for(const mesh of [body,cabin,wheel]){mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;root.add(mesh)}
 for(let i=0;i<24;i++){
  const path=traffic[i%traffic.length];cars.push({path,at:path.length*(.08+((i*.193)%0.84)),speed:9+i%5*1.2});body.setColorAt(i,new THREE.Color([0xf4f0df,0x415564,0x9b342e,0xc6b28b][i%4]))
 }
 const dummy=new THREE.Object3D(),parts=new THREE.Object3D()
 const move=(car,p)=>{if(!p)return;car.position.set(p.x,.07,p.z);car.rotation.y=p.heading}
 function update(dt,pose){move(player,pose);for(let i=0;i<cars.length;i++){const c=cars[i];c.at+=dt*c.speed;if(c.at>c.path.length)c.at=0;const p=poseOnPath(c.path,c.at,1.65);dummy.position.set(p.x,.07,p.z);dummy.rotation.set(0,p.heading,0);dummy.updateMatrix()
  const instance=(mesh,index,x,y,z,wheelPart=false)=>{parts.position.set(x,y,z);parts.rotation.set(0,0,wheelPart?Math.PI/2:0);parts.updateMatrix();parts.matrix.premultiply(dummy.matrix);mesh.setMatrixAt(index,parts.matrix)}
  instance(body,i,0,.62,0);instance(cabin,i,0,1.20,-.2)
  let j=0;for(const x of [-.92,.92])for(const z of [-1.3,1.3])instance(wheel,i*4+j++,x,.37,z,true)
 }body.instanceMatrix.needsUpdate=cabin.instanceMatrix.needsUpdate=wheel.instanceMatrix.needsUpdate=true}
 function release(){temple.release();root.removeFromParent();const geometries=new Set(),materials=new Set();root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())}
 return {root,player,trafficCount:cars.length,update,release}
}
