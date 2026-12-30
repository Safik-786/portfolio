// Additional genuinely cut oval cabin windows, fitted to the licensed
// curved fuselage. No decal planes obstruct the interior or nose cockpit.
import * as THREE from 'three'
export const REAR_CABIN_WINDOWS=Object.freeze([-1.55,-2.51,-3.47,-1.08,-2.03,-2.99])
export const ORIGINAL_CABIN_WINDOWS=Object.freeze([-.608,.418,1.4935,2.498,3.526,4.574,5.615])
export const NEW_CABIN_WINDOWS=Object.freeze([...REAR_CABIN_WINDOWS,...ORIGINAL_CABIN_WINDOWS.slice(1).map((z,i)=>(z+ORIGINAL_CABIN_WINDOWS[i])/2)])
const STEPS=18,RY=.255,RZ=.14,CY=2.60
// Match the reference's repeating narrow upright oval glazing. Deform the
// shell and the original glass together so all seven existing holes shrink
// in width with their solid bevel borders. The interleaved apertures below
// occupy the freed skin between them. Outside the local window strips
// (including the whole cockpit), the original coordinate system is exact.
function narrowOriginalWindows(g){
 const p=g.attributes.position,n=g.attributes.normal
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),c=ORIGINAL_CABIN_WINDOWS.find(w=>Math.abs(w-z)<.485)
  if(c===undefined)continue
  const d=z-c,a=Math.abs(d),scaled=a<.35?a*.47:.35*.47+(a-.35)*(.485-.35*.47)/(.485-.35)
  const derivative=a<.35?.47:(.485-.35*.47)/(.485-.35)
  p.setZ(i,c+Math.sign(d)*scaled)
  const norm=new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i)/derivative).normalize();n.setXYZ(i,...norm.toArray())
 }
 p.needsUpdate=true;n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
}
export function extendCabinGlazing(body,glass){
 narrowOriginalWindows(body);narrowOriginalWindows(glass)
 const shell={p:[],n:[]},panes={p:[],n:[]},rims={p:[],n:[]}
 const emit=(dest,poly)=>{for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]]){dest.p.push(...v.p.toArray());dest.n.push(...v.n.toArray())}}
 const clip=(poly,fn,keep)=>{const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=fn(a.p),db=fn(b.p),ai=keep?da>=-1e-8:da<=1e-8,bi=keep?db>=-1e-8:db<=1e-8;if(ai)result.push(a);if(ai!==bi&&Math.abs(da-db)>1e-10){const t=THREE.MathUtils.clamp(da/(da-db),0,1);result.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize()})}}return result}
 const windows=NEW_CABIN_WINDOWS.flatMap(z=>[-1,1].map(side=>({z,side,planes:[p=>side*p.x-.32,...Array.from({length:STEPS},(_,i)=>{const a=2*Math.PI*(i+.5)/STEPS,c=Math.cos(a),s=Math.sin(a);return p=>Math.cos(Math.PI/STEPS)-(p.z-z)*c/RZ-(p.y-CY)*s/RY})]})))
 const triangles=(g,fn)=>{const p=g.attributes.position,n=g.attributes.normal,ix=g.index;for(let i=0;i<(ix?.count??p.count);i+=3){const tri=[];for(let j=0;j<3;j++){const k=ix?ix.getX(i+j):i+j;tri.push({p:new THREE.Vector3().fromBufferAttribute(p,k),n:new THREE.Vector3().fromBufferAttribute(n,k)})}fn(tri)}}
 triangles(body,tri=>{
  let pieces=[tri]
  for(const w of windows){
   if(tri.every(v=>v.p.z<w.z-RZ)||tri.every(v=>v.p.z>w.z+RZ)||tri.every(v=>v.p.y<CY-RY)||tri.every(v=>v.p.y>CY+RY)||tri.every(v=>v.p.x*w.side<.32))continue
   const next=[]
   for(const poly of pieces){
    if(w.planes.some(fn=>poly.every(v=>fn(v.p)<-1e-8))){next.push(poly);continue}
    let rest=poly
    for(const fn of w.planes){if(rest.length<3)break;const drop=clip(rest,fn,false);if(drop.length>=3)next.push(drop);rest=clip(rest,fn,true)}
    if(rest.length>=3)emit(panes,rest)
   }
   pieces=next
  }
  for(const p of pieces)emit(shell,p)
 })
 triangles(glass,tri=>emit(panes,tri))
 function geometry(data){const p=[],n=[],ix=[],seen=new Map();for(let i=0;i<data.p.length;i+=3){const key=[...data.p.slice(i,i+3),...data.n.slice(i,i+3)].map(v=>Math.round(v*1e5)).join(',');let k=seen.get(key);if(k===undefined){k=p.length/3;seen.set(key,k);p.push(...data.p.slice(i,i+3));n.push(...data.n.slice(i,i+3))}ix.push(k)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();return g}
 // The original fuselage is the projection surface for the fine perimeter
 // trim. The 18-sided outline follows exactly the opening in the cut shell.
 const ref=new THREE.Mesh(body,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();ref.updateMatrixWorld(true)
 const point=(side,z,y)=>{ray.set(new THREE.Vector3(side*3,y,z),new THREE.Vector3(-side,0,0));const h=ray.intersectObject(ref,false)[0];return h?{p:h.point.clone().add(new THREE.Vector3(side*.006,0,0)),n:new THREE.Vector3(side,0,0)}:null}
 for(const {z,side} of windows)for(let i=0;i<STEPS;i++){const a=2*Math.PI*i/STEPS,b=2*Math.PI*(i+1)/STEPS,pts=[point(side,z+RZ*Math.cos(a),CY+RY*Math.sin(a)),point(side,z+(RZ+.026)*Math.cos(a),CY+(RY+.026)*Math.sin(a)),point(side,z+(RZ+.026)*Math.cos(b),CY+(RY+.026)*Math.sin(b)),point(side,z+RZ*Math.cos(b),CY+RY*Math.sin(b))];if(pts.every(Boolean))emit(rims,pts)}
 ref.material.dispose()
 return {body:geometry(shell),glass:geometry(panes),rim:geometry(rims)}
}
