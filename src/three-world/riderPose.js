import * as THREE from 'three'
const v=()=>new THREE.Vector3(),q=()=>new THREE.Quaternion()
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0)
const deg=THREE.MathUtils.degToRad
function setWorldQuaternion(bone,desired){
 if(!bone)return
 const parent=bone.parent.getWorldQuaternion(q()).invert()
 bone.quaternion.copy(parent.multiply(desired));bone.updateMatrixWorld(true)
}
function rotateWorld(bone,delta){
 if(!bone)return
 setWorldQuaternion(bone,delta.clone().multiply(bone.getWorldQuaternion(q())))
}
function pointBone(bone,child,target){
 if(!bone)return
 const origin=bone.getWorldPosition(v())
 const current=child?child.getWorldPosition(v()).sub(origin):Y.clone().applyQuaternion(bone.getWorldQuaternion(q()))
 const direction=target.clone().sub(origin)
 if(current.lengthSq()<1e-10||direction.lengthSq()<1e-10)return
 rotateWorld(bone,q().setFromUnitVectors(current.normalize(),direction.normalize()))
}
function twoBone(upper,lower,tip,target,pole,lowerLength=null){
 const origin=upper.getWorldPosition(v()),elbow=lower.getWorldPosition(v())
 const a=origin.distanceTo(elbow),b=lowerLength??elbow.distanceTo(tip.getWorldPosition(v()))
 const delta=target.clone().sub(origin),distance=THREE.MathUtils.clamp(delta.length(),Math.abs(a-b)+.001,a+b-.001)
 const axis=delta.normalize(),along=(a*a-b*b+distance*distance)/(2*distance)
 const bend=pole.clone().addScaledVector(axis,-pole.dot(axis))
 if(bend.lengthSq()<1e-8)bend.copy(Math.abs(axis.y)<.9?Y:X).addScaledVector(axis,-(Math.abs(axis.y)<.9?Y:X).dot(axis))
 bend.normalize()
 const elbowTarget=origin.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)))
 pointBone(upper,lower,elbowTarget)
 pointBone(lower,tip,origin.clone().addScaledVector(axis,distance))
}
export function captureRidePose(model){
 const bones=new Map();model.traverse(o=>{if(o.isBone)bones.set(o.name,{o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()})})
 return bones
}
export function restoreRidePose(pose){for(const {o,p,q,s} of pose.values()){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}}
// Read a flat-standing shoe pose from the actual avatar after its idle clip is
// installed. Keeping the shoe orientation and its real contact-to-ankle
// height avoids upward-pointing toes or soles buried inside the footwells.
export function captureSkiFootPlant(model,root,contacts){
 root.updateMatrixWorld(true)
 const inv=root.getWorldQuaternion(q()).invert()
 return ['Left','Right'].map((side,i)=>{
  const foot=model.getObjectByName(side+'Foot'),toe=model.getObjectByName(side+'ToeBase')
  if(!foot)return null
  const ankle=root.worldToLocal(foot.getWorldPosition(v()))
  let sole=Infinity
  for(const c of contacts){
   if((i===0&&c.x<=0)||(i===1&&c.x>=0))continue
   const point=v();c.mesh.getVertexPosition(c.index,point);c.mesh.localToWorld(point);root.worldToLocal(point)
   sole=Math.min(sole,point.y)
  }
  return {orientation:inv.clone().multiply(foot.getWorldQuaternion(q())),toe:toe?.quaternion.clone(),height:Number.isFinite(sole)?THREE.MathUtils.clamp(ankle.y-sole,.04,.16):.09}
 })
}

