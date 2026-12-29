import * as THREE from 'three'

const quat=()=>new THREE.Quaternion()
const up=new THREE.Vector3(0,1,0)
// Compute directly in avatar-root space rather than subtracting large world
// positions or decomposing matrices at the tower. This keeps dismount/reset
// results invariant under root translation and heading.
function localPosition(object,root){
 const result=object.position.clone()
 for(let node=object.parent;node&&node!==root;node=node.parent)
  result.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
 return result
}
function localRotation(object,root){
 const result=quat()
 for(let node=object;node&&node!==root;node=node.parent)result.premultiply(node.quaternion)
 return result.normalize()
}
function setFrameRotation(bone,desired,root){
 bone.quaternion.copy(localRotation(bone.parent,root).invert().multiply(desired)).normalize()
}
function steerBone(bone,child,target,root){
 const origin=localPosition(bone,root),from=localPosition(child,root).sub(origin),to=target.clone().sub(origin)
 if(from.lengthSq()<1e-9||to.lengthSq()<1e-9)return
 setFrameRotation(bone,quat().setFromUnitVectors(from.normalize(),to.normalize()).multiply(localRotation(bone,root)),root)
}
const widthFor=state=>state==='Run'?.155:state==='Walk'?.170:.215
const sourceWidth=state=>state==='Run'?.272:state==='Walk'?.229:.293

// Correct the lateral motion of the actual retargeted gait, preserving the
// capture's fore-aft stride, lift and timing. No changes to bone lengths,
// positions or the vehicle/seat animation. The two-bone IK uses the animated
// knee bend plane, so the thigh and shin still articulate naturally.
export function makeNaturalGait(model,root){
 const legs=['Left','Right'].map((side,i)=>({
  sign:i===0?1:-1,thigh:model.getObjectByName(side+'UpLeg'),
  shin:model.getObjectByName(side+'Leg'),foot:model.getObjectByName(side+'Foot'),
  toe:model.getObjectByName(side+'ToeBase')
 }))
 if(legs.some(l=>!l.thigh||!l.shin||!l.foot||!l.toe))return null
 let raw=null,width=widthFor('Idle')
 const local=bone=>localPosition(bone,root)
 const restore=()=>{
  if(!raw)return
  for(const [bone,rotation] of raw)bone.quaternion.copy(rotation)
  raw=null;root.updateMatrixWorld(true)
 }
 const reset=state=>{restore();width=widthFor(state)}
 const apply=(state,dt=0)=>{
  if(!['Idle','Walk','Run'].includes(state)){restore();return}
  root.updateMatrixWorld(true)
  raw=legs.flatMap(l=>[l.thigh,l.shin,l.foot].map(b=>[b,b.quaternion.clone()]))
  const positions=legs.map(l=>({hip:local(l.thigh),knee:local(l.shin),ankle:local(l.foot),toe:local(l.toe),rotation:localRotation(l.foot,root)}))
  const [left,right]=positions
  const rawWidth=left.ankle.x-right.ankle.x
  width=dt>0?THREE.MathUtils.lerp(width,widthFor(state),1-Math.exp(-dt*12)):widthFor(state)
  const desiredWidth=THREE.MathUtils.clamp(width+.18*(rawWidth-sourceWidth(state)),width-.026,width+.026)
  const center=THREE.MathUtils.clamp((left.ankle.x+right.ankle.x)/2,-.05,.05)
  for(let i=0;i<legs.length;i++){
   const l=legs[i],p=positions[i],a=p.hip.distanceTo(p.knee),b=p.knee.distanceTo(p.ankle)
   const target=p.ankle.clone();target.x=center+l.sign*desiredWidth/2
   // Keep the original sagittal trajectory, including stance/swing height.
   // Clamp only when anatomically outside the current chain's reach.
   let axis=target.clone().sub(p.hip),distance=axis.length()
   if(distance<.001||a<.001||b<.001)continue
   axis.normalize()
   distance=THREE.MathUtils.clamp(distance,Math.abs(a-b)+.0005,a+b-.0005)
   const along=(a*a-b*b+distance*distance)/(2*distance)
   const bendHeight=Math.sqrt(Math.max(0,a*a-along*along))
   const oldAxis=p.ankle.clone().sub(p.hip).normalize()
   const bend=p.knee.clone().sub(p.hip);bend.addScaledVector(oldAxis,-bend.dot(oldAxis))
   // Remove exaggerated outward knee pole; keep the knee in the forward
   // bend plane. The fallback is only used at near full extension.
   bend.x*=.20;bend.addScaledVector(axis,-bend.dot(axis))
   if(bend.lengthSq()<1e-7){bend.set(0,0,1);bend.addScaledVector(axis,-bend.dot(axis))}
   if(bend.lengthSq()<1e-7)continue
   bend.normalize()
   const knee=p.hip.clone().addScaledVector(axis,along).addScaledVector(bend,bendHeight)
   const ankle=p.hip.clone().addScaledVector(axis,distance)
   steerBone(l.thigh,l.shin,knee,root)
   steerBone(l.shin,l.foot,ankle,root)
   // Keep the animated heel/toe flex, but gently turn outward-splayed
   // planted toes toward the forward direction. Never twist a heel-kick.
   const toeDirection=p.toe.clone().sub(p.ankle)
   let rotation=p.rotation
   if(toeDirection.z>.025){
    const yaw=Math.atan2(toeDirection.x,toeDirection.z)
    const natural=l.sign*THREE.MathUtils.degToRad(state==='Idle'?4:6)
    const aligned=THREE.MathUtils.clamp(natural-yaw,-.35,.35)
    const plant=1-THREE.MathUtils.smoothstep(p.ankle.y,.12,.30)
    const facing=THREE.MathUtils.smoothstep(toeDirection.z,.025,.09)
    rotation=quat().setFromAxisAngle(up,aligned*plant*facing).multiply(rotation)
   }
   setFrameRotation(l.foot,rotation,root)
  }
  root.updateMatrixWorld(true)
 }
 return {apply,restore,reset}
}
