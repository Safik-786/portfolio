import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {makePlayer} from '../src/three-world/player.js'
import {STATION_SEAT,stationSeatRoot,stationSeatAvailable} from '../src/three-world/stationSeatPose.js'
import {intercityWaitingSeats,intercityYardWalkable,intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS,stationPoint,METRO_PLATFORM_OUTER} from '../src/three-world/metroLayout.js'
import {PLATFORM_WAITING_OFFSETS} from '../src/three-world/metroFareGate.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=(_url,done)=>done(gltf)
const a=makePlayer(),v=new THREE.Vector3();GLTFLoader.prototype.load=original
const meshes=[];gltf.scene.traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.material?.name!=='Clear eyeglass lenses')meshes.push(o)})
let minRear=Infinity,minPelvis=Infinity,maxPelvis=-Infinity,minSole=Infinity,maxSole=-Infinity,overlap=0
// Use the real production skin, not a dummy capsule, at multiple arbitrary
// world headings and elevations. The pose must sit in FRONT of the backrest.
for(const heading of [0,Math.PI,Math.PI/2,-Math.PI/2]){
 const seat={x:17,z:-20,floorY:2.92,heading,stationBench:true}
 a.resetLocomotion('Sitting')
 for(const t of [0,.2,.4,.7,1.2,2.5]){
  a.placeStationSeat(seat);a.update(t,0,false,true);a.root.updateMatrixWorld(true)
  let pelvis=Infinity,sole=Infinity,rear=Infinity
  for(const m of meshes){for(let i=0;i<m.geometry.attributes.position.count;i++){
   m.getVertexPosition(i,v);m.localToWorld(v)
   const f=(v.x-seat.x)*Math.sin(heading)+(v.z-seat.z)*Math.cos(heading),y=v.y-seat.floorY
   if(y>.50&&y<1.1)rear=Math.min(rear,f)
   if(m.material.name==='Regular fit blue denim'&&f>-.10&&f<.20)pelvis=Math.min(pelvis,y)
   if(m.material.name.includes('Sneaker'))sole=Math.min(sole,y)
   if(f>-STATION_SEAT.behind-STATION_SEAT.depth/2+.01&&f<-STATION_SEAT.behind+STATION_SEAT.depth/2-.01&&y>STATION_SEAT.top-.13&&y<STATION_SEAT.top-.02)overlap++
  }}
  minRear=Math.min(minRear,rear);minPelvis=Math.min(minPelvis,pelvis);maxPelvis=Math.max(maxPelvis,pelvis);minSole=Math.min(minSole,sole);maxSole=Math.max(maxSole,sole)
 }
}
console.log({minRear,minPelvis,maxPelvis,minSole,maxSole,overlap})
assert(minRear>-(STATION_SEAT.backrest-STATION_SEAT.backDepth/2)+.025,'torso stays clear of the backrest')
assert(minPelvis>STATION_SEAT.top-.025&&maxPelvis<STATION_SEAT.top+.045,'pelvis stays in contact with seat plane')
assert(minSole>-.018&&maxSole<.045,'shoes remain grounded')
assert.equal(overlap,0,'no deep mesh penetration into the seat slab')
a.release()
const yard=makeIntercityRailYard({parked:false,terminal:true}),root=yard.root;root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const assertSeat=(seat,walkable,height)=>{
 assert(seat.stationBench);const [x,z]=seat.approach;assert(walkable(x,z),seat.id+' stand-up position blocked');assert(Math.abs(height(x,z)-seat.floorY)<.05,seat.id+' supported floor')
 assert(stationSeatAvailable(seat,{x,y:seat.floorY,z},walkable));assert(!stationSeatAvailable(seat,{x:seat.x,y:seat.floorY,z:seat.z+1.05},walkable),'cannot snap through rear of bench');assert(!stationSeatAvailable(seat,{x,y:seat.floorY+5,z},walkable),'cannot sit through upper floor')
}
for(const seat of intercityWaitingSeats()){
 assertSeat(seat,intercityYardWalkable,intercityYardHeight)
 ray.set(new THREE.Vector3(seat.x,seat.floorY+STATION_SEAT.top+.06,seat.z),down);ray.far=.15
 assert(ray.intersectObject(root,true).some(h=>Math.abs(h.point.y-seat.floorY-STATION_SEAT.top)<.01),seat.id+' real seat top matches pose')
 const fixed=stationSeatRoot(seat);assert(fixed.z<seat.z,'faces front');assert(fixed.z>seat.approach[1],'rig root does not extend beyond stand-up position')
}
yard.release()
// Actual live Puri station path. The world-space approach must remain outside
// geometry and be on the same floor in every one of the waiting positions.
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()};let ui={}
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){player.x=end[0];player.z=end[1];player.y=t.onFootHeight(player.x,player.z);return true}})
assert(t.teleportTo('landmark:central'));scene.updateMatrixWorld(true)
const publicSeats=t.waitingSeats().filter(s=>s.id.startsWith('rail-concourse-'))
for(const s of publicSeats){const [x,z]=s.approach;assert(t.walkable(x,z));assert(Math.abs(t.onFootHeight(x,z)-s.floorY)<.05);assert(stationSeatAvailable(s,{x,y:s.floorY,z},t.walkable));ray.set(new THREE.Vector3(s.x,s.floorY+STATION_SEAT.top+.06,s.z),down);ray.far=.15;assert(ray.intersectObject(scene,true).some(h=>Math.abs(h.point.y-s.floorY-STATION_SEAT.top)<.01),'Puri hall cushion '+s.id)}
t.goIntercityTickets();t.buyIntercityTicket('platform');t.goIntercityGate();assert(t.scanIntercityTicket());for(let i=0;i<12;i++){t.step(.05,{throttle:0,brake:0,steer:0},i);t.afterWalk()}assert(ui.intercityGatePaid)
for(const s of t.waitingSeats()){const [x,z]=s.approach;assert(t.walkable(x,z),'real approach '+s.id);assert(Math.abs(t.onFootHeight(x,z)-s.floorY)<.05,'real floor '+s.id);assert(stationSeatAvailable(s,{x,y:s.floorY,z},t.walkable))}
// All metro station bench rows face their real inward side, regardless of
// station rotation/mirroring, and roots place directly on the cushion side.
for(const s of METRO_STATIONS)for(const z of PLATFORM_WAITING_OFFSETS){const p=stationPoint(s,METRO_PLATFORM_OUTER-1.08,z),approach=stationPoint(s,METRO_PLATFORM_OUTER-2.10,z),seat={x:p.x,z:p.z,floorY:s.y,heading:s.heading-s.side*Math.PI/2,stationBench:true,approach:[approach.x,approach.z]},r=stationSeatRoot(seat);assert(stationSeatAvailable(seat,approach,()=>true));assert(Math.hypot(r.x-approach.x,r.z-approach.z)<.25)}
t.release();console.log(`PASS: real avatar seat/backrest/sole clearance, ${publicSeats.length} Puri hall places, ${intercityWaitingSeats().length} hall/platform places, ${METRO_STATIONS.length} metro stations`)
