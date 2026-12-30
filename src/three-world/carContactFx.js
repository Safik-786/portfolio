import * as THREE from 'three'
import {intersectContactMesh,warmContactRayMesh} from './contactRayIndex.js'

const MAX_MARKS=6,MARK_VERTICES=240,MAX_SPARKS=96
const clamp=THREE.MathUtils.clamp
const random=n=>((Math.sin(n*127.1+311.7)*43758.5453123)%1+1)%1

// Cast onto the actual continuous coachwork, rather than putting a floating
// flat rectangle at the oversized collision box. The tiny surface offset
// keeps the shallow scrape visible without z-fighting.
function contactMeshes(car){
 const shell=car.coachwork?.contactMesh??car.coachwork?.mesh
 if(!shell)return []
 const imported=car.exterior??car.licensedExterior
 const effectiveVisible=o=>{for(let p=o;p&&p!==car.body;p=p.parent)if(!p.visible)return false;return true}
 return car.coachwork?.contactMesh?[...new Set([shell,...(car.coachwork.contactMeshes??[]),...(Array.isArray(imported)?imported:imported&&!imported.isMesh?Object.values(imported):[])])].filter(o=>o?.isMesh&&effectiveVisible(o)&&!o.material?.transparent):[shell]
}
function surfacePoint(car,side,a,y,candidates){
 if(!candidates.length)return null
 const sideHit=side==='left'||side==='right'
 const sign=side==='left'||side==='rear'?-1:1
 const start=sideHit?new THREE.Vector3(sign*2,y,a):new THREE.Vector3(a,y,sign*3.1)
 const end=sideHit?new THREE.Vector3(0,y,a):new THREE.Vector3(a,y,0)
 car.body.localToWorld(start);car.body.localToWorld(end)
 const ray=new THREE.Raycaster(start,end.clone().sub(start).normalize(),0,start.distanceTo(end))
 // Imported grilles, bumpers and dark fascia are separate visible panels.
 // Choose the first real opaque surface, rather than tracing the hidden
 // simulation hull through a hole in a real bumper.
 let hit=null
 for(const mesh of candidates){const candidate=intersectContactMesh(ray,mesh);if(candidate&&(!hit||candidate.distance<hit.distance))hit=candidate}
 if(!hit)return null
 const p=car.body.worldToLocal(hit.point.clone())
 // coachwork.mesh is the body-local shell. Use its actual triangle normal
 // to offset the trace and keep the strip tangent to curved panels.
 const outward=sideHit?new THREE.Vector3(sign,0,0):new THREE.Vector3(0,0,sign)
 const normal=hit.face?.normal.clone()??outward.clone()
 if(hit.face){const relative=car.body.matrixWorld.clone().invert().multiply(hit.object.matrixWorld);normal.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(relative))}
 if(normal.dot(outward)<0)normal.negate()
 normal.normalize();p.addScaledVector(normal,.006)
 return {point:p,normal}
}
function scratchMark(car,event){
 const coachwork=car.coachwork
 if(!coachwork?.mesh||!coachwork.section)return null
 const side=event.side,sideHit=side==='left'||side==='right',sign=side==='left'||side==='rear'?-1:1
 // Contact is evaluated in the newly moved car pose, before renderer.updateMatrixWorld().
 car.body.updateWorldMatrix(true,true)
 const geometry=coachwork.mesh.geometry
 if(!geometry.boundingBox)geometry.computeBoundingBox()
 const bounds=geometry.boundingBox
 const length=clamp(.26+event.strength*.48+Math.min(event.slipSpeed,.8)*.08,.28,.86)
 const raw=sideHit?event.localZ/car.body.scale.z:event.localX/car.body.scale.x
 const sectionZ=sideHit?0:(sign>0?bounds.max.z:bounds.min.z)
 const edge=sideHit?null:coachwork.section(sectionZ)
 const min=sideHit?bounds.min.z+.06:-edge.w*.80,max=sideHit?bounds.max.z-.06:edge.w*.80
 const center=clamp(raw,min+length/2,max-length/2)
 const baseY=a=>{
  const d=sideHit?coachwork.section(a):edge
  return sideHit?THREE.MathUtils.lerp(d.flank+.025,d.shoulder,.36):THREE.MathUtils.lerp(d.bot,d.sideTop,.43)
 }
 const candidates=contactMeshes(car),positions=[],colors=[],anchor=surfacePoint(car,side,center,baseY(center),candidates)?.point
 // Several irregular parallel hairline scuffs, tapering to points. Dark
 // displaced paint and a narrow exposed primer line look like abrasion,
 // rather than emissive damage or stickers.
 for(let stroke=0;stroke<4;stroke++){
  const shift=(stroke-1.5)*.027,span=length*(.62+random(event.id*23+stroke)*.38)
  const offset=(random(event.id*13+stroke)-.5)*length*.20
  const shade=stroke===1?[.66,.68,.66]:stroke===2?[.23,.235,.225]:stroke===0?[.43,.45,.43]:[.34,.35,.33]
  let prior=null
  for(let k=0;k<=9;k++){
   const t=k/9,a=clamp(center+offset+(t-.5)*span,min,max)
   const y=baseY(a)+shift+Math.sin(t*Math.PI*2+stroke)*.008
   const half=(stroke===1?.0055:.0038)*Math.sin(Math.PI*t)+.0008
   const hit=surfacePoint(car,side,a,y,candidates)
   if(!hit){prior=null;continue}
   if(prior){
    const delta=hit.point.clone().sub(prior.hit.point),distance=delta.length()
    // Never bridge a wheel-arch hole, sharp discontinuity or another face.
    // A centerline ray per sample plus a tangent-plane width avoids the
    // two edge rays striking different folded panels and creating polygons.
    if(distance>.0005&&distance<Math.max(.095,span/9*1.65)&&hit.normal.dot(prior.hit.normal)>.55){
     const normal=hit.normal.clone().add(prior.hit.normal).normalize()
     const width=delta.normalize().cross(normal)
     if(width.lengthSq()>1e-8){
      width.normalize()
      const a0=prior.hit.point.clone().addScaledVector(width,-prior.half),a1=prior.hit.point.clone().addScaledVector(width,prior.half)
      const b0=hit.point.clone().addScaledVector(width,-half),b1=hit.point.clone().addScaledVector(width,half)
      for(const p of [a0,a1,b0,b0,a1,b1]){positions.push(...p.toArray());colors.push(...shade)}
     }
    }
   }
   prior={hit,half}
  }
 }
 return {positions,colors,anchor}
}
function makeScratchState(car,material){
 const geometry=new THREE.BufferGeometry()
 const positions=new Float32Array(MAX_MARKS*MARK_VERTICES*3),colors=new Float32Array(positions.length)
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage))
 geometry.setDrawRange(0,0)
 const mesh=new THREE.Mesh(geometry,material);mesh.name='Persistent scraped coachwork';mesh.frustumCulled=false;mesh.visible=false
 car.body.add(mesh)
 return {car,mesh,geometry,positions,colors,marks:[],seen:car.impactId??0,epoch:car.damageEpoch??0}
}
function refreshScratch(state){
 let offset=0
 for(const mark of state.marks){
  const count=Math.min(mark.positions.length,state.positions.length-offset)
  state.positions.set(mark.positions.slice(0,count),offset)
  state.colors.set(mark.colors.slice(0,count),offset);offset+=count
 }
 state.geometry.setDrawRange(0,offset/3);state.geometry.attributes.position.needsUpdate=true;state.geometry.attributes.color.needsUpdate=true
 state.mesh.visible=offset>0
}

