import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createRideTargetCache} from '../src/three-world/rideTargetCache.js'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {makeBeachAdventure,jetSkiRideTargets} from '../src/three-world/beachGeometry.js'
import {collectSoleContacts} from '../src/three-world/riderPose.js'
import {waterAllowed} from '../src/three-world/beachNavigation.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const asset=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const assetBuffer=asset.buffer.slice(asset.byteOffset,asset.byteOffset+asset.byteLength)
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const world=o=>o.getWorldPosition(vec())
const local=(o,frame)=>frame.worldToLocal(world(o))
const near=(a,b,tolerance,msg)=>assert.ok(a.distanceTo(b)<tolerance,`${msg}: ${a.distanceTo(b).toFixed(3)}m`)

test('actual skinned rider sits over saddle, grips moving bars and plants shoes in footwells',async()=>{
 const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(assetBuffer,'')
 const original=GLTFLoader.prototype.load
 GLTFLoader.prototype.load=function(_path,done){done(model)}
 const scene=new THREE.Scene(),beach=makeBeachAdventure(scene),ski=beach.skis[0],p=makePlayer();scene.add(p.root)
 const contacts=collectSoleContacts(model.scene,p.root)
 assert.ok(contacts.length>=8)
 const source=fs.readFileSync(new URL('../src/three-world/ExperienceCanvas.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('rideTargets=ride?jetSkiRideTargets(ride,rideCache)'),'actual experience uses validated jet-ski target builder')
 let maxGripError=0,maxSoleError=0;const cache=createRideTargetCache()
 try{
  for(const heading of [0,.7,-1.4,Math.PI])for(const steer of [-1,0,1]){
   Object.assign(ski,{heading,steer,speed:steer?15:0,lean:steer*.19})
   beach.update(2.4+heading);scene.updateMatrixWorld(true)
   p.root.position.copy(world(ski.riderAnchor));ski.body.getWorldQuaternion(p.root.quaternion)
   const targets=jetSkiRideTargets(ski,cache);p.update(1/60,ski.speed,false,true,targets);scene.updateMatrixWorld(true)
   near(world(p.root.getObjectByName('Hips')),targets.pelvis,.006,'hips seated on saddle')
   const neck=local(p.root.getObjectByName('Neck'),ski.body),hips=local(p.root.getObjectByName('Hips'),ski.body)
   assert.ok(neck.y-hips.y>.42&&neck.z-hips.z>.07&&neck.z-hips.z<.30,'torso leans forward without folding')
   for(const [i,side] of ['Left','Right'].entries()){
    // The actual middle knuckle above/front of the moving grip, and curled
    // fingertip close to its rubber surface, even when the ski banks/yaws.
    const grip=ski.grips[i],knuckle=local(p.root.getObjectByName(side+'HandMiddle1'),grip),tip=local(p.root.getObjectByName(side+'HandMiddle4'),grip)
    const error=knuckle.distanceTo(vec(0,.051,.030));maxGripError=Math.max(maxGripError,error)
    near(knuckle,vec(0,.051,.030),.03,side+' hand tracks handle')
    assert.ok(Math.abs(tip.x)<.055&&tip.z>.015&&tip.z<.075&&tip.y<.025&&tip.y>-.055,side+' fingers curl around grip face')
    const knee=local(p.root.getObjectByName(side+'Leg'),ski.body),foot=local(p.root.getObjectByName(side+'Foot'),ski.body)
    assert.ok((i===0?knee.x:-knee.x)>.24,'knees straddle saddle')
    assert.ok(knee.z-foot.z>.18,'knees bend ahead of planted feet')
    const points=contacts.filter(c=>i===0?c.x>0:c.x<0).map(c=>{const pt=vec();c.mesh.getVertexPosition(c.index,pt);c.mesh.localToWorld(pt);return ski.body.worldToLocal(pt)})
    const bottom=Math.min(...points.map(pt=>pt.y)),deck=local(ski.feet[i],ski.body)
    maxSoleError=Math.max(maxSoleError,Math.abs(bottom-deck.y))
    assert.ok(Math.abs(bottom-deck.y)<.037,`${side} shoe rests on deck: ${bottom} vs ${deck.y}`)
    assert.ok(Math.abs(foot.x-deck.x)<.025&&Math.abs(foot.z-deck.z)<.025,'feet centered inside footwell')
   }
  }
  console.log('Max steering knuckle error:',(maxGripError*1000).toFixed(1),'mm; max shoe sole/deck error:',(maxSoleError*1000).toFixed(1),'mm')
  p.root.rotation.set(0,0,0);p.root.position.set(0,0,0);p.resetLocomotion();p.update(1/60,2,false)
  assert.ok(p.root.getObjectByName('Hips').getWorldPosition(vec()).y>.65,'walking clip restored after skiing')
 }finally{p.release();GLTFLoader.prototype.load=original}
})

test('stern spray is bounded to moving skis in water and fades behind the hull',()=>{
 const world=new THREE.Scene(),beach=makeBeachAdventure(world),ski=beach.skis[0],spray=ski.waterSpray.spray
 assert.equal(spray.visible,false)
 assert.ok(waterAllowed(ski.x,ski.z),'home is afloat')
 ski.speed=16;beach.update(1.23)
 assert.equal(spray.visible,true);assert.equal(spray.geometry.attributes.position.count,76)
 assert.equal(ski.foam.visible,true);assert.ok(ski.foam.children.every(o=>o.material.map?.isDataTexture),'soft-edged shared froth texture')
 const wake=ski.foam.children[0],wakePos=wake.geometry.attributes.position;assert.ok(wakePos.getX(wakePos.count-1)-wakePos.getX(wakePos.count-2)>wakePos.getX(1)-wakePos.getX(0),'wake broadens behind ski')
 const tex=wake.material.map.image;assert.equal(tex.data[3],0,'wave alpha fades at edges');assert.equal(tex.data[(tex.width*tex.height-1)*4+3],0,'wave alpha fades at tail')
 const {position,opacity}=spray.geometry.attributes
 const coords=Array.from(position.array),alphas=Array.from(opacity.array)
 assert.ok(coords.every(Number.isFinite)&&alphas.every(a=>Number.isFinite(a)&&a>=0&&a<=1))
 assert.ok(alphas.some(a=>a>.5),'visible speed-dependent droplets')
 for(let i=0;i<position.count;i++)assert.ok(position.getZ(i)<=-1.36&&position.getY(i)<1.2,'limited plume behind stern')
 for(const idle of beach.skis.slice(1))assert.equal(idle.waterSpray.spray.visible,false,'no idle ski emits water')
 beach.update(1.53);assert.notDeepEqual(Array.from(position.array),coords,'animated trajectories')
 ski.speed=0;beach.update(1.6);assert.equal(spray.visible,false)
 ski.speed=18;ski.z=0;assert.equal(waterAllowed(ski.x,ski.z),false)
 beach.update(1.7);assert.equal(spray.visible,false,'off water produces no spray')
 world.traverse(o=>{o.geometry?.dispose();if(o.material?.dispose)o.material.dispose()})
})
