import * as THREE from 'three'

// Fit two thin closed lighting channels to the existing private jet shell.
// This is only decorative game geometry, entirely inside the existing hull.
export const PRIVATE_CABIN_LIGHT_LAYOUT=Object.freeze({x:.42,halfWidth:.085,zMin:-2.825,zMax:4.725,faceMin:-2.78,faceMax:4.68})
export function makePrivateCabinLights(shell,housingMaterial,faceMaterial){
 const L=PRIVATE_CABIN_LIGHT_LAYOUT,ray=new THREE.Raycaster(),origin=new THREE.Vector3(),direction=new THREE.Vector3(0,1,0)
 // Keep only triangles that can intersect the narrow roof footprint.
 // The filtered index references the same existing local vertices, so
 // the vertical ray hits are identical without scanning the full hull.
 const geometry=shell.geometry,p=geometry.attributes.position,ix=geometry.index,roofIndices=[]
 for(let i=0;i<(ix?.count??p.count);i+=3){
  const ids=[ix?ix.getX(i):i,ix?ix.getX(i+1):i+1,ix?ix.getX(i+2):i+2]
  const xs=ids.map(k=>p.getX(k)),ys=ids.map(k=>p.getY(k)),zs=ids.map(k=>p.getZ(k))
  if(Math.max(...ys)<2.72||Math.max(...xs)<-L.x-L.halfWidth||Math.min(...xs)>L.x+L.halfWidth||Math.max(...zs)<L.zMin||Math.min(...zs)>L.zMax)continue
  roofIndices.push(...ids)
 }
 const roofGeometry=new THREE.BufferGeometry();roofGeometry.setAttribute('position',p);roofGeometry.setIndex(roofIndices)
 const roofMesh=new THREE.Mesh(roofGeometry,shell.material)
 function roof(x,z){
  origin.set(x,2.72,z);ray.set(origin,direction)
  const hit=ray.intersectObject(roofMesh,false)[0]
  if(!hit)throw new Error('Private cabin roof sample missing')
  return hit.point.y
 }
 const pos=[],idx=[],face=[],fi=[],steps=48,xOffsets=[-.085,-.06,-.03,0,.03,.06,.085]
 const N=xOffsets.length,span=N*2
 for(const side of [-1,1]){
  const offset=pos.length/3
  for(let i=0;i<=steps;i++){
   const z=THREE.MathUtils.lerp(L.zMin,L.zMax,i/steps)
   const samples=xOffsets.map(dx=>[side*L.x+dx,roof(side*L.x+dx,z)])
   for(const [x,y] of samples)pos.push(x,y-.002,z)
   for(let k=0;k<N;k++){const [x,y]=samples[k];pos.push(x,y-(k===0||k===N-1?.028:.052),z)}
  }
  for(let i=0;i<steps;i++){
   const a=offset+i*span,b=a+span
   for(let k=0;k<N-1;k++){
    idx.push(a+k,b+k,a+k+1,a+k+1,b+k,b+k+1)
    idx.push(a+N+k,a+N+k+1,b+N+k,a+N+k+1,b+N+k+1,b+N+k)
   }
   idx.push(a,a+N,b,b,a+N,b+N)
   idx.push(a+N-1,b+N-1,a+span-1,b+N-1,b+span-1,a+span-1)
  }
  for(const i of [0,steps]){const a=offset+i*span;for(let k=0;k<N-1;k++){
   if(i===0)idx.push(a+k,a+k+1,a+N+k,a+k+1,a+N+k+1,a+N+k)
   else idx.push(a+k,a+N+k,a+k+1,a+k+1,a+N+k,a+N+k+1)
  }}
  // Clip each corresponding bottom triangle to the inset diffuser footprint.
  // This preserves the exact triangulated contour rather than interpolating
  // an independent grid that could intersect the housing or become uneven.
  const clip=(poly,axis,limit,sign)=>{
   const out=[]
   for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],da=(a[axis]-limit)*sign,db=(b[axis]-limit)*sign
    if(da>=0)out.push(a)
    if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push(a.map((v,k)=>THREE.MathUtils.lerp(v,b[k],t)))}
   }
   return out
  }
  const addFace=(...ids)=>{
   let poly=ids.map(id=>pos.slice(id*3,id*3+3))
   for(const [axis,limit,sign] of [[0,side*L.x-.05,1],[0,side*L.x+.05,-1],[2,L.faceMin,1],[2,L.faceMax,-1]])poly=clip(poly,axis,limit,sign)
   for(let j=1;j+1<poly.length;j++){
    const base=face.length/3
    for(const [x,y,z] of [poly[0],poly[j],poly[j+1]])face.push(x,y-.0025,z)
    fi.push(base,base+1,base+2)
   }
  }
  for(let i=0;i<steps;i++){
   const a=offset+i*span,b=a+span
   for(let k=1;k<N-2;k++){
    addFace(a+N+k,a+N+k+1,b+N+k)
    addFace(a+N+k+1,b+N+k+1,b+N+k)
   }
  }
 }
 roofGeometry.dispose()
 function mesh(p,i,m,name){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.name=name;return o}
 return {housing:mesh(pos,idx,housingMaterial,'Contour-fitted solid private cabin ceiling light channels'),diffuser:mesh(face,fi,faceMaterial,'Warm flush private cabin light diffusers')}
}
