// CC BY source executive aircraft silhouette by RBG_illustrations, reskinned
// in a bespoke obsidian and champagne-gold scheme with functional undercarriage, cockpit
// and passenger seating. Geometry is small, synchronous, and independent of
// the flight simulator so tests use identical in-game body coordinates.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import data from './assets/jetMeshData.js'
import {newJet} from './jetFlight.js'
import {makeJetCockpit,executiveCockpitPose} from './jetCockpitGeometry.js'
import {cockpitSideGlazing} from './jetSideGlazing.js'
import {extendCabinGlazing} from './jetCabinGlazing.js'
const decode=(s,Type)=>new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
function geo(d){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),v=>v/1000),3))
 g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),v=>v/32767),3))
 g.setIndex(new THREE.BufferAttribute(decode(d.i,Uint16Array),1));g.computeBoundingBox();g.computeBoundingSphere();return g
}
export function makePrivateJet(parent){
 const flight=newJet(),rig=new THREE.Group();rig.name='Obsidian and gold executive private jet';parent.add(rig)
 const body=new THREE.Group();body.name='G600 licensed fuselage and cabin';rig.add(body)
 const physical=(color,props={})=>new THREE.MeshPhysicalMaterial({color,metalness:.32,roughness:.35,side:THREE.DoubleSide,...props})
 const obsidian=physical(0x11161c,{metalness:.73,roughness:.19,clearcoat:1,clearcoatRoughness:.105,envMapIntensity:1.25}),gold=physical(0xe7b964,{metalness:.48,roughness:.25,clearcoat:.85,clearcoatRoughness:.12}),bronze=physical(0xc2a06f,{metalness:.78,roughness:.25,clearcoat:.62})
 const steel=physical(0x9ba7ac,{metalness:.84,roughness:.28}),rubber=physical(0x12191b,{metalness:.03,roughness:.88}),engine=physical(0x10151c,{metalness:.68,roughness:.21,clearcoat:1,clearcoatRoughness:.12})
 const glass=physical(0xffffff,{metalness:.12,roughness:.13,transparent:true,opacity:.88,depthWrite:false,clearcoat:.9,vertexColors:true})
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
 const alloyWing=physical(0xffffff,{metalness:.78,roughness:.24,clearcoat:.72,vertexColors:true})
 const parts={}
 for(const [name,d] of Object.entries(data)){
  const m=name==='glass'?glass:name==='engines'?engine:name==='wing'?alloyWing:obsidian
  let geometry=geo(d);if(name==='body'||name==='glass')windshieldWarp(geometry)
  if(name==='pylons'||name==='wing')geometry=clearCabinSpan(geometry)
  if(name==='wing'){
   // Titanium leading edges and satin silver upper wing, with black
   // winglets. The underlying aerodynamic shape is preserved.
   const p=geometry.attributes.position,n=geometry.attributes.normal,colors=[],top=new THREE.Color(0x96a6af),lower=new THREE.Color(0x414b52),dark=new THREE.Color(0x11161c),edge=new THREE.Color(0xc0ccd2)
   for(let i=0;i<p.count;i++){const x=Math.abs(p.getX(i)),c=x>10.45&&p.getY(i)>1.70?dark:lower.clone().lerp(top,THREE.MathUtils.smoothstep(n.getY(i),-.25,.85)).lerp(edge,THREE.MathUtils.smoothstep(n.getZ(i),.22,.93)*.9);colors.push(c.r,c.g,c.b)}
   geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  }
  const mesh=new THREE.Mesh(geometry,m);mesh.name='Original aircraft '+name;body.add(mesh);parts[name]=mesh
 }
 // Actual additional side apertures provide the missing pilot side view.
 const opened=cockpitSideGlazing(parts.body.geometry,parts.glass.geometry);parts.body.geometry.dispose();parts.glass.geometry.dispose();parts.body.geometry=opened.body;parts.glass.geometry=opened.glass;const seal=new THREE.Mesh(opened.rim,new THREE.MeshStandardMaterial({color:0x333a3d,roughness:.86,metalness:0}));seal.name='Contour-fitted cockpit window seals';body.add(seal)
 const rear=extendCabinGlazing(parts.body.geometry,parts.glass.geometry);parts.body.geometry.dispose();parts.glass.geometry.dispose();parts.body.geometry=rear.body;parts.glass.geometry=rear.glass
 const trim=new THREE.Mesh(rear.rim,steel);trim.name='Contour-fitted brushed metal rear oval window surrounds';body.add(trim)
 const gp=rear.glass.attributes.position,gc=[],cabinTint=new THREE.Color(0x637e91),flightTint=new THREE.Color(0x94bdcf)
 for(let i=0;i<gp.count;i++){const cabin=gp.getZ(i)<6.3,c=cabin?cabinTint:flightTint;gc.push(c.r,c.g,c.b,cabin?1:.36/.88)}
 // RGBA vertex tint keeps cockpit transmission unchanged while cabin
 // panes are strongly smoked; both share the one physical glass draw.
 rear.glass.setAttribute('color',new THREE.Float32BufferAttribute(gc,4))

 // Separate interior-facing shell: the exterior remains gloss black,
 // while cockpit window surrounds are dark and the passenger cabin warm.
 const liningGeometry=parts.body.geometry.clone(),lp=liningGeometry.getAttribute('position'),colors=[]
 const soft=new THREE.Color(0xd8c9ae),panel=new THREE.Color(0x838987),woodLining=new THREE.Color(0x665248)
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
 // Surface conforming two-line gold belt, turning upward toward the tail
 // cone and down toward the nose. Real hull hit points are used rather
 // than projecting a floating image; cutDoorAperture trims these meshes too.
 gold.polygonOffset=true;gold.polygonOffsetFactor=-4;gold.polygonOffsetUnits=-4
 function surfacePoint(side,y,z,offset=.008){
  ray.set(new THREE.Vector3(side*4,y,z),new THREE.Vector3(-side,0,0));const h=ray.intersectObject(parts.body,false)[0]
  return h?new THREE.Vector3(h.point.x+side*offset,y,z):null
 }
 function beltY(z){return 2.065+Math.max(0,-5.0-z)*.115-Math.max(0,z-9.6)*.095}
 function stripe(side,delta,height,z0,z1){
  const p=[],idx=[];let prev=-1
  for(let k=0;k<=144;k++){
   const z=THREE.MathUtils.lerp(z0,z1,k/144),y=beltY(z)+delta,points=[surfacePoint(side,y-height*.5,z),surfacePoint(side,y+height*.5,z)]
   if(points.some(v=>!v)){prev=-1;continue}
   const a=p.length/3;for(const v of points)p.push(...v.toArray())
   if(prev>=0)idx.push(prev,prev+1,a,prev+1,a+1,a);prev=a
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new THREE.Mesh(g,gold);m.name='Surface-following executive livery';body.add(m)
 }
 for(const side of [-1,1]){
  stripe(side,0,.118,-8.30,11.17);stripe(side,-.205,.028,-7.52,10.78)
 }
 // Narrow champagne accent around the nose, and understated gold tail
 // emblem. Each gold patch is projected onto the actual skin.
 const logoShapes=[
  [[-8.93,4.34],[-8.74,4.81],[-8.60,5.19],[-8.47,5.19],[-8.50,4.96],[-8.48,4.77],[-8.64,4.45]],
  [[-8.85,4.80],[-8.24,4.98],[-8.27,5.08],[-8.69,4.97],[-8.54,5.22],[-8.70,5.22]],
  [[-8.73,4.58],[-8.12,4.77],[-8.13,4.86],[-8.54,4.75],[-8.43,4.92],[-8.58,4.91]],
  [[-8.69,4.43],[-8.23,4.58],[-8.20,4.67],[-8.54,4.56]]
 ]
 for(const side of [-1,1]){
  const p=[],ix=[]
  for(const shape of logoShapes){const xy=shape.map(([z,y])=>new THREE.Vector2(z,y)),points=shape.map(([z,y])=>surfacePoint(side,y,z,.006));if(points.some(v=>!v))continue;const base=p.length/3;points.forEach(v=>p.push(...v.toArray()));for(const face of THREE.ShapeUtils.triangulateShape(xy,[]))ix.push(...face.map(i=>base+i))}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,gold);m.name='Gilded bespoke tail wing emblem';body.add(m)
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
 // Real fitted glass cockpit with individual panel geometry and live
 // flight-state instruments, independent from the passenger cabin.
 const cockpit=makeJetCockpit(body,flight)
 // Side inlet rings and fans. Model nacelles have intact curved skins;
 // chrome inlet collars and dark internal fan discs are rendered beneath.
 // Two turbofan rotors share a single instanced mesh, using slender
 // swept blades instead of rounded-box props. Local dimensions and
 // the original engine shell remain untouched.
 const blade=new THREE.BufferGeometry()
 blade.setAttribute('position',new THREE.Float32BufferAttribute([-.038,.115,.006,.026,.115,.005,.078,.34,-.015,.115,.57,-.018,.050,.58,-.023,-.015,.35,-.009],3))
 blade.setIndex([0,1,2,0,2,5,5,2,3,5,3,4]);blade.computeVertexNormals()
 const turbineBlades=new THREE.InstancedMesh(blade,steel,24),bladeDummy=new THREE.Object3D();turbineBlades.name='Twenty-four swept machined turbofan blades';let bladeIndex=0
 for(const s of [-1,1]){
  const x=s*1.9,y=2.93,z=-2.15
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.67,.055,12,40),steel);rim.position.set(x,y,z);body.add(rim)
  const recess=new THREE.Mesh(new THREE.TorusGeometry(.612,.032,8,40),physical(0x313b40,{metalness:.73,roughness:.24}));recess.position.set(x,y,z-.045);recess.name='Machined recessed nacelle lip';body.add(recess)
  const disk=new THREE.Mesh(new THREE.CircleGeometry(.625,36),dash);disk.position.set(x,y,z-.07);disk.name='Deep dark turbine intake';body.add(disk)
  const spinner=new THREE.Mesh(new THREE.SphereGeometry(.125,16,10),steel);spinner.scale.set(1,1,.57);spinner.position.set(x,y,z-.015);spinner.name='Machined titanium turbine spinner';body.add(spinner)
  for(let k=0;k<12;k++){bladeDummy.position.set(x,y,z-.04);bladeDummy.rotation.z=k*Math.PI/6;bladeDummy.updateMatrix();turbineBlades.setMatrixAt(bladeIndex++,bladeDummy.matrix)}
 }
 turbineBlades.computeBoundingSphere();body.add(turbineBlades)
 // Real grounded wheel pivots and retracting undercarriage, maintained
 // separately from the static G600 body asset.
 const gears=[]
 for(const [x,z,nose] of [[0,8.4,true],[-1.12,-1.18,false],[1.12,-1.18,false]]){
  const mount=new THREE.Group();mount.position.set(x,1.34,z);body.add(mount)
  const strut=cylinder(mount,steel,0,-.45,0,.09,.9)
  const collar=cylinder(mount,steel,0,-.18,0,.142,.35);collar.name='Machined chrome shock-absorber outer sleeve'
  const brace=box(mount,steel,0,-.44,-.18,.065,.76,.075,'Articulated gear torque brace');brace.rotation.x=.31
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
 const camera=new THREE.Object3D();camera.position.set(-.24,2.73,7.30);body.add(camera)
 const cabinCamera=new THREE.Object3D();cabinCamera.position.set(0,2.72,-3.7);body.add(cabinCamera)
 const {grips,feet}=cockpit
 function update(time){
  cockpit.update()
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
 return {flight,rig,body,anchor,camera,cabinCamera,grips,feet,parts,gears,cockpitFloor,cockpit,cockpitPose:(orbit,pitch)=>executiveCockpitPose(body,camera,orbit,pitch),update}
}
