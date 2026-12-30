import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Original articulated bus shell, designed as a genuinely open playable
// vehicle rather than importing a sealed exterior-only sculpture.
// Inspired by Odisha's orange electric double-deck heritage fleet.
export function buildBbsDoubleDecker(parent,{floor,upper,seats,stairBegin,stairEnd,traffic=false}){
 const root=new THREE.Group();root.name='Odisha heritage electric double-decker';parent.add(root);root.visible=false
 const cube=new THREE.BoxGeometry(),rounded=new RoundedBoxGeometry(1,1,1,traffic?1:2,.08),wheel=new THREE.CylinderGeometry(1,1,1,20),ring=new THREE.TorusGeometry(1,.09,6,20)
 const grabLoop=traffic?null:new THREE.TorusGeometry(1,.115,5,12)
 const geometries=[cube,rounded,wheel,ring,...(grabLoop?[grabLoop]:[])],materials=[],textures=[],batches=new Map(),tmp=new THREE.Object3D()
 function mat(color,opts={}){const m=new THREE.MeshStandardMaterial({color,roughness:.63,...opts});materials.push(m);return m}
 const orange=mat(0xcd4b13,{roughness:.38,metalness:.15}),amber=mat(0xf07d25,{roughness:.4,metalness:.13}),cream=mat(0xece4d2,{roughness:.72}),dark=mat(0x171f24,{roughness:.48}),rubber=mat(0x181818,{roughness:.96}),silver=mat(0xc2c5c6,{metalness:.8,roughness:.32}),floorMat=mat(0x565a5c,{roughness:.94}),blue=mat(0x315777,{roughness:.85}),blueEdge=mat(0x1e3649),rail=mat(0xdba932,{metalness:.2,roughness:.4}),glass=mat(0x426779,{transparent:true,opacity:traffic?.58:.31,roughness:.19,metalness:.25,depthWrite:false,side:THREE.DoubleSide}),windshield=mat(0x4f7886,{transparent:true,opacity:traffic?.65:.37,roughness:.12,depthWrite:false,side:THREE.DoubleSide}),light=mat(0xe8f1f3,{emissive:0xe2e9ef,emissiveIntensity:.35}),red=mat(0xd42823,{emissive:0x801811,emissiveIntensity:.55}),trim=mat(0x493a32)
 function instance(m,x,y,z,w,h,d,name='',geo=cube,rx=0,ry=0,rz=0){
  const key=geo.id+':'+m.id;let b=batches.get(key);if(!b)batches.set(key,b={geo,m,items:[],names:new Set()});tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();b.items.push(tmp.matrix.clone());b.names.add(name)
 }
 function movable(group,m,x,y,z,w,h,d,name='',geo=cube){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;group.add(o);return o}
 const p=instance
 // Low chassis and genuinely interrupted skirt: real exposed wheel wells.
 p(dark,0,.40,0,3.04,.38,13.8,'Chassis',rounded)
 p(floorMat,0,floor-.06,0,3.32,.12,14.48,'Solid lower deck')
 p(floorMat,0,upper-.07,1.75,3.32,.14,11.1,'Solid upper deck')
 for(const x of [-1.12,1.12])p(floorMat,x,upper-.07,-5.55,1.08,.14,3.5,'Upper stairwell side floor')
 p(orange,0,5.93,0,3.55,.20,14.68,'Rounded orange roof shell',rounded)
 p(dark,0,5.79,0,3.55,.12,14.69,'Black roof seal',rounded)
 p(cream,0,5.78,0,3.28,.045,14.34,'Upper interior headliner')
 for(const x of [-.85,.85])p(light,x,5.72,0,.12,.045,12.4,'Continuous upper ceiling lighting')
 p(cream,0,upper-.14,1.75,3.25,.04,11.0,'Lower interior headliner')
 for(const x of [-.86,.86])p(light,x,upper-.18,1.75,.11,.04,11,'Lower ceiling lighting')
 for(const side of [-1,1]){
  const x=side*1.7
  for(const [a,b] of [[-7.12,-5.33],[-3.87,3.87],[5.33,7.12]])p(orange,x,.54,(a+b)/2,.17,.80,b-a,'Wheel arch skirt with real gaps',rounded)
  for(const z of [-4.6,4.6]){
   p(dark,x,.99,z,.17,.18,1.60,'Black wheel arch inner',rounded)
   p(orange,x,1.12,z,.19,.15,1.72,'Painted wheel arch lip',rounded)
   for(const q of [-1,1])p(dark,x,.62,z+q*.79,.18,.74,.08,'Wheel arch side trim')
   p(dark,side*1.39,floor+.17,z,.43,.34,1.50,'Interior wheel housing',rounded)
  }
  for(const [deck,base] of [floor,upper].entries()){
   const spans=side===-1&&deck===0?[[-7.2,4.72],[6.44,7.2]]:[[-7.2,7.2]]
   for(const [a,b] of spans){const z=(a+b)/2,len=b-a
    p(orange,x,base+.42,z,.15,.79,len,'Orange painted body panels',rounded)
    p(amber,x,base+.77,z,.17,.10,len,'Heritage livery belt')
    for(const y of [base+.86,base+2.32])p(dark,x,y,z,.16,.12,len,'Black glazing perimeter')
    const n=Math.max(1,Math.ceil(len/1.56))
    for(let i=0;i<n;i++){
     const l=len/n,zz=a+(i+.5)*l
     p(glass,x,base+1.59,zz,.066,1.34,l-.11,'Tinted passenger window',rounded)
     p(dark,x,base+1.59,a+i*l,.16,1.47,.12,'Black vertical window mullion',rounded)
    }
    p(dark,x,base+1.59,b,.16,1.47,.12,'Black window end mullion',rounded)
    p(orange,x,base+2.48,z,.17,.26,len,'Rounded orange roof-side panel',rounded)
    if(deck===0)for(let zz=a+1.6;zz<b-.3;zz+=2.1)p(trim,x+side*.085,base+.42,zz,.012,.69,.023,'Body service panel seam')
    if(!traffic)for(let zz=a+.65;zz<b-.55;zz+=1.8)p(cream,side*1.61,base+.91,zz,.085,.13,1.38,'Interior window sill')
   }
  }
  if(!traffic){
   for(const seat of seats.filter(v=>Math.sign(v.x)===side)){
    const base=seat.level,z=seat.z
    p(blueEdge,seat.x,base+.41,z,.94,.18,.64,'Bolstered seat frame',rounded)
    p(blue,seat.x,base+.48,z,.84,.105,.55,'Upholstered cushion',rounded)
    p(blueEdge,seat.x,base+.82,z-.31,.94,.65,.16,'Molded seat back',rounded)
    p(blue,seat.x,base+.83,z-.22,.79,.48,.055,'Upholstered backrest',rounded)
    p(silver,seat.x,base+.17,z,.12,.32,.49,'Bolted seat support')
    p(rail,seat.x-side*.43,base+.91,z,.05,.05,.49,'Seat grab handle',rounded)
   }
   for(const base of [floor,upper]){
    for(const z of [-2.9,.1,3.1])p(rail,side*.90,base+1.37,z,.065,2.34,.065,'Vertical grab pole',rounded)
    p(rail,side*.90,base+2.24,.1,.066,.065,8.0,'Continuous overhead grab rail',rounded)
    for(const z of [-2,-.55,.9,2.35,3.8]){
     // Closed hand grip, supported all the way to the existing rail. The
     // shared low-poly ring lives outside the walkable central aisle.
     p(rail,side*.90,base+2.145,z,.045,.19,.045,'Attached overhead hand strap')
     p(dark,side*.90,base+1.945,z,.12,.105,.12,'Closed overhead passenger grip',grabLoop,0,Math.PI/2)
    }
   }
   p(rail,side*.76,upper+.49,-5.55,.065,.98,.065,'Upper stairwell baluster')
   p(rail,side*.76,upper+.99,-5.55,.07,.07,3.25,'Upper stairwell safety rail',rounded)
   const dz=stairEnd-stairBegin,dy=upper-floor,mid=(stairBegin+stairEnd)/2
   for(let i=0;i<5;i++){const t=i/4;p(rail,side*.71,floor+dy*t+.49,stairBegin+dz*t,.055,.98,.055,'Stair balustrade post')}
   p(rail,side*.71,floor+dy/2+.99,mid,.07,.07,Math.hypot(dz,dy),'Continuous sloped handrail',rounded,-Math.atan2(dy,dz))
  }
 }
 for(let i=0;i<14;i++){const z=stairBegin+(stairEnd-stairBegin)*(i+.5)/14,y=floor+(upper-floor)*(i+.5)/14
  p(floorMat,0,y-.09,z,1.24,.18,(stairEnd-stairBegin)/14+.012,'Solid stair tread')
  p(rail,0,y+.002,z-.09,1.22,.011,.042,'High contrast stair nosing')
 }
 for(const side of [-1,1]){
  const z=side*7.27
  p(orange,0,.86,z,3.37,1.15,.28,'Curved lower fascia and bumper',rounded)
  p(dark,0,1.67,z,3.31,.19,.25,'Black windshield base',rounded)
  p(windshield,0,2.35,z,3.06,1.26,.11,'Panoramic lower windshield',rounded,-side*.075)
  p(dark,0,2.35,z,.11,1.33,.12,'Windshield center frame',rounded)
  p(dark,0,3.04,z,3.3,.25,.24,'Black destination fascia',rounded)
  p(orange,0,3.48,z,3.42,.55,.28,'Interdeck orange fascia',rounded)
  p(windshield,0,4.70,z,3.13,1.64,.13,'Panoramic upstairs windshield',rounded,-side*.075)
  for(const x of [-1.6,1.6]){p(dark,x,2.32,z,.16,1.5,.24,'Lower windshield pillar',rounded);p(dark,x,4.69,z,.17,1.78,.25,'Upper windshield pillar',rounded)}
  p(dark,0,5.58,z,3.37,.19,.28,'Curved black glazing header',rounded)
  p(orange,0,5.82,z,3.43,.28,.28,'Rounded roof nose',rounded)
  p(dark,0,.47,z+side*.12,3.18,.24,.18,'Lower impact bumper',rounded)
  for(const x of [-1.16,1.16]){
   p(side===1?light:red,x,.96,z+side*.17,.62,.22,.10,side===1?'Headlamp cluster':'Rear LED lamp',rounded)
   p(side===1?amber:red,x,1.14,z+side*.17,.38,.08,.08,'Indicator strip',rounded)
  }
 }
 for(const x of [-.77,.77])p(dark,x,2.11,7.35,.05,.56,.035,'Windshield wiper',rounded,0,0,-.69)
 for(const side of [-1,1]){p(silver,side*1.92,2.75,6.77,.47,.065,.09,'Mirror support');p(dark,side*2.13,2.57,6.79,.16,.48,.23,'Wing mirror housing',rounded);p(silver,side*2.22,2.57,6.79,.032,.36,.20,'Mirror glass')}
 if(!traffic){
  p(dark,.88,1.33,6.65,.95,.26,.66,'Driver dashboard',rounded);p(blue,.91,1.00,6.05,.66,.14,.63,'Driver seat',rounded);p(blue,.91,1.35,5.79,.64,.59,.12,'Driver seat back',rounded)
  p(dark,.92,1.53,6.47,.25,.25,.045,'Driver steering wheel',ring,Math.PI/3)
 }
 // Moving door panels include real glass openings and black metal frames.
 const doors=[-1,1].map(side=>{
  const g=new THREE.Group();g.name='Sliding glazed passenger entry door';g.position.set(-1.72,0,5.58+side*.43);root.add(g)
  movable(g,glass,0,1.80,0,.07,2.12,.78,'Door safety glazing',rounded)
  for(const z of [-.39,.39])movable(g,dark,0,1.80,z,.13,2.22,.08,'Door frame')
  for(const y of [.73,2.88])movable(g,dark,0,y,0,.13,.10,.84,'Door threshold frame')
  movable(g,orange,0,.93,0,.12,.34,.77,'Door lower body',rounded)
  return {side,g}
 })
 p(dark,-1.53,.53,5.58,.34,.15,1.71,'Entry step');p(silver,-1.71,.37,5.58,.35,.10,1.70,'Low boarding threshold')
 // Original vector heritage livery, no copied photographs or artwork.
 function label(w,h,draw,x,y,z,ry,painted=false){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');if(!ctx?.fillRect)return
  draw(ctx,w,h)
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture)
  // Heritage paint must share the body's lighting rather than introduce
  // a separately glowing orange sticker. The destination display stays lit.
  const material=painted
   ?new THREE.MeshStandardMaterial({map:texture,alphaTest:.35,roughness:.43,metalness:.12,side:THREE.DoubleSide})
   :new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false})
  materials.push(material)
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w/h,1),material);geometries.push(o.geometry);o.position.set(x,y,z);o.rotation.y=ry;root.add(o);return o
 }
 for(const side of [-1,1]){
  const o=label(1024,128,(c,w,h)=>{
   c.clearRect(0,0,w,h);c.fillStyle='#f8d5a0';c.font='bold 54px sans-serif';c.fillText('AMA BUS  •  ODISHA',30,92)
   // Stylized heritage skyline and sun-wheel motifs.
   for(let j=0;j<4;j++){const x=730+j*65;c.fillRect(x,82,36,38);for(let k=0;k<5;k++)c.fillRect(x+k*3.4,80-k*11,36-k*6.8,12)}
   c.strokeStyle='#ffe0a9';c.lineWidth=5;c.beginPath();c.arc(650,62,39,0,Math.PI*2);c.stroke();for(let k=0;k<8;k++){const a=k*Math.PI/4;c.beginPath();c.moveTo(650,62);c.lineTo(650+39*Math.cos(a),62+39*Math.sin(a));c.stroke()}
  },side*1.789,upper+.43,-.45,side*Math.PI/2,true)
  if(o){o.name='Original heritage painted marking';o.scale.set(1.45,.67,1)}
 }
 const screen=label(512,64,(c,w,h)=>{c.fillStyle='#11191c';c.fillRect(0,0,w,h);c.fillStyle='#ffbf55';c.font='bold 36px sans-serif';c.textAlign='center';c.fillText('CITY SERVICE',256,46)},0,3.04,7.407,0)
 if(screen)screen.scale.set(.34,.20,1)
 for(const {geo,m,items,names} of batches.values()){
  if(!items.length)continue;const inst=new THREE.InstancedMesh(geo,m,items.length);inst.name=[...names].filter(Boolean).join(' / ');items.forEach((v,i)=>inst.setMatrixAt(i,v));inst.computeBoundingSphere();root.add(inst)
 }
 const wheels=[]
 for(const side of [-1,1])for(const z of [-4.6,4.6]){
  const g=new THREE.Group();g.name='Rolling wheel';g.position.set(side*1.57,.56,z);g.rotation.order='ZXY';g.rotation.z=Math.PI/2;root.add(g);wheels.push(g)
  movable(g,rubber,0,0,0,.56,.36,.56,'Tire',wheel)
  movable(g,silver,0,-side*.19,0,.40,.06,.40,'Silver alloy rim',wheel)
  movable(g,dark,0,-side*.23,0,.15,.05,.15,'Hub',wheel)
  // The distant autonomous coach keeps every lug at precisely the same
  // pose, but a single per-wheel instance batch follows the rolling rim.
  // Leave the full player-boardable coach and tyre/axle geometry intact.
  if(traffic){const lugs=new THREE.InstancedMesh(wheel,dark,6);lugs.name='Batched wheel lug recess';for(let i=0;i<6;i++){const a=i*Math.PI/3;tmp.position.set(.27*Math.cos(a),-side*.235,.27*Math.sin(a));tmp.rotation.set(0,0,0);tmp.scale.set(.068,.025,.068);tmp.updateMatrix();lugs.setMatrixAt(i,tmp.matrix)}lugs.computeBoundingSphere();g.add(lugs)}
  else for(let i=0;i<6;i++){const a=i*Math.PI/3;movable(g,dark,.27*Math.cos(a),-side*.235,.27*Math.sin(a),.068,.025,.068,'Wheel lug recess',wheel)}
 }
 return {root,setDoors(f){for(const d of doors)d.g.position.z=5.58+d.side*(.43+.85*f)},setRoll(distance){for(const w of wheels)w.rotation.y=-distance/.56},setWheelSupport(offsets){wheels.forEach((w,i)=>{w.position.y=.56+(offsets?.[i]??0)})},release(){root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
