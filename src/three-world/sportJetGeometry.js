// Fictional, civilian recreational sport aircraft. Original game art; no
// real-world aircraft designs, equipment or combat systems are reproduced.
// The existing arcade flight envelope and airport stairs are unchanged.
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeJetCockpit,executiveCockpitPose} from './jetCockpitGeometry.js'
import {newJet} from './jetFlight.js'

const TAU=2*Math.PI
function loft(stations,sectors=32,start=0,end=TAU){
 const positions=[],indices=[]
 for(let i=0;i<stations.length;i++){const [z,rx,ry,y]=stations[i];for(let j=0;j<=sectors;j++){
  const a=start+(end-start)*j/sectors;positions.push(rx*Math.cos(a),y+ry*Math.sin(a),z)
 }}
 for(let i=0;i<stations.length-1;i++)for(let j=0;j<sectors;j++){
  const a=i*(sectors+1)+j,b=a+sectors+1;indices.push(a,b,a+1,b,b+1,a+1)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g
}
function panel(points,depth=.16){
 const n=points.length,v=[],ix=[];for(const side of [-1,1])for(const [x,y,z] of points)v.push(x,y+side*depth/2,z)
 const flat=points.map(([x,y,z])=>new THREE.Vector2(x,z)),tri=THREE.ShapeUtils.triangulateShape(flat,[])
 for(const [a,b,c] of tri){ix.push(a,b,c,n+a,n+c,n+b)}
 for(let j=0;j<n;j++){const k=(j+1)%n;ix.push(j,k,n+k,j,n+k,n+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g
}
export function makeSportJet(parent,flight=newJet()){
 const rig=new THREE.Group();rig.name='Asteria recreational sport jet';parent.add(rig)
 const body=new THREE.Group();body.name='Original streamlined civilian sport airframe';rig.add(body)
 const mat=(c,p={})=>new THREE.MeshStandardMaterial({color:c,roughness:.36,metalness:.36,side:THREE.DoubleSide,...p})
 const white=mat(0xe8edf2,{roughness:.26,metalness:.49}),blue=mat(0x174f86,{roughness:.26,metalness:.46}),orange=mat(0xff7a28,{roughness:.34,metalness:.29}),ink=mat(0x202830,{roughness:.64,metalness:.1}),silver=mat(0xbac9d1,{metalness:.75}),rubber=mat(0x161b20,{roughness:.9,metalness:.02}),glass=new THREE.MeshPhysicalMaterial({color:0x82c5e2,transparent:true,opacity:.25,depthWrite:false,roughness:.14,metalness:.05,side:THREE.DoubleSide,clearcoat:1})
 const mesh=(g,m,n)=>{const o=new THREE.Mesh(g,m);o.name=n;body.add(o);return o}
 const cube=new RoundedBoxGeometry(1,1,1,1,.08),box=(x,y,z,w,h,d,m,n)=>{const o=mesh(cube,m,n);o.scale.set(w,h,d);o.position.set(x,y,z);return o}
 // Lofted smooth hull; upper cockpit replaced with genuine transparent
 // continuous curved glazing. Door aperture uses existing physical stairs.
 const rings=[[-10.6,.08,.12,2.52],[-9.7,.35,.35,2.43],[-8.2,.65,.53,2.28],[-6.5,.93,.71,2.19],[-4.4,1.15,.91,2.1],[-2,1.23,.96,2.09],[.4,1.23,1.00,2.09],[2.7,1.16,1.02,2.12],[4.8,1.07,1.02,2.13],[5.6,1.02,1.02,2.13],[6.52,1.02,1.02,2.13],[7.5,1.03,.98,2.13],[8.5,.95,.89,2.12],[9.3,.79,.67,2.09],[10.1,.47,.36,2.06],[11.15,.015,.015,2.01]]
 const lower=loft(rings,24,Math.PI,TAU)
 const upperClosed=loft(rings.slice(0,10),16,0,Math.PI)
 const noseUpper=loft(rings.slice(14),16,0,Math.PI)
 const upper=loft(rings.slice(9,15),20,0,Math.PI)
 // Merge lower hull and closed panels into the legacy aperture-compatible
 // body mesh; canopy is independently cut at the same seam.
 function join(gs){let count=0,v=[],ix=[];for(const g of gs){v.push(...g.attributes.position.array);ix.push(...Array.from(g.index.array,j=>j+count));count+=g.attributes.position.count;g.dispose()}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g}
 const shell=mesh(join([lower,upperClosed,noseUpper]),white,'Original aircraft body'),canopy=mesh(upper,glass,'Original aircraft glass')
 // Highly legible color fields and curved highlight along the hull belly.
 const stripe=loft(rings.map(([z,rx,ry,y])=>[z,rx*1.006,ry*1.006,y]),20,Math.PI*1.19,Math.PI*1.81)
 mesh(stripe,blue,'Surface-following executive livery')
 // Continuous sloping twin-line sports livery follows the lower side
 // contour, including the hinged door skin (paint is clipped with it).
 for(const [a,b,m] of [[-.18,-.34,blue],[-.08,-.13,orange],[Math.PI+.18,Math.PI+.34,blue],[Math.PI+.08,Math.PI+.13,orange]]){
  const band=loft(rings.map(([z,rx,ry,y])=>[z,rx*1.008,ry*1.008,y]),8,Math.min(a,b),Math.max(a,b))
  mesh(band,m,'Surface-following executive livery')
 }

 for(const side of [-1,1]){
  mesh(panel([[side*.96,1.91,4.1],[side*8.8,2.13,-3.9],[side*8.6,2.13,-6.15],[side*4.2,1.98,-5.1],[side*1.03,1.91,-3.7]],.29),white,'Swept recreational wing')
  mesh(panel([[side*6.9,2.287,-3.4],[side*8.8,2.287,-3.9],[side*8.6,2.287,-6.15],[side*6.8,2.287,-5.55]],.025),blue,'Blue sport wing end')
  mesh(panel([[side*6.6,2.31,-3.1],[side*7.2,2.31,-3.5],[side*7.1,2.31,-5.65],[side*6.6,2.31,-5.38]],.017),orange,'Orange wing accent')
  mesh(panel([[side*.52,2.47,-7],[side*3.2,2.65,-9.25],[side*3.2,2.65,-10.35],[side*.42,2.47,-9.78]],.15),blue,'Tail surface')
  box(side*8.68,2.32,-5.94,.12,.12,.2,new THREE.MeshBasicMaterial({color:side<0?0xff4732:0x4fffa4}),'Wingtip position light')
 }
 // Rounded decorative propulsion pods support a recognizable sport-jet
 // silhouette. They are purely visible shells and not simulated machinery.
 for(const side of [-1,1]){
  const pod=loft([[-7.8,.25,.25,2.73],[-7.35,.51,.51,2.73],[-6.2,.57,.57,2.73],[-4.4,.56,.56,2.73],[-3.85,.43,.43,2.73]],28)
  pod.translate(side*1.29,0,0);mesh(pod,blue,'Rounded blue decorative rear pod')
  const rim=mesh(new THREE.TorusGeometry(.43,.045,8,40),silver,'Decorative polished inlet border');rim.position.set(side*1.29,2.73,-3.85)
  const dark=mesh(new THREE.CircleGeometry(.405,32),ink,'Dark recessed pod face');dark.position.set(side*1.29,2.73,-3.94)
  const back=mesh(new THREE.TorusGeometry(.25,.035,8,24),silver,'Decorative rear trim');back.position.set(side*1.29,2.73,-7.82)
 }
 // Sculpted tapering tail fin, painted sporty high contrast, not a
 // reproduction of military aircraft; all dimensions are virtual art.
 const fin=new THREE.Shape();fin.moveTo(-7.1,2.48);fin.lineTo(-9.22,5.22);fin.quadraticCurveTo(-9.65,5.35,-10.1,5.05);fin.lineTo(-10.45,2.46);fin.closePath()
 const finGeo=new THREE.ExtrudeGeometry(fin,{depth:.23,bevelEnabled:true,bevelSize:.07,bevelThickness:.06,bevelSegments:2,curveSegments:6})
 finGeo.rotateY(-Math.PI/2);finGeo.translate(.115,0,0);mesh(finGeo,blue,'Swept blue tail fin')
 // Decorative sport cabin and original shared arcade instrument screen.
 box(0,1.53,7.24,1.68,.12,3.20,ink,'Solid cockpit floor')
 for(const x of [-.43,.43]){box(x,1.93,7.47,.52,.19,.62,ink,'Sport seat cushion');const back=box(x,2.28,7.12,.51,.69,.17,blue,'Sport seatback');back.rotation.x=-.14;box(x,2.67,7.1,.31,.22,.15,ink,'Padded head restraint')}
 const cockpit=makeJetCockpit(body,flight)
 const gears=[]
 for(const [x,z,nose] of [[0,8.4,true],[-1.12,-1.18,false],[1.12,-1.18,false]]){
  const mount=new THREE.Group();mount.position.set(x,1.34,z);body.add(mount)
  const strut=new THREE.Mesh(new THREE.CylinderGeometry(.088,.11,.9,12),silver);strut.position.y=-.45;mount.add(strut)
  const steer=new THREE.Group();steer.position.y=-.97;mount.add(steer);const spin=new THREE.Group();steer.add(spin)
  for(const offset of nose?[0]:[-.12,.12]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.20,20),rubber);wheel.rotation.z=Math.PI/2;wheel.position.x=offset;spin.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.22,16),silver);hub.rotation.z=Math.PI/2;hub.position.x=offset;spin.add(hub)}
  gears.push({mount,steer,spin,nose})
 }
 const anchor=new THREE.Object3D(),camera=new THREE.Object3D(),cabinCamera=new THREE.Object3D();anchor.position.set(-.43,1.93+.17-.552,8.16);camera.position.set(-.22,2.73,7.3);cabinCamera.position.copy(camera.position);body.add(anchor,camera,cabinCamera)
 function update(){cockpit.update();rig.position.set(flight.x,flight.y,flight.z);rig.rotation.y=flight.heading;body.rotation.x=flight.pitch;body.rotation.z=flight.bank
  for(const g of gears){g.mount.rotation.x=(1-flight.gear)*1.35;g.mount.visible=flight.gear>.025;g.spin.rotation.x=flight.wheelSpin/.37;if(g.nose)g.steer.rotation.y=flight.noseSteer}}
 update()
 return {flight,rig,body,anchor,camera,cabinCamera,grips:cockpit.grips,feet:cockpit.feet,cockpit,parts:{body:shell,glass:canopy},gears,cockpitPose:(orbit,pitch)=>executiveCockpitPose(body,camera,orbit,pitch),update}
}
