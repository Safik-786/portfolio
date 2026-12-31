import {isAppleMobile} from './deviceProfile.js'
import {stationSeatRoot} from './stationSeatPose.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {captureRidePose,restoreRidePose,applyRiderPose,footGroundCorrection,collectSoleContacts,captureSkiFootPlant} from './riderPose.js'
import {makeNaturalGait} from './naturalGait.js'
import {makeRelaxedHands} from './relaxedHands.js'
import {makeNaturalFace} from './naturalFace.js'
import {createTempleAttire} from './templeAttire.js'

// Re-style the original rigged CC0 mesh without changing its skeleton or clips.
// The source has shorts: re-material the lower-leg triangles as denim, and
// gently widen the silhouette in bind space so it retains its original skinning.
function styleOutfit(model) {
  const denimColor=0x4978ac, white=0xf9f9f6, navy=0x1d3555, red=0xbc303b
  const clone=(source,color)=>{const m=source.clone();m.color.setHex(color);m.roughness=.85;return m}
  const split=(mesh,materials,classify)=>{
    const geo=mesh.geometry, pos=geo.getAttribute('position'), idx=geo.getIndex()
    if(!idx)return
    const groups=materials.map(()=>[])
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
      const y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3
      const x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3
      const z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3
      groups[classify(x,y,z)].push(a,b,c)
    }
    geo.clearGroups();let offset=0
    for(let i=0;i<groups.length;i++){if(groups[i].length){geo.addGroup(offset,groups[i].length,i);offset+=groups[i].length}}
    geo.setIndex(groups.flat());mesh.material=materials
  }
  const widen=(geometry,all)=>{
    const p=geometry.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      if(!all&&(y<.2||y>1.82))continue
      const x=p.getX(i),z=p.getZ(i),center=Math.sign(x)*.30
      const amount=all?THREE.MathUtils.lerp(1.28,1.08,THREE.MathUtils.clamp((y-1.65)/1.0,0,1)):1.28
      p.setXYZ(i,center+(x-center)*amount,y,.05+(z-.05)*amount)
    }
    p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere()
  }
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||Array.isArray(mesh.material))return
    const material=mesh.material
    switch(material.name){
            case 'Hair': {
        material.color.setHex(0x08090b);material.roughness=.98;material.metalness=0
        const p=mesh.geometry.getAttribute('position')
        for(let i=0;i<p.count;i++){
          const y=p.getY(i)
          if(y>4.51){const t=THREE.MathUtils.clamp((y-4.51)/.34,0,1);p.setXYZ(i,p.getX(i)*(1-.13*t),4.51+(y-4.51)*.86,-.075+(p.getZ(i)+.075)*(1-.13*t))}
        }
        p.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere()
        break
      }
      case 'Shirt': material.color.setHex(white);material.roughness=.9;break
      case 'Pants': material.color.setHex(denimColor);material.roughness=.9;widen(mesh.geometry,true);break
      case 'Skin': split(mesh,[material,clone(material,denimColor)],(_x,y)=>y<1.9?1:0);widen(mesh.geometry,false);break
      case 'Eyes': // This mesh also contains the original footwear, below the ankle.
        split(mesh,[material,clone(material,white),clone(material,navy),clone(material,red)],(x,y,z)=>{
          if(y>.42)return 0
          if(y<.035)return 2
          if(y>.065&&y<.11&&z<-.035&&Math.abs(x)>.34)return 3
          if(y>.11&&y<.16&&z<-.035&&Math.abs(x)>.34)return 2
          return 1
        });break
      case 'Socks': material.color.setHex(white);material.roughness=.85;break
    }
  })
}

