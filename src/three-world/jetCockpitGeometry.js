import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeJetInstrumentAtlas} from './jetCockpitInstruments.js'

// Original modern executive flight deck built to the licensed jet's existing
// cabin dimensions. Physical panel/trim/yokes are 3D; only avionics pixels
// are painted on the inset screen surfaces. Batches avoid one draw per knob.
export function makeJetCockpit(body,flight){
 const root=new THREE.Group();root.name='Detailed executive glass cockpit';body.add(root)
 const mat=(c,roughness=.55,metalness=.05)=>new THREE.MeshStandardMaterial({color:c,roughness,metalness}),charcoal=mat(0x30373b,.82),face=mat(0x41484e,.65),edge=mat(0x6a767b,.42,.35),black=mat(0x111519,.74),silver=mat(0xadb8bf,.35,.55),lightGray=mat(0x646f73,.65),red=mat(0xad3638,.38,.05),amber=mat(0xd4a155,.42,.05),indicator=new THREE.MeshBasicMaterial({color:0x90dec9}),ink=new THREE.MeshBasicMaterial({color:0x94a7ab})
 const roundBox=new RoundedBoxGeometry(1,1,1,1,.09),boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,12)
 // One tiny procedural stipple map simulates molded soft-touch panel skin.
 // Avoid photographs and heavy PBR atlases in the mobile scene.
 const grain=new Uint8Array(64*64*4);let seed=713;for(let i=0;i<grain.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const v=115+(seed>>>25);grain[i]=grain[i+1]=grain[i+2]=v;grain[i+3]=255}
 const grainMap=new THREE.DataTexture(grain,64,64);grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;grainMap.repeat.set(3,3);grainMap.magFilter=THREE.LinearFilter;grainMap.minFilter=THREE.LinearMipmapLinearFilter;grainMap.generateMipmaps=true;grainMap.needsUpdate=true;for(const m of [charcoal,face,black]){m.bumpMap=grainMap;m.bumpScale=.006}
 const bins=new Map(),d=new THREE.Object3D()
 const add=(g,m,x,y,z,w,h,depth,rx=0,ry=0,rz=0)=>{d.position.set(x,y,z);d.scale.set(w,h,depth);d.rotation.set(rx,ry,rz);d.updateMatrix();const k=g.uuid+m.uuid;let b=bins.get(k);if(!b){b={geometry:g,material:m,items:[]};bins.set(k,b)}b.items.push(d.matrix.clone())}
 const box=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(roundBox,m,x,y,z,w,h,d,rx,ry,rz)
 const flat=(m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(boxGeo,m,x,y,z,w,h,d,rx,ry,rz)
 const knob=(m,x,y,z,r,len=.025)=>add(cylGeo,m,x,y,z,r,len,r,Math.PI/2)
 function beam(m,a,b,w,h=w){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),p=A.clone().addScaledVector(v,.5),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);box(m,p.x,p.y,p.z,w,h,v.length()+.015,e.x,e.y,e.z)}
 // Curved top of the dash fits below the real windshield's sill at y≈2.42;
 // padded glare shield shadows the screens without blocking pilot eye rays.
 const shape=new THREE.Shape();shape.moveTo(-.85,0);shape.quadraticCurveTo(-.87,.10,-.70,.15);shape.lineTo(-.47,.15);shape.quadraticCurveTo(-.42,.21,-.35,.21);shape.lineTo(.35,.21);shape.quadraticCurveTo(.42,.21,.47,.15);shape.lineTo(.70,.15);shape.quadraticCurveTo(.87,.10,.85,0);shape.lineTo(.78,-.20);shape.quadraticCurveTo(.66,-.24,.45,-.24);shape.lineTo(-.45,-.24);shape.quadraticCurveTo(-.66,-.24,-.78,-.20);shape.closePath()
 const dashGeo=new THREE.ExtrudeGeometry(shape,{depth:.50,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.018,bevelThickness:.018,curveSegments:5});dashGeo.computeVertexNormals();const dash=new THREE.Mesh(dashGeo,face);dash.name='Sculpted cockpit panel body';dash.position.set(0,2.21,8.49);root.add(dash)
 box(charcoal,0,2.427,8.58,1.58,.060,.32);box(edge,0,2.419,8.416,1.57,.016,.027);box(black,0,2.008,8.455,1.50,.07,.105)
 for(const side of [-1,1]){
  // Sill and side consoles follow the actual opening: no artificial A-pillar
  // or windshield post cuts across the runway-facing eye line.
  // Exact window-gasket contour is built from the original and new glass
  // surface edges in jetSideGlazing rather than estimated straight sticks.
  box(lightGray,side*.79,2.042,7.88,.17,.24,.80)
  box(charcoal,side*.79,2.163,7.88,.15,.036,.72)
  for(let i=0;i<4;i++)box(black,side*.79,2.188,7.70+i*.105,.065,.018,.058)
  // Compact black side vents and warm trim below the panel.
  box(black,side*.79,2.25,8.468,.066,.18,.027)
  for(let i=0;i<5;i++)flat(edge,side*.79,2.196+i*.025,8.450,.054,.007,.009)
 }
 // Inset displays with separate beveled frames. Atlas has four independently
 // functional telemetry regions but uses one texture and a single screen mesh.
 const atlas=makeJetInstrumentAtlas(flight),screens=new THREE.BufferGeometry(),vertices=[],uv=[],indices=[]
 for(let i=0;i<4;i++){
  const x=.57-i*.38,y=2.242,z=8.451,w=.332,h=.270
  box(black,x,y,z,.359,.302,.048);box(edge,x,y,z-.023,.342,.283,.013)
  // Face points toward aft (-Z); U axis matches player's screen right (-X).
  const a=vertices.length/3;vertices.push(x+w/2,y-h/2,z-.034,x-w/2,y-h/2,z-.034,x-w/2,y+h/2,z-.034,x+w/2,y+h/2,z-.034)
  const u0=(i*256+.5)/1024,u1=((i+1)*256-.5)/1024;uv.push(u0,0,u1,0,u1,1,u0,1);indices.push(a,a+1,a+2,a,a+2,a+3)
  for(let k=0;k<4;k++)flat(ink,x-.12+k*.08,y-.156,z-.025,.034,.009,.008);for(const a of [-1,1])for(const b of [-1,1])knob(black,x+a*.170,y+b*.139,z-.034,.008,.008)
 }
 screens.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));screens.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));screens.setIndex(indices);screens.computeVertexNormals();const screenMesh=new THREE.Mesh(screens,atlas.material);screenMesh.name='Four live primary flight, navigation and systems instrument displays';root.add(screenMesh)
 // Glare shield avionics selector panel and well-finished control rows.
 box(black,0,2.404,8.40,.53,.048,.043)
 for(let i=-3;i<=3;i++){const x=i*.067;knob(i%3===0?silver:lightGray,x,2.402,8.367,.017,.027);flat(ink,x,2.434,8.367,.027,.007,.008)}
 for(const x of [-.71,-.44,-.16,.16,.44,.71]){knob(black,x,2.058,8.410,.021,.040);knob(silver,x,2.058,8.382,.012,.007);flat(indicator,x,2.09,8.411,.022,.007,.009)}
 // Shaped center pedestal with twin throttle slots and a separate set of
 // visible control levers. It stays below the center screens and aisle seats.
 box(face,0,1.985,7.91,.265,.34,.80);box(edge,0,2.153,7.87,.247,.036,.67)
 box(black,0,2.177,7.99,.204,.022,.34)
 for(const x of [-.057,.057]){box(charcoal,x,2.189,8.01,.049,.012,.27);for(let i=0;i<5;i++)flat(ink,x+.031,2.196,7.90+i*.055,.013,.003,.006)}
 box(black,0,2.175,7.63,.215,.028,.20)
 for(let i=0;i<3;i++)for(const x of [-.064,0,.064])flat(i===0?lightGray:charcoal,x,2.196,7.57+i*.054,.048,.015,.041)
 box(amber,.085,2.201,7.49,.040,.034,.052)
 const throttlePivot=new THREE.Group();throttlePivot.position.set(0,2.188,7.995);root.add(throttlePivot)
 const movingBox=(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(roundBox,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);g.add(o);return o}
 for(const x of [-.058,.058]){movingBox(throttlePivot,silver,x,.079,0,.027,.17,.028,-.15);{const handle=new THREE.Mesh(cylGeo,silver);handle.position.set(x,.164,.012);handle.scale.set(.033,.077,.033);handle.rotation.z=Math.PI/2;throttlePivot.add(handle);movingBox(throttlePivot,black,x,.181,.017,.068,.025,.051)}}
 // Two yokes with sculpted central hubs, curved grips and distinct pedals.
 // Pilot grip markers are placed directly on the handles so the seated
 // avatar uses the same targets as the previous cockpit.
 const grips=[],feet=[]
 for(const s of [-1,1]){
  const x=s*.43,z=8.055
  beam(edge,[x,1.87,8.14],[x,2.205,z],.072,.072)
  // Keep the control plane fixed at existing avatar hand coordinates.
  box(black,x,2.218,z,.185,.093,.061);box(silver,x,2.218,z-.034,.139,.062,.027)
  for(const side of [-1,1]){
   const gx=x+side*.14
   const path=new THREE.CatmullRomCurve3([new THREE.Vector3(x+side*.055,2.214,z),new THREE.Vector3(x+side*.105,2.204,z),new THREE.Vector3(gx,2.226,z),new THREE.Vector3(gx+side*.016,2.286,z),new THREE.Vector3(gx,2.339,z)])
   const stem=new THREE.Mesh(new THREE.TubeGeometry(path,14,.033,7,false),black);stem.name='Rounded executive flight yoke grip';root.add(stem)
   box(lightGray,gx,2.34,z,.066,.043,.073,0,0,-side*.12)
   box(side===1?red:silver,gx,2.354,z-.02,.027,.014,.025)
   if(s===-1){const g=new THREE.Object3D();g.position.set(gx,2.27,8.075);body.add(g);grips.push(g)}
   box(black,x+side*.12,1.665,8.13,.145,.083,.105)
   box(edge,x+side*.12,1.687,8.105,.118,.022,.074)
   for(let i=0;i<3;i++)flat(black,x+side*.12-.035+i*.035,1.700,8.104,.011,.005,.052)
   if(s===-1){const f=new THREE.Object3D();f.position.set(x+side*.12,1.67,8.12);body.add(f);feet.push(f)}
  }
 }
 // Recessed overhead panel integrated with the roof, not hanging in front.
 box(charcoal,0,3.056,7.89,.61,.062,.46);box(black,0,3.024,7.89,.54,.014,.39)
 for(let i=0;i<4;i++)for(let k=0;k<3;k++){
  const x=-.19+i*.125,z=7.77+k*.115;box(lightGray,x,3.007,z,.075,.014,.056);box(k===0?indicator:black,x,2.998,z+.018,.031,.008,.013)
 }
 for(const bin of bins.values()){const mesh=new THREE.InstancedMesh(bin.geometry,bin.material,bin.items.length);mesh.name='Batched cockpit trim, controls and switches';bin.items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();root.add(mesh)}
 const update=(time,force=false)=>{throttlePivot.rotation.x=THREE.MathUtils.lerp(-.34,.36,flight.throttle);return atlas.update(time,force)}
 update(0,true);return {root,screenMesh,throttlePivot,grips,feet,update}
}

// Cockpit camera follows pitch/roll as a true fixed seat view, while the
// player can still look out of both side windows. Body-relative pitch offset
// keeps the dashboard in view without sacrificing forward runway visibility.
export function executiveCockpitPose(body,camera,orbit=0,pitch=0){
 body.updateWorldMatrix(true,false);const position=camera.getWorldPosition(new THREE.Vector3()),rotation=body.getWorldQuaternion(new THREE.Quaternion()),yaw=THREE.MathUtils.clamp(orbit,-1.15,1.15),a=THREE.MathUtils.clamp(-pitch-.17,-.58,.44),forward=new THREE.Vector3(Math.sin(yaw)*Math.cos(a),Math.sin(a),Math.cos(yaw)*Math.cos(a)).applyQuaternion(rotation),up=new THREE.Vector3(0,1,0).applyQuaternion(rotation)
 return {position:position.toArray(),target:position.clone().addScaledVector(forward,13).toArray(),up:up.toArray(),hideAvatar:true,fov:65}
}
