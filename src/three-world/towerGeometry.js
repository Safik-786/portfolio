import {createLiftFinishes} from './liftFinishes.js'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeCoastalLandscape} from './coastalLandscape.js'
import {makeBeachAdventure} from './beachGeometry.js'
import {makeCoastalDrive} from './coastalDrive.js'
import {EXIT_Z,EXIT_HALF} from './beachNavigation.js'
import {rooms,corridor} from './worldData.js'
import {makeRoofDeck} from './roofGeometry.js'
import {makeHelicopter} from './helicopterGeometry.js'
import {TOWER_HEIGHT,GROUND_HEIGHT,ROOF_HEIGHT,DOOR_HALF_WIDTH,CALL_MARKER,CAB_MARKER} from './towerJourney.js'
export function makeTower(vegetation=null){
 const root=new THREE.Group(),reception=new THREE.Group(),cab=new THREE.Group(),coast=new THREE.Group(),shaft=new THREE.Group()
 root.add(coast,shaft,reception,cab);reception.position.y=GROUND_HEIGHT
 const standard=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra})
 const plaster=standard(0xeee7da),stone=standard(0xc7b99f,{roughness:.52}),wood=standard(0x8b5d3b),emerald=standard(0x173e36),bronze=standard(0x9c8067,{metalness:1,roughness:.19,envMapIntensity:1.32}),charcoal=standard(0x242d2c)
 const portalPanel=standard(0xe2d9ca,{roughness:.70,metalness:.03})
 const glass=new THREE.MeshPhysicalMaterial({
  color:0xf3f8fa,roughness:.045,metalness:0,transparent:true,opacity:.105,
  depthWrite:false,side:THREE.FrontSide,ior:1.48,reflectivity:1,
  clearcoat:1,clearcoatRoughness:.035,envMapIntensity:2.05,specularIntensity:1,
 })
 glass.name='Low-iron polished observation glass'
 // Reflections become stronger at grazing angles without clouding the
 // straight-through coastal view. Uses the existing HDR environment.
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float glassFacing = clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0);
    float glassFresnel = pow(1.0-glassFacing,3.0);
    diffuseColor.a = mix(0.105,0.43,glassFresnel);
    outgoingLight += vec3(0.024,0.031,0.035)*glassFresnel;
    #include <opaque_fragment>
  `)
 }
 glass.customProgramCacheKey=()=>'portfolio-observation-glass-v2'
 const glow=new THREE.MeshBasicMaterial({color:0xffd99b})
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.10),cyl=new THREE.CylinderGeometry(1,1,1,18)
 const box=(g,m,x,y,z,w,h,d,r=false)=>{const o=new THREE.Mesh(r?round:cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);g.add(o);o.castShadow=true;o.receiveShadow=true;return o}
 const cylinder=(g,m,x,y,z,r,h)=>{const o=new THREE.Mesh(cyl,m);o.scale.set(r,h,r);o.position.set(x,y,z);g.add(o);o.castShadow=true;return o}
 const colliders=[]
 const obstacle=(x,z,w,d)=>colliders.push([x-w/2,x+w/2,z-d/2,z+d/2])
 const textPlane=(g,lines,x,y,z,w,h,rot=0,bg='#193c34',fg='#f8e6c5')=>{
  const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
  ctx.strokeStyle='#bca277';ctx.lineWidth=3;ctx.strokeRect(15,15,994,482)
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg
  lines.forEach((line,i)=>{ctx.font=(i===0?'600 58px Georgia':'500 36px sans-serif');ctx.fillText(line,512,82+i*(350/Math.max(1,lines.length-1)),950)})
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));o.position.set(x,y,z);o.rotation.y=rot;g.add(o);return o
 }
 function planter(g,x,z,s=1){
  vegetation?.add(g,x<0?'hero':'kentia',x,0,z,1.55*s,x*.7)
 }
 function circle(g,point,y,color){
  const ring=new THREE.Mesh(new THREE.RingGeometry(point.radius*.82,point.radius,64),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.92}));ring.rotation.x=-Math.PI/2;ring.position.set(point.x,y,point.z);g.add(ring)
  const center=new THREE.Mesh(new THREE.CircleGeometry(point.radius*.8,64),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.15,depthWrite:false,side:THREE.DoubleSide}));center.rotation.x=-Math.PI/2;center.position.set(point.x,y-.004,point.z);g.add(center)
  return ring
 }
 // Elevated stone podium isolates the floor from all terrain. The lift
 // platform and reception landing share the exact same world elevation.
 box(reception,stone,0,-GROUND_HEIGHT/2-.12,30,12.24,GROUND_HEIGHT-.08,12.24,true)
 box(reception,bronze,0,-.14,30,12.30,.09,12.29)
 box(shaft,plaster,0,GROUND_HEIGHT/2-.17,38.07,4.85,GROUND_HEIGHT-.14,4.35,true)
 // Ground-floor boutique reception: clear central approach to the lift.
 box(reception,stone,0,-.09,30,12,.19,12,true)
 box(reception,plaster,0,4.05,30,12,.2,12)
 box(reception,plaster,0,2,24.04,12,4,.17)
 for(const side of [-1,1]){
  if(side<0){
   box(reception,plaster,side*6,2,30,.17,4,12)
   box(reception,wood,side*5.84,1.98,30,.08,3.8,10.5)
  }else{
   const lo=EXIT_Z-EXIT_HALF,hi=EXIT_Z+EXIT_HALF
   for(const [a,b] of [[24,lo],[hi,36]]){
    box(reception,plaster,6,2,(a+b)/2,.17,4,b-a)
    box(reception,wood,5.84,1.98,(a+b)/2,.08,3.8,b-a)
   }
   box(reception,plaster,6,3.65,EXIT_Z,.18,.7,EXIT_HALF*2)
  }
  // Repeated solid wood battens share a draw and a shadow submission.
  const battens=new THREE.InstancedMesh(cube,wood,39)
  const transform=new THREE.Matrix4().makeScale(.06,3.8,.07)
  battens.count=0
  for(let i=0;i<39;i++){
   const z=24.85+i*.26
   if(side<0||Math.abs(z-EXIT_Z)>EXIT_HALF+.12)battens.setMatrixAt(battens.count++,transform.setPosition(side*5.72,1.95,z))
  }
  battens.castShadow=true;battens.receiveShadow=true
  reception.add(battens)
  box(reception,portalPanel,side*4.12,2,36,3.74,4,.16)
  box(reception,bronze,side*2.22,1.55,36,.15,3.1,.20)
  box(reception,portalPanel,side*2.33,1.5,35.88,.035,2.85,.035)
 }
 box(reception,portalPanel,0,3.62,36,4.74,.83,.28)
 textPlane(reception,['OBSERVATION LIFT','20 / GRAND ENTRANCE'],0,3.55,35.84,4.05,.62,Math.PI)
 textPlane(reception,['SAFFIX TOWER','SAFIK MAHAMMAD · COASTAL OBSERVATORY'],0,2.75,24.16,5.25,1.08,0)
 // Brass-lined check-in counter with a curved silhouette; desk on left.
 box(reception,emerald,-3.85,.57,29.4,2.7,1.08,1.15,true)
 box(reception,stone,-3.85,1.15,29.4,2.91,.15,1.28,true)
 box(reception,bronze,-3.85,.11,29.4,2.59,.075,1.16,true)
 textPlane(reception,['WELCOME','RECEPTION'],-3.85,.67,30.01,2.35,.67,0)
 obstacle(-3.85,29.4,2.95,1.3)
 planter(reception,-4.85,34.6,1.1);obstacle(-4.85,34.6,.8,.8)
 planter(reception,4.9,35.1,.85);obstacle(4.9,35.1,.65,.65)
 // Reception lounge and a usable individual developer workstation.
 const seats=[]
 const seatFabric=standard(0x9baca1,{roughness:.94}),seatShell=standard(0x24463c,{roughness:.85})
 const monitor=standard(0x14191b,{roughness:.5}),aluminum=standard(0xc6cbd0,{metalness:.8,roughness:.33})
 // Right-side two-seat lounge. Seats face a real TV and media console.
 box(reception,seatShell,3.92,.20,26.85,2.65,.34,.96,true)
 box(reception,seatFabric,3.92,.385,26.86,2.50,.15,.90,true)
 box(reception,seatShell,3.92,.87,26.43,2.67,.78,.20,true)
 for(const side of [-1,1]){
  box(reception,seatFabric,3.92+side*.61,.80,26.53,1.08,.60,.18,true)
  box(reception,seatShell,3.92+side*1.28,.59,26.89,.19,.52,.94,true)
 }
 obstacle(3.92,26.85,2.77,1.05)
 // Flush wall-mounted screen to the viewer's left of the observation
 // lift. No freestanding partition or console in the beach-door walkway.
 const tvX=4.20,tvY=2.09,tvZ=35.82
 const mount=box(reception,monitor,tvX,tvY,35.875,.95,.62,.055,true);mount.name='Television wall mount'
 const frame=box(reception,monitor,tvX,tvY,tvZ,2.67,1.51,.084,true);frame.name='Slim wall-mounted television frame'
 const tvMaterial=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
 const tv=new THREE.Mesh(new THREE.PlaneGeometry(2.58,2.58*9/16),tvMaterial);tv.name='Reception television - homepage hero';tv.position.set(tvX,tvY,tvZ-.045);tv.rotation.y=Math.PI;reception.add(tv)
 const tvTexture=new THREE.TextureLoader().load(new URL('./assets/reception-hero.png',import.meta.url).href,t=>{if(released){t.dispose();return}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tvMaterial.needsUpdate=true})
 tvTexture.colorSpace=THREE.SRGBColorSpace;tvMaterial.map=tvTexture
 box(reception,monitor,tvX,tvY-.88,tvZ,.92,.075,.085,true)
 box(reception,glow,tvX,tvY-.76,tvZ-.05,.038,.011,.009)
 for(const off of [-.59,.59])seats.push({id:off<0?'lounge-left':'lounge-right',label:'Lounge seat',x:3.92+off,z:26.90,heading:0,approach:[3.92+off,27.72],camera:[2.25+off,25.12],work:false,level:.07})
 // Left-side workstation with a thin aluminium notebook and ergonomic gaming chair.
 const deskX=-3.92,deskZ=25.70
 box(reception,wood,deskX,.75,deskZ,2.52,.15,.98,true);box(reception,stone,deskX,.86,deskZ,2.58,.095,1.04,true)
 for(const side of [-1,1])box(reception,bronze,deskX+side*1.03,.37,deskZ,.13,.73,.77,true)
 obstacle(deskX,deskZ,2.62,1.08)
 const device=new THREE.Group();device.position.set(deskX,.915,deskZ+.07);reception.add(device)
 box(device,aluminum,0,.023,0,.87,.046,.61,true)
 const keyCanvas=document.createElement('canvas');keyCanvas.width=512;keyCanvas.height=320;const kc=keyCanvas.getContext('2d')
 kc.fillStyle='#c8cdd1';kc.fillRect(0,0,512,320);kc.fillStyle='#20272e';kc.fillRect(30,20,452,173)
 for(let row=0;row<5;row++)for(let col=0;col<13;col++){kc.fillStyle='#111820';kc.fillRect(35+34*col,25+32*row,28,27)}
 kc.fillStyle='#a8b2bb';kc.fillRect(163,211,187,91)
 const keyTex=new THREE.CanvasTexture(keyCanvas);keyTex.colorSpace=THREE.SRGBColorSpace
 const keysMesh=new THREE.Mesh(new THREE.PlaneGeometry(.82,.56),new THREE.MeshBasicMaterial({map:keyTex}));keysMesh.rotation.x=-Math.PI/2;keysMesh.position.y=.048;device.add(keysMesh)
 const lid=new THREE.Group();lid.position.set(0,.056,-.28);lid.rotation.x=-.10;device.add(lid)
 box(lid,monitor,0,.275,0,.87,.55,.035,true);box(lid,aluminum,0,.275,-.024,.88,.56,.02,true)
 textPlane(lid,['DEVELOPER STUDIO','React / Node.js / AI','WORKSPACE READY'],0,.275,.022,.81,.49,0,'#1c293b','#a8d1e2')
 // Chair facing the laptop, with castors, arms, high back and lumbar support.
 const chairZ=26.91
 const chairRoot=new THREE.Group();chairRoot.position.set(deskX,0,chairZ);reception.add(chairRoot)
 cylinder(chairRoot,bronze,0,.24,0,.055,.38)
 for(let k=0;k<5;k++){
  const a=k*Math.PI*2/5
  const spoke=box(chairRoot,monitor,Math.sin(a)*.19,.11,Math.cos(a)*.19,.055,.055,.40,true);spoke.rotation.y=a
  const caster=cylinder(chairRoot,monitor,Math.sin(a)*.38,.067,Math.cos(a)*.38,.075,.075);caster.rotation.z=Math.PI/2
 }
 box(chairRoot,monitor,0,.43,0,.62,.11,.63,true);box(chairRoot,seatShell,0,.45,-.03,.57,.13,.58,true)
 const back=box(chairRoot,monitor,0,.94,.26,.62,.82,.14,true);back.rotation.x=.08
 box(chairRoot,seatShell,0,.96,.20,.47,.73,.12,true);box(chairRoot,seatShell,0,1.37,.25,.34,.20,.16,true)
 for(const side of [-1,1]){
  box(chairRoot,monitor,side*.35,.64,.01,.065,.29,.08,true);box(chairRoot,monitor,side*.35,.78,0,.13,.075,.34,true)
  const wing=box(chairRoot,seatShell,side*.25,1.10,.22,.14,.42,.19,true);wing.rotation.z=side*.13
 }
 obstacle(deskX,chairZ,.86,.88)
 seats.push({id:'workstation',label:'Developer workstation',x:deskX,z:chairZ,heading:Math.PI,approach:[deskX,27.68],camera:[-2.26,28.22],work:true,level:.10})

 textPlane(reception,['FLOOR 20','01  Grand Entrance','02  Dream Cafe','03  IT Agency','04  Projects Gallery','05  Products Gallery','06  Skills Lab','07  Contact Lounge'],-5.79,2.12,32.25,3.0,2.7,Math.PI/2)
 for(const side of [-1,1]){
  box(reception,wood,side*2.9,3.82,30,4.8,.13,11,true)
  box(reception,glow,side*.55,3.71,30,.065,.045,10.5)
 }
 // Draw solid walls before distant scenery so hidden fragments fail the
 // depth test early. Leave glass and other transparent surfaces in order.
 for(const mesh of reception.children){
  if(mesh.isMesh&&!mesh.material.transparent&&mesh.material.depthWrite)
   mesh.renderOrder=mesh.material===plaster?-1:-2
 }
 // Ground-floor beach access: framed, transparent double sliding doors.
 const beachDoor={target:0,amount:0,panels:[]}
 const beachDoorMat=new THREE.MeshPhysicalMaterial({color:0xd5eef0,roughness:.06,transparent:true,opacity:.17,depthWrite:false,side:THREE.DoubleSide,metalness:.1})
 for(const side of [-1,1]){
  box(reception,bronze,5.98,1.48,EXIT_Z+side*(EXIT_HALF+.08),.14,3.05,.16)
  const g=new THREE.Group();g.position.set(5.96,0,EXIT_Z+side*EXIT_HALF*.5);reception.add(g);beachDoor.panels.push({side,g})
  box(g,beachDoorMat,0,1.5,0,.045,2.87,EXIT_HALF-.10)
  for(const edge of [-1,1])box(g,bronze,0,1.5,edge*(EXIT_HALF-.10)/2,.065,2.94,.055)
  for(const y of [.055,2.94])box(g,bronze,0,y,0,.075,.075,EXIT_HALF)
  box(g,bronze,-.07,1.35,-side*(EXIT_HALF-.27)/2,.09,.50,.07)
 }
 box(reception,bronze,5.98,3.03,EXIT_Z,.17,.13,EXIT_HALF*2+.24)
 box(reception,glow,5.88,3.15,EXIT_Z,.04,.035,EXIT_HALF*2+.18)
 textPlane(reception,['BEACH EXIT','PURI GOLDEN BEACH'],5.82,3.52,EXIT_Z,2.10,.52,-Math.PI/2)
 textPlane(reception,['RECEPTION','SAFFIX TOWER'],6.12,3.52,EXIT_Z,2.10,.52,Math.PI/2)
 const callRing=circle(reception,CALL_MARKER,.023,0xf6cc85)
 const topMarker=new THREE.Group();topMarker.position.y=TOWER_HEIGHT;root.add(topMarker);const returnRing=circle(topMarker,CALL_MARKER,.024,0x85e3cf)
 // The panoramic shaft is open on the ocean side, supported by side rails.
 for(const side of [-1,1]){
  box(shaft,bronze,side*2.66,ROOF_HEIGHT/2,36.2,.22,ROOF_HEIGHT+7,.38)
  box(shaft,charcoal,side*2.66,ROOF_HEIGHT/2,39.98,.18,ROOF_HEIGHT+7,.24)
  box(shaft,plaster,side*6.72,TOWER_HEIGHT/2,30.0,1.35,TOWER_HEIGHT,3.8)
 }
 box(shaft,plaster,0,TOWER_HEIGHT/2,22.5,8.6,TOWER_HEIGHT,2.6)
 // Reference-inspired large double-door panoramic cabin. Bronze-black
 // portal, warm recessed soffit, vertically jointed satin wall panels,
 // pale stone with subtle linear inlays, and clear rear observation glazing.
 const {cabinStone,panel,darkPanel,blackTrim,satinBronze,railMat,warmLight}=createLiftFinishes()
 let released=false
 const textureLoader=new THREE.TextureLoader()
 const applyTexture=(mat,key,url,repeat,colorSpace)=>{
  textureLoader.load(url,t=>{
   if(released){t.dispose();return}
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.colorSpace=colorSpace;t.anisotropy=4
   mat[key]=t;mat.needsUpdate=true
  },undefined,()=>{})
 }
 applyTexture(cabinStone,'map',new URL('./assets/stone-diff.jpg',import.meta.url).href,1.55,THREE.SRGBColorSpace)
 applyTexture(cabinStone,'normalMap',new URL('./assets/stone-normal.jpg',import.meta.url).href,1.55,THREE.NoColorSpace);cabinStone.normalScale.set(.085,.085)
 // Soft brushed grain is generated locally; its low contrast avoids banding.
 const brushed=(()=>{
  const c=document.createElement('canvas');c.width=512;c.height=512;const ctx=c.getContext('2d')
  ctx.fillStyle='#e0dfdc';ctx.fillRect(0,0,512,512)
  let seed=42;for(let i=0;i<512;i++){seed=(seed*16807)%2147483647;const v=221+Math.floor((seed/2147483647)*9);ctx.fillStyle='rgb('+v+','+(v-1)+','+(v-2)+')';ctx.fillRect(i,0,1,512)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t
 })()
 const doorMat=standard(0xa38e76,{map:brushed,roughness:.25,metalness:1,envMapIntensity:1.3})
 // Real elevator leaves use rectilinear slabs with flush edges.
 const doorWidth=DOOR_HALF_WIDTH-.005,doorHeight=3.014,doorCenterY=1.496
 const doorSeamBacking=standard(0x181a1b,{roughness:.8})
 box(cab,blackTrim,0,-.22,38.06,4.70,.22,4.28,true)
 box(cab,cabinStone,0,-.055,38.06,4.53,.11,4.19,true)
 for(const x of [-1.76,-1.45,1.45,1.76]){
  for(const z of [36.79,39.36])box(cab,darkPanel,x,.006,z,.055,.012,.83,true)
 }
 for(const side of [-1,1])box(cab,satinBronze,side*2.15,.009,38.06,.055,.018,4.07)
 // Warm bronze soffit, luminous ceiling ring, inset downlights, and
 // glass on both sides. Strong lintels and slender mullions reveal the ocean.
 box(cab,blackTrim,0,3.29,38.06,4.75,.18,4.31)
 box(cab,satinBronze,0,3.10,38.06,4.54,.19,4.14)
 box(cab,panel,0,3.005,38.06,4.11,.055,3.72)
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.22,.034,12,96),warmLight);ring.rotation.x=Math.PI/2;ring.position.set(0,2.965,38.08);ring.scale.x=1.25;cab.add(ring)
 const ringTrim=new THREE.Mesh(new THREE.TorusGeometry(1.275,.015,8,96),satinBronze);ringTrim.rotation.x=Math.PI/2;ringTrim.position.copy(ring.position);ringTrim.scale.x=1.25;cab.add(ringTrim)
 for(const x of [-1.76,1.76])for(const z of [36.6,38.05,39.55]){
  cylinder(cab,blackTrim,x,2.966,z,.071,.028);cylinder(cab,warmLight,x,2.95,z,.047,.013)
 }
 const ceilingLight=new THREE.PointLight(0xffe6c7,8.5,5,2);ceilingLight.position.set(0,2.88,38.06);cab.add(ceilingLight)
 const floorLight=new THREE.PointLight(0xffdcaf,2.8,3.9,2);floorLight.position.set(0,.32,39.5);cab.add(floorLight)
 // Rounded rectangle floor inlay is separate from the square door panels.
 const outline=new THREE.Shape();const iw=1.70,iz=1.47,r=.24
 outline.moveTo(-iw+r,-iz);outline.lineTo(iw-r,-iz);outline.quadraticCurveTo(iw,-iz,iw,-iz+r);outline.lineTo(iw,iz-r);outline.quadraticCurveTo(iw,iz,iw-r,iz);outline.lineTo(-iw+r,iz);outline.quadraticCurveTo(-iw,iz,-iw,iz-r);outline.lineTo(-iw,-iz+r);outline.quadraticCurveTo(-iw,-iz,-iw+r,-iz)
 const pts=outline.getPoints(12).map(p=>new THREE.Vector3(p.x,.012,38.06+p.y))
 const floorInlay=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,true),104,.013,5,true),satinBronze);cab.add(floorInlay)
 for(const side of [-1,1]){
  // Fine bronze perimeter and three tall low-iron glass sections.
  box(cab,satinBronze,side*2.29,.13,38.06,.11,.19,4.18)
  box(cab,satinBronze,side*2.29,3.08,38.06,.12,.18,4.18)
  for(const z of [36.09,37.48,38.87,40.07])box(cab,satinBronze,side*2.29,1.57,z,.11,2.96,.065)
  for(const [z,length] of [[36.79,1.31],[38.175,1.31],[39.47,1.12]]){
    const pane=box(cab,glass,side*2.30,1.59,z,.029,2.83,length);pane.castShadow=false
  }
  // Narrow architectural panels and warm fluted trims at the corners.
  box(cab,doorMat,side*2.21,1.57,36.16,.075,2.86,.19)
  for(let n=0;n<5;n++)box(cab,satinBronze,side*2.155,1.57,36.09+n*.027,.025,2.85,.012)
  box(cab,warmLight,side*2.14,1.57,36.26,.025,2.80,.018)
  box(cab,railMat,side*2.18,1.04,38.06,.085,.075,3.80,true)
  for(const z of [36.50,39.59])box(cab,satinBronze,side*2.23,1.04,z,.18,.062,.078,true)
  box(cab,warmLight,side*2.205,.95,38.06,.018,.032,3.80)
  box(cab,warmLight,side*2.205,.255,38.06,.020,.033,3.90)
  box(cab,satinBronze,side*2.31,1.57,40.12,.16,3.15,.14)
 }
 // One uninterrupted rear glass pane, without a central mullion.
 const panorama=box(cab,glass,0,1.57,40.13,4.45,3.03,.033);panorama.castShadow=false
 box(cab,satinBronze,0,.13,40.10,4.58,.16,.13)
 box(cab,satinBronze,0,3.11,40.10,4.58,.15,.13)
 box(cab,railMat,0,1.04,40.025,4.35,.067,.083,true)
 for(const x of [-1.97,1.97])box(cab,satinBronze,x,1.04,40.08,.073,.06,.16,true)
 box(cab,warmLight,0,.96,40.02,4.27,.026,.035)
 const interiorMarker=circle(cab,CAB_MARKER,.027,0xffd9a0)
  function glassDoor(group,side,z){
  const leaf=new THREE.Group();leaf.position.set(side*DOOR_HALF_WIDTH/2,doorCenterY,z);group.add(leaf)
  const width=doorWidth,height=doorHeight
  const pane=box(leaf,glass,0,0,0,width-.052,height-.06,.031);pane.castShadow=false
  for(const edge of [-1,1]){
   box(leaf,satinBronze,edge*(width/2-.025),0,0,.050,height,.076)
   box(leaf,blackTrim,0,edge*(height/2-.023),0,width,.046,.076)
  }
  return leaf
 }
 const doors=[-1,1].map(side=>({side,mesh:glassDoor(cab,side,36.03)}))
 const cabSeam=box(cab,doorSeamBacking,0,doorCenterY,36.08,.022,doorHeight,.014)
 const landings=[GROUND_HEIGHT,TOWER_HEIGHT,ROOF_HEIGHT].map(y=>{
  const g=new THREE.Group();g.position.y=y;root.add(g)
  const panels=[-1,1].map(side=>({side,mesh:glassDoor(g,side,35.92)}))
  const seam=box(g,doorSeamBacking,0,doorCenterY,35.958,.025,doorHeight,.014)
  box(g,satinBronze,0,.008,35.94,DOOR_HALF_WIDTH*2+.15,.016,.24)
  for(const side of [-1,1]){
   box(g,satinBronze,side*(DOOR_HALF_WIDTH+.11),1.58,35.855,.22,3.16,.27)
   box(g,satinBronze,side*(DOOR_HALF_WIDTH+.26),1.58,35.68,.048,3.16,.055)
   box(g,satinBronze,side*(DOOR_HALF_WIDTH+.33),1.58,35.68,.026,2.97,.025)
  }
  box(g,satinBronze,0,3.075,35.855,DOOR_HALF_WIDTH*2+.45,.22,.27)
  box(g,satinBronze,0,3.21,35.68,DOOR_HALF_WIDTH*2+.56,.042,.055)
  box(g,warmLight,0,3.27,35.85,DOOR_HALF_WIDTH*2+.34,.018,.025)
  for(const x of [-1.65,1.65]){const highlight=new THREE.PointLight(0xffead5,3.6,4,2);highlight.position.set(x,3.21,35.13);g.add(highlight)}
  // Vertical call panel integrated into the dark outer jamb.
  box(g,blackTrim,DOOR_HALF_WIDTH+.58,1.58,35.64,.23,.61,.065,true)
  textPlane(g,['20','↑  ↓'],DOOR_HALF_WIDTH+.58,1.59,35.60,.17,.48,Math.PI,'#141719','#ffdfae')
  return {y,g,panels,seam}
 })
 box(cab,blackTrim,2.16,1.67,37.10,.11,.86,.30,true)
 textPlane(cab,['20','↑  ↓'],2.098,1.68,37.10,.24,.68,-Math.PI/2,'#151819','#f9e5c7')

 // Exterior-only observation floor shell, matching the actual studio
 // footprint. Visible from the beach, without rendering all furniture.
 const exterior=new THREE.Group();exterior.name='Observation tower exterior';exterior.visible=false;root.add(exterior)
 const facadeGlass=standard(0x396974,{metalness:.42,roughness:.23}),cladding=standard(0xd1c6b0,{metalness:.15,roughness:.55}),frameMat=standard(0x765d49,{metalness:.68,roughness:.32})
 for(const room of [...rooms,corridor]){
  const [x,z]=room.position,[w,d]=room.size,y=TOWER_HEIGHT
  box(exterior,cladding,x,y-.44,z,w+.25,.88,d+.25)
  box(exterior,cladding,x,y+4.2,z,w+.4,.30,d+.37)
  for(const side of [-1,1]){
   box(exterior,facadeGlass,x,y+1.85,z+side*d/2,w,3.65,.09)
   box(exterior,facadeGlass,x+side*w/2,y+1.85,z,.09,3.65,d)
   for(let xx=-w/2+1.45;xx<w/2;xx+=2.9)box(exterior,frameMat,x+xx,y+1.86,z+side*d/2,.09,3.68,.14)
   for(let zz=-d/2+1.45;zz<d/2;zz+=2.9)box(exterior,frameMat,x+side*w/2,y+1.86,z+zz,.14,3.68,.09)
  }
 }
 box(exterior,cladding,0,TOWER_HEIGHT/2,18,6.5,TOWER_HEIGHT-1.0,8.0)
 for(const side of [-1,1])box(exterior,frameMat,side*3.21,TOWER_HEIGHT/2,18,.18,TOWER_HEIGHT-1,8.10)
 for(let h=4;h<TOWER_HEIGHT-2;h+=4)box(exterior,frameMat,0,h,18,6.62,.12,8.12)
 // Building identity is visible from the boulevard and from the air.
 for(const side of [-1,1])textPlane(exterior,['SAFFIX TOWER','COASTAL OBSERVATORY'],side*3.34,TOWER_HEIGHT-3.1,18,6.4,1.7,side*Math.PI/2)
 textPlane(exterior,['SAFFIX TOWER','COASTAL OBSERVATORY'],0,TOWER_HEIGHT-3.1,13.94,5.8,1.6,Math.PI)
 const roof=makeRoofDeck(root);roof.heli=makeHelicopter(roof.root)
 const coastalScene=makeCoastalLandscape(coast,vegetation),beach=makeBeachAdventure(coast),drive=makeCoastalDrive(coast)
 return {root,reception,cab,coast,shaft,exterior,roof,colliders,seats,doors,callRing,interiorMarker,beachDoor,beach,drive,coastalObstacles:coastalScene.coastalObstacles,skylineFootprints:coastalScene.skylineFootprints,coastalSurfaces:coastalScene.coastalSurfaces,updateBeachDoor(dt){beachDoor.amount+=Math.sign(beachDoor.target-beachDoor.amount)*Math.min(Math.abs(beachDoor.target-beachDoor.amount),dt*3.7);for(const {side,g} of beachDoor.panels)g.position.z=EXIT_Z+side*EXIT_HALF*(.5+beachDoor.amount)},setReflectionEnvironment(texture){for(const material of [bronze,satinBronze,railMat,blackTrim,doorMat,glass,cabinStone]){material.envMap=texture;material.needsUpdate=true}},release(){released=true;coastalScene.release();for(const o of reception.children)if(o.isInstancedMesh)o.dispose()},update(j,time,{drive:animateDrive=true,beach:animateBeach=true,heli:animateHeli=true}={}){
  cab.position.y=j.height
  for(const {side,mesh} of doors)mesh.position.x=side*(DOOR_HALF_WIDTH/2+j.doors*DOOR_HALF_WIDTH)
  cabSeam.visible=j.doors<.002
  for(const landing of landings){const aligned=Math.abs(landing.y-j.height)<.03;const opening=aligned?j.doors:0;landing.seam.visible=opening<.002;for(const {side,mesh} of landing.panels)mesh.position.x=side*(DOOR_HALF_WIDTH/2+opening*DOOR_HALF_WIDTH)}
  callRing.material.opacity=j.phase==='waiting'?.72+.21*Math.sin(time*.003):.26
  returnRing.material.opacity=j.phase==='complete'?.72+.21*Math.sin(time*.003):.3
  roof.marker.material.opacity=j.phase==='roof'?.72+.21*Math.sin(time*.003):.3
  interiorMarker.material.opacity=['board','exit'].includes(j.phase)?.72+.21*Math.sin(time*.003):.38
  if(animateHeli)roof.heli.update(time*.001);coastalScene.update(time);if(animateBeach)beach.update(time*.001);if(animateDrive)drive.update()
 }}
}
