import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
// Carve a physically open pilot side window from the original fuselage by
// clipping actual triangles against an authored chamfered local aperture.
// The displaced surface is preserved as transparent glazing, normals and
// contour stay coincident, and the original licensed exterior remains the
// same except for this cabin view opening. No opaque overlay or fake view.
export function cockpitSideGlazing(body,oldGlass){
 const pos=body.attributes.position,norm=body.attributes.normal,index=body.index
 const shell={p:[],n:[]},glass={p:[],n:[]},rimSegments=[]
 const push=(dst,poly)=>{for(let i=1;i<poly.length-1;i++)for(const q of [poly[0],poly[i],poly[i+1]]){dst.p.push(...q.p.toArray());dst.n.push(...q.n.toArray())}}
 const clip=(poly,fn,inside)=>{const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=fn(a.p),db=fn(b.p),ai=inside?da>=-1e-8:da<=1e-8,bi=inside?db>=-1e-8:db<=1e-8;if(ai)result.push(a);if(ai!==bi&&Math.abs(da-db)>1e-9){const t=clamp(da/(da-db));result.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()})}}return result}
 const clamp=n=>Math.max(0,Math.min(n,1))
 // Aperture occupies the flank between the original front windshield and
 // passenger cabin window. Chamfered top corners follow curved upper shell.
 const planes=s=>[p=>s*p.x-.48,p=>p.z-6.54,p=>8.56-p.z,p=>p.y-2.42,p=>2.99-p.y,p=>p.z-6.54+(2.99-p.y)-.14,p=>8.56-p.z+(2.99-p.y)-.11,p=>p.z-6.54+(p.y-2.42)-.12]
 for(let i=0;i<index.count;i+=3){const tri=[];for(let j=0;j<3;j++){const k=index.getX(i+j);tri.push({p:new THREE.Vector3().fromBufferAttribute(pos,k),n:new THREE.Vector3().fromBufferAttribute(norm,k)})}
  const c=tri[0].p.clone().add(tri[1].p).add(tri[2].p).multiplyScalar(1/3),possible=tri.some(q=>q.p.z>6.40)&&tri.some(q=>q.p.z<8.70)&&tri.some(q=>q.p.y>2.40)&&tri.some(q=>q.p.y<3.10)
  if(!possible){push(shell,tri);continue}
  let remaining=tri;const boundary=planes(Math.sign(c.x)||1);for(const fn of boundary){if(remaining.length<3)break;push(shell,clip(remaining,fn,false));remaining=clip(remaining,fn,true)}if(remaining.length>=3){push(glass,remaining);for(let k=0;k<remaining.length;k++){const a=remaining[k].p,b=remaining[(k+1)%remaining.length].p;if(boundary.some(fn=>Math.abs(fn(a))<1e-5&&Math.abs(fn(b))<1e-5))rimSegments.push([a,b])}}
 }
 // Preserve original wraparound windows and passenger glazing as one mesh.
 const op=oldGlass.attributes.position,on=oldGlass.attributes.normal;for(let i=0;i<oldGlass.index.count;i++){const j=oldGlass.index.getX(i);glass.p.push(op.getX(j),op.getY(j),op.getZ(j));glass.n.push(on.getX(j),on.getY(j),on.getZ(j))}
 // Original forward glass has actual polygon seams: find each pane's
 // boundary edges by position, then follow the measured geometry exactly.
 const edges=new Map(),key=v=>v.toArray().map(n=>Math.round(n*10000)).join(',');for(let i=0;i<oldGlass.index.count;i+=3){for(let j=0;j<3;j++){const a=new THREE.Vector3().fromBufferAttribute(op,oldGlass.index.getX(i+j)),b=new THREE.Vector3().fromBufferAttribute(op,oldGlass.index.getX(i+(j+1)%3));if(a.z<8.55||b.z<8.55)continue;const k=[key(a),key(b)].sort().join('|');if(edges.has(k))edges.get(k).count++;else edges.set(k,{a,b,count:1})}}for(const e of edges.values())if(e.count===1)rimSegments.push([e.a,e.b])
 const rimParts=[],visited=new Set();for(const [a,b] of rimSegments){const k=[key(a),key(b)].sort().join('|');if(visited.has(k))continue;visited.add(k);const v=b.clone().sub(a),len=v.length();if(len<.004)continue;const p=a.clone().addScaledVector(v,.5);p.x-=Math.sign(p.x)*.006;p.z-=.003;const g=new THREE.CylinderGeometry(.017,.017,len+.012,6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...p.toArray());rimParts.push(g)}const rim=rimParts.length?mergeGeometries(rimParts):new THREE.BufferGeometry();rimParts.forEach(g=>g.dispose())
 function geometry(dst,name){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dst.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(dst.n,3));g.setIndex(Array.from({length:dst.p.length/3},(_,i)=>i));g.computeBoundingBox();g.computeBoundingSphere();g.name=name;return g}
 return {body:geometry(shell,'Licensed shell with chamfered cockpit side-window openings'),glass:geometry(glass,'Original aircraft glazing and pilot side windows'),rim}
}
