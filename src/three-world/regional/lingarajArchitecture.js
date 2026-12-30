import * as THREE from 'three'
import {createLingarajStoneFinish} from './lingarajStoneFinish.js'

// Original, exterior-only interpretation of the Kalinga monument.
// Reference: Odisha Tourism Lingaraj Temple and Odisha Annual Reference 2014,
// p.104 (four aligned halls). The 180-foot tower is scaled to 54.864 m.
// No survey of the sacred interior is implied.
export const LINGARAJ_TOWER_HEIGHT=54.864
const stonePalette=[0x705b48,0x79624b,0x887054,0x92795e,0x9b846a]
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.91,...extra})
export function buildLingarajArchitecture(parent,{center={x:0,z:0},bounds,mainCenter,angle=0,precinctPolygon,gatePoint}={}){
 const root=new THREE.Group();root.name='Lingaraj Temple exterior · four-hall Kalinga ensemble';root.position.set(center.x,0,center.z);root.rotation.y=angle;parent.add(root)
 const b=bounds??{minX:-75,maxX:75,minZ:-75,maxZ:75}
 const C=mainCenter??{x:-22,z:0}
 const palette=stonePalette.map(c=>mat(c))
 const [deep,stone,mid,light,edge]=palette
 const laterite=mat(0x755541),coping=mat(0x937459),paving=mat(0xbcb09d),shadow=mat(0x34291f),gold=mat(0x9e8149,{metalness:.35,roughness:.6}),iron=mat(0x556060,{metalness:.55})
 const finish=createLingarajStoneFinish()
 for(const m of palette)finish.apply(m,'dressed',{u:1.8,v:1.45,normal:.28})
 finish.apply(laterite,'ashlar',{u:2.1,v:1.7,normal:.56})
 finish.apply(coping,'dressed',{u:1.7,v:1.1,normal:.30})
 finish.apply(paving,'paver',{normal:.44,metric:false})
 const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,48),bead=new THREE.SphereGeometry(1,12,8),pill=new THREE.CylinderGeometry(1,1,1,10),instances=new Map()
 const matrix=new THREE.Matrix4(),xyz=new THREE.Vector3(),scale=new THREE.Vector3(),rot=new THREE.Quaternion(),axis=new THREE.Vector3(0,1,0)
 function put(geometry,material,x,y,z,w,h,d,heading=0,name='Stone detail'){
  const key=geometry.id+':'+material.id
  let entry=instances.get(key);if(!entry){entry={geometry,material,name,matrices:[]};instances.set(key,entry)}
  entry.matrices.push(matrix.compose(xyz.set(x,y,z),rot.setFromAxisAngle(axis,heading),scale.set(w,h,d)).clone())
 }
 const box=(m,x,y,z,w,h,d,name,heading=0)=>put(cube,m,x,y,z,w,h,d,heading,name)
 const cyl=(m,x,y,z,r,h,name)=>put(round,m,x,y,z,r,h,r,0,name)
 const ell=(m,x,y,z,rx,ry,rz,name)=>put(bead,m,x,y,z,rx,ry,rz,0,name)
 const slab=(m,x,z,w,d,y,name)=>box(m,x,y-.12,z,w,.24,d,name)
 function band(x,z,y,w,d,h,m=light){box(m,x,y,z,w,h,d,'Carved projecting horizontal cornice')}
 function plinth(x,z,w,d,y=0,h=1.5){
  for(let j=0;j<5;j++){const t=j/4;box(palette[j%palette.length],x,y+h*(j+.5)/5,z,w+1.1-.75*t,h/5+.015,d+1.1-.75*t,'Layered pitha plinth')}
 }
 function niche(x,y,z,h,w,side){
  const heading=side*Math.PI/2,dx=Math.sin(heading),dz=Math.cos(heading),ux=Math.cos(heading),uz=-Math.sin(heading)
  const at=(m,xx,yy,zz,ww,hh,dd,name)=>box(m,x+ux*xx+dx*zz,y+yy,z+uz*xx+dz*zz,ww,hh,dd,name,heading)
  at(shadow,0,0,0,w*.77,h*.74,.14,'Recessed ornamental niche');for(const s of [-1,1]){at(light,s*w*.43,0,.14,w*.13,h,.22,'Carved niche pilaster');at(mid,s*w*.43,-h*.46,.2,w*.21,h*.12,.32,'Pilaster base')}
  for(let i=0;i<5;i++)at(i%2?mid:light,0,h*.36+i*h*.07,.16,w*(1.02-i*.14),h*.077,.36,'Miniature tiered canopy')
  at(edge,0,-h*.43,.12,w*.94,h*.09,.29,'Niche sill')
  ell(mid,x+dx*.15,y+h*.02,z+dz*.15,w*.17,h*.22,w*.17,'Stylized shallow sculptural relief')
  ell(light,x+dx*.18,y+h*.24,z+dz*.18,w*.11,h*.10,w*.11,'Relief head')
 }
 function walls(x,z,y,w,d,h){
  box(stone,x,y+h/2,z,w,h,d,'Solid sandstone exterior, inaccessible sacred interior')
  for(const a of [0,.14,.21,.47,.55,.87,.96,1])band(x,z,y+h*a,w+.36,d+.36,.14+(.08*(a===.55)),a===.55?deep:light)
  for(let i=0;i<4;i++){
   const y0=y+h*(.275+i*.16),j=i%2
   for(let side=0;side<4;side++){
    const heading=side*Math.PI/2,dx=Math.sin(heading),dz=Math.cos(heading),u=Math.cos(heading),v=-Math.sin(heading),span=side%2?d:w,depth=side%2?w:d
    const count=Math.max(3,Math.floor(span/2.7))
    for(let k=0;k<count;k++){
     const off=(k-(count-1)/2)*span/count
     if(i===1||i===3)niche(x+dx*(depth/2+.08)+u*off,y0,z+dz*(depth/2+.08)+v*off,h*.20,span/count*.76,side)
     else box(palette[(i+k+j)%5],x+dx*(depth/2+.06)+u*off,y0,z+dz*(depth/2+.06)+v*off,span/count*.84,h*.065,.16,'Weathered frieze ashlar',heading)
    }
   }
  }
 }
 // The main tower has a nearly vertical lower gandi and progressively
 // inward-curving upper courses, with five prominent rathas on each face.
 function rekha(x,z,w,h,small=false){
  const baseH=h*.23,start=baseH,top=h*.88,levels=small?14:98
  plinth(x,z,w,w,0,h*.045)
  if(small){box(stone,x,(baseH+h*.045)/2,z,w,baseH-h*.045,w,'Subsidiary shrine base');band(x,z,baseH,w+.24,w+.24,.19,light)}else walls(x,z,h*.045,w,w,baseH-h*.045)
  const taper=t=>1-.76*Math.pow(t,3.35)
  for(let i=0;i<levels;i++){
   const t=(i+.5)/levels,half=w*.5*taper(t),y=start+(top-start)*t,step=(top-start)/levels
   const m=palette[(i%9===0)?0:1+(i%3)]
   box(m,x,y,z,half*2,step+.018,half*2,'Curving rekha-deul stone courses')
   for(let side=0;side<4;side++){
    const a=side*Math.PI/2,sx=Math.sin(a),sz=Math.cos(a),ux=Math.cos(a),uz=-Math.sin(a)
    for(const [off,ww,proj] of (small?[[0,.42,.14]]:[[-.73,.25,.066],[-.40,.21,.105],[0,.25,.16],[.40,.21,.105],[.73,.25,.066]])){
     const d=half*proj,offset=off*half
     box(i%9===0?deep:mid,x+sx*(half+d*.45)+ux*offset,y,z+sz*(half+d*.45)+uz*offset,ww*half*2,step+.025,d*1.35,'Carved vertical ratha projection',a)
     if(!small&&i%9===0)box(light,x+sx*(half+d*.72)+ux*offset,y+step*.22,z+sz*(half+d*.72)+uz*offset,ww*half*2.12,step*.21,d*1.55,'Ribbed bhumi band',a)
    }
   }
  }
  const r=w*.19;cyl(deep,x,h*.889,z,r*.85,h*.018,'Beki neck')
  ell(mid,x,h*.924,z,r,h*.027,r,'Fluted amalaka')
  for(let i=0,n=small?10:44;i<n;i++){const a=i*2*Math.PI/n;ell(light,x+Math.cos(a)*r*.87,h*.924,z+Math.sin(a)*r*.87,r*.13,h*.026,r*.13,'Amalaka radial lobes')}
  cyl(mid,x,h*.958,z,r*.32,h*.027,'Kalasha neck');ell(gold,x,h*.981,z,r*.24,h*.019,r*.24,'Kalasha finial')
 }
 function pidha(x,z,w,d,h,wallHeight){
  plinth(x,z,w,d,0,1.1);walls(x,z,1.1,w,d,wallHeight-1.1)
  const courses=22;const roofH=h-wallHeight-1.4
  for(let i=0;i<courses;i++){
   const t=i/courses,ww=(w+.7)*(1-.79*t),dd=(d+.7)*(1-.79*t),yc=wallHeight+(i+.5)*roofH/courses
   band(x,z,yc,ww,dd,roofH/courses+.035,i%4===0?light:stone)
   band(x,z,yc+roofH/courses*.28,ww+.32,dd+.32,roofH/courses*.20,deep)
   if(i%4===0)for(let s of [-1,1])for(let k=-2;k<=2;k++){ell(mid,x+ww*k*.165,yc+.15,z+s*dd*.50,.22,.29,.22,'Pidha roof carved edge detail')}
  }
  cyl(mid,x,h-1.06,z,w*.115,.75,'Pidha crown neck');ell(light,x,h-.49,z,w*.135,.31,w*.135,'Pidha amalaka');ell(gold,x,h-.09,z,.27,.11,.27,'Pidha finial')
 }
 const x=C.x,z=C.z
 const extentX=b.maxX-b.minX,extentZ=b.maxZ-b.minZ
 const outline=precinctPolygon??[{x:b.minX,z:b.minZ},{x:b.maxX,z:b.minZ},{x:b.maxX,z:b.maxZ},{x:b.minX,z:b.maxZ}]
 const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(p.x,-p.z)))
 const pavingGeo=new THREE.ShapeGeometry(shape),uv=pavingGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3.2,uv.getY(i)/3.2);uv.needsUpdate=true;const floor=new THREE.Mesh(pavingGeo,paving);floor.rotation.x=-Math.PI/2;floor.position.y=.05;floor.name='Mapped precinct courtyard surface';root.add(floor)
 // Use the actual mapped enclosure outline rather than a rectangular
 // substitute. The east entry remains a barrier in this public simulation.
 const gate=gatePoint??{x:b.maxX,z}
 let gateEdge=-1,gateFrac=0,best=Infinity
 for(let i=0;i<outline.length;i++){
  const a=outline[i],c=outline[(i+1)%outline.length],dx=c.x-a.x,dz=c.z-a.z,l2=dx*dx+dz*dz||1
  const f=Math.max(0,Math.min(1,((gate.x-a.x)*dx+(gate.z-a.z)*dz)/l2)),e=Math.hypot(gate.x-a.x-f*dx,gate.z-a.z-f*dz)
  if(e<best){best=e;gateEdge=i;gateFrac=f}
 }
 for(let i=0;i<outline.length;i++){
  const a=outline[i],c=outline[(i+1)%outline.length],dx=c.x-a.x,dz=c.z-a.z,l=Math.hypot(dx,dz),heading=Math.atan2(-dz,dx)
  if(l<.1)continue
  const part=(f,g)=>{const w=(g-f)*l;if(w<.1)return;const t=(f+g)/2,xx=a.x+dx*t,zz=a.z+dz*t;box(laterite,xx,2.9,zz,w+.08,5.8,1.65,'Mapped laterite outer boundary',heading);box(coping,xx,5.88,zz,w+.16,.24,1.98,'Dressed stone boundary coping',heading)}
  if(i!==gateEdge){part(0,1);continue}
  const f=Math.max(0,gateFrac-3/l),g=Math.min(1,gateFrac+3/l)
  part(0,f);part(g,1)
  const xx=a.x+dx*gateFrac,zz=a.z+dz*gateFrac
  box(shadow,xx,2.8,zz,Math.max(2,(g-f)*l),5.6,.75,'Closed public-access limit at east entry',heading)
  for(const q of [-3.5,3.5])box(mid,xx+dx/l*q,3.4,zz+dz/l*q,1.4,6.8,3.2,'Eastern gate stone pier',heading)
  box(light,xx,6.9,zz,8.8,.6,4.25,'Eastern gate lintel',heading)
  for(let j=0;j<10;j++)box(j%2?mid:stone,xx,7.25+j*.24,zz,9.1-j*.63,.25,4.5-j*.27,'Tiered eastern gate roof',heading)
 }
 rekha(x,z,16,LINGARAJ_TOWER_HEIGHT)
 const halls=[[x+16.8,17,16.4,30,9.3],[x+33,14.7,15,16.0,6.4],[x+47.7,13.6,14.1,12.3,5.7]]
 for(const [xx,w,d,h,wh] of halls)pidha(xx,z,w,d,h,wh)
 // The subsidiary shrines are stylized massing, not a reconstructed
 // exact temple-by-temple plan; avoid inventing sacred room contents.
 const inside=(x,z)=>{if(!precinctPolygon)return true;let o=false;for(let i=0,j=precinctPolygon.length-1;i<precinctPolygon.length;j=i++){const a=precinctPolygon[i],b=precinctPolygon[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)o=!o}return o};
 let shrineIndex=0
 for(let zz=b.minZ+8;zz<b.maxZ-5;zz+=13.2)for(let xx=b.minX+8;xx<b.maxX-5;xx+=13.2){
  if(Math.abs(zz-z)<15&&xx>x-14&&xx<x+58)continue
  if((shrineIndex++%7)===0||![-2.8,2.8].every(a=>[-2.8,2.8].every(b=>inside(xx+a,zz+b))))continue
  const w=3.4+(Math.abs(Math.sin(xx*.1+zz*.23))*.95),h=8.5+(Math.abs(Math.cos(xx*.21-zz*.1))*5.0)
  rekha(xx,zz,w,h,true)
 }
 for(const [key,batch] of instances){
  const inst=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);inst.name=batch.name
  batch.matrices.forEach((g,i)=>inst.setMatrixAt(i,g));inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();root.add(inst)
 }
 return {root,bounds:b,release(){root.removeFromParent();finish.release();for(const g of [cube,round,bead,pill,pavingGeo])g.dispose();for(const m of [...palette,laterite,coping,paving,shadow,gold,iron])m.dispose()}}
}
