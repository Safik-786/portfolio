import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetro,STANDARD_STATION_TEMPLATE,METRO_PIER_SPACING,METRO_STOP_MARK_OFFSET,METRO_CARRIAGE_LENGTH,metroCoachY,METRO_TRAIN_FLOOR,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER} from '../src/three-world/metroGeometry.js'
import {METRO_CABIN_THRESHOLD,METRO_COACH_HALF,METRO_PLATFORM_GAP} from '../src/three-world/metroCabinDimensions.js'
import {metroDriverPoint} from '../src/three-world/metroDriverBay.js'
import {roadClearance} from '../src/three-world/roadLayout.js'
import {METRO_STATIONS,METRO_DOOR_OFFSET,METRO_LENGTH,METRO_RAIL_OFFSET,stationPoint,metroPoint,metroStreetLandingHeight,metroStreetRampHeight,METRO_STREET_LANDING_RISE} from '../src/three-world/metroLayout.js'

const heightAt=(x,z)=>Math.sin(x*.009)*.5+Math.cos(z*.006)*.5
const root=new THREE.Group(),metro=makeMetro(root,{terrainHeight:heightAt})
const {train,stations,track}=metro
const world=o=>o.getWorldPosition(new THREE.Vector3())
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const eps=.018
function near(a,b,tolerance=eps,msg='aligned'){assert.ok(Math.abs(a-b)<=tolerance,`${msg}: ${a} vs ${b}`)}
assert.equal(stations.length,8)
assert.equal(train.cars.length,3)
assert.equal(METRO_CARRIAGE_LENGTH,16)
assert.equal(train.cars[1].offset-train.cars[0].offset,16)
assert(metroCoachY(2.70)-METRO_TRAIN_FLOOR>2.20,"adult standing headroom")
assert(metroCoachY(3.18)>3.85,"full-size metro coach roof")
for(const [index,car] of train.cars.entries()){
 const materials=new Map();car.body.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.set(m.name,m)})
 assert.equal(materials.get('Saffron orange enamel coachwork').color.getHex(),0xeb6616)
 assert.equal(materials.get('Graphite metallic coachwork').color.getHex(),0x30373d)
 assert(materials.get('Satin stainless steel interior').metalness>.8)
 assert(materials.get('Polished stainless steel trim').roughness<.2)
 assert(materials.has('Warm integrated cabin LEDs'))
 if(index===2){assert.equal(materials.get('Champagne executive upholstery').color.getHex(),0xf8e7c9);assert(materials.has('Ivory executive headrest'))}
 else{assert(materials.has('Glossy teal molded metro bench')&&materials.has('Teal triangular passenger grab handle'));assert(!materials.has('Champagne executive upholstery'))}
 assert(!materials.has('Saffron leather upholstery'),'no orange seats')
}
assert.ok(track.instances>5000&&track.instances<7000,'mobile batched sleepers/piers and swept rail cells')
assert.ok(track.sweptSections>=Math.ceil(METRO_LENGTH/3)*16&&track.sweptSections<30000,'both tracks and all guideway strips, refined around bends')
assert.ok(track.layer.children.length<600,'bounded culling buckets')
assert.ok(track.layer.children.every(o=>o.isInstancedMesh&&o.boundingSphere),'guideway frustum-cullable instancing')
assert.equal(METRO_PIER_SPACING,176)
const supports=[...new Set(track.pierFootprints.map(p=>p.d))].sort((a,b)=>a-b)
assert.equal(supports.length,Math.round(METRO_LENGTH/METRO_PIER_SPACING),'one support location per roughly four former spans')
assert(track.layer.children.some(o=>o.name==='Rounded thick elevated concrete pier'&&o.geometry.type==='CylinderGeometry'))
const gaps=supports.slice(1).map((d,i)=>d-supports[i]);gaps.push(METRO_LENGTH-supports.at(-1)+supports[0])
assert(Math.min(...gaps)>=140,'no clustered viaduct supports: '+Math.min(...gaps))
assert(Math.max(...gaps)<=210,'no oversized gap in evenly distributed virtual viaduct: '+Math.max(...gaps))
for(const p of [...track.pierFootprints,...stations.flatMap(s=>s.groundFootprints)]){
 assert.ok(roadClearance(p.x,p.z)+p.r<-.05,'grounded pier foundation must not obstruct drivable street/sidewalk')
 assert.ok(metro.groundContains(p.x,p.z,0),'indexed ground pillar collision')
}
let renderedMeshes=0;metro.root.traverse(o=>{if(o.isMesh)renderedMeshes++})
metro.updateFleet(0,null,{x:METRO_STATIONS[0].x,z:METRO_STATIONS[0].z});let visibleMeshes=0;metro.root.traverseVisible(o=>{if(o.isMesh)visibleMeshes++});assert(visibleMeshes<renderedMeshes*.55,'distant detailed service consists remain culled');assert(metro.forwardExteriors.some(v=>!v.root.visible)&&metro.reverseExteriors.some(v=>!v.root.visible),'both directions cull distant trains')
for(const s of METRO_STATIONS){
 const i=s.index,g=stations[i]
 assert.equal(g.group.userData.template,STANDARD_STATION_TEMPLATE)
 const marker=world(g.stopMarker),expectedMarker=stationPoint(s,0,METRO_STOP_MARK_OFFSET)
 near(marker.x,expectedMarker.x);near(marker.z,expectedMarker.z)
 assert(g.stopMarker.getObjectByName('STOP face'),'visible driver stop marker')
 const required=['Connected sweeping station canopy with panoramic skylight','Panoramic station lift shaft','Moving station lift cabin','Shared street lift directions','Shared platform lift directions']
 for(const name of required)assert.ok(g.group.getObjectByName(name),'Reusable station feature: '+name)
 assert.ok(!metro.groundContains(g.streetExit.x,g.streetExit.z,.25),'street lift exit access remains clear')
 const publicTrain=metro.forwardTrain;publicTrain.update({distance:s.distance,station:i,doorSide:s.side,doors:1,speed:0});root.updateMatrixWorld(true)
 const rail=metroPoint(s.distance+METRO_DOOR_OFFSET),passenger=world(publicTrain.passengerAnchor)
 near(rail.y+METRO_TRAIN_FLOOR,s.y)
 near(passenger.x,rail.x);near(passenger.z,rail.z);near(passenger.y,s.y)
 const threshold=world(publicTrain.boardingAnchor),board=world(g.boarding),expected=stationPoint(s,METRO_CABIN_THRESHOLD,METRO_DOOR_OFFSET)
 near(threshold.x,expected.x);near(threshold.z,expected.z);near(threshold.y,board.y)
 // The actual main train doorway and station screen doors open only on
 // the station-facing side, with matching offsets and no fake teleport.
 const door=publicTrain.cars[1].doors.find(d=>d.side===s.side&&d.sign===1)
 const other=publicTrain.cars[1].doors.find(d=>d.side===-s.side&&d.sign===1)
 near(door.panel.position.z-door.z,.91);near(other.panel.position.z-other.z,0)
 const screens=[];g.group.traverse(o=>{if(o.name==='Platform screen sliding gate')screens.push(o)})
 assert.equal(screens.length,12)
 // Two integrated multi-storey buildings straddle the rail without a
 // physical wall or column intersecting the open train tunnel/aisle.
 if([4,6].includes(i)){
  assert.ok(g.building,'real upper station building')
  for(const lateral of [-1.35,0,1.35,4.5,6.7]){
   const a=stationPoint(s,lateral,-25),b=stationPoint(s,lateral,25)
   const va=new THREE.Vector3(a.x,s.y+1.25,a.z),vb=new THREE.Vector3(b.x,s.y+1.25,b.z)
   ray.set(va,vb.sub(va).normalize());ray.far=50
   assert.equal(ray.intersectObject(g.building,true).length,0,'unobstructed through-building route')
  }
 }
 const seatFloorPoints=[stationPoint(s,2.7,-8),stationPoint(s,4.4,5),stationPoint(s,6.8,-20)]
 for(const p of seatFloorPoints){ray.set(new THREE.Vector3(p.x,s.y+.08,p.z),down);ray.far=.16;const hits=ray.intersectObject(g.group,true);assert.ok(hits.length,'solid real station walking floor');near(hits[0].point.y,s.y,.035,'platform surface elevation')}
 assert.equal(g.waitingSeats.length,12);for(const chair of g.waitingSeats){assert.equal(chair.floorY,s.y);const p=chair.approach;assert(Math.hypot(chair.x-p[0],chair.z-p[1])>.9)}
 assert.equal(g.platformTickets.length,3);assert.equal(g.streetTickets.length,0)
 assert(g.liftCabin.getObjectByName('Saffix luxury lift ceiling ring'),'shared luxury ring')
 metro.setLift(i,0,1);root.updateMatrixWorld(true)
 for(const d of [...g.landingDoors,...g.cabinDoors])near(d.panel.position.z,d.z+(d.side===1?d.sign*.56:0))
 metro.setLift(i,.5,1);for(const d of [...g.landingDoors,...g.cabinDoors])near(d.panel.position.z,d.z)
 metro.setLift(i,0,1);root.updateMatrixWorld(true)
 near(world(g.liftMarker).y,g.streetExit.y)
 const h=metroStreetLandingHeight(s,heightAt);near(g.streetExit.y,h)
 for(const lat of [4.95,6.1,7.2,8.5,10.0])for(const along of [18.3,20,21.7]){const point=stationPoint(s,lat,along);assert(h-heightAt(point.x,point.z)>=METRO_STREET_LANDING_RISE-.005,'raised floor clears underlying terrain')}
 ray.set(new THREE.Vector3(g.lift.x,h+.075,g.lift.z),down);ray.far=.14
 const floorHits=ray.intersectObject(g.group,true);assert(floorHits.length,'real, visible ground-level lift floor');near(floorHits[0].point.y,h,.026,'cabin floor matches landing')
 ray.set(new THREE.Vector3(g.streetExit.x,h+.075,g.streetExit.z),down);ray.far=.14
 const landingHits=ray.intersectObject(g.group,true);assert(landingHits.length,'solid raised street landing');near(landingHits[0].point.y,h,.026,'street landing matches cabin')
 const rampPoint=stationPoint(s,11.6,20),rampHeight=metroStreetRampHeight(s,11.6,20,h,heightAt)
 ray.set(new THREE.Vector3(rampPoint.x,rampHeight+.075,rampPoint.z),down);ray.far=.14
 const rampHits=ray.intersectObject(g.group,true);assert(rampHits.length,'continuous solid street access ramp');near(rampHits[0].point.y,rampHeight,.026,'ramp mesh matches walking elevation')
 // Shaft really has a hole: while lift is downstairs there is no solid
 // false floor at the elevated shaft center.
 ray.set(new THREE.Vector3(g.lift.x,s.y+.06,g.lift.z),down);ray.far=.12
 assert.equal(ray.intersectObject(g.group,true).length,0,'actual lift opening is not filled by platform')
 metro.setLift(i,1,1);root.updateMatrixWorld(true)
 for(const d of [...g.landingDoors,...g.cabinDoors])near(d.panel.position.z,d.z+(d.side===-1?d.sign*.56:0))
 near(world(g.liftMarker).y,s.y)
 ray.set(new THREE.Vector3(g.lift.x,s.y+.06,g.lift.z),down)
 assert.ok(ray.intersectObject(g.group,true).length,'real lift cabin floor aligns at platform')
 metro.setLift(i,1,0)
 assert.ok(Math.abs(METRO_PLATFORM_EDGE-METRO_COACH_HALF-METRO_PLATFORM_GAP)<.01&&METRO_PLATFORM_OUTER>7.20)
}
for(let d=0;d<METRO_LENGTH;d+=137){
 metro.update({distance:d,station:-1,doors:0,speed:18});root.updateMatrixWorld(true)
 for(const c of train.cars){
  const p=metroDriverPoint(d+c.offset),w=world(c.body);near(w.x,p.x,.04);near(w.y,p.y,.04);near(w.z,p.z,.04)
 }
}
assert.ok(train.driverGrips.length===2&&train.driverFeet.length===2&&train.passengerSeats.length>30)
assert.ok(METRO_RAIL_OFFSET===METRO_TRAIN_FLOOR)
console.log('Metro geometry: all 8 level platforms, exact boarding thresholds and door-side matching, real shaft openings/lift floor, all articulated carriage transforms, '+track.instances+' track instances / '+track.sweptSections+' continuous sections / '+renderedMeshes+' mesh objects PASS')

