import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makePrivateJet} from '../src/three-world/jetGeometry.js'
import {stepJet,newJet} from '../src/three-world/jetFlight.js'
import {jetInstrumentValues,drawJetInstrumentAtlas} from '../src/three-world/jetCockpitInstruments.js'
const calls=[],ctx=new Proxy({},{get:(obj,k)=>obj[k]??((...args)=>calls.push([k,...args])),set:(obj,k,v)=>(obj[k]=v,true)})
const h=newJet();assert.equal(jetInstrumentValues(h).heading,0,'runway facing map north')
const ground=drawJetInstrumentAtlas(ctx,h);assert.equal(ground.speed,0);assert.equal(ground.altitude,0);assert.equal(ground.gear,1);assert(calls.some(c=>c[0]==='fillText'&&c[1]==='KM/H'))
const jet=makePrivateJet(new THREE.Group()),f=jet.flight,update=t=>{jet.update(t);jet.rig.updateMatrixWorld(true)};update(0)
// Real geometry: individual instrument surfaces share one atlas mesh. It
// must stay visible from the actual pilot position, not behind the panel.
const screen=jet.cockpit.screenMesh;assert.equal(screen.geometry.index.count,24);assert.equal(screen.geometry.attributes.position.count,16)
const pilot=jet.camera.getWorldPosition(new THREE.Vector3()),ray=new THREE.Raycaster(),forward=new THREE.Vector3(0,0,1).applyQuaternion(jet.body.getWorldQuaternion(new THREE.Quaternion()))
ray.set(pilot,forward);assert.equal(ray.intersectObjects([jet.parts.body,jet.parts.glass],false)[0]?.object?.name,jet.parts.glass.name)
for(const yaw of [-1.12,-.9,.9,1.12]){ray.set(pilot,new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)).applyQuaternion(jet.body.getWorldQuaternion(new THREE.Quaternion())));assert.equal(ray.intersectObjects([jet.parts.body,jet.parts.glass],false)[0]?.object?.name,jet.parts.glass.name,`side window aperture at yaw ${yaw} is transparent, not a fake overlay`)}
let visible=0;for(let i=0;i<4;i++){const v=new THREE.Vector3().fromBufferAttribute(screen.geometry.attributes.position,i*4).add(new THREE.Vector3().fromBufferAttribute(screen.geometry.attributes.position,i*4+2)).multiplyScalar(.5);screen.localToWorld(v);const d=v.clone().sub(pilot),len=d.length();ray.set(pilot,d.normalize());const hits=ray.intersectObject(jet.cockpit.root,true);if(hits[0]?.object===screen&&Math.abs(hits[0].distance-len)<.015)visible++}assert(visible>=2,'the actual seated pilot can see at least two instrument centers')
// Broad twin panes cover the original strip positions, near the narrow
// central seal and at the lowered sill. A thin physical center post remains.
for(const y of [2.38,2.55,2.7,2.85,3.0,3.10])for(const x of [-.50,-.35,-.20,-.08,-.035,.035,.08,.20,.35,.50]){
 const origin=jet.body.localToWorld(new THREE.Vector3(x,y,8.50));ray.set(origin,forward);const hit=ray.intersectObjects([jet.parts.body,jet.parts.glass],false)[0];assert.equal(hit?.object?.name,jet.parts.glass.name,`uninterrupted broad windshield ${x},${y}`)
}
for(const y of [2.38,2.55,2.85,3.1]){ray.set(jet.body.localToWorld(new THREE.Vector3(0,y,8.50)),forward);assert.equal(ray.intersectObjects([jet.parts.body,jet.parts.glass],false)[0]?.object?.name,jet.parts.body.name,'narrow actual mullion stays solid')}
const start=jet.cockpit.throttlePivot.rotation.x;for(let i=0;i<180;i++)stepJet(f,1,0,0,1/60);update(1)
assert(jetInstrumentValues(f).speed>0);assert(jet.cockpit.throttlePivot.rotation.x>start+.3,'physical throttle lever tracks simulated power')
for(let i=0;i<360;i++)stepJet(f,1,0,1,1/60);update(2);assert(!f.landed&&jetInstrumentValues(f).altitude>25)
for(let i=0;i<40;i++)stepJet(f,0,.7,.6,1/60);update(3);const airborne=jetInstrumentValues(f);assert(airborne.bank>0&&airborne.pitch>0&&airborne.vertical>0&&airborne.heading!==0)
calls.length=0;drawJetInstrumentAtlas(ctx,f);assert(calls.some(c=>c[0]==='rotate'&&Math.abs(c[1]+f.bank)<1e-6),'artificial horizon bank follows live simulation');assert(calls.some(c=>c[0]==='fillText'&&c[1]===String(airborne.speed)))
const pose=jet.cockpitPose(0,0),up=new THREE.Vector3(...pose.up),bodyUp=new THREE.Vector3(0,1,0).applyQuaternion(jet.body.getWorldQuaternion(new THREE.Quaternion()));assert(up.distanceTo(bodyUp)<1e-6,'camera roll follows body');assert(pose.hideAvatar);assert.equal(pose.fov,65);assert(new THREE.Vector3(...pose.position).distanceTo(jet.camera.getWorldPosition(new THREE.Vector3()))<1e-6)
const sidePose=jet.cockpitPose(.8,0);assert(new THREE.Vector3(...sidePose.target).distanceTo(new THREE.Vector3(...pose.target))>5,'side glance remains available')
let callsCount=0,tri=0;jet.cockpit.root.traverse(o=>{if(o.isMesh){callsCount++;tri+=(o.isInstancedMesh?o.count:1)*(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});assert(callsCount<40,`cockpit draw budget ${callsCount}`);assert(tri<24000,`cockpit triangle budget ${tri}`)
console.log(`Jet cockpit: actual runway sightline, real visible displays, live speed/altitude/heading/attitude/gear, physical throttle, bank-following camera and side look PASS; ${tri} triangles, ${callsCount} draw batches`)
