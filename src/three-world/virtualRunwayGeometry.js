import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {airportPavedUV} from './airportSurfaceMaterials.js'
import {runwayContains} from './virtualRunwayLayout.js'

const unit=(x,z)=>{const l=Math.hypot(x,z)||1;return {x:x/l,z:z/l}}
const cap=(point,from,angle,n=20)=>Array.from({length:n+1},(_,i)=>({x:point.x+Math.cos(from+angle*i/n),z:point.z+Math.sin(from+angle*i/n)}))
function outline(points,width){
 const left=[],right=[]
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[Math.min(points.length-1,i+1)]
  const first=unit((i===0?c:b).x-a.x,(i===0?c:b).z-a.z)
  const second=unit(c.x-(i===points.length-1?a:b).x,c.z-(i===points.length-1?a:b).z)
  const n=unit(-first.z-second.z,first.x+second.x),dot=Math.max(.6,n.x*(-first.z)+n.z*first.x),m=width/dot
  left.push({x:b.x+n.x*m,z:b.z+n.z*m});right.push({x:b.x-n.x*m,z:b.z-n.z*m})
 }
 const begin=unit(points[1].x-points[0].x,points[1].z-points[0].z),end=unit(points.at(-1).x-points.at(-2).x,points.at(-1).z-points.at(-2).z)
 const arc=(q,t,reverse)=>{
  const angle=Math.atan2(t.x,-t.z)+(reverse?Math.PI:0)
  return cap({x:0,z:0},angle,-Math.PI).slice(1,-1).map(v=>({x:q.x+v.x*width,z:q.z+v.z*width}))
 }
 // left edge forwards, round nose via forward tangent, right edge back,
 // round tail via reverse tangent. This produces a continuous closed slab.
 return [...left,...arc(points.at(-1),end,false),...right.reverse(),...arc(points[0],begin,true)]
}
function solidPath(points,width,height,origin,depth=.09){
 const ring=outline(points,width),shape=new THREE.Shape()
 for(let i=0;i<ring.length;i++){const q=ring[i],x=q.x-origin.x,z=-(q.z-origin.z);if(i)shape.lineTo(x,z);else shape.moveTo(x,z)}
 shape.closePath()
 const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1,steps:1})
 g.rotateX(-Math.PI/2);g.translate(0,height-depth,0);return g
}
// Additional strips/turns share a handful of static batches; original
// primary runway remains exactly where its prior geometry and service are.
// Fictional strip-number paint, not the real airports' runway designations.
// A few rectangles per glyph join the existing paint batch; no textures,
// extra draw calls, or collision surfaces.
export function gameRunwayNumberPaint(runways){
 const segments={a:[0,2.7,3.1,.48],b:[1.53,1.38,.48,2.46],c:[1.53,-1.38,.48,2.46],d:[0,-2.7,3.1,.48],e:[-1.53,-1.38,.48,2.46],f:[-1.53,1.38,.48,2.46],g:[0,0,3.1,.48]},digits=['bc','abged','abgcd'],marks=[]
 runways.forEach((r,i)=>{if(i>2)return;for(const side of [1,-1]){
  const z=side>0?r.minZ+24:r.maxZ-24
  for(const segment of digits[i]){const [x,dz,w,d]=segments[segment];marks.push({x:r.x+side*(5.5+x),z:z+side*dz,w,d,runway:r.id,end:side>0?'N':'S',number:i+1})}
 }})
 return marks
}
export function makeVirtualRunwayExpansion(parent,{runways,turns,origin={x:0,z:0},ground,asphalt,taxi,shoulder,white,yellow,light}){
 const root=new THREE.Group();root.name='Additional playable runway strips and continuous rounded taxi links';parent.add(root)
 const owned=[],cube=new THREE.BoxGeometry(),matrix=new THREE.Matrix4(),marks=[],edge=[]
 function batch(name,material,parts,paved=false){
  if(!parts.length)return
  if(paved&&material.userData.airportTileMeters)for(const geo of parts)airportPavedUV(geo,material)
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());if(!g)throw Error('Virtual runway batch mismatch: '+name)
  g.computeBoundingSphere();owned.push(g)
  const m=new THREE.Mesh(g,material);m.name=name;root.add(m);return m
 }
 function rectangle(x,z,w,d,top){const g=cube.clone();g.scale(w,.09,d);g.translate(x-origin.x,top-.045,z-origin.z);return g}
 const shoulders=[],roads=[]
 for(const r of runways.slice(1)){
  const z=(r.minZ+r.maxZ)/2
  shoulders.push(rectangle(r.x,z,r.width+6,r.length+12,ground+.003))
  roads.push(rectangle(r.x,z,r.width,r.length,ground+.008))
  for(const side of [-1,1])marks.push({x:r.x+side*(r.halfWidth-.58),z,w:.23,d:r.length-4})
  for(let q=r.minZ+37;q<r.maxZ-22;q+=30)marks.push({x:r.x,z:q,w:.28,d:15})
  for(const end of [r.minZ+10,r.maxZ-10])for(let j=0;j<12;j++)marks.push({x:r.x+(j-5.5)*(r.width-7)/11,z:end,w:1.25,d:7.4})
  for(let q=r.minZ+5;q<r.maxZ;q+=28)for(const side of [-1,1])edge.push({x:r.x+side*(r.halfWidth+1),z:q})
 }
 batch('Two additional solid virtual runways',asphalt,roads,true)
 batch('Additional anchored runway shoulders',shoulder,shoulders,true)
 const pavement=turns.map(t=>solidPath(t.points,t.halfWidth,ground+.012,origin))
 batch('All rounded physical runway-end taxi connections',taxi,pavement,true)
 // Painted taxi center strips respect runway center-markings: split when
 // a sample lies on an actual strip.
 const guidance=[]
 for(const t of turns){let run=[]
  const flush=()=>{if(run.length>=2)guidance.push(solidPath(run,.13,ground+.033,origin,.008));run=[]}
  for(let i=1;i<t.points.length;i++){
   const a=t.points[i-1],b=t.points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3)
   for(let j=0;j<=n;j++){const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n}
    if(runways.some(r=>runwayContains(r,p.x,p.z,.5))){flush();continue}
    if(!run.length||Math.hypot(p.x-run.at(-1).x,p.z-run.at(-1).z)>.001)run.push(p)
   }
  }flush()
 }
 batch('Rounded taxiway centerline paint',yellow,guidance,false)
 const numbers=gameRunwayNumberPaint(runways);marks.push(...numbers)
 if(marks.length){
  const g=cube.clone(),m=new THREE.InstancedMesh(g,white,marks.length)
  m.name='Additional runway centerlines, edges and threshold markings';m.userData.gameRunwayNumbers=numbers;owned.push(g)
  for(let i=0;i<marks.length;i++){const r=marks[i];matrix.makeScale(r.w,.012,r.d);matrix.setPosition(r.x-origin.x,ground+.028,r.z-origin.z);m.setMatrixAt(i,matrix)}
  m.computeBoundingSphere();root.add(m)
 }
 if(edge.length){const g=new THREE.BoxGeometry(.24,.19,.24),m=new THREE.InstancedMesh(g,light,edge.length);m.name='Extra runway edge marker lights (emissive geometry)';owned.push(g)
  for(let i=0;i<edge.length;i++)m.setMatrixAt(i,matrix.makeTranslation(edge[i].x-origin.x,ground+.11,edge[i].z-origin.z))
  m.computeBoundingSphere();root.add(m)
 }
 cube.dispose();let released=false
 return {root,release(){if(released)return;released=true;root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});owned.forEach(g=>g.dispose());root.removeFromParent()}}
}
