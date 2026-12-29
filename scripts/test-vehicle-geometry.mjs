import assert from 'node:assert/strict'
import fs from 'node:fs'
import {test} from 'node:test'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {makeHelicopter} from '../src/three-world/helicopterGeometry.js'
import {carApproach,carContains,canDrive,nearestCar} from '../src/three-world/roadLayout.js'
import {makePlayer} from '../src/three-world/player.js'

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url)),buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
const v=()=>new THREE.Vector3(),world=o=>o.getWorldPosition(v())
const local=(o,body)=>body.worldToLocal(world(o))
const near=(a,b,tolerance,msg)=>assert.ok(Math.abs(a-b)<=tolerance,`${msg}: ${a.toFixed(3)} vs ${b.toFixed(3)}`)

// Every triangle belongs to one connected shell. Each closed-shell edge has
// exactly two incident triangles; no duplicate floating panels or open cracks.
function closedShell(mesh,name){
 const geometry=mesh.geometry,index=geometry.index.array,positions=geometry.attributes.position
 assert.ok(Array.from(positions.array).every(Number.isFinite),name+' finite positions')
 const edges=new Map()
 for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
  const a=index[i+k],b=index[i+(k+1)%3],key=a<b?a+':'+b:b+':'+a
  edges.set(key,(edges.get(key)??0)+1)
 }
 assert.ok([...edges.values()].every(n=>n===2),name+' closed connected body topology')
 const adjacency=new Map()
 for(const k of edges.keys()){
  const [a,b]=k.split(':').map(Number)
  if(!adjacency.has(a))adjacency.set(a,[]);if(!adjacency.has(b))adjacency.set(b,[])
  adjacency.get(a).push(b);adjacency.get(b).push(a)
 }
 const seen=new Set([0]),queue=[0]
 while(queue.length){const a=queue.pop();for(const b of adjacency.get(a)??[])if(!seen.has(b)){seen.add(b);queue.push(b)}}
 assert.equal(seen.size,positions.count,name+' body is one connected component')
}
function staticBounds(body){
 const box=new THREE.Box3()
 body.traverse(mesh=>{
  if(!mesh.isMesh)return
  for(let o=mesh;o;o=o.parent)if(o.name==='Exhaust backfire flame')return
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
 })
 return box
}
function roofY(point,z,x,angleEnd=Math.PI){
 let a=0,b=angleEnd
 if(x>point(z,a)[0]+.003||x<point(z,b)[0]-.003)return null
 for(let i=0;i<24;i++){const mid=(a+b)/2;if(point(z,mid)[0]>x)a=mid;else b=mid}
 return point(z,(a+b)/2)[1]
}
test('all five body envelopes, connected shells, cockpit fit and helicopter frame',async()=>{
 const scene=new THREE.Group(),drive=makeCoastalDrive(scene),heli=makeHelicopter(scene)
 const original=GLTFLoader.prototype.load;let gltf;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
 try{
  assert.equal(drive.cars.length,5)
  for(const car of drive.cars){
   assert.ok(canDrive(car.home.x,car.home.z,car.home.heading,drive.cars,car),car.label+' fits actual bay and road')
   for(const side of [-1,1]){
    const [x,z]=carApproach(car,side);assert.ok(!carContains(car,x,z),car.label+' clear approach')
    assert.equal(nearestCar(drive.cars,x,z),car,car.label+' nearest rideable car at its side')
   }
   closedShell(car.coachwork.mesh,car.label)
   assert.ok(car.canopy.mesh.geometry.groups.some(g=>g.materialIndex===1),car.label+' integrated windshield')
   if(car.index!==0)assert.ok(car.canopy.mesh.geometry.groups.some(g=>g.materialIndex===0),car.label+' integrated roof skin')
   assert.equal(car.wheels.length,4);assert.equal(car.grips.length,2);assert.equal(car.feet.length,2)
   for(const side of [-1,1]){
    const emblem=car.body.children.find(o=>o.name==='Brake lamp '+side);assert.ok(emblem,car.label+' brake lamp preserved')
   }
   assert.ok(car.body.children.some(o=>o.name?.includes('front emblem')),car.label+' manufacturer emblem preserved')
  }
  closedShell(heli.fuselage.mesh,'Helicopter fuselage')
  for(const material of [0,1,2])assert.ok(heli.fuselage.mesh.geometry.groups.some(g=>g.materialIndex===material),'Helicopter paint/glass/frame material band')
  const list=[...drive.cars.map(c=>({name:c.label,rig:c.rig,body:c.body,anchor:c.riderAnchor,grips:c.grips,feet:c.feet,car:c,seat:'Driver seat cushion',floor:'Driver footwell floor'})),
   {name:'Helicopter',rig:heli.rig,body:heli.body,anchor:heli.anchor,grips:heli.grips,feet:heli.feet,seat:'Pilot seat cushion',floor:'Pilot footwell floor'}]
  for(const d of list){
   d.rig.position.set(0,0,0);d.rig.rotation.set(0,0,0);d.body.rotation.set(0,0,0);d.rig.updateMatrixWorld(true)
   if(d.car){
    const bounds=staticBounds(d.body)
    assert.ok(Math.max(Math.abs(bounds.min.x),Math.abs(bounds.max.x))<=d.car.halfWidth+.005,d.name+' physical width covered by collisions')
    assert.ok(Math.max(Math.abs(bounds.min.z),Math.abs(bounds.max.z))<=d.car.halfLength+.005,d.name+' physical length covered by collisions')
   }
   gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'')
   const p=makePlayer();p.root.position.copy(world(d.anchor));d.body.getWorldQuaternion(p.root.quaternion)
   for(let i=0;i<20;i++)p.update(1/60,0,false,true,{car:true,grips:d.grips.map(world),feet:d.feet.map(world)})
   p.root.updateMatrixWorld(true)
   const seat=d.body.getObjectByName(d.seat),floor=d.body.getObjectByName(d.floor),pelvis=local(p.root.getObjectByName('Hips'),d.body)
   assert.ok(seat&&floor,d.name+' named cockpit support meshes')
   near(pelvis.x,seat.position.x,.08,d.name+' pelvis centered on seat')
   near(pelvis.z,seat.position.z,.13,d.name+' pelvis not behind/outside seat')
   near(pelvis.y,seat.position.y+.17,.045,d.name+' pelvis rests above cushion')
   for(const [i,side] of ['Left','Right'].entries()){
    const ankle=world(p.root.getObjectByName(side+'Foot')),actual=d.feet[i].getWorldPosition(v())
    assert.ok(ankle.distanceTo(actual)<.05,d.name+' '+side+' foot rests on pedal/footwell')
    const knuckle=world(p.root.getObjectByName(side+'HandMiddle1'))
    assert.ok(knuckle.distanceTo(world(d.grips[i]))<.07,d.name+' '+side+' knuckle at steering/control grip')
   }
   let shoeMin=Infinity,headMargin=Infinity
   p.root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return
    const count=mesh.geometry.attributes.position.count,point=v(),shoe=String(mesh.material?.name).includes('Sneaker')
    for(let i=0;i<count;i++){
     mesh.getVertexPosition(i,point);mesh.localToWorld(point);d.body.worldToLocal(point)
     if(shoe)shoeMin=Math.min(shoeMin,point.y)
     if(point.y<seat.position.y+.60||d.car?.index===0)continue
     const canopy=d.car?.canopy
     if(canopy&&(point.z<canopy.sections[0][0]||point.z>canopy.sections.at(-1)[0]))continue
     const y=roofY(canopy?.point??heli.fuselage.point,point.z,point.x)
     if(y!==null)headMargin=Math.min(headMargin,y-point.y)
    }
   })
   const floorTop=floor.position.y+.0375
   assert.ok(shoeMin>=floorTop-.04&&shoeMin<=floorTop+.09,d.name+' actual shoe sole above/near floor '+shoeMin+' vs '+floorTop)
   if(d.car?.index!==0)assert.ok(headMargin>.018,d.name+' actual skinned head inside roof; minimum clearance '+headMargin)
   console.log('PASS',d.name,'pelvis',pelvis.toArray().map(x=>x.toFixed(3)).join('/'),'shoe floor clearance',(shoeMin-floorTop).toFixed(3),'roof headroom',Number.isFinite(headMargin)?headMargin.toFixed(3):'open convertible')
   p.release()
  }
 } finally {GLTFLoader.prototype.load=original}
})
