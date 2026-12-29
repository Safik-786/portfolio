import * as THREE from 'three'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { palette, rooms, roomItems, departments, corridor } from './worldData.js'
import { DOOR_HALF_WIDTH, TOWER_HEIGHT } from './towerJourney.js'
import { stepOfficeDoor } from './officeDoors.js'
import { exhibitScreen, exhibitPlaque } from './galleryPreview.js'

const p=palette
const m = (color, extra={}) => new THREE.MeshStandardMaterial({color, roughness:.78, ...extra})
function texture(kind){
 const c=document.createElement('canvas'); c.width=c.height=256; const ctx=c.getContext('2d')
 ctx.fillStyle=kind==='wood'?'#a98258':'#ddd0bb';ctx.fillRect(0,0,256,256)
 let seed=17;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<600;i++){
  const x=rand()*256,y=rand()*256, a=.015+rand()*.08
  ctx.strokeStyle=kind==='wood'?`rgba(52,25,4,${a})`:`rgba(105,84,57,${a})`
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+(rand()-.5)*12,y+20,x+(rand()-.5)*10,y+(kind==='wood'?120:10));ctx.stroke()
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='wood'?2:4,kind==='wood'?2:4);return t
}
export function makeWorld(vegetation=null){
 const root=new THREE.Group(), materials={
  wall:m(p.porcelain), stone:m(0xffffff,{map:texture('stone'),roughness:.45}), oak:m(0xffffff,{map:texture('wood'),roughness:.6}), cream:m(p.cream), dark:m(p.charcoal), green:m(p.emerald), rust:m(p.rust), glass:m(0x92b6a1,{transparent:true,opacity:.3,roughness:.15,metalness:.12,depthWrite:false}),
  metal:m(0x8f7656,{metalness:.72,roughness:.32}), led:m(0xffe4b0,{emissive:0xffc883,emissiveIntensity:2}), windowGlazing:new THREE.MeshPhysicalMaterial({name:'Clear architectural exterior glazing',color:0xf0f9fb,transparent:true,opacity:.085,roughness:.04,metalness:0,depthWrite:false,side:THREE.FrontSide,clearcoat:1,clearcoatRoughness:.055,envMapIntensity:1.8}), screen:new THREE.MeshBasicMaterial({color:0x17342a}),
 }
 let released=false
 const loader=new THREE.TextureLoader()
 const pbr=(material,kind,repeat)=>{
  const files=kind==='oak'?[new URL('./assets/oak-diff.jpg',import.meta.url).href,new URL('./assets/oak-normal.jpg',import.meta.url).href,new URL('./assets/oak-rough.jpg',import.meta.url).href]:[new URL('./assets/stone-diff.jpg',import.meta.url).href,new URL('./assets/stone-normal.jpg',import.meta.url).href,new URL('./assets/stone-rough.jpg',import.meta.url).href]
  for(const [i,key] of ['map','normalMap','roughnessMap'].entries()){
   loader.load(files[i],t=>{
    if(released){t.dispose();return}
    t.colorSpace=i===0?THREE.SRGBColorSpace:THREE.NoColorSpace
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=4
    material[key]?.dispose();material[key]=t;material.needsUpdate=true
   },undefined,()=>{})
  }
  material.normalScale.set(.38,.38)
 }
 pbr(materials.oak,'oak',2);pbr(materials.stone,'stone',5)
 const gBox=new THREE.BoxGeometry(),gRound=new RoundedBoxGeometry(1,1,1,3,.09),gCylinder=new THREE.CylinderGeometry(1,1,1,24),gSphere=new THREE.SphereGeometry(1,12,8)
 const colliders=[],targets=[],floating=[],hanging=[],roomGroups={},roomShells={},deviceGroups=[],agencyChairs=[],agencySeats=[],cafeSeats=[],agencyDoors=[],entranceSeats=[]
 const box=(g,mat,x,y,z,w,h,d,rounded=false)=>{const o=new THREE.Mesh(rounded?gRound:gBox,typeof mat==='string'?materials[mat]:mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 const cylinder=(g,mat,x,y,z,r,h,rb=r)=>{let o=new THREE.Mesh(rb===r?gCylinder:new THREE.CylinderGeometry(r,rb,h,24),materials[mat]||mat);if(rb===r)o.scale.set(r,h,r);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
 const ball=(g,mat,x,y,z,sx,sy,sz,rot=0)=>{const o=new THREE.Mesh(gSphere,materials[mat]||mat);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.rotation.z=rot;g.add(o);o.castShadow=true;return o}
 const obstacle=(g,x,z,w,d)=>{const v=new THREE.Vector3(x,0,z);g.localToWorld(v);colliders.push([v.x-w/2,v.x+w/2,v.z-d/2,v.z+d/2])}
 const hotspot=(o,room,index)=>{o.userData.hotspot={room,index};targets.push(o);return o}
 function sign(g, text, x,y,z,w=3,h=.75, rot=0, bg='#173b2e', fg='#f8e7c9'){
  const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#b8a27a';ctx.lineWidth=6;ctx.strokeRect(10,10,c.width-20,c.height-20);ctx.fillStyle=fg;ctx.font='600 62px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text.slice(0,42),512,128,950)
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));mesh.position.set(x,y,z);mesh.rotation.y=rot;g.add(mesh);return mesh
 }
 function ceilingSlats(g,w,d,h){
  const count=Math.round(d*.62/.21),inst=new THREE.InstancedMesh(gBox,materials.oak,count),o=new THREE.Object3D()
  for(let i=0;i<count;i++){o.position.set(0,h-.24,-d*.31+i*.21);o.scale.set(w*.69,.065,.12);o.updateMatrix();inst.setMatrixAt(i,o.matrix)}g.add(inst);inst.receiveShadow=true
 }
 function pendant(g,x,y,z,r=.65){const o=ball(g,'led',x,y,z,r,.28,r);box(g,'dark',x,y+.53,z,.022,.85,.022);return o}
 function slattedCounter(g,x,z,w,h=1.45,d=1.25){
  box(g,'oak',x,h/2,z,w,h,d,true);box(g,'cream',x,h+.06,z,w+.13,.14,d+.14,true);box(g,'led',x,.1,z+d*.505,w-.12,.06,.045)
  const n=Math.round(w/.135),inst=new THREE.InstancedMesh(gBox,materials.oak,n),o=new THREE.Object3D()
  for(let i=0;i<n;i++){o.position.set(x-w/2+.07+i*.135,h*.51,z+d/2+.025);o.scale.set(.055,h*.92,.055);o.updateMatrix();inst.setMatrixAt(i,o.matrix)}g.add(inst);inst.castShadow=true;obstacle(g,x,z,w+.14,d+.14)
 }
 function banquette(g,x,z,w,rot=0){
  const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
  box(a,'rust',0,.32,0,w,.58,.95,true);box(a,'oak',0,.075,0,w-.12,.12,.87,true);box(a,'led',0,.13,-.46,w-.18,.035,.04)
  const n=Math.round(w/.34);for(let i=0;i<n;i++)box(a,'rust',-w/2+.18+i*.34,.88,.4,.32,.78,.31,true)
  box(a,'rust',-w/2+.15,.57,0,.3,.48,1,true);box(a,'rust',w/2-.15,.57,0,.3,.48,1,true)
  obstacle(g,x,z,Math.abs(Math.cos(rot))*w+Math.abs(Math.sin(rot))*1.1,Math.abs(Math.sin(rot))*w+Math.abs(Math.cos(rot))*1.1)
 }
 function lightRing(g,x,y,z,r=1){const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.045,6,48),materials.led);ring.rotation.x=Math.PI/2;ring.position.set(x,y,z);g.add(ring);box(g,'dark',x,y+.45,z,.02,.9,.02)}
 function slats(g,x,z,w,height=3.9,rot=0){const sl=new THREE.Group();sl.position.set(x,0,z);sl.rotation.y=rot;g.add(sl);const n=Math.round(w/.17), inst=new THREE.InstancedMesh(gBox,materials.oak,n);const dummy=new THREE.Object3D();for(let i=0;i<n;i++){dummy.position.set(-w/2+i*.17,height/2,0);dummy.scale.set(.075,height,.08);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)}sl.add(inst);inst.castShadow=true}
 function arch(g,x,y,z,w=4,h=3.1,rot=0){
  const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,Math.PI,false);s.lineTo(-w/2,0)
  const a=new THREE.Mesh(new THREE.ShapeGeometry(s,32),materials.green);a.position.set(x,y,z);a.rotation.y=rot;g.add(a)
  const rim=new THREE.Mesh(new THREE.TorusGeometry(w/2,.035,8,48,Math.PI),materials.led);rim.position.set(x,y+h-w/2,z+.03);rim.rotation.y=rot;g.add(rim)
 }
 function plant(g,x,z,s=1){
  const kind=g===roomGroups.entrance&&x<0?'hero':'kentia'
  vegetation?.add(g,kind,x,0,z,1.68*s,(x*1.9+z*.53)%Math.PI*2)
  obstacle(g,x,z,.7*s,.7*s)
 }
 function rug(g,x,z,w,d){box(g,'cream',x,.025,z,w,.045,d,true)}
 function sofa(g,x,z,w=3,mat='cream',rot=0){const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a);box(a,mat,0,.35,0,w,.55,1.05,true);box(a,mat,0,.83,.39,w,.66,.28,true);box(a,mat,-w/2+.1,.65,0,.23,.52,1.1,true);box(a,mat,w/2-.1,.65,0,.23,.52,1.1,true);for(let i=0;i<3;i++)box(a,'wall',(-1+i)*w/3,.75,.18,.44,.43,.24,true);obstacle(g,x,z,Math.abs(Math.cos(rot))*w+Math.abs(Math.sin(rot))*1.05,Math.abs(Math.sin(rot))*w+Math.abs(Math.cos(rot))*1.05)}
 function chair(g,x,z,rot=0,mat='cream'){const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a);box(a,mat,0,.48,0,.52,.12,.55,true);box(a,mat,0,.8,.24,.52,.5,.12,true);for(const xx of [-.2,.2])for(const zz of [-.2,.2])box(a,'oak',xx,.22,zz,.045,.43,.045);obstacle(g,x,z,.56,.56)}
 function coffee(g,x,z,r=.65){cylinder(g,'oak',x,.48,z,r,.12);cylinder(g,'metal',x,.22,z,.16,.44);cylinder(g,'oak',x,.08,z,.37,.1);obstacle(g,x,z,r*2,r*2)}
 function table(g,x,z,w=2.4,d=1.1){box(g,'oak',x,.78,z,w,.13,d,true);for(const xx of [-1,1])box(g,'oak',x+xx*w*.32,.38,z,.22,.74,d*.65,true);obstacle(g,x,z,w,d)}
 function windows(g,x,z,width,rot,height=4.2){
  const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
  const lower=.18,upper=height-.25,glassHeight=upper-lower,opening=width-1.25
  const count=Math.max(1,Math.ceil(opening/1.55)),bay=opening/count
  // Exterior façade: glass panels only, not an opaque wall or landscape image.
  for(let i=0;i<count;i++){
   const pane=box(a,'windowGlazing',-opening/2+(i+.5)*bay,lower+glassHeight/2,0,bay-.045,glassHeight,.026)
   pane.name='Transparent exterior window';pane.castShadow=false;pane.receiveShadow=false
  }
  for(let i=0;i<=count;i++)box(a,'dark',-opening/2+i*bay,lower+glassHeight/2,.035,.065,glassHeight+.045,.078)
  box(a,'dark',0,lower,.035,opening,.078,.09);box(a,'dark',0,upper,.035,opening,.078,.09)
  box(a,'dark',0,Math.min(1.45,height*.34),.035,opening,.05,.085)
  // Narrow masonry edge piers, sill and soffit frame the actual opening.
  for(const side of [-1,1])box(a,'wall',side*(opening/2+.3125),height/2,0,.625,height,.19)
  box(a,'wall',0,lower/2,0,opening,lower,.19);box(a,'wall',0,(upper+height)/2,0,opening,height-upper,.19)
 }

 function wall(g,x,z,w,d,height=4.3){box(g,'wall',x,height/2,z,w,height,d);obstacle(g,x,z,w,d)}
 // Shell: door opens toward the central corridor; no doorway collider.
 function shell(g,r){
  const [w,d]=r.size,h=r.id==='entrance'?5.6:4.2
  box(g,'stone',0,-.1,0,w,.2,d);box(g,'wall',0,h+.06,0,w,.15,d)
  box(g,'oak',0,h-.12,0,w*.72,.12,d*.66,true);ceilingSlats(g,w,d,h)
  for(const a of [-1,1]){box(g,'led',0,h-.19,a*d*.33,w*.72,.04,.045);box(g,'led',a*w*.36,h-.19,0,.045,.04,d*.66)}
  if(r.side){
   obstacle(g,r.side*w/2,0,.18,d);windows(g,r.side*(w/2-.04),0,d,-r.side*Math.PI/2,h)
   if(r.id==='agency'){
      const c=5,len=24,left=c-len/2-(-w/2),right=w/2-(c+len/2)
      for(const side of [-1,1]){
       wall(g,-w/2+left/2,side*d/2,left,.18,h)
       wall(g,c+len/2+right/2,side*d/2,right,.18,h)
       obstacle(g,c,side*d/2,len,.18)
       windows(g,c,side*(d/2-.04),len,side===1?Math.PI:0,h)
      }
     }else{wall(g,0,-d/2,w,.18,h);wall(g,0,d/2,w,.18,h)}
   const x=-r.side*w/2,opening=3.0,seg=(d-opening)/2
   for(const a of [-1,1])wall(g,x,a*(opening/2+seg/2),.18,seg,h)
   box(g,'oak',x,3.5,0,.22,1.4,opening)
   for(const a of [-1,1])box(g,'oak',x,1.4,a*opening/2,.27,2.8,.18)
   sign(g,r.name,x+r.side*.15,3.22,0,2.6,.55,r.side*Math.PI/2);sign(g,r.name,x-r.side*.15,3.22,0,2.6,.55,-r.side*Math.PI/2)
   if(r.id==='agency')slats(g,-19,-d/2+.15,20.5,3.9);else slats(g,0,-d/2+.15,w*.68,3.9)
  }else{
   wall(g,-w/2,0,.18,d,h);wall(g,w/2,0,.18,d,h)
   const liftOpening=DOOR_HALF_WIDTH*2+.25,liftSeg=(w-liftOpening)/2
   for(const a of [-1,1]){
    wall(g,a*(liftOpening/2+liftSeg/2),d/2,liftSeg,.18,h)
    windows(g,a*(liftOpening/2+liftSeg/2),d/2-.13,liftSeg-.28,Math.PI)
    box(g,'metal',a*liftOpening/2,1.63,d/2,.18,3.25,.22)
   }
   box(g,'dark',0,4.32,d/2,liftOpening+.24,2.25,.28)
   const seg=(w-4)/2;for(const a of [-1,1])wall(g,a*(2+seg/2),-d/2,seg,.18,h)
   box(g,'oak',0,4.5,-d/2,4,2.2,.22)
  }
 }
 const floor=new THREE.Group();floor.position.set(0,0,corridor.position[1]);root.add(floor)
 box(floor,'stone',0,-.1,0,6,.2,50);box(floor,'wall',0,4.3,0,6,.16,50);box(floor,'oak',0,4.12,0,3.5,.12,50)
 for(const a of [-1,1])box(floor,'led',a*1.7,4,0,.045,.045,50)
 wall(floor,0,-25,6,.18)
 // Room groups positioned physically adjacent to the corridor.
 for(const r of rooms){
  const architecture=new THREE.Group();architecture.name=r.name+' · permanent architecture';architecture.position.set(r.position[0],0,r.position[1]);root.add(architecture);architecture.updateMatrixWorld(true);roomShells[r.id]=architecture;shell(architecture,r)
  const interior=new THREE.Group();interior.name=r.name+' · interior furnishings';interior.position.copy(architecture.position);root.add(interior);interior.updateMatrixWorld(true);roomGroups[r.id]=interior
 }
 function entrance(g){
  arch(g,-7.79,.35,2.8,4.2,4.4,Math.PI/2)
  hotspot(sign(g,'SAFIK MAHAMMAD',-7.65,3.45,2.8,4.0,.75,Math.PI/2),'entrance',0)
  sign(g,'FULL STACK / AI APPLICATIONS',-7.65,2.60,2.8,3.8,.48,Math.PI/2)
  sign(g,'THE OBSERVATION STUDIO',0,4.42,-5.72,5.7,.66)
  rug(g,-4,1,4.8,3.6)
  for(const side of [-1,1]){
   const x=side*5,z=1,rot=side*Math.PI/2,material=side<0?'cream':'green'
   const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
   box(a,material,0,.23,0,3.0,.42,1.02,true);box(a,material,0,.46,0,2.76,.10,.99,true)
   box(a,material,0,.86,.39,3.0,.66,.28,true)
   for(const end of [-1,1])box(a,material,end*1.40,.61,0,.22,.43,1.10,true)
   for(let i=0;i<3;i++){
    box(a,'wall',(i-1)*.9,.77,.18,.43,.38,.22,true)
    const zz=z+(i-1)*.9
    entranceSeats.push({id:'grand-entrance-'+side+'-'+i,label:'Grand Entrance lounge seat',x:g.position.x+x,z:g.position.z+zz,heading:-side*Math.PI/2,approach:[g.position.x+side*4.20,g.position.z+zz],camera:[g.position.x+side*6.45,g.position.z+zz+.85],work:false,level:.09,floorY:TOWER_HEIGHT})
   }
   obstacle(g,x,z,1.04,3.03)
   coffee(g,side*2.80,1,.62)
  }
  plant(g,-6,4,1.4);plant(g,6,4,1.4)
  lightRing(g,0,4.65,0,1.9);lightRing(g,0,4.4,0,1.2);sign(g,'EXPLORE THE STUDIO',0,3.55,-5.82,3.6,.55)
 }
 function cafe(g){
  // Larger, clearly zoned café: coffee service, terracotta banquette,
  // communal table, an actual library lounge and a separate cocktail bar.

  banquette(g,-11.65,-.7,6.5,Math.PI/2)
  for(let i=0;i<3;i++){let z=-3.1+i*2.35;coffee(g,-10.1,z,.7);chair(g,-9.1,z,-Math.PI/2,'cream');pendant(g,-10.1,3.13,z,.45)}
  arch(g,-3.75,.3,-7.8,5.6,3.6)
  hotspot(sign(g,'DREAM CAFE',-3.75,3,-7.65,4.5,.66),'cafe',0)
  slattedCounter(g,-3.7,-5.75,6.3,1.35,1.25)
  box(g,'metal',-5.2,1.82,-5.75,.9,.75,.55,true);box(g,'dark',-5.2,1.81,-5.43,.7,.3,.08,true)
  box(g,'glass',-1.4,1.9,-5.72,1.35,.8,.55);box(g,'cream',-1.4,1.58,-5.72,1.32,.06,.53)
  for(let i=0;i<4;i++){cylinder(g,'wall',-3.9+i*.29,1.58,-5.42,.095,.19);cylinder(g,'metal',-3.9+i*.29,1.46,-5.42,.145,.04)}
  for(let y of [2.22,2.76,3.24]){box(g,'oak',.4,y,-7.57,3.8,.085,.36);box(g,'led',.4,y-.045,-7.4,3.7,.03,.035);for(let i=0;i<6;i++)cylinder(g,i%2?'cream':'metal',-1.12+i*.58,y+.15,-7.48,.09,.24)}
  rug(g,-2.0,1.7,6.0,4.3);table(g,-2.0,1.7,4.9,1.55)
  for(let i=0;i<4;i++){let x=-3.75+i*1.17;chair(g,x,.38,0,'cream');chair(g,x,3.05,Math.PI,'cream')}
  for(let x of [-3.30,-.65])pendant(g,x,3.1,1.7,.66)
  vegetation?.add(g,'small',-2,.85,1.7,.42,.6)
  const walnut=m(0x836046,{roughness:.74}),brass=m(0xb79a68,{metalness:.92,roughness:.29}),barStone=m(0x294f42,{roughness:.38,metalness:.08})
  const bookMats=[m(0x31584f),m(0xd5c2a3),m(0x9d573a),m(0x526279),m(0x79674b),m(0xe7dbcd)]
  const moss=m(0x51694d,{roughness:.94}),readingFabric=m(0xe3d6bc,{roughness:.94})
  // Built-in floor-to-ceiling library, with individual volumes and concealed lights.
  const shelfX=7.05,shelfZ=7.55,shelfWidth=8.15
  box(g,walnut,shelfX,1.78,shelfZ,shelfWidth,3.55,.48,true)
  box(g,'dark',shelfX,1.78,shelfZ-.255,shelfWidth-.15,3.35,.065)
  for(let v=0;v<=4;v++)box(g,walnut,shelfX-shelfWidth/2+v*shelfWidth/4,1.78,shelfZ-.32,.075,3.48,.60)
  for(let row=0;row<5;row++){
   const yy=.26+row*.64
   box(g,walnut,shelfX,yy,shelfZ-.37,shelfWidth,.073,.66)
   box(g,'led',shelfX,yy-.036,shelfZ-.62,shelfWidth-.15,.029,.039)
   for(let bay=0;bay<4;bay++){
    let left=shelfX-shelfWidth/2+bay*shelfWidth/4+.15
    for(let k=0;k<8;k++){
     const bw=.13+((k+bay)%3)*.035,bh=.29+((row*3+k)%4)*.055
     box(g,bookMats[(k+row+bay)%bookMats.length],left+bw/2,yy+.04+bh/2,shelfZ-.39,bw,bh,.28)
     if(k%3===0)box(g,brass,left+bw/2,yy+.10,shelfZ-.538,bw-.02,.013,.015)
     left+=bw+.024
    }
    // A small botanical ornament or ceramic bookend finishes each bay.
    const xx=shelfX-shelfWidth/2+(bay+.88)*shelfWidth/4
    if((row+bay)%3===0)vegetation?.add(g,'small',xx,yy+.05,shelfZ-.37,.39,row*.8+bay)
   }
  }
  obstacle(g,shelfX,shelfZ-.25,shelfWidth,.83)
  hotspot(sign(g,'THE READING ROOM',shelfX,3.75,7.09,4.4,.44,Math.PI,'#243b31','#f9e6bd'),'cafe',2)
  rug(g,7.05,5.11,6.6,3.6)
  function readingChair(x,z,id){
   const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=Math.PI;g.add(a)
   box(a,walnut,0,.19,0,.88,.29,.86,true);box(a,readingFabric,0,.45,0,.96,.17,.91,true);box(a,readingFabric,0,.88,.37,.97,.79,.21,true)
   for(const side of [-1,1])box(a,readingFabric,side*.44,.59,0,.16,.38,.86,true)
   box(a,moss,0,.65,.20,.55,.44,.19,true)
   obstacle(g,x,z,1.06,1.0)
   cafeSeats.push({id,label:'Reading chair',x:g.position.x+x,z:g.position.z+z,heading:0,approach:[g.position.x+x,g.position.z+z-.82],camera:[g.position.x+x-.9,g.position.z+z-1.7],work:false,level:.09,floorY:TOWER_HEIGHT})
  }
  readingChair(5.04,4.87,'reading-west');readingChair(9.02,4.87,'reading-east')
  coffee(g,7.08,5.18,.56);cylinder(g,'cream',7.08,.63,5.18,.11,.17);box(g,'dark',7.24,.58,5.17,.27,.04,.35,true)
  hotspot(sign(g,'NOTEBOOK',7.08,1.0,5.19,1.18,.31),'cafe',1)
  hotspot(sign(g,'FUTURE AMBITIONS',-7.8,2.5,-7.68,2.9,.50),'cafe',3)
  pendant(g,5.04,3.20,4.85,.51);pendant(g,9.02,3.20,4.85,.51)
  // Cocktail and mocktail section: separate bar counter, lit display,
  // bronze stools, glassware and orderly bottles; clear aisle around it.
  const barX=7.2,barZ=-5.55
  slattedCounter(g,barX,barZ,7.0,1.16,1.28)
  box(g,barStone,barX,1.27,barZ,7.14,.13,1.37,true)
  box(g,brass,barX,.22,barZ+.73,6.67,.078,.072,true)
  for(const x of [barX-3.15,barX+3.15])box(g,brass,x,.48,barZ+.68,.07,.55,.075,true)
  arch(g,barX,.3,-7.8,6.45,3.65)
  hotspot(sign(g,'COCKTAIL & MOCKTAIL BAR',barX,3.55,-7.64,5.7,.52),'cafe',4)
  const glassBottle=[m(0x5f8a72,{transparent:true,opacity:.78,roughness:.16,metalness:.08}),m(0xb97c46,{transparent:true,opacity:.83,roughness:.13}),m(0x627c8e,{transparent:true,opacity:.82,roughness:.16}),m(0xddd1a8,{transparent:true,opacity:.7,roughness:.12})]
  for(let row=0;row<3;row++){
   const yy=1.75+row*.59
   box(g,walnut,barX,yy,-7.5,6.35,.075,.47);box(g,'led',barX,yy-.045,-7.24,6.18,.03,.045)
   for(let k=0;k<12;k++){
    const x=barX-2.80+k*.51,r=.075+(k%3)*.023,h=.25+(k%4)*.047
    cylinder(g,glassBottle[(k+row)%4],x,yy+.04+h/2,-7.38,r,h)
    cylinder(g,glassBottle[(k+row)%4],x,yy+.04+h+.068,-7.38,r*.46,.135)
    cylinder(g,brass,x,yy+.04+h+.143,-7.38,r*.49,.025)
    box(g,'cream',x,yy+.04+h*.54,-7.38+r*.91,r*1.45,.12,.012)
   }
  }
  cylinder(g,'metal',barX-2.20,1.51,barZ,.14,.38,.15);cylinder(g,'metal',barX-2.20,1.75,barZ,.08,.105)
  for(let k=0;k<4;k++){const x=barX+.55+k*.33;cylinder(g,'glass',x,1.46,barZ,.065,.22,.105);cylinder(g,'metal',x,1.38,barZ,.016,.14);cylinder(g,'glass',x,1.345,barZ,.077,.026)}
  vegetation?.add(g,'small',barX+2.55,1.34,barZ,.45,.9)
  for(let k=0;k<4;k++){
   const x=barX-2.4+k*1.6,z=-4.02
   cylinder(g,brass,x,.30,z,.053,.58);cylinder(g,brass,x,.075,z,.29,.08)
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.24,.018,6,24),brass);ring.rotation.x=Math.PI/2;ring.position.set(x,.28,z);g.add(ring)
   cylinder(g,'rust',x,.72,z,.32,.15);obstacle(g,x,z,.70,.70)
   cafeSeats.push({id:'bar-stool-'+k,label:'Cocktail bar stool',x:g.position.x+x,z:g.position.z+z,heading:Math.PI,approach:[g.position.x+x,g.position.z+z+.73],camera:[g.position.x+x+.95,g.position.z+z+1.52],work:false,level:.35,floorY:TOWER_HEIGHT})
  }
  for(const x of [5.12,7.24,9.28])pendant(g,x,3.10,barZ,.48)
  plant(g,-11.55,6.25,1.25);plant(g,12.0,6.2,1.25);plant(g,11.9,-6.5,1.1)
 }

 // Communal studio: four premium 8-seat islands, wide circulation aisles,
 // soft upholstery and one open aluminium laptop per seat.
 function agency(g){
  const pearl=m(0xe9e4dc,{roughness:.48}),walnut=m(0x8b6045,{roughness:.63}),graphite=m(0x292d30,{roughness:.8})
  const aluminum=m(0xc3cbd0,{metalness:.82,roughness:.28}),rubber=m(0x252a2c,{roughness:.95})
  const chairFabric=[m(0x183f39,{roughness:.93}),m(0x30343d,{roughness:.88}),m(0xbca993,{roughness:.92}),m(0x435449,{roughness:.92})]
  const screenTextures=[...departments,['CEO office'],['Manager office'],['HR office'],['Strategy room'],['Collaboration room']].map(([name],i)=>{
   const c=document.createElement('canvas');c.width=640;c.height=400;const ctx=c.getContext('2d')
   const wallpaper=ctx.createLinearGradient(0,0,640,400)
   wallpaper.addColorStop(0,['#23486e','#294349','#44376b','#7c4a55','#23354f'][i%5]);wallpaper.addColorStop(1,'#0c182d')
   ctx.fillStyle=wallpaper;ctx.fillRect(0,0,640,400)
   ctx.fillStyle='#dce5ed';ctx.fillRect(0,0,640,20);ctx.font='600 11px sans-serif';ctx.fillStyle='#283245';ctx.fillText('Studio   File   Edit   View   Window',12,14)
   ctx.fillStyle='#17212e';ctx.fillRect(36,44,568,290)
   ctx.fillStyle='#303c4a';ctx.fillRect(36,44,568,29)
   for(let k=0;k<3;k++){ctx.fillStyle=['#ff6058','#ffbd2d','#28c840'][k];ctx.beginPath();ctx.arc(50+k*17,58,5,0,Math.PI*2);ctx.fill()}
   ctx.fillStyle='#e5ecee';ctx.font='600 19px sans-serif';ctx.fillText(name,58,103,520)
   ctx.fillStyle='#a7c9d5';ctx.font='15px monospace';ctx.fillText('workspace / collaboration',58,134)
   for(let k=0;k<9;k++){ctx.fillStyle=['#7c9bcc','#d0ad7b','#94c3ac'][k%3];ctx.fillRect(62+(k%3)*12,155+k*15,85+(k*41)%230,5)}
   ctx.fillStyle='#62778a';ctx.fillRect(380,137,202,180)
   ctx.fillStyle='#1e364c';ctx.fillRect(390,147,182,160)
   ctx.fillStyle='#e0e9f1';ctx.font='600 13px sans-serif';ctx.fillText('PROJECT OVERVIEW',400,166)
   for(let k=0;k<4;k++){ctx.fillStyle='#284f63';ctx.fillRect(400,180+k*28,160,22);ctx.fillStyle='#a3caca';ctx.fillRect(412,189+k*28,65+k*12,4)}
   ctx.fillStyle='rgba(230,240,248,.56)';ctx.fillRect(208,354,224,34)
   for(let k=0;k<7;k++){ctx.fillStyle=['#307bdb','#45a6a1','#dc655b','#535fd3','#daaa43','#359c73','#4b5f7e'][k];ctx.fillRect(218+k*30,359,22,24)}
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace
   return new THREE.MeshBasicMaterial({map:t})
  })
  const deskTexture=(()=>{
   const c=document.createElement('canvas');c.width=512;c.height=320;const ctx=c.getContext('2d')
   ctx.fillStyle='#bdc5cc';ctx.fillRect(0,0,512,320)
   ctx.fillStyle='#29313a';ctx.fillRect(28,19,456,177)
   for(let row=0;row<5;row++)for(let col=0;col<13;col++){ctx.fillStyle='#111820';ctx.fillRect(33+col*34,24+row*34,29,28);ctx.fillStyle='#7c8794';ctx.fillRect(40+col*34,30+row*34,11,2)}
   ctx.fillStyle='#a9b3bd';ctx.fillRect(155,213,202,93);ctx.strokeStyle='#84929c';ctx.lineWidth=2;ctx.strokeRect(155,213,202,93)
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t})
  })()
  function slimLaptop(x,z,rot,department){
   const a=new THREE.Group();a.position.set(x,.895,z);a.rotation.y=rot;g.add(a)
   box(a,aluminum,0,.024,0,.79,.048,.55,true)
   const keyboard=new THREE.Mesh(new THREE.PlaneGeometry(.74,.50),deskTexture);keyboard.rotation.x=-Math.PI/2;keyboard.position.set(0,.050,.01);a.add(keyboard)
   const lid=new THREE.Group();lid.position.set(0,.053,-.25);lid.rotation.x=-.13;a.add(lid)
   box(lid,graphite,0,.242,0,.79,.49,.036,true)
   box(lid,aluminum,0,.242,-.022,.806,.50,.02,true)
   const display=new THREE.Mesh(new THREE.PlaneGeometry(.738,.438),screenTextures[department]);display.position.set(0,.243,.021);lid.add(display);hotspot(display,'agency',department)
  }
  function swivelChair(x,z,rot,i,dept,fabric=null){
   const base=new THREE.Group();base.position.set(x,0,z);base.rotation.y=rot;g.add(base)
   const seat=new THREE.Group();base.add(seat);const upholstery=fabric||chairFabric[i%chairFabric.length]
   cylinder(base,aluminum,0,.24,0,.055,.39)
   const spokes=new THREE.InstancedMesh(gBox,aluminum,5),casters=new THREE.InstancedMesh(gCylinder,rubber,5),dummy=new THREE.Object3D()
   for(let k=0;k<5;k++){
    const a=k*Math.PI*2/5;dummy.position.set(Math.sin(a)*.20,.105,Math.cos(a)*.20);dummy.rotation.set(0,a,0);dummy.scale.set(.06,.055,.42);dummy.updateMatrix();spokes.setMatrixAt(k,dummy.matrix)
    dummy.position.set(Math.sin(a)*.39,.072,Math.cos(a)*.39);dummy.rotation.set(Math.PI/2,a,0);dummy.scale.set(.085,.072,.085);dummy.updateMatrix();casters.setMatrixAt(k,dummy.matrix)
   }base.add(spokes,casters);spokes.castShadow=true;casters.castShadow=true
   box(seat,graphite,0,.43,0,.60,.10,.63,true);box(seat,upholstery,0,.515,-.025,.57,.13,.58,true)
   const back=box(seat,graphite,0,.97,.26,.62,.90,.12,true);back.rotation.x=.08
   const cushion=box(seat,upholstery,0,.99,.205,.49,.80,.11,true);cushion.rotation.x=.08
   box(seat,upholstery,0,1.43,.27,.34,.22,.16,true);box(seat,upholstery,0,.72,.16,.36,.19,.14,true)
   for(const side of [-1,1]){
    box(seat,graphite,side*.35,.65,.01,.07,.29,.08,true)
    box(seat,graphite,side*.35,.79,-.01,.14,.075,.36,true)
    const wing=box(seat,upholstery,side*.25,1.16,.22,.14,.43,.22,true);wing.rotation.z=side*.13
   }
   hotspot(cushion,'agency',dept);agencyChairs.push({seat,base,department:dept})
   obstacle(g,x,z,.86,.86)
  }
  function sharedTable(x,z,tableIndex,theme=null){
   const length=6.2,depth=1.85
   if(theme)box(g,theme.rug,x,.025,z,7.9,.045,4.9,true);else rug(g,x,z,7.9,4.9)
   const a=new THREE.Group();a.position.set(x,0,z);g.add(a)
   box(a,theme?.base||walnut,0,.74,0,length,.18,depth,true)
   box(a,theme?.top||pearl,0,.85,0,length+.07,.11,depth+.07,true)
   for(const xx of [-1,1]){
    box(a,theme?.base||walnut,xx*2.02,.37,0,.52,.69,1.35,true)
    box(a,theme?.trim||'metal',xx*2.02,.08,0,.66,.08,1.42,true)
   }
   if(theme){for(const side of [-1,1])box(a,theme.trim,0,.802,side*(depth/2-.025),length-.12,.023,.045,true)} 
   box(a,graphite,0,.91,0,2.65,.04,.32,true)
   for(let k=0;k<3;k++){
    const xx=(k-1)*.8;vegetation?.add(a,'small',xx,.93,0,.38,k*.7)
   }
   obstacle(g,x,z,length+.13,depth+.13)
   let station=0
   const deptFor=()=>theme?(station+tableIndex)%departments.length:tableIndex===3?(station%2?4:3):tableIndex
   for(const side of [-1,1])for(const dx of [-2.05,0,2.05]){
    const dept=deptFor(),rot=side===1?0:Math.PI
    swivelChair(x+dx,z+side*1.57,rot,tableIndex,dept,theme?.fabric)
    if(theme)agencySeats.push({id:'central-workstation-'+tableIndex+'-'+station,label:theme.label+' workstation',x:g.position.x+x+dx,z:g.position.z+z+side*1.57,heading:side===1?Math.PI:0,approach:[g.position.x+x+dx,g.position.z+z+side*2.43],camera:[g.position.x+x+dx+.6,g.position.z+z+side*2.50],work:true,level:.10,floorY:TOWER_HEIGHT})
    slimLaptop(x+dx,z+side*.54,rot,dept);station++
   }
   for(const side of [-1,1]){
    const dept=deptFor(),rot=side*Math.PI/2
    swivelChair(x+side*3.78,z,rot,tableIndex,dept,theme?.fabric)
    if(theme)agencySeats.push({id:'central-workstation-'+tableIndex+'-'+station,label:theme.label+' workstation',x:g.position.x+x+side*3.78,z:g.position.z+z,heading:-side*Math.PI/2,approach:[g.position.x+x+side*4.58,g.position.z+z],camera:[g.position.x+x+side*4.58,g.position.z+z+.65],work:true,level:.10,floorY:TOWER_HEIGHT})
    slimLaptop(x+side*2.67,z,rot,dept);station++
   }
   // Linear floating light fitting over the table.
   box(g,'metal',x,3.63,z,4.6,.07,.22,true);box(g,'led',x,3.57,z,4.5,.06,.17,true)
   for(const side of [-1,1])box(g,'metal',x+side*1.86,3.90,z,.026,.56,.026)
  }
  // Four dining-style workstation islands form a two-by-two entrance hall.
  // Open landing and walkways lead into the glazed meeting-cabin wing.
  const islands=[[-23.2,-3.75],[-23.2,3.75],[-12.2,-3.75],[-12.2,3.75]]
  islands.forEach(([x,z],i)=>sharedTable(x,z,i))
  // Two contrasting premium collaborative islands in the glazed wing.
  const bronze=m(0xb79a70,{metalness:.8,roughness:.3})
  const centralIslands=[
   {x:-.70,label:'Emerald',top:m(0x254d43,{roughness:.32,metalness:.12}),base:m(0x49372e,{roughness:.55}),fabric:m(0xd6c2a3,{roughness:.82}),rug:m(0xc4d0c8),trim:bronze},
   {x:10.80,label:'Midnight',top:m(0x334860,{roughness:.31,metalness:.10}),base:m(0x534033,{roughness:.57}),fabric:m(0xb77e5b,{roughness:.83}),rug:m(0xd8cfc5),trim:bronze}
  ]
  centralIslands.forEach((theme,i)=>sharedTable(theme.x,0,i+4,theme))
  departments.forEach(([name],i)=>hotspot(sign(g,name,-26.0+i*4.1,3.13,-7.66,3.9,.5),'agency',i))
  plant(g,-27.5,6.6,1.35);plant(g,-27.5,-6.6,1.15);plant(g,-17.7,6.65,1.2);plant(g,-17.7,-6.65,1.2)
  sign(g,'THE COLLABORATIVE STUDIO',-20,2.80,7.75,6,.6,Math.PI)
  sign(g,'EXECUTIVE OFFICES',20.8,2.95,-7.66,5.0,.62)
  // Private offices are independently walkable with open glazed entrances.
  // Coordinates are local to the expanded agency wing; the central hall stays clear.
  const windowGlass=new THREE.MeshPhysicalMaterial({color:0xe9f0ed,roughness:.065,metalness:0,transparent:true,opacity:.12,depthWrite:false,side:THREE.FrontSide,clearcoat:.8,envMapIntensity:1.3})
  const officeMetal=new THREE.MeshPhysicalMaterial({color:0xb99b74,metalness:.94,roughness:.28})
  const bookColors=[m(0x42534c),m(0xb79b75),m(0x576274),m(0x96624c),m(0xe8d9bd)]
  function bookshelf(x,z,w,rot){
   const a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
   box(a,walnut,0,1.45,0,w,2.9,.37)
   box(a,'dark',0,1.53,.205,w-.10,2.72,.035)
   for(let k=0;k<5;k++)box(a,walnut,0,.16+k*.65,.26,w,.055,.48)
   const left=-w*.46
   for(let level=0;level<4;level++){
    let cursor=left+.05
    for(let k=0;k<12;k++){
     const width=.095+(k%4)*.035,ht=.27+(k%5)*.061
     if(cursor+width>w*.05)break
     box(a,bookColors[(k+level)%5],cursor+width/2,.20+level*.65+ht/2,.28,width,ht,.26)
     cursor+=width+.026
    }
    // Display shelves alternate plants, books and sculptural bronze awards.
    const xx=w*.30,yy=.19+level*.65
    if(level%2===0){
     cylinder(a,officeMetal,xx,yy+.045,.28,.10,.09)
     cylinder(a,officeMetal,xx,yy+.16,.28,.035,.24)
     ball(a,officeMetal,xx,yy+.31,.28,.12,.13,.105)
    }else{
     vegetation?.add(a,'small',xx,yy+.02,.28,.35,level)
    }
   }
  }
  function partition(x,z,w,d){
   const panel=box(g,windowGlass,x,1.82,z,w,3.50,d);panel.castShadow=false
   box(g,officeMetal,x,.10,z,w+.045,.095,d+.045)
   box(g,officeMetal,x,3.56,z,w+.045,.085,d+.045)
   obstacle(g,x,z,Math.max(.09,w),Math.max(.09,d))
  }
  function cabin(cz,index,title,guestCount){
   const cx=24.1,w=10.4,d=4.86,west=cx-w/2,east=cx+w/2,door=2.0,dept=5+index
   const carpet=m([0xdfd3c0,0xd8dbd3,0xe6d3c1][index],{roughness:.95})
   box(g,carpet,cx,.018,cz,w-.2,.035,d-.12)
   // Full-height glass frontage surrounding a real, open 2m doorway.
   const wing=(d-door)/2
   for(const side of [-1,1]){
    partition(west,cz+side*(door/2+wing/2),.065,wing)
    box(g,officeMetal,west,1.80,cz+side*door/2,.10,3.60,.09)
   }
   box(g,officeMetal,west,3.57,cz,.12,.12,door+.18)
   // Two transparent sliding glass leaves park neatly behind the fixed side
   // panels. The frame, handle and collision move together with the animation.
   const leaves=[-1,1].map(side=>{
    const leaf=new THREE.Group();leaf.position.set(west-.015,0,cz+side*door/4);g.add(leaf)
    const glassPane=box(leaf,windowGlass,0,1.79,0,.032,3.38,door/2-.055);glassPane.castShadow=false;glassPane.receiveShadow=false
    for(const a of [-1,1]){
     box(leaf,officeMetal,0,1.79,a*(door/4-.018),.055,3.43,.035)
     box(leaf,officeMetal,0,1.79+a*1.7125,0,.055,.035,door/2-.01)
    }
    box(leaf,officeMetal,-.061,1.43,-side*(door/4-.15),.085,.48,.035,true)
    return {side,mesh:leaf}
   })
   const wx=g.position.x+west,wz=g.position.z+cz,collider=[wx-.07,wx+.07,wz-door/2,wz+door/2]
   colliders.push(collider)
   agencyDoors.push({id:'office-door-'+index,index:dept,title,x:wx,z:wz,localZ:cz,width:door,progress:0,target:0,collider,leaves})
   hotspot(sign(g,title,west-.085,3.25,cz,2.50,.51,-Math.PI/2,'#213d36','#f8e7c9'),'agency',dept)
   // Side dividers are glass with a slim timber privacy accent, not solid
   // blocking walls. All cabins open onto the central hall.
   for(const side of [-1,1]){
    partition(cx,cz+side*d/2,w,.065)
    for(let k=0;k<6;k++)box(g,walnut,east-1.9+k*.28,1.83,cz+side*d/2+.015,.045,3.50,.078)
   }
   // Executive desk with a stone top, dedicated laptop and a credenza.
   const dx=cx+2.08
   box(g,walnut,dx,.73,cz,1.32,.17,3.04,true)
   box(g,pearl,dx,.85,cz,1.39,.11,3.16,true)
   box(g,walnut,dx+.03,.36,cz-1.02,1.18,.64,.55,true)
   box(g,walnut,dx+.03,.36,cz+1.02,1.18,.64,.55,true)
   box(g,'metal',dx-.69,.40,cz,.043,.57,2.28,true)
   obstacle(g,dx,cz,1.46,3.20)
   slimLaptop(dx+.12,cz,Math.PI/2,dept)
   // Notebook, desk lamp, warm metal accents.
   box(g,'dark',dx-.24,.924,cz-1.02,.32,.035,.42,true)
   cylinder(g,officeMetal,dx+.19,.98,cz+1.08,.13,.06)
   cylinder(g,officeMetal,dx+.19,1.18,cz+1.08,.023,.39)
   ball(g,'led',dx+.19,1.43,cz+1.08,.18,.10,.18)
   const execX=cx+3.51
   swivelChair(execX,cz,Math.PI/2,index,dept)
   agencySeats.push({id:'agency-exec-'+index,label:title+' executive chair',x:g.position.x+execX,z:g.position.z+cz,heading:-Math.PI/2,approach:[g.position.x+execX+.77,g.position.z+cz],camera:[g.position.x+execX+.65,g.position.z+cz+1.45],work:true,level:.10,floorY:TOWER_HEIGHT})
   // Guests face the desk. The CEO has three visitor chairs; the others two.
   for(let k=0;k<guestCount;k++){
    const zz=cz+(k-(guestCount-1)/2)*.94,xx=cx+.51
    chair(g,xx,zz,-Math.PI/2,'cream')
    agencySeats.push({id:'agency-guest-'+index+'-'+k,label:title+' guest chair',x:g.position.x+xx,z:g.position.z+zz,heading:Math.PI/2,approach:[g.position.x+xx-.72,g.position.z+zz],camera:[g.position.x+xx-1.9,g.position.z+zz+1.0],work:false,level:.08,floorY:TOWER_HEIGHT})
   }
   const bookX=cx-2.48,bookZ=cz-d/2+.27
   bookshelf(bookX,bookZ,3.05,0);obstacle(g,bookX,bookZ,3.10,.57)
   // Wall-mounted botanical shelf, planter and a compact credenza.
   const credX=cx+3.90,credZ=cz+d/2-.42
   box(g,walnut,credX,.43,credZ,2.14,.82,.58,true);box(g,pearl,credX,.87,credZ,2.19,.095,.63,true);obstacle(g,credX,credZ,2.19,.66)
   vegetation?.add(g,'small',credX,.94,credZ,.55,.65)
   const artZ=cz+d/2-.08
   sign(g,index===0?'VISION / STRATEGY':index===1?'DELIVER / SUPPORT':'PEOPLE / CULTURE',cx-2.15,2.28,artZ,2.9,.59,Math.PI,'#ece2d3','#254e41')
   plant(g,cx-3.8,cz+d/2-.52,.95)
   // Warm rectangular pendant over each desk.
   box(g,officeMetal,dx,3.54,cz,.33,.07,2.65,true);box(g,'led',dx,3.48,cz,.22,.05,2.50,true)
   for(const a of [-1,1])box(g,officeMetal,dx,3.84,cz+a*.94,.025,.55,.025)
  }
  cabin(-5.05,0,'CEO CABIN',3)
  cabin(0,1,'MANAGER CABIN',2)
  cabin(5.05,2,'HR CABIN',2)
  // Corner-wing long glazed cabins. Both external glazing runs are
  // beyond the neighboring room footprints, so the views are real.
  const curtainFabric=m(0xd8cbb3,{roughness:.96,side:THREE.DoubleSide})
  function longCabin(side,number,label){
   const cx=5,w=24,outerZ=side*7.96,frontZ=side*3.40,depth=Math.abs(outerZ-frontZ),cz=(outerZ+frontZ)/2,door=2.4,dept=8+number
   box(g,number?m(0xd5ddd2):m(0xdfd4c4),cx,.021,cz,w-.14,.036,depth-.10)
   // Clear interior frontage, with operable central double sliding leaves.
   const wing=(w-door)/2
   for(const a of [-1,1]){
    partition(cx+a*(door/2+wing/2),frontZ,wing,.062)
    box(g,officeMetal,cx+a*door/2,1.80,frontZ,.08,3.60,.10)
    partition(cx+a*w/2,cz,.065,depth)
   }
   box(g,officeMetal,cx,3.57,frontZ,door+.18,.12,.12)
   hotspot(sign(g,label,cx,3.25,frontZ-side*.085,3.35,.46,side===1?Math.PI:0,'#203d34','#f8e2bb'),'agency',dept)
   const leaves=[-1,1].map(a=>{
    const leaf=new THREE.Group();leaf.position.set(cx+a*door/4,0,frontZ-side*.015);g.add(leaf)
    const pane=box(leaf,windowGlass,0,1.79,0,door/2-.055,3.38,.032);pane.castShadow=false;pane.receiveShadow=false
    for(const s of [-1,1]){
     box(leaf,officeMetal,s*(door/4-.018),1.79,0,.035,3.43,.055)
     box(leaf,officeMetal,0,1.79+s*1.7125,0,door/2-.01,.035,.055)
    }
    box(leaf,officeMetal,-a*(door/4-.15),1.43,-side*.06,.035,.48,.085,true)
    return {side:a,mesh:leaf}
   })
   const wx=g.position.x+cx,wz=g.position.z+frontZ,collider=[wx-door/2,wx+door/2,wz-.07,wz+.07]
   colliders.push(collider)
   agencyDoors.push({id:'meeting-door-'+number,index:dept,title:label,x:wx,z:wz,axis:'z',localCenter:cx,width:door,progress:0,target:0,collider,leaves})
   // Pulled-back fabric folds on a bronze ceiling track. The center and
   // most individual panes remain clear; curtain stacks do not fill the view.
   box(g,officeMetal,cx,3.88,outerZ-side*.22,w-.3,.065,.065)
   for(const curtainX of [cx-w/2+.72,cx-4.0,cx+4.0,cx+w/2-.72]){
    for(let k=0;k<9;k++){const x=curtainX-.31+k*.078,z=outerZ-side*(.18+Math.sin(k*2.8)*.045);box(g,curtainFabric,x,1.99,z,.085,3.58,.095,true)}
    box(g,officeMetal,curtainX,1.35,outerZ-side*.31,.67,.07,.09,true)
   }
   // Two roomy conference tables with six visitor seats each.
   for(const [tableNo,tx] of [[0,cx-6.10],[1,cx+6.10]]){
    const tz=side*5.75
    box(g,walnut,tx,.73,tz,6.15,.19,1.06,true);box(g,pearl,tx,.85,tz,6.24,.11,1.13,true)
    for(const s of [-1,1])box(g,walnut,tx+s*2.0,.36,tz,.33,.66,.96,true)
    obstacle(g,tx,tz,6.32,1.20)
    slimLaptop(tx+.08,tz,.0,dept)
    box(g,graphite,tx-1.22,.92,tz,.36,.045,.48,true)
    vegetation?.add(g,'small',tx+1.23,.93,tz,.43,side*.5)
    for(const row of [-1,1])for(let k=0;k<3;k++){
     const x=tx+(k-1)*1.95,z=tz+row*1.00,heading=row===1?Math.PI:0
     chair(g,x,z,row===1?0:Math.PI,'cream')
     const standZ=z+row*.70
     agencySeats.push({id:'long-cabin-seat-'+number+'-'+tableNo+'-'+row+'-'+k,label:label+' seat',x:g.position.x+x,z:g.position.z+z,heading,approach:[g.position.x+x,g.position.z+standZ],camera:[g.position.x+x+.65,g.position.z+z+row*.88],work:false,level:.08,floorY:TOWER_HEIGHT})
    }
    box(g,officeMetal,tx,3.54,tz,4.42,.07,.18,true);box(g,'led',tx,3.49,tz,4.31,.06,.12,true)
   }
   // End-wall presentation screens and greenery, clear of the door.
   const edge=cx+w/2-.13
   box(g,graphite,edge,1.95,cz,.10,1.35,2.44,true)
   hotspot(sign(g,number?'TEAM COLLABORATION':'STRATEGY MEETING',edge-.06,1.95,cz,2.22,.91,-Math.PI/2,'#172e33','#f4e1b9'),'agency',dept)
   plant(g,cx-w/2+.70,cz,.74)
  }
  longCabin(-1,0,'STRATEGY ROOM')
  longCabin(1,1,'COLLABORATION ROOM')


 }
 // Two distinct galleries share the same authentic portfolio data and
 // exhibit interactions, but their architecture and visual hierarchy differ.
 const galleryBronze=m(0xa98b60,{metalness:.85,roughness:.32}),galleryWalnut=m(0x5a4435,{roughness:.58}),galleryInk=m(0x1e302a,{roughness:.55}),galleryStone=m(0xd8d1c4,{roughness:.43}),showroomWhite=m(0xf3eee5,{roughness:.34}),showroomMetal=m(0xb8c1c6,{metalness:.8,roughness:.24})
 const previewMaterial=(texture)=>new THREE.MeshBasicMaterial({map:texture})
 function previewPlane(g,material,x,y,z,w,h,room,index){const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);g.add(mesh);return hotspot(mesh,room,index)}
 function galleryPlaque(g,item,index,room,x,y,z,w,h){return previewPlane(g,previewMaterial(exhibitPlaque(item,index,room)),x,y,z,w,h,room,index)}
 function projectExhibit(g,item,i,x,z,rot){
  const a=new THREE.Group();a.name='Project exhibit: '+item.title;a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
  box(a,galleryWalnut,0,.48,0,2.92,.91,.98,true);box(a,galleryStone,0,.94,0,3.00,.09,1.04,true)
  box(a,galleryBronze,0,.13,.50,2.74,.04,.022);box(a,'led',0,.10,.515,2.70,.026,.019)
  // Slim freestanding, framed monitor and large editorial plaque. No fake screenshots.
  box(a,galleryInk,0,1.85,-.07,2.68,1.58,.12,true);box(a,galleryBronze,0,1.85,.001,2.59,1.49,.025,true)
  previewPlane(a,previewMaterial(exhibitScreen(item)),0,1.86,.019,2.49,1.40,'projects',i)
  box(a,galleryBronze,-.63,1.10,-.10,.06,.27,.10);box(a,galleryBronze,.63,1.10,-.10,.06,.27,.10)
  galleryPlaque(a,item,i,'projects',0,.55,.507,2.70,.76)
  box(a,galleryBronze,0,2.77,-.24,2.6,.055,.15,true);box(a,'led',0,2.735,-.15,2.50,.035,.10,true)
  for(const side of [-1,1])box(a,galleryBronze,side*1.2,3.36,-.24,.025,1.20,.025)
  obstacle(g,x,z,1.12,3.02)
 }
 function productExhibit(g,item,i,x,z,rot){
  const a=new THREE.Group();a.name='Product display: '+item.title;a.position.set(x,0,z);a.rotation.y=rot;g.add(a)
  // Warm ivory showroom tables, floating metal collar and a clear product label.
  box(a,galleryInk,0,.10,0,3.22,.17,2.34,true);box(a,showroomWhite,0,.54,0,3.12,.86,2.22,true);box(a,galleryBronze,0,.99,0,3.18,.065,2.28,true);box(a,showroomWhite,0,1.055,0,3.29,.09,2.40,true)
  box(a,'led',0,.17,1.151,2.9,.035,.02,true)
  galleryPlaque(a,item,i,'products',0,.57,1.121,2.90,.83)
  const devices=new THREE.Group();devices.position.set(0,1.11,-.04);devices.scale.setScalar(.88);a.add(devices);deviceGroups[i]=devices
  // A laptop and portrait companion device, both displaying the same project's illustrative UI.
  box(devices,showroomMetal,-.48,.025,.05,1.50,.055,.91,true)
  const keypad=m(0x262e32,{roughness:.86});box(devices,keypad,-.48,.06,-.02,1.22,.025,.46,true)
  for(let r=0;r<4;r++)for(let c=0;c<10;c++)box(devices,showroomMetal,-1.01+c*.117,.077,-.20+r*.086,.10,.012,.064,true)
  box(devices,showroomMetal,-.48,.08,.26,.37,.012,.24,true)
  const lid=new THREE.Group();lid.position.set(-.48,.077,-.38);lid.rotation.x=-.09;devices.add(lid)
  box(lid,showroomMetal,0,.46,0,1.53,.90,.07,true);box(lid,galleryInk,0,.46,.044,1.47,.84,.025,true)
  previewPlane(lid,previewMaterial(exhibitScreen(item)),0,.46,.06,1.39,.782,'products',i)
  const phone=new THREE.Group();phone.position.set(.79,.09,-.04);phone.rotation.x=-.11;devices.add(phone)
  box(phone,galleryBronze,0,.52,0,.51,1.03,.075,true);box(phone,galleryInk,0,.52,.047,.48,1.00,.024,true)
  previewPlane(phone,previewMaterial(exhibitScreen(item,true)),0,.52,.064,.45,.80,'products',i)
  box(devices,galleryBronze,.79,.025,.1,.56,.05,.48,true)
  vegetation?.add(a,'small',1.25,1.11,-.36,.38,.5)
  obstacle(g,x,z,2.45,3.33)
 }
 function gallery(g,r){
  const items=roomItems[r],product=r==='products',half=Math.ceil(items.length/2)
  // Inlay strips frame the main axis; the center remains a generous walkable gallery.
  box(g,product?showroomWhite:galleryStone,0,.009,0,7.1,.019,15.0)
  for(const side of [-1,1]){box(g,galleryBronze,side*3.55,.022,0,.035,.012,14.8);box(g,'led',side*3.58,3.79,0,.035,.038,14.8)}
  items.forEach((item,i)=>{const side=i<half?-1:1,index=i%half,z=-5.35+index*10.7/Math.max(1,half-1),x=side*(product?5.65:5.85),rot=-side*Math.PI/2;if(product)productExhibit(g,item,i,x,z,rot);else projectExhibit(g,item,i,x,z,rot)})
  // A low seating nook and a distinct gallery identity on the solid end wall.
  box(g,product?showroomWhite:galleryInk,0,2.64,-7.46,5.8,1.55,.22,true)
  const name=product?'PRODUCT STUDIO':'THE PROJECT ARCHIVE'
  sign(g,name,0,2.83,-7.32,5.14,.6,0,product?'#f3eee5':'#18352b',product?'#244740':'#ede3cf')
  sign(g,product?'INTERACTIVE DIGITAL EXPERIENCES':'DESIGN / ENGINEERING / DELIVERY',0,2.20,-7.32,4.85,.40,0,product?'#f3eee5':'#18352b',product?'#47635a':'#d7c7a8')
  box(g,'led',0,1.82,-7.30,5.50,.045,.04)
  sofa(g,0,6.75,3.2,product?'cream':'green',0);plant(g,-7.42,7.05,.80);plant(g,7.42,-7.0,.80)
  // Suspended rings in the product showroom; architecture spots in project gallery.
  if(product){for(const z of [-3.2,3.2])lightRing(g,0,3.73,z,1.52)}else for(const z of [-4.7,0,4.7]){box(g,galleryBronze,0,3.68,z,5.8,.08,.14,true);for(const x of [-2.4,0,2.4]){cylinder(g,galleryInk,x,3.58,z,.10,.18);cylinder(g,'led',x,3.48,z,.085,.04)}}
 }
 // Each technology keeps its recognisable logo palette; concept cards have their own editorial colors.
 const skillColors={
  'React':['#61DAFB','#152B3A'],'Next.js':['#111111','#F5F5F5'],
  'TypeScript':['#3178C6','#F3F8FF'],'Tailwind CSS':['#06B6D4','#102A36'],
  'JavaScript (ES6+)':['#F7DF1E','#222222'],'HTML5 & CSS3':['#E34F26','#FFF2EC'],
  'Node.js & Express':['#339933','#F1F9EC'],'NestJS':['#E0234E','#FFF1F4'],
  'Python & Flask':['#3776AB','#FFF7D8'],'LangChain & LLMs':['#1C3C3C','#E8F6EF'],
  'PostgreSQL':['#4169E1','#EEF3FF'],'MongoDB':['#00ED64','#092C26'],
  'Redis':['#DC382D','#FFF0ED'],'Docker & Linux':['#2496ED','#EDF8FF'],
  'Redux Toolkit':['#764ABC','#F4EFFF'],'TanStack Query':['#FF4154','#FFF0F1'],
  'Express.js':['#222222','#F3F4F6'],'FastAPI':['#009688','#EFFAF7'],
  'MySQL':['#4479A1','#FFF3E2'],'LangGraph':['#216E63','#E8F6EF'],
  'RAG':['#8B5CF6','#F3ECFF'],'LLM Evaluation':['#2563EB','#EAF1FF'],
  'AI Agents':['#DB2777','#FDEFF6'],'AWS':['#FF9900','#172B3D'],
  'Nginx':['#009639','#F0FAED'],'GitHub Actions':['#2088FF','#EAF3FF'],
  'Git':['#F05032','#FFF0EA'],
 }

 function skillFace(item,logo){
  const c=document.createElement('canvas');c.width=512;c.height=384;const ctx=c.getContext('2d')
    const [brand,background]=skillColors[item.title]||['#52637B','#F1F5F9']
  ctx.fillStyle=background;ctx.fillRect(0,0,512,384)
  ctx.strokeStyle=brand;ctx.lineWidth=8;ctx.strokeRect(13,13,486,358)
  ctx.textAlign='center';ctx.textBaseline='middle'
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace
  const display=(text,color,size,y)=>{ctx.fillStyle=color;ctx.font='600 '+size+'px sans-serif';ctx.fillText(text,256,y,436)}
  if(logo&&item.icon){
   const markup=renderToStaticMarkup(createElement(item.icon,{size:210,color:brand}))
   const svg=markup.includes('xmlns=')?markup:markup.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"')
   const im=new Image();im.onload=()=>{ctx.drawImage(im,151,87,210,210);tex.needsUpdate=true};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  }else if(logo){
   display(item.title.split(' ').map(t=>t[0]).join('').slice(0,3),brand,126,192)
  }else{
      const dark=['#152B3A','#102A36','#222222','#092C26','#172B3D'].includes(background)
   display(item.title,dark?'#FFFFFF':'#182234',43,166);display(item.subtitle||'Technology',brand,25,239)
   ctx.fillStyle=brand;ctx.fillRect(197,274,118,7)
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(1.36,1.02),new THREE.MeshBasicMaterial({map:tex}))
 }
 function skillsLab(g){
  arch(g,0,.2,-7.78,6,3.7);sign(g,'TECHNOLOGY ECOSYSTEM',0,3.45,-7.66,5.5,.55)
  const items=roomItems.skills, cols=6
  items.slice(0,-1).forEach((item,i)=>{
   const row=Math.floor(i/cols),col=i%cols,x=(col-(cols-1)/2)*2.3,z=-5.65+row*2.4
   const assembly=new THREE.Group();assembly.position.set(x,3.05,z);g.add(assembly)
   const card=new THREE.Group();assembly.add(card)
   box(card,'metal',0,0,0,1.43,1.09,.09,true)
   const front=hotspot(skillFace(item,true),'skills',i),back=hotspot(skillFace(item,false),'skills',i)
   front.position.z=.052;back.position.z=-.052;back.rotation.y=Math.PI;card.add(front,back)
   cylinder(assembly,'metal',0,.99,0,.026,.9);cylinder(assembly,'metal',0,1.09,0,.12,.08)
   for(const offset of [-.53,.53])box(card,'metal',offset,.72,0,.012,.39,.012)
   hanging.push({o:card,index:i,phase:i*.67,angle:(row%2)*Math.PI,flipped:false})
   card.rotation.y=(row%2)*Math.PI
  })
  hotspot(sign(g,'CAREER TIMELINE',-5.4,2.1,7.75,3.4,.7,Math.PI),'skills',items.length-1)
  sofa(g,-6.1,6.1,2.7,'cream',0);coffee(g,-6.1,4.85,.5);plant(g,-7.6,6.8,1.1);plant(g,7.6,-6.6,1.1)
 }
 function contact(g){arch(g,0,.3,-7.78,6,3.7);sign(g,'LET’S CONNECT',0,3,-7.65,5,.65);slattedCounter(g,0,-5.7,4.7,1.45,1.35);roomItems.contact.forEach((item,i)=>hotspot(sign(g,item.title,-4.5+i*2.25,2.45,-7.6,2,.55),'contact',i));sofa(g,-5.1,2.7,3,'cream',Math.PI/2);sofa(g,5.1,2.7,3,'green',-Math.PI/2);coffee(g,-3.6,2.7);coffee(g,3.6,2.7);table(g,0,4.3,2,1.1);chair(g,0,3.3,Math.PI);chair(g,0,5.3,0);plant(g,-7,6.3,1.3);plant(g,7,-6.5,1.3);lightRing(g,0,3.5,-1,1.45)}
 entrance(roomGroups.entrance);cafe(roomGroups.cafe);agency(roomGroups.agency);gallery(roomGroups.projects,'projects');gallery(roomGroups.products,'products');skillsLab(roomGroups.skills);contact(roomGroups.contact);
 return {root,colliders,targets,floating,hanging,roomGroups,roomShells,deviceGroups,agencyChairs,agencySeats,cafeSeats,entranceSeats,agencyDoors,updateOfficeDoors:(dt,reduced)=>agencyDoors.forEach(door=>stepOfficeDoor(door,dt,colliders,reduced)),release:()=>{released=true}}
}
