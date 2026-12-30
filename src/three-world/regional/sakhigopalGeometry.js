import {createSakhigopalCourtyard} from './sakhigopalCourtyard.js'
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {createVegetation} from '../vegetation.js'
import {SAKHIGOPAL_CENTER as C,SAKHIGOPAL_GATE as G,SAKHIGOPAL_PARKING as P,SAKHIGOPAL_LENGTH,SAKHIGOPAL_HEIGHT,sakhigopalAt} from './sakhigopalRoute.js'
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.87,...extra})
export function makeSakhigopalScene(parent){
 const root=new THREE.Group();root.name='Sakhigopal public heritage precinct and Temple Road';parent.add(root)
 const mats={field:mat(0x8ba56a),grass:mat(0x79955a),road:mat(0x53585b),shoulder:mat(0xb2a58a),paint:mat(0xf8eed8),tile:mat(0xcbbda6),wall:mat(0xc8c2b0),white:mat(0xf1ebdc),stone:mat(0x85694c),stoneDark:mat(0x5c4a38),trim:mat(0xad9778),black:mat(0x2f2821),vermillion:mat(0xa84931),brass:mat(0xc7a04e,{metalness:.45,roughness:.42})}
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24),sphere=new THREE.SphereGeometry(1,14,10),vegetation=typeof window!=='undefined'?createVegetation():{add(){},release(){}}
 const group=new THREE.Group();group.name='Sakhigopal Temple east-facing Kalinga architecture';root.add(group)
 const box=(g,m,x,y,z,w,h,d,name='')=>{const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const column=(g,m,x,y,z,r,h,name='')=>{const o=new THREE.Mesh(cyl,m);o.position.set(x,y,z);o.scale.set(r,h,r);o.name=name;g.add(o);return o}
 const plane=(g,m,x,z,w,d,y=.03,name='')=>box(g,m,x,y-.08,z,w,.16,d,name)
 const batches=new Map()
 function roadStrip(l,r,y,m,start=0,end=SAKHIGOPAL_LENGTH,step=4){
  const pos=[],indices=[],n=Math.ceil((end-start)/step)
  for(let i=0;i<=n;i++){const d=start+(end-start)*i/n;for(const off of [l,r]){const p=sakhigopalAt(d,off);pos.push(p.x-C.x,y,p.z-C.z)}if(i<n){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals()
  let list=batches.get(m);if(!list)batches.set(m,list=[]);list.push(g)
 }
 roadStrip(-36,36,-.085,mats.field,0,SAKHIGOPAL_LENGTH,10)
 roadStrip(-5.3,5.3,.025,mats.shoulder)
 roadStrip(-3.5,3.5,.05,mats.road,0,SAKHIGOPAL_LENGTH,2)
 for(const s of [-1,1])roadStrip(s*3.25-.047,s*3.25+.047,.056,mats.paint)
 for(let d=25;d<SAKHIGOPAL_LENGTH-10;d+=11)roadStrip(-.05,.05,.058,mats.paint,d,Math.min(d+3,SAKHIGOPAL_LENGTH),3)
 for(const [m,parts] of batches){const merged=mergeGeometries(parts);const mesh=new THREE.Mesh(merged,m);mesh.name=m===mats.road?'Mapped Sakhigopal Temple Road':'Temple Road shoulders and rural verge';m.side=THREE.DoubleSide;root.add(mesh);parts.forEach(x=>x.dispose())}
 // The public visitor lot and broad paved east-side arrival plaza are
 // fictional amenities fitted outside the mapped religious precinct.
 plane(root,mats.road,(P.minX+P.maxX)/2-C.x,(P.minZ+P.maxZ)/2-C.z,P.maxX-P.minX,P.maxZ-P.minZ,.056,'Visitor parking forecourt')
 for(let z=P.minZ+2;z<P.maxZ-1;z+=3.1){box(root,mats.paint,P.maxX-C.x-3.4,.065,z-C.z,5.5,.015,.095,'Marked visitor parking bay')}
 root.add(createSakhigopalCourtyard())
 plane(root,mats.tile,38,0,17,12,.08,'East gate public approach walkway')
 // Sealed stone joints are in the metric surface rather than overlapping raised strips.
 // Masonry wall and the east-facing Simhadvara opening.
 for(const z of [-29,29]){box(group,mats.wall,0,1.45,z,60,2.9,1.06,'Masonry compound wall');box(group,mats.trim,0,2.95,z,60,.19,1.24,'Wall dressed-stone cap')}
 box(group,mats.wall,-30,1.45,0,1.06,2.9,58,'West masonry boundary');box(group,mats.trim,-30,2.95,0,1.24,.19,58)
 for(const z of [-15.5,15.5]){box(group,mats.wall,30,1.45,z,1.06,2.9,27,'East boundary wall');box(group,mats.trim,30,2.95,z,1.24,.19,27)}
 for(const z of [-2.65,2.65]){box(group,mats.white,30,2.02,z,1.75,4.04,1.3,'East Simhadvara masonry jamb');box(group,mats.stone,30,.3,z,1.95,.6,1.5);box(group,mats.trim,30,3.65,z,1.95,.23,1.55)}
 box(group,mats.white,30,4.0,0,2.02,.55,6.7,'Simhadvara lintel')
 for(let i=0;i<7;i++)box(group,mats.white,30,4.25+i*.22,0,2.42-i*.25,.23,6.9-i*.64,'Tiered gate roof')
 box(group,mats.vermillion,30,5.85,0,.48,.5,.48,'Gate crown')
 // Temple plinth (1.05 m per archaeological description), three east-west
 // blocks and the quarry-stone shikhara. Sacred chambers are not accessible.
 box(group,mats.stone,-4,0.52,0,32.8,1.05,14.7,'Raised temple plinth')
 for(let i=0;i<3;i++)box(group,mats.trim,-4,.20+i*.30,0,33.4-i*.2,.18,15.2-i*.20,'Plinth masonry molding')
 const mainX=-13,base=1.05
 box(group,mats.stone,mainX,base+2.25,0,10.8,4.5,11.0,'Rekha vimana ashlar base')
 for(const y of [1.18,1.58,2.05,3.2,4.3,5.45])box(group,mats.stoneDark,mainX,y,0,11.1,.16,11.15,'Vimana stone moulding')
 // Curved pancharatha-style profile constructed in close stone courses.
 const levels=45,startY=5.52,topY=15.94
 for(let i=0;i<levels;i++){
  const t=i/levels,yn=startY+(topY-startY)*(i+.5)/levels,half=5.35*(1-.79*t**2.18)
  const step=(topY-startY)/levels
  box(group,i%5===0?mats.stoneDark:mats.stone,mainX,yn,0,half*2,step+.014,half*2,'Shikhara dressed stone course')
  for(const side of [-1,1])for(const offset of [-.57,0,.57]){
   const width=offset===0?half*.52:half*.32,out=offset===0?.36:.24
   box(group,mats.stoneDark,mainX+side*(half+out*.30),yn,half*offset,out,step+.02,width,'Shikhara vertical ratha projection')
   box(group,mats.stoneDark,mainX+half*offset,yn,side*(half+out*.30),width,step+.02,out,'Shikhara vertical ratha projection')
  }
 }
 // Ribbed amalaka, neck and finial at exact 60-foot main height.
 column(group,mats.trim,mainX,16.03,0,1.65,.26,'Shikhara neck')
 const amalaka=new THREE.Mesh(sphere,mats.white);amalaka.name='Fluted amalaka crown';amalaka.position.set(mainX,16.53,0);amalaka.scale.set(2.15,.45,2.15);group.add(amalaka)
 for(let i=0;i<40;i++){const a=i*Math.PI*2/40,o=new THREE.Mesh(sphere,mats.white);o.position.set(mainX+Math.cos(a)*1.87,16.53,Math.sin(a)*1.87);o.scale.set(.20,.45,.20);group.add(o)}
 column(group,mats.vermillion,mainX,17.3,0,.57,.67,'Kalasha neck');const fin=new THREE.Mesh(sphere,mats.brass);fin.name='Main tower gold finial';fin.position.set(mainX,SAKHIGOPAL_HEIGHT-.36,0);fin.scale.set(.35,.36,.35);group.add(fin)
 // Whitewashed stepped pidha jagamohana and the lower flat-roof mandapa.
 box(group,mats.white,-1,3.1,0,11.35,4.1,12.6,'Whitewashed jagamohana hall')
 for(let i=0;i<12;i++){const t=i/12;box(group,i%4===0?mats.trim:mats.white,-1,5.25+i*.32,0,12.1-9.0*t,.34,13.4-10.2*t,'Pidha jagamohana tier')}
 column(group,mats.white,-1,9.11,0,1.7,.32,'Jagamohana amalaka');column(group,mats.vermillion,-1,9.55,0,.38,.55,'Jagamohana crown')
 const hallX=9.6
 box(group,mats.white,hallX,2.97,0,8.9,3.84,12.9,'Flat roof muktimandapa')
 box(group,mats.trim,hallX,5.2,0,9.4,.43,13.3,'Muktimandapa flat roof cornice')
 for(const x of [mainX-4.3,mainX,mainX+4.3,-5,-1,3,7,11])for(const side of [-1,1]){
  box(group,mats.trim,x,2.95,side*6.37,.43,3.25,.31,'Dressed stone pilaster')
  box(group,mats.stoneDark,x,2.75,side*6.46,.77,1.62,.15,'Recessed ornamental niche')
  box(group,mats.trim,x,3.59,side*6.51,1.04,.18,.25,'Miniature pidha niche canopy')
 }
 box(group,mats.black,14.12,2.75,0,.1,3.20,2,'Closed inner sacred doorway')
 for(let i=0;i<6;i++)box(group,mats.trim,15.0+i*.36,1.05-(i+.5)*.175,0,.42,1.05-i*.175,4.4,'East stone entry stair')
 // Garuda-pillar interpretation on the east courtyard axis, positioned
 // near the gate with clear paths around it.
 column(group,mats.stone,23,.18,0,.66,.36,'Garuda pillar pedestal');column(group,mats.stoneDark,23,1.37,0,.23,2.4,'Garuda pillar');column(group,mats.trim,23,2.64,0,.44,.21,'Garuda pillar capital')
 for(const x of [-23,20])for(const z of [-22,22])vegetation.add(group,'street',x,.08,z,5.6,Math.abs(x*z),true)
 // High coconut groves around the village and along Temple Road, using
 // the existing open-source palm asset; one instanced batch per mesh/material.
 const grove=new THREE.Group();grove.name='Sakhigopal tall coconut groves';root.add(grove)
 for(let d=80;d<SAKHIGOPAL_LENGTH-95;d+=32)for(const side of [-1,1]){
  const p=sakhigopalAt(d,side*(14+4*Math.sin(d*.31)));if(Math.hypot(p.x-C.x,p.z-C.z)<52)continue
  vegetation.add(grove,'palm',p.x-C.x,0,p.z-C.z,12+6*(.5+.5*Math.sin(d*.14+side)),d*.038,true)
 }
 for(let x=-57;x<=57;x+=15)for(const z of [-46,46])vegetation.add(grove,'palm',x,0,z,14+4*(.5+.5*Math.sin(x+z)),(x+z)*.13,true)
 // Small public flower stands beside the parking plaza, not inside shrine.
 for(const z of [-9,9]){const g=new THREE.Group();g.position.set(37,0,z);group.add(g);for(const x of [-1.45,1.45])for(const zz of [-1,1])box(g,mats.stone,x,1.1,zz,.12,2.2,.12,'Flower stall post');box(g,mats.vermillion,0,2.28,0,3.35,.13,2.5,'Flower stall canopy');box(g,mats.trim,0,.85,0,2.9,.21,1.1,'Flower market counter');for(let i=0;i<11;i++){const o=new THREE.Mesh(sphere,i%2?mats.brass:mats.vermillion);o.position.set(-1.2+i*.24,1.04,.11);o.scale.set(.13,.11,.13);g.add(o)}}
 // Batch all masonry primitives by material/geometry; default culling is
 // per precinct and draw calls remain bounded for mobile.
 root.updateMatrixWorld(true)
 const groups=new Map(),inv=new THREE.Matrix4().copy(group.matrixWorld).invert()
 group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||![cube,cyl,sphere].includes(o.geometry))return;const key=o.geometry.id+':'+o.material.id;const a=groups.get(key)||[];a.push(o);groups.set(key,a)})
 for(const a of groups.values()){if(a.length<3)continue;const inst=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);inst.name='Batched '+a[0].name;a.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();group.add(inst)}
 return {root,group,origin:C,setOrigin(origin){root.position.set(C.x-origin.x,0,C.z-origin.z)},release(){vegetation.release();root.removeFromParent();const ge=new Set(),ma=new Set(),tx=new Set();root.traverse(o=>{if(o.geometry)ge.add(o.geometry);if(o.material){ma.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)tx.add(v)}});ge.forEach(o=>o.dispose());ma.forEach(o=>o.dispose());tx.forEach(o=>o.dispose())}}
}
