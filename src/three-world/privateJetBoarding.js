// Private boarding doorway is carved from the existing licensed aircraft
// shell, not painted onto it. The same physical surface defines stairs,
// threshold and collision in the shared moving plane coordinate system.
import * as THREE from 'three'
import {canExitJet} from './jetFlight.js'
export const PILOT_ENTRY={z:6.06,minZ:5.60,maxZ:6.52,startX:-4.42,landingX:-1.02,thresholdX:-.56,floor:1.55}
const P=PILOT_ENTRY
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function pilotLocal(h,x,z){const c=Math.cos(h.heading),s=Math.sin(h.heading),dx=x-h.x,dz=z-h.z;return [dx*c-dz*s,dx*s+dz*c]}
export function pilotWorld(h,x,z){const c=Math.cos(h.heading),s=Math.sin(h.heading);return [h.x+x*c+z*s,h.z-x*s+z*c]}
export const pilotStairBottom=h=>pilotWorld(h,P.startX-.20,P.z)
export const pilotThreshold=h=>pilotWorld(h,P.thresholdX,P.z)
export function pilotStairSurface(h,x,z,r=0,parked=canExitJet(h)){
 if(!parked)return null
 const [a,b]=pilotLocal(h,x,z)
 if(Math.abs(b-P.z)>.46-r||a<P.startX-.0001||a>P.thresholdX+.10)return null
 return h.y+P.floor*clamp((a-P.startX)/(P.landingX-P.startX),0,1)
}
export function pilotStairGuard(h,x,z,r=.25,parked=canExitJet(h)){
 if(!parked)return false
 const [a,b]=pilotLocal(h,x,z)
 return a>P.startX+.15&&a<P.thresholdX+.10&&Math.abs(Math.abs(b-P.z)-.51)<.045+r
}
const planes=[v=>-.08-v[0],v=>v[1]-1.48,v=>3.34-v[1],v=>v[2]-P.minZ,v=>P.maxZ-v[2]]
// Exact polygon clipping against a small local aperture. Keep unaffected
// triangles and interpolate all original attributes at cut edges.
export function cutDoorAperture(source){
 const attrs=Object.entries(source.attributes).filter(([,a])=>!a.isInterleavedBufferAttribute),names=attrs.map(([k])=>k),offsets=[];let size=0;for(const [,a] of attrs){offsets.push(size);size+=a.itemSize}
 const pi=names.indexOf('position'),po=offsets[pi],cache=[],pack=i=>{if(cache[i])return cache[i];const v=[];for(const [,a] of attrs)for(let k=0;k<a.itemSize;k++)v.push(a.array[i*a.itemSize+k]);return cache[i]=v}
 const outside=[],inside=[],ix=source.index,position=source.attributes.position
 function triangles(poly,dest){for(let i=1;i<poly.length-1;i++)dest.push(poly[0],poly[i],poly[i+1])}
 function split(poly,signed){
  const a=[],b=[]
  for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=signed(p.slice(po,po+3)),dq=signed(q.slice(po,po+3));(dp>=0?a:b).push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq),v=p.map((x,k)=>x+(q[k]-x)*t);a.push(v);b.push(v)}}
  return [a,b]
 }
 const n=ix?.count??position.count
 for(let i=0;i<n;i+=3){const ids=[0,1,2].map(k=>ix?ix.getX(i+k):i+k),tri=ids.map(pack)
  // Common case: triangle entirely outside one plane. Avoid allocating
  // clipping polygons outside the small doorway neighborhood.
  if(planes.some(f=>tri.every(v=>f(v.slice(po,po+3))<0))){outside.push(...tri);continue}
  let poly=tri
  for(const plane of planes){const [keep,drop]=split(poly,plane);triangles(drop,outside);poly=keep;if(poly.length<3)break}
  triangles(poly,inside)
 }
 function build(vertices){const g=new THREE.BufferGeometry(),unique=[],indices=[],map=new Map();for(const v of vertices){let i=map.get(v);if(i===undefined){i=unique.length;unique.push(v);map.set(v,i)}indices.push(i)}for(let a=0;a<attrs.length;a++){const [name,attr]=attrs[a],arr=new Float32Array(unique.length*attr.itemSize);for(let j=0;j<unique.length;j++)for(let k=0;k<attr.itemSize;k++)arr[j*attr.itemSize+k]=unique[j][offsets[a]+k];g.setAttribute(name,new THREE.BufferAttribute(arr,attr.itemSize,attr.normalized))}
  g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();return g}
 return {outside:build(outside),inside:build(inside)}
}
export function attachPrivateJetBoarding(jet){
 const root=new THREE.Group(),door=new THREE.Group(),stairs=new THREE.Group()
 root.name='Private pilot solid boarding stair and real doorway';door.name='Actual cut fuselage door hinged panel';stairs.name='Walkable private pilot boarding stair'
 jet.body.add(root);root.add(door,stairs);door.position.set(-.94,0,P.maxZ)
 // Apply the same cut to original outer shell, glazing, actual interior
 // shell and the painted livery strips. Retain the removed patch as door.
 const targets=jet.body.children.filter(o=>o.isMesh&&(/Original aircraft (body|glass)$|Warm cabin inner wall|Surface-following executive livery/.test(o.name)))
 for(const mesh of targets){const source=mesh.geometry,{outside,inside}=cutDoorAperture(source);if(!inside.attributes.position.count){outside.dispose();inside.dispose();continue}mesh.geometry=outside;source.dispose();inside.translate(.94,0,-P.maxZ);const patch=new THREE.Mesh(inside,mesh.material);patch.name='Matching curved door skin';door.add(patch)}
 const grey=new THREE.MeshStandardMaterial({color:0x69787c,metalness:.48,roughness:.58}),metal=new THREE.MeshStandardMaterial({color:0xc9d1d2,metalness:.68,roughness:.4}),edge=new THREE.MeshBasicMaterial({color:0xf3c26d}),floor=new THREE.MeshStandardMaterial({color:0x3b4445,roughness:.83})
 const cube=new THREE.BoxGeometry(),box=(m,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,m);o.name=name;o.scale.set(w,h,d);o.position.set(x,y,z);stairs.add(o);return o}
 const count=10,run=(P.landingX-P.startX)/count,rise=P.floor/count
 for(let i=0;i<count;i++){const x=P.startX+(i+.5)*run,y=(i+1)*rise;box(grey,x,y-.08,P.z,run+.025,.16,1.08,'Solid private jet stair tread');box(edge,x-run/2+.025,y+.008,P.z,.038,.016,1.06,'Contrasting anti-slip tread edge')
  for(const side of [-1,1])box(metal,x,y+.49,P.z+side*.54,.055,.98,.055,'Private stair balustrade post')}
 box(floor,-.78,P.floor-.075,P.z,.54,.15,1.08,'Solid cabin doorway landing')
 for(const side of [-1,1]){const rail=box(metal,(P.landingX+P.startX)/2,P.floor/2+.98,P.z+side*.54,Math.hypot(P.landingX-P.startX,P.floor),.065,.065,'Continuous private stair safety handrail');rail.rotation.z=Math.atan2(P.floor,P.landingX-P.startX)}
 // Extend inner landing over existing cabin deck join, not through hull.
 const batches=new Map();for(const mesh of [...stairs.children]){const list=batches.get(mesh.material)??[];list.push(mesh);batches.set(mesh.material,list)}
 for(const [mat,list] of batches)if(list.length>=4){const batch=new THREE.InstancedMesh(cube,mat,list.length);batch.name=list[0].name;for(let i=0;i<list.length;i++){list[i].updateMatrix();batch.setMatrixAt(i,list[i].matrix);list[i].removeFromParent()}batch.computeBoundingSphere();stairs.add(batch)}
 let deployedLast=null
 function update(occupied=false,parked=canExitJet(jet.flight)){const deployed=parked&&!occupied;if(deployed!==deployedLast){stairs.visible=deployed;door.rotation.y=deployed?1.42:0;deployedLast=deployed;jet.rig.updateMatrixWorld(true)}}
 update()
 return jet.boarding={root,door,stairs,update,entry:PILOT_ENTRY,stairSurface:pilotStairSurface,stairGuard:pilotStairGuard,bottom:pilotStairBottom,threshold:pilotThreshold}
}
