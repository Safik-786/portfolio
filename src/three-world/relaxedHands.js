import * as THREE from 'three'

const q=()=>new THREE.Quaternion()
const deg=THREE.MathUtils.degToRad
const between=(a,b,t)=>THREE.MathUtils.lerp(a,b,t)
const fingers=['Index','Middle','Ring','Pinky']
const settings={
 Idle:{elbow:.028,wristMin:.232,wristMax:.248,curl:.10},
 Walk:{elbow:.040,wristMin:.214,wristMax:.255,curl:.30},
 Run:{elbow:.048,wristMin:.205,wristMax:.265,curl:.84}
}
// Work wholly in the avatar root's coordinate frame. Traversing local
// transforms instead of subtracting large world coordinates keeps the pose
// bit-stable when dismounting far away or at a different world heading.
function localPosition(object,root){
 const result=object.position.clone()
 for(let node=object.parent;node&&node!==root;node=node.parent)
  result.multiply(node.scale).applyQuaternion(node.quaternion).add(node.position)
 return result
}
function localRotation(object,root){
 const result=q()
 for(let node=object;node&&node!==root;node=node.parent)result.premultiply(node.quaternion)
 return result.normalize()
}
function setLocalFrameRotation(bone,desired,root){
 bone.quaternion.copy(localRotation(bone.parent,root).invert().multiply(desired)).normalize()
}
function pointAlong(bone,child,direction,root){
 const axis=localPosition(child,root).sub(localPosition(bone,root))
 if(axis.lengthSq()<1e-10||direction.lengthSq()<1e-10)return
 const delta=q().setFromUnitVectors(axis.normalize(),direction.clone().normalize())
 setLocalFrameRotation(bone,delta.multiply(localRotation(bone,root)),root)
}
// Change only the cross-body component of a limb vector; its sagittal swing,
// length and the animation's stride/cadence remain intact.
function lateralDirection(direction,sideAxis,lateral){
 const length=direction.length()
 if(length<1e-5)return direction
 const along=THREE.MathUtils.clamp(lateral,-length*.94,length*.94)
 const plane=direction.clone().addScaledVector(sideAxis,-direction.dot(sideAxis))
 if(plane.lengthSq()<1e-10)return direction
 return plane.normalize().multiplyScalar(Math.sqrt(length*length-along*along)).addScaledVector(sideAxis,along)
}

/**
 * Temporary locomotion-only arm overlay for the realistic skinned humanoid.
 * Save the mixer-authored bone quaternions before applying; restore before
 * every mixer update or vehicle/rest reset. Seated and vehicle IK never use
 * this overlay, and no bone lengths, translations or clip bindings change.
 */
