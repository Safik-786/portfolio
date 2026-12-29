// CC BY source executive aircraft silhouette by RBG_illustrations, reskinned
// in a bespoke pearl/bronze/ink scheme with functional undercarriage, cockpit
// and passenger seating. Geometry is small, synchronous, and independent of
// the flight simulator so tests use identical in-game body coordinates.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import data from './assets/jetMeshData.js'
import {newJet} from './jetFlight.js'
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
function geo(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v/1000),3))
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3))
 g.setIndex(new THREE.BufferAttribute(decode(d.i,Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere();return g
}
export function makePrivateJet(parent){
 const flight=newJet(),rig=new THREE.Group();rig.name='Pearl and bronze executive private jet';parent.add(rig)
 const body=new THREE.Group();body.name='G600 licensed fuselage and cabin';rig.add(body)
 const physical=(color,props={})=>new THREE.MeshPhysicalMaterial({color,metalness:.32,roughness:.35,side:THREE.DoubleSide,...props})
 const pearl=physical(0xe9e8e1,{metalness:.48,roughness:.27,clearcoat:1,clearcoatRoughness:.12}),ink=physical(0x12352f,{metalness:.42,roughness:.33,clearcoat:.9}),bronze=physical(0xc2a06f,{metalness:.78,roughness:.25,clearcoat:.62})
 const steel=physical(0x9ba7ac,{metalness:.84,roughness:.28}),rubber=physical(0x12191b,{metalness:.03,roughness:.88}),engine=physical(0xe0e5e2,{metalness:.52,roughness:.28,clearcoat:.75})
 const glass=physical(0x284557,{metalness:.07,roughness:.13,transparent:true,opacity:.63,depthWrite:false,clearcoat:.9})
 const leather=physical(0xc9ae8d,{metalness:.0,roughness:.67}),cream=physical(0xf1e6d2,{metalness:0,roughness:.74}),walnut=physical(0x544239,{metalness:.07,roughness:.45})
 const dash=physical(0x20292b,{metalness:.15,roughness:.65}),floorMat=physical(0x3b3d3b,{metalness:0,roughness:.9}),led=new THREE.MeshBasicMaterial({color:0xe4f6e7})
 // Fit the original windshield opening to the eye-height camera of the
 // game-scale pilot. Apply the same smooth deformation to both licensed
 // body and glazing so the shared seams remain coincident. The original
 // silhouette and door/window topology are retained.
 function windshieldWarp(g){
  const pos=g.getAttribute('position'),normal=g.getAttribute('normal')
  const remap=y=>{
   const knots=[[1.75,1.75],[2.664,2.42],[2.939,3.035],[3.30,3.30]]
   if(y<=knots[0][0]||y>=knots[3][0])return y
   for(let i=0;i<knots.length-1;i++)if(y<=knots[i+1][0])return THREE.MathUtils.lerp(knots[i][1],knots[i+1][1],(y-knots[i][0])/(knots[i+1][0]-knots[i][0]))
   return y
  }
  const f=(y,z)=>{
   const weight=THREE.MathUtils.smoothstep(z,7.38,8.58)*(1-THREE.MathUtils.smoothstep(z,9.82,10.80))
   return y+weight*(remap(y)-y)
  }
  const n=new THREE.Vector3(),eps=.0002
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   if(z<7.38||z>10.80)continue
   const dy=(f(y+eps,z)-f(y-eps,z))/(eps*2),dz=(f(y,z+eps)-f(y,z-eps))/(eps*2)
   n.set(normal.getX(i),normal.getY(i)/dy,normal.getZ(i)-dz*normal.getY(i)/dy).normalize()
   pos.setXYZ(i,x,f(y,z),z);normal.setXYZ(i,n.x,n.y,n.z)
  }
  pos.needsUpdate=true;normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g
 }
 // The licensed static wing/pylon meshes span straight through the
 // modeled fuselage because the source was not intended for interior views.
 // Clip only the invisible internal span above our cabin floor; visible
 // outer wing roots, nacelles and below-floor support geometry stay intact.
 function clearCabinSpan(g){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),ix=g.getIndex(),positions=[],normals=[]
  const clip=(poly,signed)=>{
   const out=[]
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=signed(a.p),db=signed(b.p)
    if(da>=-1e-7)out.push(a)
    if((da<0&&db>0)||(da>0&&db<0)){
     const t=da/(da-db);out.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()})
    }
   }
   return out
  }
  const push=poly=>{for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]]){positions.push(...v.p.toArray());normals.push(...v.n.toArray())}}
  for(let i=0;i<ix.count;i+=3){
   const tri=[]
   for(let j=0;j<3;j++){const k=ix.getX(i+j);tri.push({p:new THREE.Vector3().fromBufferAttribute(p,k),n:new THREE.Vector3().fromBufferAttribute(n,k)})}
   push(clip(tri,p=>1.49-p.y))
   const above=clip(tri,p=>p.y-1.49)
   for(const side of [-1,1])push(clip(above,p=>side*p.x-.88))
  }
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));out.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));out.computeBoundingBox();out.computeBoundingSphere();g.dispose();return out
 }
 const parts={}
 for(const [name,d] of Object.entries(data)){
  const m=name==='glass'?glass:name==='engines'?engine:name==='pylons'?pearl:pearl
  let geometry=geo(d);if(name==='body'||name==='glass')windshieldWarp(geometry)
  if(name==='pylons'||name==='wing')geometry=clearCabinSpan(geometry)
  const mesh=new THREE.Mesh(geometry,m);mesh.name='Original aircraft '+name;body.add(mesh);parts[name]=mesh
 }
 // Separate interior-facing shell: the exterior remains pristine pearl,
 // while cockpit window surrounds are dark and the passenger cabin warm.
 const liningGeometry=parts.body.geometry.clone(),lp=liningGeometry.getAttribute('position'),colors=[]
 const soft=new THREE.Color(0xd8c9ae),panel=new THREE.Color(0x525f61),woodLining=new THREE.Color(0x665248)
 for(let i=0;i<lp.count;i++){
  const y=lp.getY(i),z=lp.getZ(i)
  const color=z>5.65?panel:y<1.92?woodLining:soft
  colors.push(color.r,color.g,color.b)
 }
 liningGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
 const cabinLiner=new THREE.Mesh(liningGeometry,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.BackSide,metalness:.06,roughness:.78,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
 cabinLiner.name='Warm cabin inner wall and dark cockpit surround';body.add(cabinLiner)
 const cube=new RoundedBoxGeometry(1,1,1,3,.12)
 const box=(g,m,x,y,z,w,h,d,name='')=>{const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const cylinder=(g,m,x,y,z,r,h)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),m);o.position.set(x,y,z);g.add(o);return o}
 // Apply narrow raised paint graphics to the genuine curved fuselage via
 // surface raycasts. The stripes follow the nose/tail taper, never float.
 const ray=new THREE.Raycaster();rig.updateMatrixWorld(true)
 for(const m of [ink,bronze]){m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-4}
 function stripe(side,y,height,mat,z0,z1){
  const p=[],idx=[]
  for(let k=0;k<=160;k++){
   const z=THREE.MathUtils.lerp(z0,z1,k/160)
   for(const off of [-.5,.5]){
    ray.set(new THREE.Vector3(side*4,y+height*off,z),new THREE.Vector3(-side,0,0));const h=ray.intersectObject(parts.body,false)[0]
    p.push(h?h.point.x+side*.025:side*.03,y+height*off,z)
   }
   if(k<160){const a=2*k;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new THREE.Mesh(g,mat);m.name='Surface-following executive livery';body.add(m)
 }
 for(const side of [-1,1]){
  stripe(side,1.91,.25,ink,-7.5,9.4);stripe(side,2.075,.04,bronze,-7.4,9.38);stripe(side,1.735,.035,bronze,-7.4,9.35)
 }
 // Proper cabin within the original cut-out glazing. Driver seat and
 // synchronized grips and foot rests are separate from the passenger cabin.
 const cockpitFloor=box(body,floorMat,0,1.53,7.73,1.75,.08,3.15,'Pilot footwell floor')
 function seat(x,z,pilot=false){
  const base=pilot?1.93:1.86
  box(body,dash,x,base-.17,z,.48,.28,.58)
  const cushion=box(body,leather,x,base,z,.51,.18,.62,pilot&&x<0?'Pilot seat cushion':'Executive passenger seat')
  const back=box(body,cream,x,base+.38,z-.30,.53,.70,.17);back.rotation.x=-.13
  box(body,leather,x,base+.76,z-.32,.30,.16,.17)
  for(const s of [-1,1]){
   box(body,leather,x+s*.275,base+.22,z,.105,.105,.47)
   box(body,cream,x+s*.21,base+.10,z,.021,.016,.50)
  }
  return cushion
 }
 for(const s of [-1,1])seat(s*.43,7.47,true)
 // Carpeted deck follows the measured fuselage contour, continuing beneath
 // the rear seats instead of stopping in the passenger aisle.
 const deckY=z=>1.55+Math.max(0,-3.0-z)*.105
 const deckVertices=[],deckIndices=[],carpetVertices=[],carpetIndices=[]
 for(let i=0;i<=62;i++){
  const z=THREE.MathUtils.lerp(-4.27,6.24,i/62),y=deckY(z)
  ray.set(new THREE.Vector3(4,y,z),new THREE.Vector3(-1,0,0))
  const hit=ray.intersectObject(parts.body,false)[0],half=Math.min(.89,Math.max(.30,(hit?hit.point.x:.6)-.023))
  deckVertices.push(-half,y,z,half,y,z);carpetVertices.push(-.25,y+.009,z,.25,y+.009,z)
  if(i<62){const a=2*i;deckIndices.push(a,a+2,a+1,a+1,a+2,a+3);carpetIndices.push(a,a+2,a+1,a+1,a+2,a+3)}
 }
 const deckMesh=(v,i,m,name)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(i);g.computeVertexNormals();const mesh=new THREE.Mesh(g,m);mesh.name=name;body.add(mesh);return mesh}
 deckMesh(deckVertices,deckIndices,floorMat,'Private cabin continuous fitted floor')
 deckMesh(carpetVertices,carpetIndices,physical(0x4a6a5c,{metalness:0,roughness:.96}),'Central executive carpet runner')

 for(const z of [4.7,2.8,.85,-1.1,-2.95])for(const s of [-1,1])seat(s*.54,z)
 for(const z of [3.75,-.1])for(const side of [-1,1]){
  box(body,walnut,side*.53,1.95,z,.43,.06,.58,'Walnut side service table');box(body,bronze,side*.65,1.73,z,.075,.43,.10)
 }
 for(const side of [-1,1]){
  box(body,walnut,side*.94,1.85,1.0,.065,.19,8.35,'Continuous rich walnut cabin side trim')
  box(body,bronze,side*.94,1.96,1.0,.068,.024,8.35,'Brushed metallic cabin inlay')
  box(body,cream,side*.42,3.03,.95,.17,.06,7.55,'Slim passenger ceiling light housing',true)
  box(body,led,side*.42,2.988,.95,.10,.009,7.46,'Warm continuous overhead cabin lighting')
 }
 // Three inset instrument displays sit forward of the pilot and are
 // visible while looking through the fully opened virtual windshield.
 box(body,dash,0,2.22,8.68,1.70,.40,.43,'Premium sculpted cockpit instrument console',true)
 box(body,walnut,0,2.01,8.47,1.58,.038,.065,'Cockpit walnut beltline')
 // Overhead fascia provides the characteristic executive cockpit silhouette.
 box(body,dash,0,3.09,8.10,.72,.075,.54,'Recessed overhead control panel',true)
 for(const x of [-.24,-.12,0,.12,.24])for(const z of [7.94,8.07,8.20]){
  box(body,steel,x,3.043,z,.065,.015,.045,'Overhead cabin switch',true)
  if(z===8.07)box(body,led,x,3.034,z+.033,.025,.008,.012,'Small overhead status light')
 }

 box(body,ink,0,2.27,8.452,1.61,.34,.032,'Instrument display surrounding bezel',true)
 const screens=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.275),led)
 screens.position.set(0,2.278,8.427);screens.rotation.y=Math.PI;screens.name='Illuminated panoramic flight dashboard';body.add(screens)
 let repaintDashboard=()=>{}
 if(typeof document!=='undefined'){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=190;const ctx=cv.getContext('2d')
  const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;screens.material=new THREE.MeshBasicMaterial({map})
  let lastPaint=-Infinity
  repaintDashboard=()=>{
   const now=performance.now();if(now-lastPaint<200)return;lastPaint=now
   ctx.fillStyle='#0b141d';ctx.fillRect(0,0,1024,190)
   const frame=(x,w,label)=>{
    ctx.fillStyle='#15282c';ctx.fillRect(x,5,w,180);ctx.strokeStyle='#39555a';ctx.lineWidth=2;ctx.strokeRect(x,5,w,180)
    ctx.fillStyle='#9bd1bb';ctx.font='bold 16px sans-serif';ctx.fillText(label,x+10,25)
   }
   frame(10,330,'FLIGHT');frame(347,330,'NAVIGATION');frame(684,330,'EXECUTIVE')
   ctx.fillStyle='#467fa5';ctx.fillRect(91,35,168,62);ctx.fillStyle='#a68b60';ctx.fillRect(91,97,168,62)
   ctx.strokeStyle='#d1e3dc';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(91,97);ctx.lineTo(259,97);ctx.moveTo(145,97);ctx.lineTo(166,97);ctx.moveTo(185,97);ctx.lineTo(205,97);ctx.stroke()
   ctx.fillStyle='#e7f7eb';ctx.font='bold 30px monospace';ctx.fillText(String(Math.round(flight.speed*3.6)).padStart(3,'0'),18,90);ctx.fillText(String(Math.round(flight.y)).padStart(3,'0'),267,90)
   ctx.fillStyle='#8fbab3';ctx.font='14px sans-serif';ctx.fillText('SPEED',18,111);ctx.fillText('ALT',271,111)
   ctx.strokeStyle='#496b79';ctx.lineWidth=1
   for(let n=0;n<5;n++){ctx.beginPath();ctx.moveTo(365+n*62,39);ctx.lineTo(365+n*62,170);ctx.moveTo(365,39+n*30);ctx.lineTo(660,39+n*30);ctx.stroke()}
   ctx.strokeStyle='#7ed9ad';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(390,145);ctx.lineTo(470,82);ctx.lineTo(540,118);ctx.lineTo(630,47);ctx.stroke()
   ctx.fillStyle='#edf3db';ctx.beginPath();ctx.moveTo(530,94);ctx.lineTo(519,113);ctx.lineTo(541,113);ctx.closePath();ctx.fill()
   ctx.fillStyle='#a5d7bc';ctx.font='bold 27px sans-serif';ctx.fillText(flight.landed?'GROUND':'AIRBORNE',702,61)
   ctx.fillStyle='#e4f1e4';ctx.font='19px sans-serif';ctx.fillText(flight.parking?'RETURNING TO AIRPORT':'PASSENGER FLIGHT',702,92)
   ctx.font='16px sans-serif';ctx.fillStyle='#8bc8b0';ctx.fillText('THROTTLE',702,126)
   ctx.fillStyle='#35484b';ctx.fillRect(805,112,184,16);ctx.fillStyle='#82bba5';ctx.fillRect(805,112,184*THREE.MathUtils.clamp(flight.throttle,0,1),16)
   ctx.fillStyle='#b9d4c9';ctx.fillText(flight.gear>.5?'GEAR DOWN':'GEAR UP',702,161);map.needsUpdate=true
  }
  repaintDashboard()
 }
 for(const s of [-1,1]){
  const x=s*.43
  const column=cylinder(body,steel,x,2.05,8.05,.043,.36);column.rotation.x=-.40
  box(body,dash,x,2.23,8.06,.31,.08,.055,'Flight yoke crossbar')
  for(const side of [-1,1])box(body,dash,x+side*.14,2.27,8.06,.055,.16,.07,'Flight yoke hand grip')
  box(body,steel,x-.12,1.67,8.12,.12,.075,.07,'Foot pedal');box(body,steel,x+.12,1.67,8.12,.12,.075,.07,'Foot pedal')
 }
 box(body,walnut,0,2.02,7.88,.18,.31,.70,'Premium center console')
 // Side inlet rings and fans. Model nacelles have intact curved skins;
 // chrome inlet collars and dark internal fan discs are rendered beneath.
 for(const s of [-1,1]){
  const x=s*1.9,y=2.93,z=-2.15
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.67,.055,12,40),steel);rim.position.set(x,y,z);body.add(rim)
  const disk=new THREE.Mesh(new THREE.CircleGeometry(.625,36),dash);disk.position.set(x,y,z-.04);body.add(disk)
  for(let k=0;k<12;k++){const a=k*Math.PI/6;const fan=box(body,steel,x+Math.sin(a)*.31,y+Math.cos(a)*.31,z-.021,.063,.35,.025);fan.rotation.z=-a}
 }
 // Real grounded wheel pivots and retracting undercarriage, maintained
 // separately from the static G600 body asset.
 const gears=[]
 for(const [x,z,nose] of [[0,8.4,true],[-1.12,-1.18,false],[1.12,-1.18,false]]){
  const mount=new THREE.Group();mount.position.set(x,1.34,z);body.add(mount)
  const strut=cylinder(mount,steel,0,-.45,0,.09,.9)
  const steer=new THREE.Group();steer.position.y=-.97;mount.add(steer)
  const spin=new THREE.Group();steer.add(spin)
  const radius=.37
  for(const s of nose?[0]:[-1,1]){
   const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.20,28),rubber);tire.rotation.z=Math.PI/2;tire.position.x=s*.13;spin.add(tire)
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.23,22),steel);hub.rotation.z=Math.PI/2;hub.position.x=s*.13;spin.add(hub)
  }
  gears.push({mount,steer,spin,strut,nose})
 }
 const green=new THREE.MeshBasicMaterial({color:0x44ed9c}),red=new THREE.MeshBasicMaterial({color:0xeb3535})
 box(body,red,-11.08,2.52,-5.47,.19,.10,.12,'Port wing light')
 box(body,green,11.08,2.52,-5.47,.19,.10,.12,'Starboard wing light')
 box(body,led,0,5.93,-10.1,.13,.12,.13,'Tail beacon')
 // Physically seated avatar uses the same proven compensated rig as cars
 // and helicopter. The two grip markers and foot pedals are intentional.
 const anchor=new THREE.Object3D();anchor.position.set(-.43,1.93+.17-.552,7.47+.69);body.add(anchor)
 const camera=new THREE.Object3D();camera.position.set(-.32,2.73,7.30);body.add(camera)
 const cabinCamera=new THREE.Object3D();cabinCamera.position.set(0,2.72,-3.7);body.add(cabinCamera)
 const grips=[],feet=[]
 for(const side of [-1,1]){const g=new THREE.Object3D();g.position.set(-.43+side*.14,2.27,8.075);body.add(g);grips.push(g);const f=new THREE.Object3D();f.position.set(-.43+side*.12,1.67,8.12);body.add(f);feet.push(f)}
 function update(){
  repaintDashboard()
  rig.position.set(flight.x,flight.y,flight.z);rig.rotation.y=flight.heading
  body.rotation.x=flight.pitch;body.rotation.z=flight.bank
  for(const gear of gears){
   gear.mount.rotation.x=(1-flight.gear)*1.35
   gear.mount.visible=flight.gear>.025
   gear.spin.rotation.x=flight.wheelSpin/.37
   if(gear.nose)gear.steer.rotation.y=flight.noseSteer
  }
 }
 update()
 return {flight,rig,body,anchor,camera,cabinCamera,grips,feet,parts,gears,cockpitFloor,update}
}
