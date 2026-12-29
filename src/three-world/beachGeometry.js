import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { EXIT_Z, EXIT_X, EXIT_HALF, RAMP_END, DOCK_X, DOCK_HALF, DOCK_START, DOCK_END, DOCK_HEIGHT, SKI_HOME, newSki, waveHeight, beachHeight, waterAllowed } from './beachNavigation.js'
const standard=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra})
const SPRAY_COUNT=76
// One small point cloud per ski, no sprite textures or per-droplet meshes.
// Deterministic ballistic droplets rise from the jet outlet and fade as they
// fall into the widening wake. A stopped or beached ski emits nothing.
function makeSternSpray(){
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(SPRAY_COUNT*3),alpha=new Float32Array(SPRAY_COUNT),sizes=new Float32Array(SPRAY_COUNT)
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
 geometry.setAttribute('opacity',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage))
 geometry.setAttribute('dropSize',new THREE.BufferAttribute(sizes,1).setUsage(THREE.DynamicDrawUsage))
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   attribute float opacity;attribute float dropSize;varying float fade;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(dropSize*480.0/max(0.2,-mv.z),1.0,10.0);fade=opacity;}
  `,
  fragmentShader:`
   varying float fade;
   void main(){float r=length(gl_PointCoord-vec2(.5));float a=(1.0-smoothstep(.15,.5,r))*fade;if(a<.01)discard;
   gl_FragColor=vec4(.88,.97,1.0,a);
   #include <colorspace_fragment>
   }
  `
 })
 const spray=new THREE.Points(geometry,material);spray.name='Stern water droplets';spray.visible=false;spray.frustumCulled=false
 const random=n=>((Math.sin(n*127.1+311.7)*43758.5453123)%1+1)%1
 const phases=Array.from({length:SPRAY_COUNT},(_,i)=>[i/SPRAY_COUNT,random(i+1),random(i+101),random(i+201)])
 return {spray,update(time,speed,afloat){
  const intensity=THREE.MathUtils.smoothstep(Math.max(0,speed),.8,14)
  spray.visible=afloat&&intensity>.002
  if(!spray.visible)return
  for(let i=0;i<SPRAY_COUNT;i++){
   const [offset,a,b,c]=phases[i],life=.42+a*.30,t=(time/life+offset)%1,age=t*life
   const spread=(b-.5)*(.15+age*(.85+intensity*.95))
   positions[i*3]=spread
   positions[i*3+1]= .14+age*(.60+intensity*1.05+c*.55)-2.3*age*age
   positions[i*3+2]= -1.37-age*(1.4+intensity*2.5+a*.8)
   sizes[i]=.020+b*.024+intensity*.012
   alpha[i]=intensity*(.45+c*.50)*Math.sin(Math.PI*t)**.55*(positions[i*3+1]>-.03?1:0)
  }
  geometry.attributes.position.needsUpdate=geometry.attributes.opacity.needsUpdate=geometry.attributes.dropSize.needsUpdate=true
 }}
}
// Small generated opacity texture: noisy froth with soft edges and a
// dissipating tail. One texture/geometry is shared by all four wake pairs.
function makeWakeMaterial(){
 const w=48,h=96,pixels=new Uint8Array(w*h*4)
 const rand=(x,y)=>((Math.sin(x*127.1+y*311.7)*43758.5453123)%1+1)%1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),t=y/(h-1),edge=Math.sin(Math.PI*u)**1.3,tail=(1-t)**1.5
  const streak=.40+.60*Math.abs(Math.sin(u*28+t*7+Math.sin(t*19)*1.8))
  const grain=.38+.62*rand(x,y),start=THREE.MathUtils.smoothstep(t,0,.045)
  const a=Math.round(255*edge*tail*start*grain*streak)
  const i=(y*w+x)*4;pixels.set([242,250,255,a],i)
 }
 const map=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat);map.colorSpace=THREE.SRGBColorSpace;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;map.needsUpdate=true
 return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide})
}
function makeWakeGeometry(){
 const points=[],uv=[],index=[],steps=20
 for(let i=0;i<=steps;i++){
  const t=i/steps,middle=.13+.36*t+.16*t*t,half=.09+.34*t**.72
  points.push(middle-half,0,-4.4*t,middle+half,0,-4.4*t);uv.push(0,t,1,t)
  if(i<steps)index.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
export function jetSkiRideTargets(ski){
 return {
  car:false,jetSki:true,steer:ski.steer,
  pelvis:ski.pelvisAnchor.getWorldPosition(new THREE.Vector3()),
  grips:ski.grips.map(o=>o.getWorldPosition(new THREE.Vector3())),
  gripFrames:ski.grips.map(o=>o.getWorldQuaternion(new THREE.Quaternion())),
  feet:ski.feet.map(o=>o.getWorldPosition(new THREE.Vector3()))
 }
}
export function makeBeachAdventure(root){
 const group=new THREE.Group();group.name='Beach adventure';root.add(group)
 const wood=standard(0xad794d),darkWood=standard(0x60432f),metal=standard(0x343e42,{metalness:.62,roughness:.30}),white=standard(0xf4f7f8,{roughness:.29}),black=standard(0x19232a,{roughness:.72})
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.16),cyl=new THREE.CylinderGeometry(1,1,1,12)
 function box(g,m,x,y,z,w,h,d,smooth=false){const o=new THREE.Mesh(smooth?round:cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
 function post(g,m,x,y,z,r,h){const o=new THREE.Mesh(cyl,m);o.position.set(x,y,z);o.scale.set(r,h,r);g.add(o);return o}
 const rampLength=RAMP_END-EXIT_X,delta=beachHeight(RAMP_END,EXIT_Z)-1.8
 const ramp=box(group,wood,(EXIT_X+RAMP_END)/2,(1.8+beachHeight(RAMP_END,EXIT_Z))/2-.085,EXIT_Z,Math.hypot(rampLength,delta),.16,EXIT_HALF*2.15)
 ramp.rotation.z=Math.atan2(delta,rampLength)
 for(const side of [-1,1]){const rail=box(group,darkWood,ramp.position.x,ramp.position.y+.72,EXIT_Z+side*(EXIT_HALF+.08),Math.hypot(rampLength,delta),.085,.085);rail.rotation.z=ramp.rotation.z
 for(let k=0;k<5;k++){const x=EXIT_X+k*rampLength/4;post(group,darkWood,x,beachHeight(x,EXIT_Z)+.36,EXIT_Z+side*(EXIT_HALF+.08),.046,.72)}}
 const dock=new THREE.Group();dock.name='Jet ski rental jetty';group.add(dock)
 box(dock,darkWood,DOCK_X,DOCK_HEIGHT-.18,(DOCK_START+DOCK_END)/2,DOCK_HALF*2,.26,DOCK_END-DOCK_START)
 for(let z=DOCK_START+.18;z<DOCK_END;z+=.35)box(dock,wood,DOCK_X,DOCK_HEIGHT-.035,z,DOCK_HALF*2,.105,.33)
 for(const x of [DOCK_X-DOCK_HALF+.22,DOCK_X+DOCK_HALF-.22])for(let z=DOCK_START+1;z<DOCK_END;z+=3.2)post(dock,darkWood,x,.16,z,.15,1.08)
 for(const x of [DOCK_X-DOCK_HALF+.18,DOCK_X+DOCK_HALF-.18])box(dock,darkWood,x,DOCK_HEIGHT+.53,(DOCK_START+DOCK_END)/2,.085,.12,DOCK_END-DOCK_START)
 // Distinct mooring piers; the approach is on the deck before the water.
 const trim=standard(0xf1dfbd),wakeMat=makeWakeMaterial(),wakeGeometry=makeWakeGeometry()
 const colors=[0x12a6a4,0xf4a536,0x2565cb,0x9b3658]
 const skis=SKI_HOME.map((home,i)=>{
  const ski=newSki(home),rig=new THREE.Group(),body=new THREE.Group();rig.name='Rideable jet ski '+(i+1);rig.add(body);group.add(rig)
  const paint=standard(colors[i],{roughness:.26,metalness:.10})
  // Tapered hydrodynamic hull, broad stern, sculpted bow and low saddle.
  const shape=new THREE.Shape();shape.moveTo(-.57,-1.32);shape.quadraticCurveTo(-.70,-.46,-.57,.50);shape.quadraticCurveTo(-.40,1.12,0,1.63);shape.quadraticCurveTo(.40,1.12,.57,.50);shape.quadraticCurveTo(.70,-.46,.57,-1.32);shape.closePath()
  const hull=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.10,bevelThickness:.08,curveSegments:10}),white);hull.rotation.x=Math.PI/2;hull.position.y=.30;body.add(hull)
  box(body,paint,0,.31,.29,1.03,.40,1.87,true)
  box(body,paint,0,.26,-.92,1.08,.17,.82,true)
  box(body,black,0,.52,-.51,.46,.19,1.20,true)
  box(body,black,0,.49,-1.12,.59,.10,.38,true)
  for(const side of [-1,1]){
   box(body,black,side*.44,.34,-.43,.16,.065,1.20,true)
   box(body,trim,side*.53,.33,.26,.095,.12,.81,true)
  }
  const console=box(body,paint,0,.60,.61,.51,.49,.57,true);console.rotation.x=-.20
  box(body,black,0,.84,.55,.39,.07,.30,true)
  // A rearward swept steering column brings the bar within human reach.
  const column=box(body,metal,0,.79,.31,.085,.10,.46,true);column.rotation.x=.16
  const steering=new THREE.Group();steering.position.set(0,.94,.09);body.add(steering)
  // A round handlebar and actual rubber cylinders give fingers something
  // to curl around; the target is centered on each grip, not a nearby box.
  const handle=(material,x,length,radius)=>{const o=new THREE.Mesh(cyl,material);o.position.x=x;o.rotation.z=Math.PI/2;o.scale.set(radius,length,radius);steering.add(o);return o}
  handle(metal,0,.68,.026)
  const grips=[],feet=[]
  for(const side of [1,-1]){
   handle(black,side*.32,.21,.042)
   handle(metal,side*.43,.012,.046)
   handle(black,side*.21,.016,.047)

   const grip=new THREE.Object3D();grip.position.set(side*.32,0,0);steering.add(grip);grips.push(grip)
   const foot=new THREE.Object3D();foot.position.set(side*.43,.375,-.42);body.add(foot);feet.push(foot)
  }
  const riderAnchor=new THREE.Object3D();riderAnchor.position.set(0,.27,-.33);body.add(riderAnchor)
  const pelvisAnchor=new THREE.Object3D();pelvisAnchor.position.set(0,.755,-.45);body.add(pelvisAnchor)
  box(body,metal,0,.16,-1.37,.32,.18,.075,true)
  // White frothy wake expands behind the stern as speed increases.
  const foam=new THREE.Group();foam.position.set(0,-.09,-1.32);rig.add(foam)
  for(const side of [-1,1]){const o=new THREE.Mesh(wakeGeometry,wakeMat);o.scale.x=side;foam.add(o)}
  foam.visible=false
  const waterSpray=makeSternSpray();rig.add(waterSpray.spray)
  return Object.assign(ski,{rig,body,foam,waterSpray,steering,grips,feet,riderAnchor,pelvisAnchor,index:i,label:['Turquoise','Sunset','Ocean Blue','Burgundy'][i]})
 })
 function update(time){
  for(const ski of skis){const y=waveHeight(ski.x,ski.z,time);ski.rig.position.set(ski.x,y,ski.z);ski.rig.rotation.y=ski.heading;ski.body.rotation.z=-ski.lean;ski.steering.rotation.y=-ski.steer*.25;ski.body.rotation.x=Math.sin(time*2+ski.index)*.025;const afloat=waterAllowed(ski.x,ski.z);ski.foam.visible=afloat&&Math.abs(ski.speed)>2.2;ski.foam.scale.set(1,1,THREE.MathUtils.clamp(Math.abs(ski.speed)/12,.28,1.45));ski.waterSpray.update(time,ski.speed,afloat)}
 }
 update(0)
 return {group,skis,update}
}