// A fitted six-panel cap with a curved bill and understated contrast trim.
// Built in model-space and parented to the Head bone, not the camera.
function makeCap() {
  const hat=new THREE.Group();hat.name='Low-profile navy cap'
  const fabric=new THREE.MeshStandardMaterial({color:0x26364a,roughness:1,metalness:0})
  const stitch=new THREE.MeshStandardMaterial({color:0x36455a,roughness:1})
  const badgeMaterial=new THREE.MeshStandardMaterial({color:0xa6a6a3,roughness:1})
  const add=(geo,material,x=0,y=0,z=0)=>{
    const mesh=new THREE.Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;hat.add(mesh);return mesh
  }
  // Low-profile fabric crown: approximately the width of the original head.
  const crown=add(new THREE.SphereGeometry(1,40,20,0,Math.PI*2,0,Math.PI/2),fabric)
  crown.scale.set(.267,.23,.326)
  const band=add(new THREE.CylinderGeometry(1,1,.042,40,1,true),fabric,0,-.007,0)
  band.scale.set(.267,1,.326);band.material.side=THREE.DoubleSide
  // Short fitted curved visor, narrower than the head, with a modest projection.
  const visor=new THREE.Shape()
  visor.moveTo(-.215,.17);visor.quadraticCurveTo(-.30,.34,-.255,.43)
  visor.quadraticCurveTo(0,.55,.255,.43);visor.quadraticCurveTo(.30,.34,.215,.17)
  visor.quadraticCurveTo(0,.23,-.215,.17)
  const billGeometry=new THREE.ExtrudeGeometry(visor,{depth:.016,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.009,bevelThickness:.007,curveSegments:20})
  const bill=add(billGeometry,fabric,0,-.018,0);bill.rotation.x=Math.PI/2
  const rim=add(new THREE.TorusGeometry(1,.009,6,48),stitch,0,-.026,0)
  rim.rotation.x=Math.PI/2;rim.scale.set(.267,.326,.7)
  const top=add(new THREE.SphereGeometry(.023,12,8),fabric,0,.231,0);top.scale.y=.4
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3,points=[]
    for(let j=0;j<=14;j++){const t=(j/14)*Math.PI/2;points.push(new THREE.Vector3(.268*Math.sin(t)*Math.cos(angle),.231*Math.cos(t),.327*Math.sin(t)*Math.sin(angle)))}
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.0028,4,false),stitch)
  }
  // Tiny toned-down embroidered mark, no bright band.
  add(new RoundedBoxGeometry(.052,.029,.009,3,.006),badgeMaterial,0,.102,.294)
  return hat
}
function attachCap(model){
  const head=model.getObjectByName('Head')
  if(!head)return null
  const cap=makeCap();cap.position.set(0,4.595,-.075)
  model.add(cap);model.updateMatrixWorld(true);head.attach(cap)
  return cap
}

