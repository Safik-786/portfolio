import assert from 'node:assert/strict'
import * as THREE from 'three'
import {worldPixelRatio,createResolutionController,targetFrameRate,createFrameCadence,createUpdateGate,equalHudSnapshot} from '../src/three-world/performancePolicy.js'
import {PathHeap} from '../src/three-world/pathHeap.js'
import {makeColliderProbe,canWalk,findPath} from '../src/three-world/navigation.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {createRideTargetCache,sampleRideTargets} from '../src/three-world/rideTargetCache.js'
import {createExteriorVisibility} from '../src/three-world/exteriorVisibility.js'
import {makeWorld} from '../src/three-world/geometry.js'
import {rooms,roomById,roomSpawn} from '../src/three-world/worldData.js'
import {TOWER_HEIGHT} from '../src/three-world/towerJourney.js'
assert.equal(targetFrameRate({touch:true,quality:'auto'}),30);assert.equal(targetFrameRate({touch:true,quality:'high'}),60);assert.equal(targetFrameRate({touch:false,quality:'auto'}),60)
for(const fps of [30,60]){
 const control=createResolutionController()
 let t=0
 const run=(frames,rate)=>{for(let i=0;i<frames;i++)control.sample(t+=1000/rate,fps)}
 run(fps,fps)
 t+=1000
 run(fps,fps)
 assert.equal(control.scale,1)
 run(fps*4,fps/2)
 assert.equal(control.scale,.7)
 run(fps*8,fps)
 assert.equal(control.scale,.7)
 run(fps*20,fps)
 assert.equal(control.scale,1)
}
assert.equal(worldPixelRatio(390,844,3,true,'auto',1),1)
assert.equal(worldPixelRatio(390,844,3,true,'high',.7),2)
assert(worldPixelRatio(2560,1440,2,false,'auto',1)<1)
for(const refresh of [60,90,120,144])for(const target of [10,30,60]){
 const g=createFrameCadence(),dt=1000/refresh;let n=0,previous=-Infinity
 for(let i=0;i<refresh*10;i++){const t=i*dt+Math.sin(i*.577)*.20;if(g.due(t,target)){assert(t>previous);previous=t;n++}}
 assert(Math.abs(n-Math.min(refresh,target)*10)<=2,`display ${refresh} target ${target} got ${n}`)
}
const g=createUpdateGate(100);let n=0;for(let i=0;i<600;i++)if(g.due(i*1000/60))n++;assert(n<=101&&n>=99);assert(g.due(10001,true),'controls publish immediately')
assert(equalHudSnapshot({a:1,b:[{x:2},null]},{a:1,b:[{x:2},null]}));assert(!equalHudSnapshot({a:1,b:[{x:2}]},{a:1,b:[{x:3}]}))
const heap=new PathHeap(),legacy=[];for(let i=0;i<1000;i++){const x={f:i%17,i};heap.push({...x});legacy.push(x)}while(legacy.length){legacy.sort((a,b)=>b.f-a.f);assert.equal(heap.pop().i,legacy.pop().i)}assert.equal(heap.length,0)
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({measureText:t=>({width:String(t).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})};globalThis.Image=class{set src(_v){}};THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()}
const w=makeWorld();w.root.position.y=TOWER_HEIGHT
const probe=makeColliderProbe(w.colliders)
for(let x=-60;x<=60;x+=.7)for(let z=-28;z<=36;z+=.7)assert.equal(probe(x,z),canWalk(x,z,w.colliders),'spatial collision exact')
const blocked=(x,z)=>Math.abs(x)<.7&&z<4&&z>-4,route=findGroundRoute([-5,0],[5,0],(x,z)=>!blocked(x,z),.45);assert(route.length>1);let p=[-5,0];for(const q of route){for(let i=0;i<=100;i++)assert(!blocked(p[0]+(q[0]-p[0])*i/100,p[1]+(q[1]-p[1])*i/100));p=q}
const grips=[new THREE.Object3D(),new THREE.Object3D()],feet=[new THREE.Object3D(),new THREE.Object3D()],cache=createRideTargetCache(),a=sampleRideTargets(grips,feet,cache),vec=a.grips[0];grips[0].position.x=1;assert.equal(sampleRideTargets(grips,feet,cache).grips[0],vec);assert.equal(vec.x,1)
const visibility=createExteriorVisibility(w.root,roomById,TOWER_HEIGHT),camera=new THREE.PerspectiveCamera(62,16/9,.06,1450),frustum=new THREE.Frustum(),m=new THREE.Matrix4();let hidden=0,shown=0
for(const r of rooms.filter(r=>r.side)){
 const [x,z]=roomSpawn(r);camera.position.set(x,TOWER_HEIGHT+1.8,z)
 for(let i=0;i<72;i++){const t=i*Math.PI/36;camera.lookAt(x+Math.sin(t)*4,TOWER_HEIGHT+1.5,z+Math.cos(t)*4);camera.updateMatrixWorld(true);const visible=visibility.show(camera,r.id,{fullyInside:true});frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));const portal=visibility.portals.get(r.id),global=!portal||portal.distanceToPoint(camera.position)<2.5||frustum.intersectsBox(portal),candidates=global?visibility.windows:(visibility.windowsByRoom.get(r.id)??visibility.windows);if(candidates.some(b=>frustum.intersectsBox(b)))assert(visible,'no visible window loses exterior view');if(visible)shown++;else hidden++}
}
assert(hidden>0&&shown>0,'selective culling, not blanket hide')
assert(visibility.show(camera,'corridor',{fullyInside:true}));assert(visibility.show(camera,'agency',{fullyInside:false}));assert(visibility.show(camera,'agency',{fullyInside:true,shadows:true}))
w.release()
console.log('PASS: 60/90/120/144Hz pacing, 10Hz HUD and overlay, equal routes/collisions, zero-allocation target cache, '+hidden+' safely culled interior angles / '+shown+' preserved window views')