function skiRider(model,root,pose,targets,footPlant){
 const bone=name=>pose.get(name)?.o
 const heading=root.getWorldQuaternion(q()),hip=bone('Hips'),spine=bone('Spine1'),neck=bone('Neck'),head=bone('Head')
 // The anchor is the pelvis, not the model origin. The seated animation has
 // a large rearward hip translation; applying it above the saddle previously
 // put the rider ~half a metre behind even the maximum arm reach.
 if(hip){hip.position.copy(hip.parent.worldToLocal(targets.pelvis.clone()));hip.updateMatrixWorld(true)}
 const reverse=targets.bikeReverse??0
 if(hip&&targets.bikeStyle==='sport'){const tilt=(.11+.18*THREE.MathUtils.smoothstep(targets.bikeSpeed??0,0,15))*(1-reverse*.6);rotateWorld(hip,q().setFromAxisAngle(X.clone().applyQuaternion(heading),tilt))}
 if(spine&&neck){
  const style=targets.bikeStyle,lean=new THREE.Vector3(-.075*(targets.steer||0),style==='classic'?.95:style==='naked'?.93:style==='sport'?.58:.86,style==='classic'?.31:style==='naked'?.37:style==='sport'?.82:.51+.07*Math.abs(targets.steer||0)).normalize().applyQuaternion(heading)
  pointBone(spine,neck,spine.getWorldPosition(v()).add(lean))
  if(reverse)rotateWorld(spine,q().setFromAxisAngle(Y.clone().applyQuaternion(heading),reverse*.16))
 }
 if(neck&&head){pointBone(neck,head,neck.getWorldPosition(v()).add(new THREE.Vector3(0,.98,.18).applyQuaternion(heading)));if(reverse)rotateWorld(head,q().setFromAxisAngle(Y.clone().applyQuaternion(heading),reverse*.98))}
 for(const [i,prefix] of ['Left','Right'].entries()){
  const sign=i===0?1:-1,grip=targets.grips[i],gripFrame=targets.gripFrames[i]
  const upper=bone(prefix+'Arm'),lower=bone(prefix+'ForeArm'),palm=bone(prefix+'Hand'),middle=bone(prefix+'HandMiddle1')
  if(upper&&lower&&palm&&middle){
   // Knuckles sit just above and ahead of the rubber grip. Align the palm's
   // anatomical middle-finger and index axes to the *steering* frame, rather
   // than pointing an arbitrarily rolled hand at a world-space coordinate.
   const knuckle=grip.clone().add(new THREE.Vector3(0,.051,.030).applyQuaternion(gripFrame))
   const along=new THREE.Vector3(0,-.12,1).normalize().applyQuaternion(gripFrame)
   const across=new THREE.Vector3(-sign,0,0).applyQuaternion(gripFrame)
   const normal=along.clone().cross(across).normalize()
   const desired=q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(normal,along,across))
   const palmLength=palm.getWorldPosition(v()).distanceTo(middle.getWorldPosition(v()))
   const wrist=knuckle.clone().addScaledVector(along,-palmLength)
   const elbowPole=new THREE.Vector3(sign*.7,-1,-.15).applyQuaternion(heading)
   twoBone(upper,lower,palm,wrist,elbowPole)
   setWorldQuaternion(palm,desired)
   // Pose each phalanx in the bar's coordinate system: over the front edge,
   // down the rubber, then curl back underneath. This is symmetric on both
   // hands and remains attached as the real bar turns.
   for(const finger of ['Index','Middle','Ring','Pinky']){
    const directions=[[0,-.30,1],[0,-1,.10],[0,-.75,-.66]]
    for(let joint=1;joint<=3;joint++){
     const o=bone(prefix+'Hand'+finger+joint),child=bone(prefix+'Hand'+finger+(joint+1))
     if(o&&child)pointBone(o,child,o.getWorldPosition(v()).add(new THREE.Vector3(...directions[joint-1]).applyQuaternion(gripFrame)))
    }
   }
   const thumbTargets=[[-sign*.045,-.011,-.055],[-sign*.045,-.036,-.048],[-sign*.045,-.045,-.018]]
   for(let joint=1;joint<=3;joint++){
    const o=bone(prefix+'HandThumb'+joint),child=bone(prefix+'HandThumb'+(joint+1))
    if(o&&child)pointBone(o,child,grip.clone().add(new THREE.Vector3(...thumbTargets[joint-1]).applyQuaternion(gripFrame)))
   }
  }
  const thigh=bone(prefix+'UpLeg'),shin=bone(prefix+'Leg'),foot=bone(prefix+'Foot'),toe=bone(prefix+'ToeBase'),plant=footPlant?.[i]
  if(thigh&&shin&&foot){
   const ankle=targets.feet[i].clone().add(new THREE.Vector3(0,plant?.height??.09,0).applyQuaternion(heading))
   const pole=new THREE.Vector3(sign*(targets.bike?.91:.48),.18,1).applyQuaternion(heading)
   twoBone(thigh,shin,foot,ankle,pole)
   if(plant){setWorldQuaternion(foot,heading.clone().multiply(plant.orientation));if(toe&&plant.toe)toe.quaternion.copy(plant.toe)}
  }
 }
 model.updateMatrixWorld(true)
}

