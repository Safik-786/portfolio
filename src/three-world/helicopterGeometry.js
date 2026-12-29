import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {ROOF_HEIGHT} from './towerJourney.js'
import {newHelicopter} from './helicopterFlight.js'
import {buildHelicopterShell,sweepTrim,rodBetween} from './vehicleSurfaces.js'
export function makeHelicopter(parent){
 const flight=newHelicopter(),rig=new THREE.Group();rig.name='Emerald panoramic civilian helicopter';parent.add(rig)
 const body=new THREE.Group();rig.add(body)
 const paint=new THREE.MeshPhysicalMaterial({color:0x087b50,metalness:.66,roughness:.22,clearcoat:1,clearcoatRoughness:.11})
 const black=new THREE.MeshStandardMaterial({color:0x131c1e,metalness:.23,roughness:.40}),chrome=new THREE.MeshStandardMaterial({color:0xa8b5b4,metalness:.88,roughness:.22}),leather=new THREE.MeshStandardMaterial({color:0xbca27e,roughness:.66}),lightLeather=new THREE.MeshStandardMaterial({color:0xe7d4b0,roughness:.75}),dash=new THREE.MeshStandardMaterial({color:0x242728,roughness:.55}),glass=new THREE.MeshPhysicalMaterial({color:0x9ccad5,transparent:true,opacity:.22,roughness:.055,metalness:.05,depthWrite:false,side:THREE.DoubleSide}),led=new THREE.MeshBasicMaterial({color:0x9eeaff}),white=new THREE.MeshBasicMaterial({color:0xf5ead7})
 const cube=new RoundedBoxGeometry(1,1,1,3,.12)
 function box(g,m,x,y,z,w,h,d){const o=new THREE.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
 function loft(g,m,rings,steps=28){
  const pos=[],idx=[]
  for(const [z,w,cy,ry] of rings)for(let i=0;i<steps;i++){const a=i*Math.PI*2/steps;pos.push(Math.cos(a)*w,cy+Math.sin(a)*ry,z)}
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<steps;i++){const a=k*steps+i,b=k*steps+(i+1)%steps;idx.push(a,b,a+steps,b,b+steps,a+steps)}
  for(let i=1;i<steps-1;i++){idx.push(0,i+1,i);const a=(rings.length-1)*steps;idx.push(a,a+i,a+i+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();m.side=THREE.DoubleSide;const mesh=new THREE.Mesh(geo,m);g.add(mesh);return mesh
 }
 // One joined aerodynamic surface from the small tail cone to the nose.
 // The panoramic glass, roof and painted lower hull share this same mesh,
 // making the actual dark frame structural rather than disconnected bars.
 const fuselage=buildHelicopterShell(body,{paint,glass,black,sections:[
  [-5.13,.105,1.40,.12],[-4.40,.18,1.34,.20],[-3.16,.25,1.25,.25],[-2.52,.40,1.27,.39],
  [-2.11,.66,1.30,.63],[-1.65,1.02,1.38,.88],[-1.07,1.17,1.42,1.00],
  [.21,1.19,1.42,1.04],[1.17,1.14,1.43,.99],[1.94,.95,1.30,.76],
  [2.55,.61,1.12,.46],[2.94,.22,.98,.21],[3.14,.065,.94,.07],[3.19,.012,.94,.013]
 ]})
 // A low sculpted turbine fairing meets the roof around the rotor mast.
 // This geometry is opaque and blended at the nose and rear, not another
 // transparent hull layered over the windows.
 const turbine=loft(body,paint,[[-1.22,.18,2.34,.05],[-.91,.39,2.44,.13],[-.38,.49,2.49,.15],[.12,.40,2.48,.12],[.53,.16,2.37,.06]])
 turbine.name='Integrated turbine fairing'
 for(const side of [-1,1]){
  const inlet=box(body,black,side*.445,2.47,-.35,.025,.125,.38);inlet.name='Turbine intake'
  for(let i=0;i<5;i++)box(body,chrome,side*.463,2.42+i*.024,-.35,.012,.008,.31)
 }
 // Sweep the tail fin from the connected boom into its stabiliser.
 const fin=box(body,paint,0,1.91,-4.83,.17,1.13,.47);fin.rotation.x=-.35
 const fen=new THREE.Mesh(new THREE.TorusGeometry(.42,.085,12,32),paint);fen.rotation.y=Math.PI/2;fen.position.set(0,1.50,-5.04);body.add(fen)
 const tailRotor=new THREE.Group();tailRotor.position.set(0,1.50,-5.04);body.add(tailRotor)
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7,blade=box(tailRotor,black,0,Math.sin(a)*.18,Math.cos(a)*.18,.024,.05,.35);blade.rotation.x=-a}
 box(body,paint,0,1.36,-3.60,1.95,.08,.39)
 // Door handles, seals and lower coachline are all attached to the
 // evaluated skin. No separate box posts across the curved windows.
 for(const side of [-1,1]){
  const theta=side>0?.07:Math.PI-.07
  const seam=Array.from({length:28},(_,i)=>fuselage.point(THREE.MathUtils.lerp(-1.45,1.80,i/27),theta,.012))
  sweepTrim(body,seam,chrome,.011,'Continuous cabin coachline')
  for(const z of [-.92,.58]){
   const [x,y,zz]=fuselage.point(z,theta,.025)
   const handle=box(body,chrome,x,y-.045,zz,.035,.045,.26);handle.name='Flush helicopter door handle'
  }
  const landingMount=fuselage.point(-.94,side>0?-.42:Math.PI+.42)
  rodBetween(body,paint,landingMount,[side*.76,.70,-.92],.10,'Joined landing gear fairing')
 }
 // Flat cockpit floor and 4 upholstered seats with headrests and stitching.
 const cabinFloor=box(body,black,0,.94,.13,1.83,.075,3.25);cabinFloor.name='Pilot footwell floor'
 for(const z of [1.05,-.34])for(const side of [-1,1]){
  const x=side*.47;box(body,black,x,1.04,z,.48,.16,.60)
  const cushion=box(body,leather,x,1.20,z,.48,.16,.60);cushion.name=z===1.05&&side<0?'Pilot seat cushion':'Passenger seat cushion'
  const back=box(body,leather,x,1.55,z-.30,.48,.65,.17);back.rotation.x=-.12
  box(body,lightLeather,x,1.58,z-.207,.30,.40,.025)
  box(body,leather,x,1.96,z-.32,.30,.17,.16)
  for(const b of [-1,1])box(body,lightLeather,x+b*.208,1.29,z,.035,.03,.51)
 }
 const panel=box(body,dash,0,1.46,1.91,1.58,.30,.26);panel.name='Premium cockpit display console'
 const cv=document.createElement('canvas');cv.width=768;cv.height=192;const ctx=cv.getContext('2d');ctx.fillStyle='#051814';ctx.fillRect(0,0,768,192);ctx.fillStyle='#87edb6';ctx.font='bold 28px Arial';ctx.fillText('N A V I G A T I O N',20,38);ctx.fillStyle='#8bc5ff';ctx.fillText('ALT    AIRSPEED    HEADING',20,84);ctx.strokeStyle='#69db9a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(15,150);ctx.lineTo(125,122);ctx.lineTo(230,148);ctx.lineTo(335,104);ctx.lineTo(480,148);ctx.lineTo(740,114);ctx.stroke()
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.44,.24),new THREE.MeshBasicMaterial({map:tex}));screen.position.set(0,1.46,1.768);screen.rotation.y=Math.PI;body.add(screen)
 box(body,black,0,1.27,.90,.21,.48,.75);box(body,chrome,0,1.53,.91,.16,.04,.66)
 for(const side of [-1,1]){const stick=box(body,black,side*.47,1.43,1.38,.055,.42,.055);stick.rotation.x=-.20;box(body,chrome,side*.47,1.63,1.42,.12,.07,.06)}
 // Rear cabin landing gear and pilot's forward retractable nose wheel.
 for(const [x,z] of [[-.76,-.92],[.76,-.92],[0,2.02]]){
  box(body,chrome,x,.43,z,.075,.66,.10);const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.20,.20,.13,24),black);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.205,z);body.add(wheel)
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.14,16),chrome);hub.rotation.z=Math.PI/2;hub.position.copy(wheel.position);body.add(hub)
 }
 const mast=box(body,chrome,0,2.62,-.26,.12,.48,.12);mast.name='Main rotor mast'
 const rotor=new THREE.Group();rotor.position.set(0,2.91,-.26);body.add(rotor)
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.24,.27,.15,24),paint);rotor.add(hub)
 for(let i=0;i<4;i++){const a=i*Math.PI/2,blade=new THREE.Group();blade.rotation.y=a;rotor.add(blade);box(blade,black,0,0,2.67,.23,.041,4.82);box(blade,white,0,.003,4.93,.24,.05,.27)}
 const blur=new THREE.Mesh(new THREE.RingGeometry(.35,5.10,80),new THREE.MeshBasicMaterial({color:0x1d292a,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}));blur.rotation.x=-Math.PI/2;rotor.add(blur);blur.visible=false
 box(body,led,0,.84,3.07,.13,.09,.05)
 const anchor=new THREE.Object3D();// Compensate the real seated GLB pelvis offset so it rests on the pilot cushion.
 anchor.position.set(-.445,1.20+.17-.552,1.00+.69);body.add(anchor)
 const camera=new THREE.Object3D();camera.position.set(-.47,1.99,1.03);body.add(camera)
 const grips=[],feet=[]
 for(const side of [1,-1]){const grip=new THREE.Object3D();grip.position.set(-.47+side*.14,1.60,1.43);body.add(grip);grips.push(grip);const foot=new THREE.Object3D();foot.position.set(-.47+side*.12,1.105,1.62);body.add(foot);feet.push(foot)}
 function update(time){rig.position.set(flight.x,flight.y-ROOF_HEIGHT,flight.z);rig.rotation.y=flight.heading;body.rotation.z=flight.bank;body.rotation.x=flight.pitch;rotor.rotation.y=time*flight.rotor*24;tailRotor.rotation.x=time*flight.rotor*60;blur.visible=flight.rotor>.55}
 update(0)
 return {flight,rig,body,anchor,camera,grips,feet,update,fuselage}
}
