import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMotorcycles,updateMotorcyclePose} from '../src/three-world/motorcycleGeometry.js'
import {MOTORCYCLE_HOMES} from '../src/three-world/roadLayout.js'
const scene=new THREE.Group(),bikes=makeMotorcycles(scene,MOTORCYCLE_HOMES),center=w=>w.pivot.getWorldPosition(new THREE.Vector3())
for(const b of bikes){
 b.x=0;b.z=0;b.steer=0;b.heading=.45;b.speed=0;updateMotorcyclePose(b,2,2.1,1.9,0)
 const initial=b.wheels.map(center),front=b.wheels.find(w=>w.front)
 b.speed=16;updateMotorcyclePose(b,2,2.1,1.9,0)
 for(let i=0;i<30;i++){b.speed-=.12;b.braking=true;updateMotorcyclePose(b,2,2.1,1.9,1/60)}
 assert(b.motionFx.front>.012&&b.motionFx.front<=.045,'braking forks visibly compress, bounded')
 assert(b.body.position.y<0&&b.lowerFork.position.length()>.001,'telescopic sleeve follows axle')
 for(const [i,w] of b.wheels.entries())assert(center(w).distanceTo(initial[i])<1e-5,'wheel centers remain precisely on original road pose')
 assert(b.motionFx.shadow.isInstancedMesh&&b.motionFx.shadow.count===3&&b.motionFx.shadow.boundingSphere.radius<3,'one bounded shadow batch, no global light')
 const m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3()
 b.motionFx.shadow.getMatrixAt(1,m);m.decompose(p,q,scale);assert(Math.abs(p.y-.109)<1e-5&&Math.abs(p.z-.7325)<1e-5,'front shadow follows road slope')
 assert(b.motionFx.blur.every(o=>o.visible)&&b.motionFx.blurMaterial.opacity<=.22,'subtle local wheel blur, not fullscreen')
 b.speed=0;b.braking=false;updateMotorcyclePose(b,2,2.1,1.9,1/60)
 assert.equal(b.motionFx.front,0);assert.equal(b.body.position.y,0);assert(b.motionFx.blur.every(o=>!o.visible));assert(front.pivot.position.distanceTo(front.restPosition)<1e-8)
 b.speed=-.8;b.reverseBlend=1;updateMotorcyclePose(b,2,2.1,1.9,1/60);assert.equal(b.motionFx.front,0,'no suspension displacement during foot-powered reverse')
 console.log('PASS',b.label,'bounded spring compression, exact wheel-center support, local shadows and speed-gated spoke blur')
}

// Every famous-place rental is a cloned motorcycle. Its mutable motion
// state must never reference the tower template, or fail while driving.
const {cloneFleetVehicle}=await import('../src/three-world/regional/regionalFleet.js')
for(const template of bikes){
 const b=cloneFleetVehicle(template,{x:100,z:42,y:.08,heading:0,id:'test-bike-'+template.index})
 assert(b.motionFx&&b.lowerFork&&b.suspensionLinks.length===template.suspensionLinks.length)
 assert.notEqual(b.motionFx.shadow.instanceMatrix,template.motionFx.shadow.instanceMatrix)
 assert.notEqual(b.motionFx.blurMaterial,template.motionFx.blurMaterial)
 assert(b.wheels.every(w=>w.restPosition?.isVector3))
 b.speed=20;updateMotorcyclePose(b,.08,.08,.08,0);for(let i=0;i<20;i++){b.speed-=.1;b.braking=true;updateMotorcyclePose(b,.08,.08,.08,1/60)}
 assert(b.motionFx.front>.01&&b.motionFx.blurMaterial.opacity>0)
 assert.equal(template.motionFx.blurMaterial.opacity,0)
 b.disposeFleetClone()
}
console.log('PASS independent regional rental motorcycle suspension/shadows/blur, no template aliasing')