export function applyRiderPose(model,root,pose,targets,footPlant=null){
 restoreRidePose(pose);root.updateMatrixWorld(true)
 const humanoid=pose.has('LeftArm')
 if(humanoid&&(targets.jetSki||targets.bike)&&targets.pelvis&&targets.gripFrames){skiRider(model,root,pose,targets,footPlant);return}
 const aliases={Abdomen:'Spine1',UpperArmL:'LeftArm',LowerArmL:'LeftForeArm',PalmL:'LeftHand',MiddleHandL:'LeftHandMiddle1',UpperArmR:'RightArm',LowerArmR:'RightForeArm',PalmR:'RightHand',MiddleHandR:'RightHandMiddle1',UpperLegL:'LeftUpLeg',LowerLegL:'LeftLeg',FootL:'LeftFoot',UpperLegR:'RightUpLeg',LowerLegR:'RightLeg',FootR:'RightFoot'}
 const bone=name=>pose.get(name)?.o??pose.get(aliases[name])?.o
 const heading=root.getWorldQuaternion(q()),worldAxis=X.clone().applyQuaternion(heading)
 // Lean from the abdomen toward the handlebars, keeping the hips seated
 // and lifting the head so the rider actually looks across the water.
 rotateWorld(bone('Abdomen'),q().setFromAxisAngle(worldAxis,deg(targets.car?10:32)))
 rotateWorld(bone('Neck'),q().setFromAxisAngle(worldAxis,deg(targets.car?-5:-16)))
 for(const [i,side] of ['L','R'].entries()){
  const sign=i===0?1:-1,grip=targets.grips[i],ankle=targets.feet[i]
  const upper=bone('UpperArm'+side),lower=bone('LowerArm'+side),palm=bone('Palm'+side),middle=bone('MiddleHand'+side)
  if(upper&&lower&&palm&&middle){
   const offset=new THREE.Vector3(0,.018,-.072).applyQuaternion(heading),wrist=grip.clone().add(offset)
   const elbowPole=new THREE.Vector3(sign*.8,-.85,-.20).applyQuaternion(heading)
   twoBone(upper,lower,palm,wrist,elbowPole)
   pointBone(palm,middle,grip)
   // Curl fingers around the actual grip rather than pointing them straight.
   if(humanoid){
    // Curl each of the articulated fingers about its palm's own bend axis.
    const prefix=side==='L'?'LeftHand':'RightHand'
    for(const finger of ['Index','Middle','Ring','Pinky','Thumb'])for(let joint=1;joint<=3;joint++){
     const o=pose.get(prefix+finger+joint)?.o;if(o)o.quaternion.multiply(q().setFromAxisAngle(X,(finger==='Thumb'?.22:.47)*sign))
    }
   }else for(const [name,angle] of [['MiddleHand',.57],['Fingers',.86],['Thumb1',.20],['Thumb2',.32]]){
    const o=bone(name+side);if(o)o.quaternion.multiply(q().setFromAxisAngle(X,angle*sign))
   }
  }
  const thigh=bone('UpperLeg'+side),shin=bone('LowerLeg'+side),foot=bone('Foot'+side)
  if(thigh&&shin&&foot){
   const pole=new THREE.Vector3(sign*.38,.12,1).applyQuaternion(heading)
   if(humanoid)twoBone(thigh,shin,foot,ankle,pole)
   else{twoBone(thigh,shin,null,ankle,pole,.305);foot.position.copy(foot.parent.worldToLocal(ankle.clone()))}
  }
 }
 model.updateMatrixWorld(true)
}
// Sample the actual shoe sole geometry once, rather than assuming ankle height.
// Skinning each selected point at runtime catches the heel/toe during stair and
// sand movement without a costly full-mesh bounds calculation on every frame.
export function collectSoleContacts(model,root){
 const candidates=[];const local=v();model.updateMatrixWorld(true);root.updateMatrixWorld(true)
 model.traverse(mesh=>{
  if(!mesh.isSkinnedMesh||!String(mesh.material?.name).includes('Sneaker'))return
  const p=mesh.geometry.getAttribute('position');if(!p)return
  for(let i=0;i<p.count;i++){
   mesh.getVertexPosition(i,local);mesh.localToWorld(local);root.worldToLocal(local)
   if(local.y<.065)candidates.push({mesh,index:i,y:local.y,x:local.x,z:local.z})
  }
 })
 // Keep at most four lowest points in each foot's longitudinal bins.
 const bins=new Map();for(const c of candidates){const key=(c.x<0?'R':'L')+':'+Math.floor(c.z/.045);const a=bins.get(key)||[];a.push(c);a.sort((x,y)=>x.y-y.y);if(a.length>3)a.pop();bins.set(key,a)}
 return [...bins.values()].flat().slice(0,72)
}
export function footGroundCorrection(model,surface,contacts=[],flightAllowance=null){
 let correction=0
 if(contacts.length){if(flightAllowance!==null)correction=-Infinity;const point=v();for(const {mesh,index} of contacts){mesh.getVertexPosition(index,point);mesh.localToWorld(point);correction=Math.max(correction,surface(point.x,point.z)-point.y)}return Math.min(.14,Math.max(flightAllowance===null?0:-.10,correction+(correction<0?(flightAllowance??0):-.002)))}
 for(const side of ['L','R']){
  const foot=model.getObjectByName('Foot'+side)
  if(!foot)continue
  const a=foot.getWorldPosition(v())
  correction=Math.max(correction,surface(a.x,a.z)-(a.y-.023))
 }
 return Math.min(.16,correction)
}
