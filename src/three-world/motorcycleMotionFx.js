import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const smooth=THREE.MathUtils.smoothstep,clamp=THREE.MathUtils.clamp
const up=new THREE.Vector3(0,1,0)
const ring=(()=>{
 const a=new THREE.RingGeometry(.069,.23,40),b=a.clone()
 a.rotateY(Math.PI/2).translate(.069,0,0);b.rotateY(Math.PI/2).translate(-.069,0,0)
 const merged=mergeGeometries([a,b],false);a.dispose();b.dispose();return merged
})()
const radial=(()=>{
 const n=64,rgba=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1,r=Math.hypot(u,v),a=Math.max(0,1-r*r)
  rgba.set([16,19,21,Math.round(a*a*122)],(y*n+x)*4)
 }
 const t=new THREE.DataTexture(rgba,n,n);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t
})()
const shadowPlane=new THREE.PlaneGeometry(1,1);shadowPlane.rotateX(-Math.PI/2)
const shadowMat=new THREE.MeshBasicMaterial({name:'Grounded motorcycle contact shadows',map:radial,transparent:true,depthWrite:false,opacity:.58,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:false})
export function makeMotorcycleMotionFx(rig,wheels){
 const shadow=new THREE.InstancedMesh(shadowPlane,shadowMat,3);shadow.name='Grounded tire and underbody contact shadows';rig.add(shadow)
 const blurMaterial=new THREE.MeshBasicMaterial({name:'Speed-dependent wheel spoke blur',color:0x31343a,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})
 const blur=wheels.map(w=>{const m=new THREE.Mesh(ring,blurMaterial);m.name='Local rotating spoke blur';m.visible=false;w.pivot.add(m);return m})
 const dummy=new THREE.Object3D()
 return {shadow,blur,blurMaterial,dummy,front:0,rear:0,frontV:0,rearV:0,lastSpeed:0,shadowSized:false,targets:wheels.map(()=>new THREE.Vector3())}
}
// Stable bounded critically damped visual travel (metres), not a fake
// vehicle physics simulation. Collision, speed, steering and wheelbase stay
// unchanged. Preserve the pre-suspension wheel-center poses.
export function updateSuspension(car,dt){
 const fx=car.motionFx;if(!fx)return
 dt=clamp(Number.isFinite(dt)?dt:0,0,.05)
 if(Math.abs(car.speed)<.15||car.speed<0||(car.reverseBlend??0)>.01||dt===0){
  fx.front=fx.rear=fx.frontV=fx.rearV=0;fx.lastSpeed=car.speed;return
 }
 const accel=clamp((car.speed-fx.lastSpeed)/dt,-12,12);fx.lastSpeed=car.speed
 const frontTarget=clamp(-accel*.0032+(car.braking?.012:0),-.007,.040)
 const rearTarget=clamp(accel*.0026,-.007,.029)
 fx.frontV+=(85*(frontTarget-fx.front)-18*fx.frontV)*dt
 fx.rearV+=(85*(rearTarget-fx.rear)-18*fx.rearV)*dt
 fx.front=clamp(fx.front+fx.frontV*dt,-.008,.045)
 fx.rear=clamp(fx.rear+fx.rearV*dt,-.008,.045)
}
export function updateMotorcycleEffects(car,groundY,frontGround,backGround,wheelbase){
 const fx=car.motionFx;if(!fx)return
 const slope=Math.atan2(frontGround-backGround,wheelbase)
 // Keep tire shadows on the sampled road plane. No lights, no HDR or full
 // screen blur; one batched shadow draw per motorcycle.
 const place=(i,z,y,w,l)=>{
  fx.dummy.position.set(0,y-groundY+.009,z);fx.dummy.rotation.set(-slope,0,0)
  fx.dummy.scale.set(w,1,l);fx.dummy.updateMatrix();fx.shadow.setMatrixAt(i,fx.dummy.matrix)
 }
 place(0,-wheelbase/2,backGround,.32,.43);place(1,wheelbase/2,frontGround,.32,.43)
 place(2,0,(frontGround+backGround)/2,.55,2.01)
 fx.shadow.instanceMatrix.needsUpdate=true
 if(!fx.shadowSized){fx.shadow.computeBoundingSphere();fx.shadow.boundingSphere.radius+=.75;fx.shadowSized=true}
 const alpha=smooth(Math.abs(car.speed),5,27)*.22
 fx.blurMaterial.opacity=alpha
 for(const m of fx.blur)m.visible=alpha>.015
}
export function fitShockToDelta(shock,delta){
 const d=shock.scratch.copy(shock.baseAxis).add(delta),length=d.length()
 if(length<.001)return
 shock.root.quaternion.setFromUnitVectors(up,d.multiplyScalar(1/length))
 shock.root.scale.y=clamp(length/shock.restLength,.84,1.16)
}