// A visible fallback remains available during asset loading or if it fails.
export function makePlayer() {
  const root = new THREE.Group(), fallback = new THREE.Group()
  root.add(fallback)
  const mat = c => new THREE.MeshStandardMaterial({color:c,roughness:.8})
  const skin=mat(0xb6815d), hair=mat(0x08090b), shirt=mat(0xf9f9f6), jeans=mat(0x4978ac), shoes=mat(0xf9f9f6)
  const part=(parent,m,x,y,z,w,h,d)=>{
    const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d)*.25),m)
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
  }
  part(fallback,shirt,0,1.16,0,.4,.54,.23)
  part(fallback,jeans,0,.84,0,.38,.23,.21)
  part(fallback,skin,0,1.58,0,.25,.29,.24)
  part(fallback,hair,0,1.73,-.015,.27,.13,.26)
  const fallbackCap=makeCap();fallbackCap.scale.setScalar(.51);fallbackCap.position.set(0,1.735,-.015);fallback.add(fallbackCap)
  const prayerCap=new THREE.Mesh(new RoundedBoxGeometry(.278,.078,.27,5,.026),mat(0xfcfcf8));prayerCap.position.set(0,1.79,-.015);prayerCap.visible=false;fallback.add(prayerCap)
  const fallbackKurta=part(fallback,shirt,0,.91,0,.43,.49,.25);fallbackKurta.visible=false
  const limbs=[]
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.25,1.37,0);fallback.add(arm)
    part(arm,shirt,0,-.16,0,.14,.32,.14);part(arm,skin,0,-.4,0,.105,.23,.105)
    const leg=new THREE.Group();leg.position.set(side*.105,.82,0);fallback.add(leg)
    part(leg,jeans,0,-.35,0,.197,.71,.205);const sneaker=part(leg,shoes,0,-.75,.075,.20,.14,.31),sole=part(leg,mat(0x1d3555),0,-.80,.075,.201,.035,.311),trim=part(leg,mat(0xbc303b),side*.10,-.745,.025,.012,.025,.105)
    const bare=part(leg,skin,0,-.755,.064,.13,.112,.24);bare.visible=false
    limbs.push({arm,leg,side,footwear:[sneaker,sole,trim],bare})
  }
  let released=false,mixer=null,active=null,phase=0,model=null,ridePose=null,restPose=null,realistic=false,soleContacts=[],skiFootPlant=null,naturalGait=null,handRelaxer=null,naturalFace=null,lastState='Idle',strideScale=1,groundOffset=0,templeAttire=false,templeVariant=null,religiousAttire=null
  const actions={}
  const releaseModel=obj=>{
    obj.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}})
  }
  // Vehicle IK is a temporary override, never a source pose for locomotion.
  const resetLocomotion=(state='Idle')=>{
    naturalFace?.restore()
    handRelaxer?.restore()
    naturalGait?.reset(state)
    ridePose=null;phase=0;lastState=state;groundOffset=0
    fallback.position.y=0
    for(const l of limbs){l.arm.rotation.set(0,0,0);l.leg.rotation.set(0,0,0)}
    if(!mixer)return
    mixer.stopAllAction()
    if(restPose)restoreRidePose(restPose)
    active=actions[state]||actions.Idle
    if(active){active.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();mixer.update(0)}
    model.updateMatrixWorld(true)
    naturalGait?.apply(state,0)
    handRelaxer?.apply(state,state==='Run'?3.6:state==='Walk'?1.65:0,0,true)
  }
  function setReligiousAttire(style){
    const next=style==='temple'||style==='mosque'?style:null
    if(next===religiousAttire)return false
    religiousAttire=next
    const value=Boolean(next),mosque=next==='mosque'
    templeAttire=value
    shirt.color.setHex(next==='temple'?0xe5781a:mosque?0xfcfcf8:0xf9f9f6);jeans.color.setHex(value?(mosque?0xfcfcf8:0xf6f2e8):0x4978ac)
    fallbackKurta.visible=value;fallbackCap.visible=!value;prayerCap.visible=mosque
    for(const l of limbs){for(const o of l.footwear)o.visible=!value;l.bare.visible=value}
    templeVariant?.set(value,next)
    if(model&&!templeVariant){model.visible=!value;fallback.visible=value}
    groundOffset=0
    return true
  }
  function setTempleAttire(value){return setReligiousAttire(value?'temple':null)}
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  function installModel(gltf,detail){
    if(released){releaseModel(gltf.scene);return}
    model=gltf.scene;realistic=detail
    if(!detail)styleOutfit(model)
    model.updateMatrixWorld(true)
    const bounds=new THREE.Box3().setFromObject(model,true),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3())
    if(!Number.isFinite(size.y)||size.y<.001){releaseModel(model);model=null;if(detail)loadLegacy();return}
    const scale=1.78/size.y;strideScale=scale
    templeVariant=detail?createTempleAttire(model):null
    if(!detail)attachCap(model)
    model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale)
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}})
    root.add(model);model.updateMatrixWorld(true);fallback.visible=templeAttire&&!templeVariant;model.visible=!fallback.visible;templeVariant?.set(templeAttire,religiousAttire)
    restPose=captureRidePose(model)
    naturalGait=detail?makeNaturalGait(model,root):null
    handRelaxer=detail?makeRelaxedHands(model,root):null
    naturalFace=detail?makeNaturalFace(model):null
    soleContacts=detail?collectSoleContacts(model,root):[]
    mixer=new THREE.AnimationMixer(model)
    // Blend the sprint capture with its phase-aligned walking counterpart.
    // Both source clips begin with the same alternating stride. Preserve
    // running cadence while shortening the exaggerated high heel kick.
    function relaxedJog(run,walk,boost=false){
      const clip=run.clone(),rotation=new THREE.Quaternion(),grounded=new THREE.Quaternion()
      const walkTracks=new Map(walk.tracks.map(t=>[t.name,t]))
      for(const track of clip.tracks){
        if(track.name==='Hips.position'){
          const values=track.values
          let average=0;for(let i=1;i<values.length;i+=3)average+=values[i]
          average/=values.length/3
          for(let i=0;i<values.length;i+=3){values[i]*=.8;values[i+1]=average-.012+(values[i+1]-average)*(boost?.78:.55)}
        }else if(/^(Left|Right)(UpLeg|Leg|Foot|ToeBase|Arm|ForeArm)\.quaternion$/.test(track.name)){
          const counterpart=walkTracks.get(track.name);if(!counterpart)continue
          const sampler=counterpart.createInterpolant(new Float32Array(4))
          const amount=boost?(/Leg|Foot|ToeBase/.test(track.name)?.10:.08):(/Leg|Foot|ToeBase/.test(track.name)?.39:.23)
          for(let i=0;i<track.times.length;i++){
            rotation.fromArray(track.values,i*4)
            grounded.fromArray(sampler.evaluate(track.times[i]/clip.duration*walk.duration))
            rotation.slerp(grounded,amount).normalize().toArray(track.values,i*4)
          }
        }
      }
      return clip
    }
    const names=detail?{Idle:'Idle',Walk:'Walk',Run:'Run',Sitting:'Sit idle (chair)'}:{Idle:'Man_Idle',Walk:'Man_Walk',Run:'Man_Run',Sitting:'Man_Sitting'}
    for(const [state,name] of Object.entries(names)){
      const clip=gltf.animations.find(a=>a.name===name)
      if(clip){const walk=detail&&state==='Run'?gltf.animations.find(a=>a.name==='Walk'):null;actions[state]=mixer.clipAction(walk?relaxedJog(clip,walk):clip)}
    }
    const sprintClip=gltf.animations.find(a=>a.name===names.Run),walkClip=gltf.animations.find(a=>a.name===names.Walk)
    if(sprintClip){const boosted=detail&&walkClip?relaxedJog(sprintClip,walkClip,true):sprintClip.clone();boosted.name='Boost sprint';actions.Boost=mixer.clipAction(boosted)}
    resetLocomotion()
    skiFootPlant=detail?captureSkiFootPlant(model,root,soleContacts):null
  }
  function loadLegacy(){if(!released)loader.load(new URL('./assets/casual-man.glb',import.meta.url).href,gltf=>installModel(gltf,false),undefined,()=>{/* visible primitive fallback */})}
  loader.load(isAppleMobile()?new URL('./assets/realistic-man-ios.glb',import.meta.url).href:new URL('./assets/realistic-man.glb',import.meta.url).href,gltf=>installModel(gltf,true),undefined,loadLegacy)
  return {root,resetLocomotion,placeStationSeat(seat){const p=stationSeatRoot(seat,model&&model.visible?(realistic?'realistic':'legacy'):'fallback');root.position.set(p.x,p.y,p.z);root.rotation.set(0,p.heading,0)},setTempleAttire,setReligiousAttire,get religiousAttire(){return religiousAttire},get templeAttire(){return religiousAttire==='temple'},update(dt,speed,reduce,seated=false,rideTargets=null,surface=null){
    const state=seated||rideTargets?'Sitting':speed<.08?'Idle':speed>4.45?'Boost':speed>(realistic?(['Run','Boost'].includes(lastState)?2.25:2.65):4.1)?'Run':'Walk'
    lastState=state
    naturalFace?.restore()
    if(mixer&&!(templeAttire&&!templeVariant)){
      if(rideTargets&&actions.Sitting){
        if(!ridePose){
          resetLocomotion('Sitting');mixer.update(.4);model.updateMatrixWorld(true);ridePose=captureRidePose(model)
        }
        applyRiderPose(model,root,ridePose,rideTargets,skiFootPlant)
        naturalFace?.apply(dt,reduce)
        return
      }
      if(ridePose)resetLocomotion(state)
      handRelaxer?.restore()
      naturalGait?.restore()
      const next=actions[state]||actions.Idle
      if(next&&next!==active){const previous=active;const moving=state==='Walk'||state==='Run'||state==='Boost';const movingBefore=previous===actions.Walk||previous===actions.Run||previous===actions.Boost;const stride=realistic&&moving&&movingBefore?previous.time/previous.getClip().duration:0;previous?.fadeOut(.22);next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).fadeIn(.22).play();if(stride)next.time=(stride%1)*next.getClip().duration;active=next}
      if(active){const nominal=realistic?(state==='Boost'?3.713:state==='Run'?3.1:1.515)*strideScale:((state==='Run'||state==='Boost')?3.6:3);const target=state==='Idle'||state==='Sitting'?1:THREE.MathUtils.clamp(speed/nominal,.12,state==='Boost'?1.75:1.25);active.timeScale=THREE.MathUtils.lerp(active.timeScale,target,1-Math.exp(-Math.max(dt,0)*18))}
      mixer.update(reduce&&state==='Idle'?0:dt)
      naturalFace?.apply(dt,reduce)
      naturalGait?.apply(state==='Boost'?'Run':state,dt)
      handRelaxer?.apply(state==='Boost'?'Run':state,speed,dt)
      if(surface&&!seated){
        root.updateMatrixWorld(true)
        const target=footGroundCorrection(model,surface,templeAttire&&templeVariant?.contacts.length?templeVariant.contacts:soleContacts,realistic&&(state==='Run'||state==='Boost')?.025:null)
        // On descent, soften the correction instead of dropping the pelvis
        // by a frame-sized jump. Always honor upward sole clearance at a step.
        const blended=THREE.MathUtils.lerp(groundOffset,target,1-Math.exp(-dt*22))
        groundOffset=target>0?Math.max(target,blended):Math.max(target,blended,-.055)
        root.position.y+=groundOffset;root.updateMatrixWorld(true)
      }else groundOffset=0
    }else{
      phase+=dt*(speed>4.1?12:8)
      const amp=state==='Idle'||state==='Sitting'?0:Math.min(.8,speed*.19)
      for(const l of limbs){l.leg.rotation.x=seated||rideTargets?-Math.PI/2:Math.sin(phase)*amp*l.side;l.arm.rotation.x=rideTargets?-1.15:seated?-.45:-Math.sin(phase)*amp*l.side*.75}
      fallback.position.y=seated||rideTargets?-.39:state==='Idle'?0:Math.abs(Math.sin(phase))*.025
    }
  },release(){released=true;templeVariant?.release();mixer?.stopAllAction();if(model)mixer?.uncacheRoot(model)}}
}
