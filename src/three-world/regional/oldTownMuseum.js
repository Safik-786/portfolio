import * as THREE from 'three'

// Odisha Government RTI disclosure for State Museum describes a landscaped
// entry, fountains, Gaja-Simha motifs and gallery buildings. This model is
// a stylized public forecourt/exterior, not a reconstruction of galleries.
export function buildStateMuseum(parent,{center,origin,heading=0,width=68,depth=48}){
 const root=new THREE.Group();root.name='Odisha State Museum · Kalpana Square public exterior';root.position.set(center.x-origin.x,0,center.z-origin.z);root.rotation.y=heading;parent.add(root)
 const m={white:new THREE.MeshStandardMaterial({color:0xe7e2d8,roughness:.75}),band:new THREE.MeshStandardMaterial({color:0xc7bdb0,roughness:.78}),red:new THREE.MeshStandardMaterial({color:0x9c4736,roughness:.87}),glass:new THREE.MeshStandardMaterial({color:0x739090,metalness:.18,roughness:.25}),stone:new THREE.MeshStandardMaterial({color:0xbbad96,roughness:.86}),green:new THREE.MeshStandardMaterial({color:0x879e60,roughness:.88}),water:new THREE.MeshStandardMaterial({color:0x538c9c,metalness:.15,roughness:.3}),gold:new THREE.MeshStandardMaterial({color:0x9e7b43,metalness:.35,roughness:.6}),dark:new THREE.MeshStandardMaterial({color:0x44443e,roughness:.82})}
 const cube=new THREE.BoxGeometry(),ball=new THREE.SphereGeometry(1,12,8),cyl=new THREE.CylinderGeometry(1,1,1,24)
 const box=(material,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;root.add(o);return o}
 const shape=(geo,material,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;root.add(o);return o}
 const h=15.2,W=width,D=depth
 box(m.white,0,h/2,0,W,h,D,'Museum main building')
 box(m.band,0,h+.26,0,W+.65,.52,D+.65,'Flat projecting roof cornice')
 for(let f=0;f<4;f++){
  const y=2.15+f*3.55
  for(let x=-W/2+3.2;x<W/2-2;x+=5.7){
   if(Math.abs(x)<6.1&&f===0)continue
   box(m.glass,x,y,D/2+.025,3.75,2.0,.10,'Rectangular facade window');box(m.band,x,y-1.08,D/2+.12,4.10,.15,.38,'Window sill')
  }
  for(let z=-D/2+3.5;z<D/2-2;z+=5.8)for(let side of [-1,1])box(m.glass,side*(W/2+.025),y,z,.10,2.0,3.85,'Side wing rectangular window')
  box(m.band,0,f*3.55+.75,D/2+.10,W+.28,.14,.26,'Continuous facade band')
 }
 // Distinct modern white projecting entrance wing and a red nameboard.
 box(m.white,0,3.7,D/2+2.75,18.5,7.4,5.5,'Projecting central reception wing')
 box(m.dark,0,2.15,D/2+5.53,8.8,4.1,.10,'Museum main entrance glazing')
 for(let x of [-5.6,5.6])box(m.white,x,2.9,D/2+5.8,1.0,5.8,1.1,'Entrance portico support')
 box(m.band,0,5.9,D/2+6.2,14.8,.44,5.6,'Entrance canopy')
 box(m.red,0,h+1.04,D/2-.2,24,1.65,.48,'Red museum rooftop nameboard')
 function label(text,x,y,z,w,h){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='#9c4736';ctx.fillRect(0,0,1000,120);ctx.fillStyle='#fff3db';ctx.font='bold 53px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,500,60,970)
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));mesh.name=text;mesh.position.set(x,y,z);root.add(mesh)
 }
 label('ODISHA STATE MUSEUM',0,h+1.04,D/2+.06,23.8,1.6)
 box(m.stone,0,.01,D/2+18,Math.min(W,57),.15,29,'Landscaped museum public forecourt')
 for(let s of [-1,1]){
  box(m.green,s*18,.12,D/2+17,12,.24,20,'Public garden bed')
  box(m.stone,s*9,.12,D/2+16,2.4,.24,19,'Garden walkway')
  // Original stylized elephant/lion sculptural references, not exact artefacts.
  const x=s*7.9,z=D/2+10.8;box(m.stone,x,.50,z,2.55,1,2.55,'Sculpture pedestal')
  shape(ball,m.gold,x,1.55,z,.88,.67,.74,'Exterior ornamental sculpture')
  shape(ball,m.gold,x,2.19,z+.48,.43,.48,.39,'Exterior sculptural head')
  for(let xx of [-.52,.52])for(let zz of [-.34,.34])box(m.gold,x+xx,1.15,z+zz,.3,.65,.3,'Sculpture grounded leg')
 }
 // One continuous lathed masonry section: foundation, bevelled outer face,
 // coping and recessed inner floor. The public obstacle stays radius 4 m.
 const basinProfile=[[0,.08],[3.80,.08],[3.84,.12],[3.84,.50],
  [3.96,.54],[4,.58],[4,.64],[3.96,.68],[3.58,.68],[3.54,.64],
  [3.54,.25],[3.50,.22],[0,.22]].map(([r,y])=>new THREE.Vector2(r,y))
 shape(new THREE.LatheGeometry(basinProfile,48),m.stone,0,0,D/2+20,1,1,1,'Circular entry fountain basin')
 shape(new THREE.CylinderGeometry(3.545,3.545,.26,48),m.water,0,.35,D/2+20,1,1,1,'Fountain water')
 shape(cyl,m.stone,0,.6775,D/2+20,.46,.915,.46,'Fountain centre')
 for(let s of [-1,1]){box(m.red,s*5.4,2.55,D/2+31,1.65,5.1,1.65,'Red gate masonry pillar');box(m.stone,s*5.4,5.19,D/2+31,2.0,.20,2.0,'Gate pillar stone cap')}
 box(m.red,0,5.17,D/2+31,12.5,.55,.85,'Public entrance sign lintel')
 label('ODISHA STATE MUSEUM',0,5.17,D/2+31.45,12.0,.49)
 return {root,release(){root.removeFromParent();const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material){ms.add(o.material);if(o.material.map)ts.add(o.material.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}}
}