export function makeRelaxedHands(model,root){
 const rigs=['Left','Right'].map((prefix,i)=>{
  const find=suffix=>model.getObjectByName(prefix+suffix)
  const upper=find('Arm'),lower=find('ForeArm'),palm=find('Hand'),middle=find('HandMiddle1')
  if(!upper?.isBone||!lower?.isBone||!palm?.isBone||!middle?.isBone)return null
  const chains={}
  for(const name of [...fingers,'Thumb']){
   const chain=Array.from({length:4},(_,j)=>find('Hand'+name+(j+1)))
   if(chain.some(b=>!b?.isBone))return null
   chains[name]=chain
  }
  return {sign:i===0?1:-1,upper,lower,palm,chains}
 }).filter(Boolean)
 if(rigs.length!==2)return null
 const touched=rigs.flatMap(r=>[r.upper,r.lower,r.palm,...Object.values(r.chains).flatMap(chain=>chain.slice(0,3))])
 const saved=touched.map(()=>q())
 let applied=false,blend=null,phase=0
 function restore(){
  if(!applied)return
  for(let i=0;i<touched.length;i++)touched[i].quaternion.copy(saved[i])
  applied=false
  model.updateMatrixWorld(true)
 }
 function apply(state,speed=0,dt=0,snap=false){
  // The caller restores before the mixer updates. Restoring here is merely
  // a fallback for consecutive static pose applications without a mixer tick.
  restore()
  const target=settings[state]
  if(!target){blend=null;phase=0;return}
  if(snap||!blend){blend={...target};phase=0}
  else{
   const amount=1-Math.exp(-Math.max(0,Math.min(dt,.1))*10)
   for(const key of Object.keys(target))blend[key]=between(blend[key],target[key],amount)
  }
  phase+=Math.max(0,Math.min(dt,.1))*(2+Math.min(3.6,Math.max(0,speed))*2)
  for(let i=0;i<touched.length;i++)saved[i].copy(touched[i].quaternion)
  applied=true
  root.updateMatrixWorld(true)
  const right=new THREE.Vector3(1,0,0),forward=new THREE.Vector3(0,0,1)
  for(const {sign,upper,lower,palm,chains} of rigs){
   const out=right.clone().multiplyScalar(sign),inward=out.clone().negate()
   const shoulder=localPosition(upper,root),elbow=localPosition(lower,root)
   const upperDirection=elbow.clone().sub(shoulder)
   // Natural adduction: reduce the always-on outward arm angle while still
   // allowing a small swing away from the shoulders during running.
   const sideways=upperDirection.dot(out)
   if(sideways>blend.elbow)pointAlong(upper,lower,lateralDirection(upperDirection,out,blend.elbow+(sideways-blend.elbow)*.16),root)
   const foreOrigin=localPosition(lower,root),wrist=localPosition(palm,root),foreDirection=wrist.clone().sub(foreOrigin)
   const localWrist=wrist
   const anterior=THREE.MathUtils.smoothstep(localWrist.z,.06,.24)
   // Hands may move closer to the center when swinging ahead of the torso,
   // but stay clear of the shirt and thigh when below/beside the hips.
   const minimum=blend.wristMin-anterior*between(.012,.062,blend.curl)
   const lateral=Math.abs(localWrist.x)
   const goal=THREE.MathUtils.clamp(lateral,minimum,blend.wristMax)
   if(Math.abs(goal-lateral)>.001){
    const change=goal-lateral
    pointAlong(lower,palm,lateralDirection(foreDirection,out,foreDirection.dot(out)+change),root)
   }
   // Rotate the wrist to extend the forearm, not bend it outward. The
   // anatomical local Y axis points to the middle knuckle, Z towards the
   // index finger on this rig. Palm normal faces the thigh/body.
   const distal=localPosition(palm,root).sub(localPosition(lower,root)).normalize()
   const along=distal.clone().addScaledVector(inward,.035+.025*blend.curl).normalize()
   const palmNormal=inward.clone().addScaledVector(along,-inward.dot(along))
   if(palmNormal.lengthSq()<1e-5)palmNormal.copy(forward).addScaledVector(along,-forward.dot(along))
   palmNormal.normalize()
   const x=palmNormal.clone().multiplyScalar(sign),z=x.clone().cross(along).normalize()
   const y=z.clone().cross(x).normalize()
   const wristRotation=q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))
   setLocalFrameRotation(palm,wristRotation,root)
   const palmFrame=localRotation(palm,root)
   // Four softly curled fingers, progressively stronger closure from idle to
   // jog. Direct anatomical directions avoid mirrored Euler-sign mistakes.
   const relaxed=THREE.MathUtils.clamp(blend.curl+.025*Math.sin(phase+sign*Math.PI/2),0,1)
   for(const [fingerIndex,name] of fingers.entries()){
    const chain=chains[name],extra=fingerIndex*3
    const angles=[between(33,59,relaxed)+extra,between(65,102,relaxed)+extra,between(92,142,relaxed)+extra]
    const adduction=[-.060,-.008,.060,.115][fingerIndex]
    for(let j=0;j<3;j++){
     const a=deg(angles[j]),direction=new THREE.Vector3(sign*Math.sin(a),Math.cos(a),adduction*(1-.27*j)).normalize().applyQuaternion(palmFrame)
     pointAlong(chain[j],chain[j+1],direction,root)
    }
   }
   // Oppose the thumb toward the resting index finger instead of leaving it
   // protruding from the wrist like a claw.
   const thumb=chains.Thumb
   const thumbDirections=[
    [between(.28,.48,relaxed),between(.88,.66,relaxed),between(.26,.30,relaxed)],
    [between(.56,.73,relaxed),between(.80,.56,relaxed),between(-.16,-.26,relaxed)],
    [between(.77,.72,relaxed),between(.43,.28,relaxed),between(-.37,-.61,relaxed)]
   ]
   for(let j=0;j<3;j++){
    const [a,b,c]=thumbDirections[j]
    pointAlong(thumb[j],thumb[j+1],new THREE.Vector3(sign*a,b,c).normalize().applyQuaternion(palmFrame),root)
   }
  }
  model.updateMatrixWorld(true)
 }
 return {restore,apply}
}
