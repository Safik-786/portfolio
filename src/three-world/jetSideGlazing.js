import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A continuous paired windshield and side windows cut from the actual jet
// shell. Existing narrow panes and the opaque strips between them are united
// within the new apertures; the silhouette, normals and cabin dimensions stay
// those of the licensed exterior. The extracted geometry becomes real glass.
export function cockpitSideGlazing(body,oldGlass){
 const pos=body.attributes.position,norm=body.attributes.normal,index=body.index
 const shell={p:[],n:[]},glass={p:[],n:[]},rimSegments=[],forwardEdges=[[],[]]
 const push=(dst,poly)=>{for(let i=1;i<poly.length-1;i++)for(const q of [poly[0],poly[i],poly[i+1]]){dst.p.push(...q.p.toArray());dst.n.push(...q.n.toArray())}}
 const clamp=n=>Math.max(0,Math.min(n,1))
 const clip=(poly,fn,inside)=>{const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=fn(a.p),db=fn(b.p),ai=inside?da>=-1e-8:da<=1e-8,bi=inside?db>=-1e-8:db<=1e-8;if(ai)result.push(a);if(ai!==bi&&Math.abs(da-db)>1e-9){const t=clamp(da/(da-db));result.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()})}}return result}
 // Broad trapezoidal wraparound panes share a slender center mullion; the
 // sill is lowered, roofline slopes to the outer corners. Actual curved
 // fuselage determines depth rather than planar rectangular replacements.
 const side=s=>[p=>s*p.x-.48,p=>p.z-6.54,p=>8.56-p.z,p=>p.y-2.42,p=>2.99-p.y,p=>p.z-6.54+(2.99-p.y)-.14,p=>8.56-p.z+(2.99-p.y)-.11,p=>p.z-6.54+(p.y-2.42)-.12]
 const forward=s=>[p=>s*p.x-.024,p=>p.z-8.61,p=>10.36-p.z,p=>p.y-2.345-.045*s*p.x,p=>3.17-.09*s*p.x-p.y,p=>p.z-8.61+3.17-.09*s*p.x-p.y-.115,p=>p.z-8.61+p.y-2.345-.045*s*p.x-.105]
 const apertures=[side(-1),side(1),forward(-1),forward(1)]
 function extract(poly,boundary){
  if(boundary.some(fn=>poly.every(q=>fn(q.p)<-1e-8)))return {outside:[poly],inside:[]}
  let remaining=poly;const outside=[];for(const fn of boundary){if(remaining.length<3)break;const out=clip(remaining,fn,false);if(out.length>=3)outside.push(out);remaining=clip(remaining,fn,true)}return {outside,inside:remaining.length>=3?remaining:[]}
 }
 function addPane(poly,boundary){const front=apertures.indexOf(boundary)-2;if(front<0)push(glass,poly);else forwardEdges[front].push(...poly.map(q=>q.p));for(let i=0;i<poly.length;i++){const a=poly[i].p,b=poly[(i+1)%poly.length].p;if(boundary.some(fn=>Math.abs(fn(a))<1e-5&&Math.abs(fn(b))<1e-5)){if(front<0)rimSegments.push([a,b]);else forwardEdges[front].push(a,b)}}}
 // Fit a smooth single curved pane to the newly cut perimeter. Original
 // narrow panes had inset bevel faces; using those triangles as translucent
 // glass would ghost their old outlines. Rebuild one unobstructed surface
 // with welded boundary positions and a smoothly varying interior depth.
 function smoothFront(points){
  const unique=new Map();for(const p of points){const k=Math.round(p.x*10000)+':'+Math.round(p.y*10000),old=unique.get(k);if(!old||old.z<p.z)unique.set(k,p.clone())}
  const all=[...unique.values()].sort((a,b)=>Math.round(a.x*1e5)-Math.round(b.x*1e5)||a.y-b.y),cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),half=list=>{const out=[];for(const p of list){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=1e-9)out.pop();out.push(p)}return out}
  let corners=[...half(all).slice(0,-1),...half([...all].reverse()).slice(0,-1)];if(corners.length<3)return
  let hull=[];for(let i=0;i<corners.length;i++){const a=corners[i],b=corners[(i+1)%corners.length],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;hull.push(a);const edge=all.map(p=>({p,t:((p.x-a.x)*dx+(p.y-a.y)*dy)/len2})).filter(q=>q.t>.008&&q.t<.992&&Math.abs(cross(a,b,q.p))/Math.sqrt(len2)<.00012).sort((a,b)=>a.t-b.t);for(const q of edge)if(q.p.distanceTo(hull.at(-1))>.004)hull.push(q.p)}hull=hull.filter((p,i)=>!i||p.distanceTo(hull[i-1])>.004);if(hull.length<3)return
  // Inner vertices follow the nose curve estimated from its perimeter. A
  // regularized six-term fit removes the discontinuous old bevel offsets.
  const center=hull.reduce((c,p)=>c.add(p),new THREE.Vector3()).multiplyScalar(1/hull.length),basis=(x,y)=>{const u=x-center.x,v=y-center.y;return [1,u,v,u*u,u*v,v*v]},m=Array.from({length:6},()=>Array(7).fill(0))
  for(const p of hull){const b=basis(p.x,p.y);for(let i=0;i<6;i++){for(let j=0;j<6;j++)m[i][j]+=b[i]*b[j];m[i][6]+=b[i]*p.z}}for(let i=1;i<6;i++)m[i][i]+=.0005
  for(let i=0;i<6;i++){let max=i;for(let k=i+1;k<6;k++)if(Math.abs(m[k][i])>Math.abs(m[max][i]))max=k;[m[i],m[max]]=[m[max],m[i]];const div=m[i][i];if(Math.abs(div)<1e-8)continue;for(let j=i;j<=6;j++)m[i][j]/=div;for(let k=0;k<6;k++){if(k===i)continue;const v=m[k][i];for(let j=i;j<=6;j++)m[k][j]-=v*m[i][j]}}
  const fit=(x,y)=>basis(x,y).reduce((n,v,i)=>n+v*m[i][6],0),c=new THREE.Vector3(center.x,center.y,fit(center.x,center.y)),positions=[...c.toArray()],ix=[],rings=5,N=hull.length
  for(let j=1;j<=rings;j++)for(const p of hull){const t=j/rings,x=THREE.MathUtils.lerp(c.x,p.x,t),y=THREE.MathUtils.lerp(c.y,p.y,t),z=fit(x,y)+(p.z-fit(p.x,p.y))*t**3;positions.push(x,y,z)}
  for(let i=0;i<N;i++){const k=(i+1)%N;ix.push(0,1+i,1+k);for(let j=1;j<rings;j++){const a=1+(j-1)*N+i,b=1+(j-1)*N+k,c=1+j*N+i,d=1+j*N+k;ix.push(a,c,d,a,d,b)}rimSegments.push([hull[i],hull[k]])}
  // Analytical smooth normals of the fitted glass surface eliminate
  // radial triangle shading artifacts at the shallow edge corrections.
  const normals=[];for(let i=0;i<positions.length;i+=3){const u=positions[i]-center.x,v=positions[i+1]-center.y,dx=m[1][6]+2*m[3][6]*u+m[4][6]*v,dy=m[2][6]+m[4][6]*u+2*m[5][6]*v;normals.push(...new THREE.Vector3(-dx,-dy,1).normalize().toArray())}
  for(const i of ix){glass.p.push(...positions.slice(i*3,i*3+3));glass.n.push(...normals.slice(i*3,i*3+3))}
 }

 for(let i=0;i<index.count;i+=3){const tri=[];for(let j=0;j<3;j++){const k=index.getX(i+j);tri.push({p:new THREE.Vector3().fromBufferAttribute(pos,k),n:new THREE.Vector3().fromBufferAttribute(norm,k)})}
  const possible=tri.some(q=>q.p.z>6.40)&&tri.some(q=>q.p.z<10.45)&&tri.some(q=>q.p.y>2.30)&&tri.some(q=>q.p.y<3.20)
  if(!possible){push(shell,tri);continue}
  let pieces=[tri];for(const boundary of apertures){const next=[];for(const poly of pieces){const result=extract(poly,boundary);next.push(...result.outside);if(result.inside.length>=3)addPane(result.inside,boundary)}pieces=next;if(!pieces.length)break}for(const poly of pieces)push(shell,poly)
 }
 // Preserve all original glazing material and surface, including passenger
 // windows. Old pane edges are now interior to the broad forward aperture,
 // so do not create residual four-pane frames. Add only perimeter edges
 // where original glazing happens to meet the new window outline.
 const op=oldGlass.attributes.position,on=oldGlass.attributes.normal;for(let i=0;i<oldGlass.index.count;i+=3){const tri=[];for(let j=0;j<3;j++){const k=oldGlass.index.getX(i+j);tri.push({p:new THREE.Vector3().fromBufferAttribute(op,k),n:new THREE.Vector3().fromBufferAttribute(on,k)})}
  if(tri.every(q=>q.p.z>8.55)){const boundary=apertures[Math.sign(tri[0].p.x)<0?2:3],{outside,inside}=extract(tri,boundary);if(inside.length>=3)addPane(inside,boundary);for(const q of outside)push(shell,q)}else push(glass,tri)
 }
 // Sample the thin retained center post's outer contour at the exact pane
 // boundary. This keeps the seal continuous even where the old inset pane
 // used a different sparse triangle layout near the nose and roof.
 const referenceMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),reference=new THREE.Mesh(body,referenceMaterial),ray=new THREE.Raycaster(),direction=new THREE.Vector3(0,0,1)
 reference.updateMatrixWorld(true)
 for(let i=0;i<2;i++){const x=(i===0?-1:1)*.024;for(let y=2.36;y<=3.164;y+=.025){ray.set(new THREE.Vector3(x,y,8.60),direction);const hit=ray.intersectObject(reference,false)[0];if(hit&&apertures[i+2].every(fn=>fn(hit.point)>=-.002))forwardEdges[i].push(hit.point.clone())}}
 referenceMaterial.dispose();for(const points of forwardEdges)smoothFront(points)

 // Narrow real contour seals around each new opening, matched to the actual
 // cut edges. No old intermediate mullions, no free-floating guessed bars.
 const key=v=>v.toArray().map(n=>Math.round(n*10000)).join(','),rimParts=[],visited=new Set()
 for(const [a,b] of rimSegments){const k=[key(a),key(b)].sort().join('|');if(visited.has(k))continue;visited.add(k);const v=b.clone().sub(a),len=v.length();if(len<.004)continue;const p=a.clone().addScaledVector(v,.5),radius=Math.abs(p.x)<.045?.011:.014;p.x-=Math.sign(p.x)*.004;p.z-=.002;const g=new THREE.CylinderGeometry(radius,radius,len+.007,8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));g.translate(...p.toArray());rimParts.push(g)}
 const rim=rimParts.length?mergeGeometries(rimParts):new THREE.BufferGeometry();rimParts.forEach(g=>g.dispose())
 function geometry(dst,name){
  // Weld duplicates from polygon clipping to preserve indexed small assets.
  const p=[],n=[],ix=[],unique=new Map();for(let k=0;k<dst.p.length;k+=3){const key=[...dst.p.slice(k,k+3),...dst.n.slice(k,k+3)].map(v=>Math.round(v*1e5)).join(',');let j=unique.get(key);if(j===undefined){j=p.length/3;unique.set(key,j);p.push(...dst.p.slice(k,k+3));n.push(...dst.n.slice(k,k+3))}ix.push(j)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();g.name=name;return g
 }
 return {body:geometry(shell,'Licensed shell with paired windshield and chamfered side-window openings'),glass:geometry(glass,'Continuous broad paired windshield and pilot side glazing'),rim}
}
