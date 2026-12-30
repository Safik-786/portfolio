import * as THREE from 'three'

// Each chain follows the actual outside edge of a connected walkable deck.
// The upper landing has two apertures, not an independent floating rail.
export function alongRail(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
export function railChainBlocks(chains,x,z,r=.25){
 for(const chain of chains)for(let i=1;i<chain.length;i++){
  const [a,,c]=chain[i-1],[b,,d]=chain[i],dx=b-a,dz=d-c
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
  if(Math.hypot(x-a-t*dx,z-c-t*dz)<r+.045)return true
 }
 return false
}
const cube=new THREE.BoxGeometry(1,1,1)
const tube=new THREE.CylinderGeometry(1,1,1,12)
const ball=new THREE.SphereGeometry(1,12,8)
const up=new THREE.Vector3(0,1,0)
const unit=new THREE.Quaternion()

export function makeMetroBridgeRailing(parent,chains,steel,dark,{offset=[0,0,0],name='Finished metro bridge railing'}={}){
 const group=new THREE.Group();group.name=name;parent.add(group)
 const posts=[],plates=[],infill=[],rails=[],joints=[],edgeFrames=[]
 const vector=(q,h=0)=>new THREE.Vector3(q[0]+offset[0],q[1]+offset[1]+h,q[2]+offset[2])
 const addBox=(list,q,y,w,h,d,rotation=unit)=>list.push(new THREE.Matrix4().compose(vector(q,y),rotation,new THREE.Vector3(w,h,d)))
 const rail=(a,b,h,r)=>{
  const A=vector(a,h),B=vector(b,h),v=B.clone().sub(A)
  rails.push(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(up,v.clone().normalize()),new THREE.Vector3(r,v.length()+.014,r)))
 }
 const joint=(q,h,r)=>joints.push(new THREE.Matrix4().compose(vector(q,h),unit,new THREE.Vector3(r,r,r)))
 function post(q,slope){
  addBox(posts,q,.53,.075,1.14,.075)
  // Small steel anchor plate conforms to the ramp grade; the vertical
  // post projects into the continuous slab below the finished deck.
  const normal=new THREE.Vector3(-slope.x,1,-slope.z).normalize()
  addBox(plates,q,.012,.16,.035,.16,new THREE.Quaternion().setFromUnitVectors(up,normal))
 }
 for(const chain of chains){
  for(let i=1;i<chain.length;i++){
   const a=chain[i-1],b=chain[i],dx=b[0]-a[0],dz=b[2]-a[2],dy=b[1]-a[1],length=Math.hypot(dx,dz),slope={x:dx*dy/(length*length),z:dz*dy/(length*length)}
   // Continuously supported edge shoe: the fastening plates rest on a
   // real steel fascia wider than the railing foot, rather than over air.
   const A=vector(a,-.055),B=vector(b,-.055),v=B.clone().sub(A)
   edgeFrames.push(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize()),new THREE.Vector3(.19,.09,v.length()+.10)))
   for(const [h,r] of [[.22,.025],[.60,.025],[1.12,.043]]){rail(a,b,h,r);joint(a,h,r);if(i===chain.length-1)joint(b,h,r)}
   const spans=Math.max(1,Math.ceil(length/1.45))
   for(let j=0;j<spans;j++){
    const q=alongRail(a,b,j/spans);post(q,slope)
    const subdivisions=Math.ceil(length/spans/.20)
    for(let k=1;k<subdivisions;k++)addBox(infill,alongRail(a,b,(j+k/subdivisions)/spans),.66,.026,.91,.026)
   }
   if(i===chain.length-1)post(b,slope)
  }
 }
 function batch(m,g,matrices,label){if(!matrices.length)return;const mesh=new THREE.InstancedMesh(g,m,matrices.length);mesh.name=label;matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh)}
 batch(dark,cube,edgeFrames,'Continuous anchored edge frame')
 batch(dark,cube,plates,'Seated stainless railing base plates')
 batch(steel,cube,posts,'Anchored vertical railing posts')
 batch(steel,cube,infill,'Continuous safety baluster infill')
 batch(steel,tube,rails,'Continuous tubular handrails and intermediate rails')
 batch(steel,ball,joints,'Finished rounded rail joints and end caps')
 group.userData={chains,offset,posts:posts.length,infill:infill.length,tubes:rails.length,joints:joints.length}
 return group
}
