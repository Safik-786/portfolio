import * as THREE from 'three'
import {AIRPORT_Y,AIRPORT_HOME} from './airportLayout.js'
import {PILOT_RAIL_SEGMENTS,PILOT_RAIL_THICKNESS,PILOT_PROTECTED_PATH,PILOT_APRON_TURN} from './pilotAccessLayout.js'
import {pilotStairBottom} from './privateJetBoarding.js'
export function makePilotAccessGeometry(root,{obstacle,slab,sign}){
 const g=new THREE.Group();g.name='Protected two-sided pilot-only walkway';root.add(g)
 const steel=new THREE.MeshStandardMaterial({color:0xc3d1d8,metalness:.72,roughness:.30})
 const navy=new THREE.MeshStandardMaterial({color:0x1c3c56,roughness:.45,metalness:.25})
 const porcelain=new THREE.MeshStandardMaterial({color:0xc9dbe2,roughness:.57,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})
 const paint=new THREE.MeshBasicMaterial({color:0x2777bb,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-7})
 const shapes={steel:[],navy:[],paint:[]},geo=new THREE.BoxGeometry(),tmp=new THREE.Object3D()
 function part(which,x,y,z,w,h,d,angle=0){shapes[which].push([x,y,z,w,h,d,angle])}
 for(const [x,z,X,Z] of PILOT_RAIL_SEGMENTS){
  const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz),angle=Math.atan2(dx,dz),mx=(x+X)/2,mz=(z+Z)/2
  for(const y of [.52,1.05])part('steel',mx,AIRPORT_Y+y,mz,PILOT_RAIL_THICKNESS,.085,L+.06,angle)
  obstacle(mx,mz,Math.abs(dx)+PILOT_RAIL_THICKNESS,Math.abs(dz)+PILOT_RAIL_THICKNESS)
  const n=Math.ceil(L/1.85)
  for(let k=0;k<=n;k++){const u=k/n,a=x+dx*u,b=z+dz*u;part('navy',a,AIRPORT_Y+.05,b,.21,.1,.21);obstacle(a,b,.21,.21);part('steel',a,AIRPORT_Y+.54,b,.102,1.08,.102);part('navy',a,AIRPORT_Y+1.095,b,.13,.055,.13)}
 }
 // Only the actual protected promenade gets a polished continuous slab;
 // the shared crosswalk remains unobstructed and has visible arrows.
 slab('Pilot lane solid polished apron pavement',porcelain,-812.275,-514,36.55,3.6,AIRPORT_Y+.023)
 const path=[...PILOT_PROTECTED_PATH,PILOT_APRON_TURN,pilotStairBottom({...AIRPORT_HOME,y:AIRPORT_Y})]
 const arrows=[]
 for(let j=1;j<path.length;j++){
  const [a,b]=[path[j-1],path[j]],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ang=Math.atan2(dx,dz)
  const count=Math.max(1,Math.floor(len/3))
  for(let k=0;k<count;k++){const f=(k+.5)/count,x=a[0]+dx*f,z=a[1]+dz*f;arrows.push([x,z,ang])}
 }
 const shape=new THREE.Shape()
 shape.moveTo(-.12,-.48);shape.lineTo(.12,-.48);shape.lineTo(.12,.1);shape.lineTo(.34,.1);shape.lineTo(0,.52);shape.lineTo(-.34,.1);shape.lineTo(-.12,.1);shape.closePath()
 const arrowGeo=new THREE.ShapeGeometry(shape);arrowGeo.rotateX(Math.PI/2)
 const arrowBatch=new THREE.InstancedMesh(arrowGeo,paint,arrows.length);arrowBatch.name='Painted pilot route arrows · marked open apron beyond railings'
 for(let i=0;i<arrows.length;i++){const [x,z,a]=arrows[i];tmp.position.set(x,AIRPORT_Y+.054,z);tmp.rotation.set(0,a,0);tmp.scale.set(1,1,1);tmp.updateMatrix();arrowBatch.setMatrixAt(i,tmp.matrix)}
 arrowBatch.computeBoundingSphere();g.add(arrowBatch)
 // Surface markings distinguish the pilot route from the passenger flow.
 for(const [x,z,X,Z] of PILOT_RAIL_SEGMENTS){const dx=X-x,dz=Z-z;part('paint',(x+X)/2,AIRPORT_Y+.041,(z+Z)/2,.075,.006,Math.hypot(dx,dz),Math.atan2(dx,dz))}
 // Real sign panels mounted on steel posts outside the clear walkway.
 for(const [x,z,w,y] of [[-802,-512.2,5.3,2.8],[-829,-512.2,4.9,2.1]]){
  for(const side of [-1,1]){const px=x+side*w*.43;part('steel',px,AIRPORT_Y+(y-.3)/2,z,.10,y-.3,.10);obstacle(px,z,.12,.12)}
  part('navy',x,AIRPORT_Y+y,z-.035,w,.72,.09)
 }
 for(const [k,m] of [['steel',steel],['navy',navy],['paint',paint]]){const rows=shapes[k],batch=new THREE.InstancedMesh(geo,m,rows.length);batch.name='Batched pilot walkway '+k
  rows.forEach(([x,y,z,w,h,d,a],i)=>{tmp.position.set(x,y,z);tmp.rotation.set(0,a,0);tmp.scale.set(w,h,d);tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix)});batch.computeBoundingSphere();g.add(batch)}
 sign(g,'PILOT ONLY  ·  ID SCAN  ←',5.3,.75,-802,AIRPORT_Y+2.8,-512.25,0,'#193d59','#f4f7f9')
 sign(g,'AUTHORIZED BOARDING  ←',4.9,.66,-829,AIRPORT_Y+2.1,-512.2,0,'#193d59','#f4f7f9')
 return {root:g,release(){geo.dispose();arrowGeo.dispose();steel.dispose();navy.dispose();paint.dispose();porcelain.dispose()}}
}
