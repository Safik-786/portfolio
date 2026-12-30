// Fictional game-scale Puri sightseeing charter. A separate aircraft from the
// user's manually piloted executive jet; no claim of real airline service.
import * as THREE from 'three'
import {AIRPORT_Y} from './airportLayout.js'
export const CHARTER={x:-873,z:-590,heading:Math.PI,floor:1.35}
export const PILOT_ID=[-787,-533.8],PILOT_GATE=[-823.1,-514]
export const CHECK_IN=[-804,-533.9],GATE=[-814,-540],CLAIM=[-781,-533]
export const STAIR_BOTTOM=[-868.4,-594.8],STAIR_TOP=[-871.6,-594.8],BOARD_POINT=[-873,-594.8]
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
// Pose samples describe a continuous taxi, takeoff, scenic circuit, final
// approach and taxi loop. Ground portions stay on the paved airport polygon.
const keys=[
 [0,-873,-590,0],[5,-873,-610,0],[9,-850,-610,0],[12,-850,-640,0],
 [19,-850,-795,0],[27,-850,-1035,45],[40,-570,-1150,125],
 [59,-200,-750,150],[72,-450,-300,125],[82,-980,-690,100],[92,-850,-1185,65],
 [101,-850,-1035,0],[110,-850,-760,0],[116,-850,-610,0],
 [121,-873,-610,0],[126,-873,-590,0]
]
export function createCharterState(){return {ticket:false,scanned:false,phase:'waiting',elapsed:0,x:CHARTER.x,z:CHARTER.z,y:AIRPORT_Y,heading:CHARTER.heading,speed:0}}
export function charterAction(s,action,x,z){
 const near=(p,r=2)=>Math.hypot(x-p[0],z-p[1])<=r
 if(action==='ticket'&&s.phase==='waiting'&&!s.ticket&&near(CHECK_IN)){s.ticket=true;return true}
 if(action==='scan'&&s.ticket&&!s.scanned&&near(GATE)){s.scanned=true;return true}
 if(action==='board'&&s.ticket&&s.scanned&&s.phase==='waiting'&&near(BOARD_POINT,.75)){s.phase='flying';s.elapsed=0;return true}
 if(action==='exit'&&s.phase==='arrived'){s.phase='claim';return true}
 if(action==='claim'&&s.phase==='claim'&&near(CLAIM)){Object.assign(s,createCharterState());return true}
 return false
}
export function stepCharter(s,dt){
 if(s.phase!=='flying')return
 s.elapsed=Math.min(126,s.elapsed+Math.max(0,dt))
 const i=Math.max(1,keys.findIndex(k=>k[0]>=s.elapsed)),a=keys[i-1],b=keys[i],u=clamp((s.elapsed-a[0])/(b[0]-a[0]),0,1)
 const smooth=u*u*(3-2*u),duration=b[0]-a[0]
 // Nonzero shared world-space tangents through airborne waypoints avoid the
 // unnatural stop/start at every scenic turn. Lower flight portions remain
 // on the actual runway center and ground corners stay in paved taxi lanes.
 const tangent=(idx,k)=>{if(keys[idx][3]<40)return 0;const lo=keys[idx-1],hi=keys[idx+1];return (hi[k]-lo[k])/(hi[0]-lo[0])}
 const sample=k=>{const va=tangent(i-1,k)*duration,vb=tangent(i,k)*duration;return (2*u*u*u-3*u*u+1)*a[k]+(u*u*u-2*u*u+u)*va+(-2*u*u*u+3*u*u)*b[k]+(u*u*u-u*u)*vb}
 let dx=sample(1)-s.x,dz=sample(2)-s.z;s.x+=dx;s.z+=dz;s.y=AIRPORT_Y+a[3]+(b[3]-a[3])*smooth
 s.speed=dt>0?Math.hypot(dx,dz)/dt:0
 if(s.speed>.02){const h=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(h-s.heading),Math.cos(h-s.heading));s.heading+=delta*(1-Math.exp(-Math.max(0,dt)*3))}
 if(s.elapsed>=126){s.phase='arrived';s.heading=CHARTER.heading;s.speed=0}
}
const local=(x,z)=>[CHARTER.x-x,CHARTER.z-z]
export function charterSurface(s,x,z,r=0){
 if(!['waiting','arrived','claim'].includes(s.phase)||!s.scanned)return null
 const [a,b]=local(x,z)
 if(b<3.95+r||b>5.65-r)return null
 if(a>=-4.60001&&a<=-1.36)return AIRPORT_Y+CHARTER.floor*clamp((a+4.6)/3.05,0,1)
 if(a>=-1.36&&a<=.25)return AIRPORT_Y+CHARTER.floor
 return null
}
export function charterBlocks(s,x,z,r=.25){
 const dx=x-s.x,dz=z-s.z,c=Math.cos(s.heading),n=Math.sin(s.heading),a=c*dx-n*dz,b=n*dx+c*dz
 if(s.phase!=='flying'&&Math.abs(a)<7.5+r&&Math.abs(a)>1.1-r&&Math.abs(b+4.56)<1.8+r)return true
 if(Math.abs(a)>1.5+r||b>8.6+r||b<-17.5-r)return false
 return charterSurface(s,x,z,r)===null
}
export function makeCharterPlane(parent){
 const root=new THREE.Group(),body=new THREE.Group(),steps=new THREE.Group();root.name='Puri sightseeing passenger aircraft';root.add(body,steps);parent.add(root)
 const white=new THREE.MeshStandardMaterial({color:0xe8ede9,metalness:.35,roughness:.40}),navy=new THREE.MeshStandardMaterial({color:0x284b61,metalness:.3,roughness:.45}),gold=new THREE.MeshStandardMaterial({color:0xcf9b4b}),glass=new THREE.MeshStandardMaterial({color:0x213e55,roughness:.13,metalness:.6}),floor=new THREE.MeshStandardMaterial({color:0x686b68}),rubber=new THREE.MeshStandardMaterial({color:0x222728}),seat=new THREE.MeshStandardMaterial({color:0x42596d})
 const cube=new THREE.BoxGeometry(),box=(g,m,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.name=name||'';g.add(o);return o}
 // Ring sections create a genuine opening in the left shell, rather than an
 // opaque hull hidden behind a painted door. Floor and landing share height.
 const rings=[[-17.5,.15],[-16.3,.85],[-14,1.37]];for(let j=0;j<13;j++){const z=-13.6+j*1.34;rings.push([z-.33,1.37],[z+.33,1.37])}rings.push([3.95,1.37],[5.65,1.37],[7,1.1],[8.5,.1])
 const v=[],idx=[],windowIdx=[];for(let j=0;j<rings.length;j++)for(let i=0;i<24;i++){const t=i*Math.PI/12;v.push(Math.cos(t)*rings[j][1],2.25+Math.sin(t)*rings[j][1],rings[j][0])}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<24;i++){if(rings[j][0]===3.95&&i>=7&&i<=16)continue;const a=j*24+i,b=j*24+(i+1)%24;const isWindow=(j>=3&&j<=27&&j%2===1&&[0,1,10,11].includes(i))||(rings[j][0]===5.65&&[1,2,3,8,9,10].includes(i));(isWindow?windowIdx:idx).push(a,b,b+24,a,b+24,a+24)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex([...idx,...windowIdx]);geo.addGroup(0,idx.length,0);geo.addGroup(idx.length,windowIdx.length,1);geo.computeVertexNormals()
 const hullMat=white.clone();hullMat.side=THREE.DoubleSide;const cabinGlass=new THREE.MeshPhysicalMaterial({color:0x8db8c9,transparent:true,opacity:.29,depthWrite:false,roughness:.1,metalness:.1,side:THREE.DoubleSide});const hull=new THREE.Mesh(geo,[hullMat,cabinGlass]);hull.name='Passenger fuselage with physical open boarding doorway';body.add(hull)
 box(body,floor,0,CHARTER.floor-.08,-3.85,2.25,.16,21.4,'Solid continuous cabin deck')
 for(const side of [-1,1]){
  box(body,navy,side*1.3,1.67,-4.75,.08,.18,17.8,'Blue charter livery')
  for(let j=0;j<13;j++){const z=-13.6+j*1.34;box(body,seat,side*.78,1.68,z,.55,.62,.57,'Passenger cushion');box(body,seat,side*.78,2.07,z-.26,.55,.77,.12,'Passenger seatback')}
  const outline=[[side*1.10,-1.75],[side*7.55,-5.7],[side*7.55,-7.15],[side*1.10,-7.05]],vertices=[]
  for(const y of [1.05,1.24])for(const [x,z] of outline)vertices.push(x,y,z)
  const wingGeo=new THREE.BufferGeometry();wingGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));wingGeo.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);wingGeo.computeVertexNormals();const wing=new THREE.Mesh(wingGeo,hullMat);wing.name='Tapered swept passenger wing';body.add(wing)
  const engine=new THREE.Mesh(new THREE.CylinderGeometry(.43,.48,2.2,16),navy);engine.rotation.x=Math.PI/2;engine.position.set(side*3.1,.57,-3.9);body.add(engine)
  box(body,white,side*1.45,3.03,-15.74,2.6,.12,1.35,'Horizontal tail')
  for(const z of [-6.2,5.75]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.31,.31,.20,14),rubber);wheel.rotation.z=Math.PI/2;wheel.position.set(side*(z>0?.42:.86),.31,z);body.add(wheel)}
 }
 box(body,navy,0,3.75,-15.9,.18,2.2,1.8,'Vertical tail');box(body,gold,0,4.55,-15.9,.19,.38,1.81)
 for(let i=0;i<9;i++){const x=-4.6+(i+.5)*.34,y=CHARTER.floor*(i+1)/9;box(steps,floor,x,y-.075,4.8,.37,.15,1.7,'Solid boarding stair tread');box(steps,gold,x-.15,y+.01,4.8,.045,.02,1.68,'Contrasting stair nosing');for(const side of [-1,1])box(steps,white,x,y+.49,4.8+side*.86,.055,.98,.055,'Stair guard post')}
 box(steps,floor,-1.43,CHARTER.floor-.08,4.8,.55,.16,1.7,'Boarding landing')
 for(const side of [-1,1]){const rail=box(steps,white,-3.07,.95+CHARTER.floor/2,4.8+side*.86,3.36,.065,.065,'Continuous stair handrail');rail.rotation.z=Math.atan2(CHARTER.floor,3.05)}
 const door=box(body,white,-1.29,2.38,4.8,.20,2.0,1.66,'Closable cabin door')
 const anchor=new THREE.Object3D();anchor.position.set(.78,CHARTER.floor+.27,-.24);body.add(anchor)
 // Batch repeated seats, stair treads, guards and wheels within their
 // moving parent, preserving only the door and actual shell independently.
 for(const g of [body,steps]){g.updateMatrixWorld(true);const groups=new Map();for(const o of [...g.children])if(o.isMesh&&o!==door&&o!==hull){const k=o.geometry.uuid+':'+o.material.uuid;const list=groups.get(k)??[];list.push(o);groups.set(k,list)}
  for(const list of groups.values())if(list.length>=5){const batch=new THREE.InstancedMesh(list[0].geometry,list[0].material,list.length);batch.name=list[0].name;for(let i=0;i<list.length;i++){list[i].updateMatrix();batch.setMatrixAt(i,list[i].matrix);list[i].removeFromParent()}batch.computeBoundingSphere();g.add(batch)}
 }
 function update(s){root.position.set(s.x,s.y,s.z);root.rotation.y=s.heading;steps.visible=s.phase!=='flying';door.visible=s.phase==='flying';root.updateMatrixWorld(true)}
 return {root,anchor,update}
}