// Real humanoid seat, hands and feet in the actual driver's cabin.
const [{GLTFLoader},{MeshoptDecoder},{makePlayer},fs]=await Promise.all([
 import('three/addons/loaders/GLTFLoader.js'),import('three/addons/libs/meshopt_decoder.module.js'),import('../src/three-world/player.js'),import('node:fs')
])
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}})
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const bytes=fs.readFileSync(new URL('../src/three-world/assets/realistic-man.glb',import.meta.url))
const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
const original=GLTFLoader.prototype.load;GLTFLoader.prototype.load=function(_url,done){done(gltf)}
try{
 metro.update({distance:METRO_STATIONS[0].distance,station:0,doors:1,doorSide:1,speed:0})
 root.updateMatrixWorld(true)
 const p=makePlayer();p.root.position.copy(world(train.driverAnchor));train.driverAnchor.getWorldQuaternion(p.root.quaternion)
 for(let i=0;i<25;i++)p.update(1/60,0,false,true,{car:true,grips:train.driverGrips.map(world),feet:train.driverFeet.map(world)})
 p.root.updateMatrixWorld(true)
 const car=train.cars[2].body,pelvis=car.worldToLocal(world(p.root.getObjectByName('Hips')))
 near(pelvis.x,0,.08,'Driver pelvis centered on cushion')
 near(pelvis.z,4.16,.13,'Driver pelvis not outside seat')
 near(pelvis.y,1.62,.05,'Driver pelvis on cushion top')
 for(const [i,side] of ['Left','Right'].entries()){
  const hand=world(p.root.getObjectByName(side+'HandMiddle1')),foot=world(p.root.getObjectByName(side+'Foot'))
  assert.ok(hand.distanceTo(world(train.driverGrips[i]))<.085,'Driver hand on real control')
  assert.ok(foot.distanceTo(world(train.driverFeet[i]))<.07,'Driver foot on cabin floor')
 }
 const head=car.worldToLocal(world(p.root.getObjectByName('Head')))
 assert.ok(head.y<metroCoachY(2.69)&&head.z>3.5&&head.z<4.9,'Driver head in actual front cabin')
 console.log('Real driver avatar pelvis, grips, feet and roof clearance PASS')
}finally{GLTFLoader.prototype.load=original}