// A finite world-space particle pool and one batched scratch mesh per car.
// Called by the normal renderer update (possibly twice in a frame); event
// ids prevent duplicate impact bursts, and time-based lifetime prevents
// refresh-rate-dependent fire. All resources are ordinary Three objects.
export function makeCarContactFx(group,cars,roadHeight,railContact=()=>true){
 const scratchMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.22,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,depthWrite:false})
 const states=cars.map(car=>{for(const mesh of contactMeshes(car))warmContactRayMesh(mesh);return makeScratchState(car,scratchMaterial)})
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(MAX_SPARKS*6),intensity=new Float32Array(MAX_SPARKS*2)
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
 geometry.setAttribute('intensity',new THREE.BufferAttribute(intensity,1).setUsage(THREE.DynamicDrawUsage))
 geometry.setDrawRange(0,0)
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`
   attribute float intensity;varying float glow;
   void main(){glow=intensity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader:`
   varying float glow;
   void main(){if(glow<.01)discard;gl_FragColor=vec4(mix(vec3(1.0,.22,.015),vec3(1.0,.94,.67),glow),glow);
   #include <colorspace_fragment>
   }
  `
 })
 const streaks=new THREE.LineSegments(geometry,material);streaks.name='Brief collision spark trails';streaks.frustumCulled=false;streaks.visible=false;group.add(streaks)
 let particles=[],lastTime=null,released=false
 function spawn(car,event,point){
  // Soft low-speed contact can scuff paint without manufacturing sparks.
  if(event.normalSpeed<2.1&&event.slipSpeed<3.5)return
  const origin=point?car.body.localToWorld(point.clone()):group.localToWorld(new THREE.Vector3(event.pointX,roadHeight(event.pointX,event.pointZ)+.34,event.pointZ))
  group.worldToLocal(origin)
  const nx=event.normalX,nz=event.normalZ,tx=event.tangentX||0,tz=event.tangentZ||0
  const power=clamp(.35+event.strength*.65,.35,1),count=Math.round(8+power*15)
  for(let i=0;i<count;i++){
   const r=random(event.id*97+i+1),s=random(event.id*71+i+29),t=random(event.id*41+i+7)
   // Sparks eject away from the abrasion, trailing opposite tangential
   // motion with small irregular side scatter and a brief gravity arc.
   const sideways=(s-.5)*2.2,trail=1.1+power*(1.8+r*3)
   const velocity=new THREE.Vector3(nx*(.35+r)-tx*trail-nz*sideways,.5+t*2.3*power,nz*(.35+r)-tz*trail+nx*sideways)
   particles.push({car,p:origin.clone().add(new THREE.Vector3((s-.5)*.045,(t-.5)*.05,(r-.5)*.045)),velocity,age:0,life:.12+r*.27+power*.04,power})
  }
  if(particles.length>MAX_SPARKS)particles.splice(0,particles.length-MAX_SPARKS)
 }
 function update(time=performance.now()*.001){
  if(released)return
  const elapsed=lastTime===null?0:Math.max(0,time-lastTime),dt=Math.min(.075,elapsed)
  lastTime=time
  if(elapsed>.50)particles.length=0 // No stale sparks when resuming a suspended tab.
  // Existing particles age before new events so a new impact is visible
  // immediately, even if the renderer invokes update twice at one time.
  for(const p of particles){
   p.age+=dt;p.velocity.y-=9.8*dt;p.p.addScaledVector(p.velocity,dt)
  }
  particles=particles.filter(p=>p.age<p.life)
  for(const state of states){
   const {car}=state
   if(state.epoch!==(car.damageEpoch??0)){
    state.epoch=car.damageEpoch??0;state.marks.length=0;refreshScratch(state);particles=particles.filter(p=>p.car!==car);state.seen=car.impactId??0
   }
   // Body-local scratches on a scissor door are only drawn once it is
   // fully closed; keep them from floating while the articulated skin lifts.
   state.mesh.visible=state.geometry.drawRange.count>0&&!(car.scissorDoorMotion?.progress>0)
   const event=car.lastImpact
   if(!event||event.id===state.seen)continue
   state.seen=event.id
   // Pedestrian openings keep the road boundary but have no metal barrier
   // to scrape against. Vehicle-to-vehicle impacts remain physical.
   if(event.kind==='road'&&!railContact(event.pointX,event.pointZ))continue
   const mark=scratchMark(car,event)
   if(mark?.positions.length){
    state.marks.push(mark);if(state.marks.length>MAX_MARKS)state.marks.shift();refreshScratch(state)
   }
   spawn(car,event,mark?.anchor)
  }
  let i=0
  for(const p of particles){
   const fade=(1-p.age/p.life)*p.power,tail=p.p.clone().addScaledVector(p.velocity,-(.018+.023*fade))
   positions.set(p.p.toArray(),i*6);positions.set(tail.toArray(),i*6+3)
   intensity[i*2]=Math.min(1,fade*1.3);intensity[i*2+1]=fade*.17;i++
  }
  geometry.setDrawRange(0,i*2);geometry.attributes.position.needsUpdate=geometry.attributes.intensity.needsUpdate=true
  streaks.visible=i>0
 }
 return {update,dispose(){
  if(released)return;released=true;particles.length=0
  group.remove(streaks);geometry.dispose();material.dispose()
  for(const state of states){state.car.body.remove(state.mesh);state.geometry.dispose()}
  scratchMaterial.dispose()
 }}
}
