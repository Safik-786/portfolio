import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rodBetween,sweepTrim} from './vehicleSurfaces.js'
import data from './assets/motorcycleMeshes.js'
import {newCar} from './roadLayout.js'
import {driveProfile} from './drivetrain.js'
import {makeMotorcycleBodyKit} from './motorcycleBodyKit.js'
import {makeMotorcycleMotionFx,updateMotorcycleEffects,updateSuspension,fitShockToDelta} from './motorcycleMotionFx.js'

const RADIUS=.333, WHEELBASE=1.465
const rgb=(color,metalness=.12,roughness=.42,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...extra})
const rubber=rgb(0x14171b,0,.95),black=rgb(0x17191d,.45,.60),aluminum=rgb(0x94999d,.86,.27),seatMat=rgb(0x17191d,.02,.84),disc=rgb(0x64696b,.78,.34)
const tireMat=rgb(0x101113,0,.91),alloyMat=rgb(0x24292e,.75,.28),copper=rgb(0xa46530,.75,.38)
const paint=(name,color,roughness=.29)=>new THREE.MeshPhysicalMaterial({name,color,metalness:.46,roughness,clearcoat:.75,clearcoatRoughness:.18,side:THREE.DoubleSide})
const glass=new THREE.MeshPhysicalMaterial({name:'Smoked racing screen',color:0x131d2a,transparent:true,opacity:.82,roughness:.17,metalness:.06,depthWrite:false,side:THREE.DoubleSide})
const headlight=rgb(0xe8f8ff,.1,.25,{emissive:0xacdcec,emissiveIntensity:.55})
const rearLight=()=>rgb(0xc51321,.12,.19,{emissive:0x450008,emissiveIntensity:.30})
const amber=rgb(0xc86b0c,.28,.22,{emissive:0x351400})
const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
function meshData(d,mat,name){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v/10000),3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3));g.setIndex(new THREE.BufferAttribute(decode(d.i,d.wide?Uint32Array:Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere()
 const o=new THREE.Mesh(g,mat);o.name=name;return o
}
function add(parent,g,m,xyz,name){const o=new THREE.Mesh(g,m);o.position.set(...xyz);o.name=name;parent.add(o);return o}
function ellipsoid(p,m,xyz,scale,name){const o=add(p,new THREE.SphereGeometry(1,24,16),m,xyz,name);o.scale.set(...scale);return o}
function cyl(p,m,xyz,r1,r2,length,name,axis='x',segments=24){const o=add(p,new THREE.CylinderGeometry(r1,r2,length,segments),m,xyz,name);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
function box(p,m,xyz,size,name){return add(p,new THREE.BoxGeometry(...size),m,xyz,name)}
function rod(p,m,a,b,r,name){return rodBetween(p,m,a,b,r,name)}
// Sculpted body panels use continuous transverse cross-sections; interpolation
// smooths highlights without building a toy from disconnected primitives.
function loft(parent,rows,m,name,band=null){
 const n=32,samples=rows.length*4,vertices=[],indices=[],groups=[],interp=t=>{const f=t*(rows.length-1),k=Math.min(rows.length-2,Math.floor(f)),u=f-k;return rows[k].map((v,j)=>THREE.MathUtils.lerp(v,rows[k+1][j],u))}
 for(let i=0;i<=samples;i++){const [z,y,w,h,power=1]=interp(i/samples);for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);vertices.push(w*Math.sign(c)*Math.pow(Math.abs(c),power),y+h*Math.sign(s)*Math.pow(Math.abs(s),power),z)}}
 for(let i=0;i<samples;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1,start=indices.length;indices.push(a,a+1,b,b,a+1,b+1);groups.push([start,6,band?band((i+.5)/samples,(j+.5)/n*Math.PI*2):0])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox()
 if(Array.isArray(m)){let last=null;for(const [start,count,idx] of groups){if(last?.materialIndex===idx)last.count+=count;else{last={start,count,materialIndex:idx};g.groups.push(last)}}}
 const o=new THREE.Mesh(g,m);o.name=name;parent.add(o);return o
}
function patch(parent,points,mat,name){
 const p=points.flat(),indices=[];for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals()
 const mesh=new THREE.Mesh(g,mat);mesh.name=name;parent.add(mesh);return mesh
}
// A connected double-wall curved windscreen with a sealed edge; the
// old shallow loft looked like a separate rectangular blue plate.
function racingScreen(parent,mat){
 const rows=18,cols=18,positions=[],indices=[],uv=[]
 for(let layer=0;layer<2;layer++)for(let i=0;i<=rows;i++){
  const t=i/rows,w=.165*(1-t)+.095*t+.026*Math.sin(Math.PI*t)
  const y=1.004+.20*t+.015*Math.sin(Math.PI*t),z=.82-.42*t
  for(let j=0;j<=cols;j++){const v=j/cols*2-1,bow=1-v*v;positions.push(w*v,y+.018*bow-layer*.004,z+.034*bow-layer*.002);uv.push(j/cols,t)}
 }
 const count=(rows+1)*(cols+1),at=(i,j,l=0)=>l*count+i*(cols+1)+j
 for(let l=0;l<2;l++)for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=at(i,j,l),b=at(i+1,j,l),c=at(i,j+1,l),d=at(i+1,j+1,l);indices.push(...(l?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
 const edge=(a,b)=>indices.push(a,b,a+count,b,b+count,a+count)
 for(let i=0;i<rows;i++){edge(at(i,0),at(i+1,0));edge(at(i,cols),at(i+1,cols))}
 for(let j=0;j<cols;j++){edge(at(0,j),at(0,j+1));edge(at(rows,j),at(rows,j+1))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
 return add(parent,g,mat,[0,0,0],'Curved fitted smoked racing windshield')
}
function fender(parent,mat,cz,r,w,name,back=false, stripe=null){
 const n=36,k=16,p=[],ix=[],group=[]
 const a0=back?-.18:-.87,a1=back?2.0:.91
 for(let i=0;i<=n;i++){const a=THREE.MathUtils.lerp(a0,a1,i/n),length=back?-1:1
  for(let j=0;j<=k;j++){const t=j/k*2-1,rr=r-.035*t*t;p.push(w*t,RADIUS+Math.cos(a)*rr,cz+Math.sin(a)*rr*length)}}
 for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=i*(k+1)+j,b=a+k+1;group.push([ix.length,6,stripe&&j>=k/2-1&&j<k/2+1?1:0]);ix.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();if(stripe)for(const [start,count,materialIndex] of group)g.addGroup(start,count,materialIndex)
 const o=new THREE.Mesh(g,stripe?[mat,stripe]:mat);o.name=name;parent.add(o);return o
}
function badge(parent,txt,x,y,z,width,height,angle=0,fg='#fff',bg='transparent'){
 if(!globalThis.document)return
 const c=document.createElement('canvas');c.width=256;c.height=96;const ctx=c.getContext('2d');if(!ctx)return;ctx.clearRect(0,0,256,96);if(bg!=='transparent'){ctx.fillStyle=bg;ctx.fillRect(0,0,256,96)}ctx.font='bold italic 50px Arial';ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,128,49,245)
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const o=add(parent,new THREE.PlaneGeometry(width,height),m,[x,y,z],txt+' badge');o.rotation.y=angle;return o
}
function wheels(parent,frontGroup,frontLoc,classic){
 const results=[]
 for(const front of [false,true]){
  const pivot=new THREE.Group(),spin=new THREE.Group();(front?frontGroup:parent).add(pivot);pivot.position.set(0,RADIUS-(front?frontLoc[0]:0),(front?WHEELBASE/2-frontLoc[1]:-WHEELBASE/2));pivot.add(spin);pivot.name=front?'Front axle steering fork':'Rear axle swing arm';spin.name='Rolling wheel'
  for(const [key,d] of Object.entries(data[front?'front':'rear']))spin.add(meshData(d,key==='tire'?tireMat:key==='disc'?disc:alloyMat,'Licensed source '+key))
  if(classic)for(const side of [-1,1]){const ring=add(spin,new THREE.TorusGeometry(.251,.006,6,48),copper,[side*.063,0,0],'Copper rim stripe');ring.rotation.y=Math.PI/2}
  results.push({pivot,spin,front,restPosition:pivot.position.clone()})
 }return results
}
function attachMechanical(parent,key,mat,transform){
 const d=data[key];if(!d)return null;const mesh=meshData(d,mat,'Licensed '+key);parent.add(mesh);if(transform)transform(mesh);return mesh
}
function engineBlock(body,sport,classic){
 const finMat=classic?black:rgb(0x45484b,.68,.46)
 const motor=ellipsoid(body,black,[0,.43,-.02],[classic?.16:.22,.18,.23],'Engine crankcase')
 const cylinders=classic?1:4
 for(let i=0;i<cylinders;i++){
  const x=classic?0:(i-1.5)*.104
  const block=box(body,black,[x,.63,.13],[classic?.185:.103,.25,.21],'Cylinder casting');block.rotation.x=-.18
  for(let k=0;k<9;k++){const fin=box(body,finMat,[x,.52+k*.025,.145-k*.005],[classic?.225:.113,.010,.235],'Cooling fin');fin.rotation.x=-.17}
  cyl(body,aluminum,[x,.762,.12],classic?.07:.038,classic?.07:.038,.025,'Cylinder head fastener','y',12)
 }
 for(const side of [-1,1]){cyl(body,black,[side*(classic?.155:.215),.45,-.045],classic?.135:.155,classic?.135:.155,.035,'Crankcase cover');for(let i=0;i<6;i++){const a=i*Math.PI/3;cyl(body,aluminum,[side*(classic?.178:.237),.45+Math.cos(a)*.10,-.045+Math.sin(a)*.10],.009,.009,.012,'Crankcase cover bolt','x',8)}}
 if(classic){
  sweepTrim(body,[[.075,.68,.24],[.11,.54,.385],[.18,.31,.38],[.21,.23,.04],[.21,.23,-.59]],copper,.032,'Single-cylinder exhaust header')
  const muffler=cyl(body,black,[.235,.25,-.62],.067,.055,.56,'Black peashooter exhaust silencer','z');muffler.rotation.x=Math.PI/2-.08
  cyl(body,aluminum,[.235,.275,-.905],.049,.057,.023,'Exhaust outlet rim','z')
 }else{
  for(let i=0;i<4;i++){const x=(i-1.5)*.103;sweepTrim(body,[[x,.69,.30],[x,.52,.42],[x,.28,.37],[x*.8,.21,.10],[.06+x*.46,.23,-.25]],copper,.027,'Four into one bronze exhaust header')}
  const m=cyl(body,black,[.265,sport?.255:.275,-.47],sport?.077:.09,.07,.43,'Sport exhaust silencer','z');m.rotation.x=Math.PI/2+.23
  const tip=cyl(body,aluminum,[.265,sport?.305:.325,-.675],.071,.063,.035,'Machined exhaust outlet','z');tip.rotation.x=m.rotation.x
 }
 return motor
}
// Parked bikes share materials, but their forks, rims and chassis must
// remain independent moving groups. Batch opaque stationary details within
// each group to keep mobile draw calls proportional to materials, not bolts.
function batchStatic(group,exclude=[]){
 const batches=new Map()
 for(const o of [...group.children]){
  if(!o.isMesh||Array.isArray(o.material)||o.material.transparent||o.material.map||exclude.includes(o))continue
  const list=batches.get(o.material)??[];list.push(o);batches.set(o.material,list)
 }
 for(const [material,list] of batches){
  if(list.length<2)continue
  const geometries=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);if(!g.attributes.normal)g.computeVertexNormals();g.clearGroups();g.applyMatrix4(o.matrix);return g})
  const merged=mergeGeometries(geometries,false);for(const g of geometries)g.dispose()
  if(!merged)continue
  const mesh=new THREE.Mesh(merged,material);mesh.name='Batched: '+list.map(o=>o.name).join(' / ');group.add(mesh)
  for(const o of list){group.remove(o);o.geometry.dispose()}
 }
}
function buildBike(group,home,index,style){
 const classic=style==='classic',sport=style==='sport',naked=style==='naked'
 const color=classic?paint('Matte graphite',0x393d3d,.57):sport?paint('Motorsport white',0xf4f5f8):paint('Lime racing green',0x56c821)
 const stripe=classic?paint('Copper orange racing stripe',0xb95c27,.42):paint('Motorsport blue',0x174ba2)
 const accent=paint('Motorsport red',0xd41931),dark=paint('Graphite accents',0x12181d,.43)
 const rig=new THREE.Group();rig.name=classic?'Royal Enfield Classic 350':sport?'BMW S 1000 RR':'Kawasaki Z900';group.add(rig)
 const body=new THREE.Group();body.name='Leaning motorcycle chassis';rig.add(body)
 const frontLoc=[sport?.98:1.00,.29],steering=new THREE.Group();steering.name='Functional front forks and handlebars';steering.position.set(0,...frontLoc);body.add(steering)
 const wheel=wheels(body,steering,frontLoc,classic)
 const lowerFork=new THREE.Group();lowerFork.name='Sliding lower fork sleeves and front mudguard';steering.add(lowerFork)
 const suspensionLinks=[]
 const addLink=(start,end,material,radius,name,spring=false)=>{
  const root=new THREE.Group(),axis=new THREE.Vector3(...end).sub(new THREE.Vector3(...start)),length=axis.length();root.name=name;root.position.set(...start);root.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize());body.add(root)
  rod(root,material,[0,0,0],[0,length,0],radius,name)
  if(spring)for(let k=0;k<9;k++){const ring=add(root,new THREE.TorusGeometry(.040,.008,5,14),classic?black:copper,[0,length*k/8,0],'Rear shock spring');ring.rotation.x=Math.PI/2}
  suspensionLinks.push({root,baseAxis:axis,restLength:length,scratch:new THREE.Vector3()})
 }

 // Frame and radiator follow the physical axle/steering geometry.
 const frameMat=classic?black:naked?rgb(0x253230,.6,.6):aluminum
 for(const side of [-1,1]){
  const x=side*.137
  rod(body,frameMat,[x,.92,.27],[x,.52,-.22],.031,'Load-bearing main frame');rod(body,frameMat,[x,.52,-.22],[x,.78,-.48],.029,'Rear subframe');rod(body,frameMat,[x,.78,-.48],[x,.91,.27],.023,'Upper frame')
  addLink([x,.47,-.29],[side*.093,RADIUS,-WHEELBASE/2],aluminum,.051,'Articulated rear swingarm')
  addLink([x,.72,-.49],[side*.10,.36,-.70],black,.029,'Compressing rear shock',true)
  // Real control surfaces follow pivot from the top triple clamp to the axle.
  const top=[side*.115,0,0],bottom=[side*.106,RADIUS-frontLoc[0],WHEELBASE/2-frontLoc[1]]
  rod(steering,aluminum,top,bottom,.028,'Telescopic fork stanchion');rod(lowerFork,sport?copper:classic?black:aluminum,[side*.114,-.18,.115],bottom,.043,'Lower fork assembly')
  rod(steering,black,[side*.11,-.08,.055],[side*.20,sport?.010:.13,sport?-.025:-.07],.023,'Handlebar riser')
  rod(steering,aluminum,[side*.20,sport?.010:.13,sport?-.025:-.07],[side*(sport?.32:.365),sport?-.012:.14,sport?-.12:-.15],.019,'Clip-on / handlebar')
  const gripX=side*(sport?.32:.365),gripY=sport?-.012:.14,gripZ=sport?-.12:-.15
  const grip=cyl(steering,rubber,[gripX,gripY,gripZ],.026,.026,.115,'Rubber handle grip');grip.rotation.y=side*.24
  rod(steering,aluminum,[gripX-side*.055,gripY-.025,gripZ+.025],[gripX+side*.061,gripY-.025,gripZ+.028],.010,'Front brake / clutch lever')
  const mirrorX=side*(sport?.35:.43),mirrorY=sport?.16:.31,mirrorZ=sport?.28:.02
  rod(steering,black,[side*.23,gripY,gripZ],[mirrorX,mirrorY,mirrorZ],.013,'Rear view mirror stem')
  const mir=ellipsoid(steering,dark,[mirrorX,mirrorY,mirrorZ],[sport?.102:.083,.035,.043],'Mirror housing');mir.rotation.z=side*-.21
  ellipsoid(steering,aluminum,[mirrorX,mirrorY,mirrorZ-.027],[.067,.027,.013],'Reflective mirror')
 }
 const grips=[1,-1].map(side=>{const o=new THREE.Object3D();o.name='Rider hand on real grip';o.position.set(side*(sport?.32:.365),sport?-.012:.14,sport?-.12:-.15);steering.add(o);return o})
 const footZ=sport?-.39:classic?-.11:-.24,footY=sport?.38:.34
 const feet=[1,-1].map(side=>{rod(body,aluminum,[side*.13,footY,footZ],[side*.285,footY,footZ],.023,'Rider footrest mount');cyl(body,rubber,[side*.245,footY+.015,footZ],.028,.028,.12,'Ribbed foot peg');const o=new THREE.Object3D();o.position.set(side*.25,footY+.04,footZ);body.add(o);return o})
 const standFoot=feet[0].position.clone()
 const tankY=classic?.945:sport?.94:1.02
 const tank=loft(body,[[-.32,tankY-.09,.02,.04,.8],[-.23,tankY-.025,classic?.17:.205,.105,.83],[.02,tankY,classic?.19:.22,.144,.90],[.26,tankY+.014,classic?.18:.205,.13,.90],[.42,tankY-.036,.10,.073,.84],[.45,tankY-.052,.018,.02,.8]],[color,classic?stripe:dark],classic?'Classic 350 teardrop painted tank':'Sculpted aerodynamic fuel tank',(t,a)=>Math.abs(a-Math.PI/2)<(classic?.24:.32)?1:0)
 cyl(body,aluminum,[0,tankY+.153,.035],.061,.061,.012,'Flush fuel tank cap','y')
 const saddleY=classic?.86:sport?.86:.88
 loft(body,[[-.72,saddleY+.025,.055,.026,.8],[-.60,saddleY+.018,.15,.044,.8],[-.35,saddleY,.182,.047,.8],[-.20,saddleY-.003,.126,.036,.8],[-.12,saddleY-.004,.03,.017,.8]],seatMat,'Contoured rider saddle')
 const tail=loft(body,[[-1.02,saddleY+(sport?.16:.04),.035,.023,.7],[-.88,saddleY+(sport?.13:.03),.12,.052,.7],[-.65,saddleY+.035,.19,.06,.78],[-.47,saddleY-.065,.145,.048,.73]],classic?seatMat:color,'Raised tail body and cowl')
 if(classic)loft(body,[[-.96,.87,.02,.027,.75],[-.87,.87,.145,.052,.76],[-.65,.88,.17,.055,.76],[-.56,.88,.02,.02,.7]],seatMat,'Separate classic pillion seat')
 else loft(body,[[-.92,saddleY+.15,.04,.018,.7],[-.80,saddleY+.13,.115,.022,.7],[-.62,saddleY+.085,.13,.029,.7],[-.55,saddleY+.065,.02,.02,.7]],seatMat,'Sport pillion pad')
 const frontFender=fender(lowerFork,classic?color:sport?color:dark,WHEELBASE/2-frontLoc[1],.363,.126,'Front wheel sculpted fender',false,classic?stripe:null);frontFender.position.y=-frontLoc[0]
 fender(body,classic?color:dark,-WHEELBASE/2,.37,classic?.14:.12,'Rear wheel sculpted fender',true,classic?stripe:null)
 if(classic){
  engineBlock(body,false,true)
  attachMechanical(body,'classicEngine',black,m=>{m.position.y=-.02})
  // Donor wire spokes are omitted; the requested alloy rims are separate.
  for(const side of [-1,1]){rod(steering,black,[side*.112,-.055,.035],[side*.092,.143,.285],.025,'Headlamp bracket tied to fork');rod(steering,black,[side*.11,.015,.0],[side*.04,.181,.055],.022,'Speedometer support')}
  const lightFront=[0,.137,.28];cyl(steering,black,lightFront,.115,.123,.15,'Classic round headlamp nacelle','z');cyl(steering,aluminum,[0,.137,.363],.115,.115,.021,'Headlamp metallic bezel','z');cyl(steering,headlight,[0,.137,.379],.101,.101,.012,'Round LED headlight','z')
  cyl(steering,black,[0,.205,.055],.078,.078,.045,'Classic analog speedometer','y');rod(steering,black,[0,.045,.03],[0,.18,.055],.035,'Instrument stalk');cyl(steering,aluminum,[0,.231,.055],.073,.073,.008,'Speedometer bezel','y')
  for(const side of [-1,1])badge(body,'ROYAL ENFIELD',side*.193,tankY,.075,.27,.08,side*Math.PI/2,'#d4a079');loft(body,[[-.50,.62,.09,.04,.8],[-.32,.62,.20,.12,.6],[-.12,.63,.20,.105,.6],[-.02,.67,.10,.055,.7]],dark,'Classic black toolbox side panel')
 }else{
  engineBlock(body,sport,false)
  if(sport)for(const [key,d] of Object.entries(data.sportMechanical)){const mesh=meshData(d,black,key+' source sports housing');body.add(mesh)}
  box(body,black,[0,.57,.35],[.32,.28,.056],'Engine radiator');for(let i=0;i<14;i++)box(body,aluminum,[0,.444+i*.018,.381],[.30,.004,.005],'Radiator cooling mesh line')
  // BMW white motorsport full fairing, sharply tapering chin and LED nose;
  // Z900 remains naked with angular shrouds and exposed engine + headers.
  if(sport){
   const fairing=loft(body,[[-.49,.53,.035,.055,.67],[-.28,.59,.18,.235,.68],[-.02,.62,.275,.29,.69],[.22,.66,.305,.31,.7],[.43,.70,.25,.22,.78],[.64,.76,.16,.07,.78],[.72,.79,.025,.025,.8]],[color,stripe,accent,dark],'White blue red BMW sculpted full fairing',(t,a)=>{const s=Math.sin(a);return s<-.55?3:s<-.15&&t<.7?1:s>.24&&s<.48&&t>.27&&t<.80?2:0})
   fairing.name='Sport full fairing';for(const s of [-1,1])badge(body,'S 1000 RR',s*.306,.77,.19,.22,.070,s*Math.PI/2,'#172943')
  }else{
   // The solid Z900 radiator shroud and recessed trim are supplied by its model-specific kit.
   for(const s of [-1,1])badge(body,'Z900',s*.225,1.01,.035,.13,.047,s*Math.PI/2,'#edf5e9')
  }
  const nose=loft(body,sport?[[.24,.97,.12,.06,.64],[.48,.97,.23,.10,.63],[.73,.93,.245,.11,.58],[.89,.875,.20,.08,.50],[.96,.85,.13,.04,.50],[1.0,.845,.02,.014,.58]]:[[.22,1.00,.095,.05,.60],[.35,.97,.14,.10,.52],[.47,.91,.17,.096,.48],[.57,.86,.12,.075,.48],[.61,.83,.025,.043,.5]],color,sport?'BMW sharp shark nose':'Z900 angular headlight surround')
  // Conform each headlamp lens to the actual sculpted fascia. Project the
  // curved outline from in front, then offset a few millimetres so the
  // housing doesn't disappear into its own painted panel.
  nose.updateWorldMatrix(true,false)
  const lampRay=new THREE.Raycaster(),nosePoint=(x,y,fallback,lift)=>{const start=body.localToWorld(new THREE.Vector3(x,y,2)),end=body.localToWorld(new THREE.Vector3(x,y,0));lampRay.set(start,end.sub(start).normalize());const hit=lampRay.intersectObject(nose,false)[0];return [x,y,(hit?body.worldToLocal(hit.point.clone()).z:fallback)+lift]}
  const fasciaPatch=(points,mat,name,lift)=>{
   const n=7,p=[],ix=[],lerp=THREE.MathUtils.lerp
   for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=i/n,b=j/n,xyz=[0,1,2].map(k=>lerp(lerp(points[0][k],points[1][k],b),lerp(points[3][k],points[2][k],b),a));p.push(...nosePoint(...xyz,lift))}
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return add(body,g,mat,[0,0,0],name)
  }
  for(const side of [-1,1]){
   const y=sport?.887:.903, z=sport?.94:.56
   fasciaPatch([[side*.025,y-.030,z],[side*.142,y-.019,z-.035],[side*.151,y+.027,z-.10],[side*.08,y+.042,z-.005]],dark,'Recessed black LED headlamp aperture',.014)
   fasciaPatch([[side*.043,y-.015,z],[side*.126,y-.003,z-.025],[side*.137,y+.012,z-.07],[side*.067,y+.017,z]],headlight,'Angular split LED headlamp',.019)
   // Model-specific fitted carbon side surrounds replace the old flat intersecting intake triangles.
  }
  if(sport){fasciaPatch([[-.050,.853,.99],[.050,.853,.99],[.025,.828,.96],[-.025,.828,.96]],dark,'Central ram air vent',.021);racingScreen(body,glass)}
  box(body,black,[0,1.035,.27],[.22,.055,.13],'Digital dash housing');badge(body,'0   1',0,1.068,.24,.18,.052,Math.PI,'#e7f3ff','#101827')
  if(naked)nose.name='Fixed Kawasaki angular front fascia'
 }
 const lampMat=rearLight(),lamps=[]
 const tailY=saddleY+(sport?.145:.045);rod(body,black,[0,tailY-.012,-.88],[0,.68,-1.01],.029,'Rear mudguard and licence bracket');rod(body,black,[-.17,tailY-.055,-.95],[.17,tailY-.055,-.95],.016,'Rear turn signal bracket')
 if(classic){lamps.push(cyl(body,lampMat,[0,tailY-.040,-.986],.062,.062,.022,'Round rear brake light','z'));for(const side of [-1,1])ellipsoid(body,amber,[side*.17,tailY-.055,-.95],[.032,.028,.025],'Rear indicator')}
 else {patch(body,[[-.041,tailY-.018,-1.019],[.041,tailY-.018,-1.019],[.052,tailY+.012,-1.009],[-.052,tailY+.012,-1.009]],lampMat,'Integrated angular rear brake light');lamps.push(body.children.at(-1));for(const side of [-1,1])ellipsoid(body,amber,[side*.17,tailY-.055,-.95],[.028,.014,.022],'Rear indicator')}
 box(body,black,[0,.67,-1.012],[.17,.075,.022],'Rear number plate mount');badge(body,classic?'CLASSIC':sport?'S1000RR':'Z900',0,.67,-1.026,.15,.060,Math.PI,'#17212a','#f8f7f0')
 const customBodyKit=makeMotorcycleBodyKit(body,{style,color,stripe,accent,dark})
 const riderAnchor=new THREE.Object3D();riderAnchor.name='Motorcycle rider ground frame';body.add(riderAnchor)
 const pelvisAnchor=new THREE.Object3D();pelvisAnchor.name='Physical rider saddle anchor';pelvisAnchor.position.set(0,saddleY+.12,-.37);body.add(pelvisAnchor)
 const car=Object.assign(newCar(home),{kind:'motorcycle',bikeStyle:style,index,rpm:driveProfile(index).idle,label:rig.name,rig,body,steering,wheels:wheel,lamps,flames:[],grips,feet,riderAnchor,pelvisAnchor,wheelRadius:RADIUS,halfLength:1.14,halfWidth:.54,customBodyKit,lowerFork,suspensionLinks,motionFx:makeMotorcycleMotionFx(rig,wheel),coachwork:{contactMesh:sport?body.getObjectByName('Sport full fairing'):tank,contactMeshes:[tank,tail]},standFoot})
 batchStatic(body,[...lamps,...car.coachwork.contactMeshes,car.coachwork.contactMesh]);batchStatic(steering);batchStatic(lowerFork);for(const link of suspensionLinks)batchStatic(link.root);for(const w of wheel)batchStatic(w.spin)
 return car
}
export function makeMotorcycles(parent,homes){return homes.map((h,i)=>buildBike(parent,h,5+i,['sport','classic','naked'][i]))}
export function updateMotorcyclePose(car,groundY,frontGround,backGround,dt=1/60){
 car.rig.position.set(car.x,groundY,car.z);car.rig.rotation.y=car.heading
 // A moving motorcycle leans into the turn and returns upright at low speed;
 // the steering geometry and both actual wheels share the chassis rotation.
 const v=Math.abs(car.speed)
 car.body.rotation.x=-Math.atan2(frontGround-backGround,WHEELBASE)
 car.body.rotation.z=car.steer*Math.min(.50,v*.029)*(1-(car.reverseBlend??0))
 car.steering.rotation.y=-car.steer*(.36/(1+v*.10))
 car.body.position.y=0
 for(const w of car.wheels){w.pivot.position.copy(w.restPosition);w.spin.rotation.x=car.wheelSpin*.36/car.wheelRadius}
 if(car.motionFx){
  const fx=car.motionFx
  updateSuspension(car,dt)
  if(Math.abs(fx.front)+Math.abs(fx.rear)>.00001){
   for(const [i,w] of car.wheels.entries()){w.pivot.updateWorldMatrix(true,false);fx.targets[i].setFromMatrixPosition(w.pivot.matrixWorld)}
   car.body.position.y=-(fx.front+fx.rear)/2
   car.body.rotation.x+=Math.atan2(fx.front-fx.rear,WHEELBASE)
   for(const [i,w] of car.wheels.entries()){w.pivot.parent.updateWorldMatrix(true,false);w.pivot.position.copy(w.pivot.parent.worldToLocal(fx.targets[i]))}
  }
  const front=car.wheels.find(w=>w.front),rear=car.wheels.find(w=>!w.front)
  car.lowerFork.position.copy(front.pivot.position).sub(front.restPosition)
  fx.targets[0].copy(rear.pivot.position).sub(rear.restPosition)
  for(const link of car.suspensionLinks)fitShockToDelta(link,fx.targets[0])
  updateMotorcycleEffects(car,groundY,frontGround,backGround,WHEELBASE)
 }
 // At a stop a rider supports the bike on one foot. During movement the
 // target blends back to its real footpeg, preserving continuous IK.
 const parked=1-THREE.MathUtils.smoothstep(v,.04,1.9)
 const reverse=car.occupied?(car.reverseBlend??0):0
 for(let i=0;i<2;i++){
  const f=car.feet[i],side=i===0?1:-1
  f.position.copy(car.standFoot);f.position.x*=side
  if(i===0)f.position.lerp(new THREE.Vector3(.32,.025,-.35),parked*(car.occupied?1:0))
  if(reverse){
   // A stance foot moves forward relative to the bike at the same rate
   // as it rolls backward. The opposite foot lifts and returns rearward.
   const phase=((car.reversePhase??0)+i*.5)%1,stance=phase<.60,u=stance?phase/.60:(phase-.60)/.40
   const z=-.37+(stance?(-.204+.408*u):(.204-.408*u)),lift=stance?0:Math.sin(u*Math.PI)*.085
   f.position.lerp(new THREE.Vector3(side*.34,.018+lift,z),reverse)
  }
 }
 for(const lamp of car.lamps){lamp.material.emissive.setHex(car.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=car.braking?1.8:.3}
}