// Optional staffed airside transfer on a fixed marked service lane. The
// runway crossing occurs only during passenger boarding while the private
// aircraft is parked away at its home; never a random traffic vehicle.
export const SHUTTLE_ROUTE=[[-823,-540],[-823,-572],[-865,-572],[-865,-594.8]]
export const SHUTTLE_PICKUP=[-820.8,-540],SHUTTLE_DROPOFF=[-867.25,-594.8]
export function createShuttleState(){return {phase:'waiting',elapsed:0,x:SHUTTLE_ROUTE[0][0],z:SHUTTLE_ROUTE[0][1],heading:Math.PI}}
const shuttleLength=SHUTTLE_ROUTE.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-SHUTTLE_ROUTE[i][0],p[1]-SHUTTLE_ROUTE[i][1]),0)
export function stepShuttle(s,dt){
 if(s.phase!=='driving'&&s.phase!=='returning')return
 const reverse=s.phase==='returning';s.elapsed=Math.min(shuttleLength/5,s.elapsed+dt)
 let d=reverse?shuttleLength-s.elapsed*5:s.elapsed*5
 for(let i=1;i<SHUTTLE_ROUTE.length;i++){const a=SHUTTLE_ROUTE[i-1],b=SHUTTLE_ROUTE[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l||i===SHUTTLE_ROUTE.length-1){const f=clamp(d/l,0,1);s.x=a[0]+(b[0]-a[0])*f;s.z=a[1]+(b[1]-a[1])*f;const h=Math.atan2(b[0]-a[0],b[1]-a[1])+(reverse?Math.PI:0);s.heading+=Math.atan2(Math.sin(h-s.heading),Math.cos(h-s.heading))*(1-Math.exp(-dt*4));break}d-=l}
 if(s.elapsed>=shuttleLength/5)s.phase=reverse?'waiting':'arrived'
}
export function shuttleBlocks(s,x,z,r=.25){const c=Math.cos(s.heading),n=Math.sin(s.heading),dx=x-s.x,dz=z-s.z;return Math.abs(c*dx-n*dz)<1.25+r&&Math.abs(n*dx+c*dz)<3.25+r}
export function makeAirportShuttle(parent){
 const root=new THREE.Group();root.name='Active airport passenger transfer shuttle';parent.add(root)
 const white=new THREE.MeshStandardMaterial({color:0xe0e7e5}),dark=new THREE.MeshStandardMaterial({color:0x203b46,roughness:.4}),green=new THREE.MeshStandardMaterial({color:0x326459}),chrome=new THREE.MeshStandardMaterial({color:0xbfc9c6,metalness:.5,roughness:.34}),glass=new THREE.MeshStandardMaterial({color:0x5b7889,roughness:.2,metalness:.3})
 const geo=new THREE.BoxGeometry(),box=(m,x,y,z,w,h,d)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o}
 box(white,0,1.6,0,2.38,2,6.4);box(glass,0,2.1,0,2.4,.95,6.18);box(green,0,1.29,0,2.42,.32,6.42);box(white,0,2.7,0,2.42,.27,6.44)
 for(const side of [-1,1]){for(const z of [-2.2,-.72,.72,2.2])box(white,side*1.21,2.1,z,.04,.98,.06);for(const z of [-2.05,2.03]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.2,12),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.07,.38,z);root.add(wheel);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.02,12),chrome);hub.rotation.z=Math.PI/2;hub.position.set(side*1.18,.38,z);root.add(hub)}}
 box(dark,0,.68,3.22,2.2,.25,.14);box(chrome,-.82,1.05,3.23,.35,.17,.06);box(chrome,.82,1.05,3.23,.35,.17,.06)
 const anchor=new THREE.Object3D();anchor.position.set(.4,.9,-.4);root.add(anchor)
 function update(s){root.position.set(s.x,AIRPORT_Y,s.z);root.rotation.y=s.heading;root.updateMatrixWorld(true)}
 return {root,anchor,update}
}
