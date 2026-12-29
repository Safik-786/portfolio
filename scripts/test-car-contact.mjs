import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import {newCar,resetCar,stepCar,canDrive,driveContact,roadPoint,ROAD_HALF,SIDEWALK,ROAD_STRAIGHT,CROSS_X} from '../src/three-world/roadLayout.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {makeCarContactFx} from '../src/three-world/carContactFx.js'
import {buildCarShell} from '../src/three-world/vehicleSurfaces.js'

const make=(x,z,heading,speed=0)=>Object.assign(newCar({x,z,heading}),{speed,halfWidth:1.3,halfLength:2.5,index:1})
const tick=(car,throttle,steer,dt=1/60,others=[])=>{
 stepCar(car,throttle,steer,dt,others)
 assert.ok(canDrive(car.x,car.z,car.heading,others,car),`swept car footprint remains valid at ${car.x},${car.z}`)
}
function headOn(fps){
 const car=make(100,65,0,25),dt=1/fps
 let impact=null,prior=null
 for(let i=0;i<fps*3;i++){
  const before=car.speed;tick(car,1,0,dt)
  if(car.contact.active&&!impact){impact=car.lastImpact;prior=before;assert.ok(car.speed<prior*.55&&car.speed>prior*.10,'first square impact sharply drops speed without an arbitrary freeze')}
 }
 assert.ok(impact&&impact.side==='front'&&impact.kind==='road')
 assert.ok(impact.normalZ<-.99&&impact.normalSpeed>20&&impact.strength>.9)
 assert.ok(Math.abs(car.speed)<.3,'sustained head-on contact gradually comes to rest')
 assert.equal(car.impactId,1,'steady pressure against edge does not emit repeated bursts')
 return car
}

test('head-on edge impact drops speed sharply at 30/60 FPS and allows reversal',()=>{
 const a=headOn(30),b=headOn(60)
 assert.ok(Math.abs(a.z-b.z)<.12,'substeps produce consistent boundary position at different frame rates')
 const stopped=b.z
 for(let i=0;i<100;i++)tick(b,-1,-.5)
 assert.ok(b.speed<-4&&b.z<stopped-3,'reverse escapes the boundary without becoming stuck')
 assert.ok(!b.contact.active)
})

test('glancing curb contact slides tangentially, sheds speed, and steers back onto road',()=>{
 const car=make(100,67.75,Math.PI/2-.22,25)
 let startX=null,startSpeed=0,impactBefore=0,slip=0
 for(let i=0;i<120;i++){
  const before=car.speed;tick(car,1,0)
  if(car.contact.active){
   if(startX===null){startX=car.x;startSpeed=car.speed;impactBefore=before}
   slip=Math.max(slip,car.contact.slipSpeed)
  }
 }
 assert.ok(startX!==null&&car.x-startX>30,'car traverses the edge instead of dead-stopping')
 assert.ok(slip>4,'actual tangential motion is recorded in contact state')
 assert.ok(startSpeed<impactBefore*.95&&startSpeed>impactBefore*.6&&car.speed>12,'glancing impact loses speed immediately then can accelerate after deflection')
 assert.ok(car.lastImpact.normalZ<-.99&&car.lastImpact.side==='left')
 assert.equal(car.impactId,1,'a continuous scrape emits one initial impact')
 for(let i=0;i<75;i++)tick(car,.5,-1)
 assert.ok(car.z<65&&!car.contact.active,'steering inward releases from the edge')
})

test('low-speed steering can turn away from a blocked nose and release a parking maneuver',()=>{
 const car=headOn(60),startX=car.x
 for(let i=0;i<360;i++)tick(car,1,1)
 assert.ok(car.heading<-.8&&car.x<startX-.3,'collision-checked steering pivots away instead of getting permanently wedged')
})

test('already touching boundary can recover and steer or reverse',()=>{
 const car=make(100,68.23,0,0)
 assert(!canDrive(car.x,car.z,car.heading,[],car),'preexisting bumper overlap')
 for(let i=0;i<120;i++)tick(car,-1,-.5)
 assert(car.z<65&&car.speed<-3&&!car.contact.active,'bounded separation releases the stuck vehicle')
})
test('high-speed swept vehicle SAT prevents tunnelling and catches crossing edges',()=>{
 const car=make(90,60,Math.PI/2,49),other=make(100,60,0),others=[car,other]
 let first=null
 for(let i=0;i<70;i++){
  tick(car,1,0,.05,others)
  if(!first&&car.contact.active)first=car.lastImpact
 }
 assert.ok(first&&first.kind==='vehicle','vehicle contact recorded')
 assert.ok(first.normalX<-.8,'impact normal points away from the other car')
 assert.ok(car.x<other.x-2&&Math.abs(car.speed)<.3,'moving vehicle stops before parked one, without tunnelling')
 assert.equal(car.impactId,1)
 const cross=make(120,60,0),crossOther=make(120,60,Math.PI/2)
 // Perpendicular elongated rectangles intersect even when neither's outer
 // corners fall inside the other. SAT detects this edge-crossing overlap.
 assert.equal(canDrive(cross.x,cross.z,cross.heading,[crossOther],cross),false)
 assert.equal(driveContact(cross.x,cross.z,cross.heading,[crossOther],cross).kind,'vehicle')
})

test('bounded sweeps keep the full car inside a curved boulevard edge',()=>{
 const d=ROAD_STRAIGHT-CROSS_X+28,position=roadPoint(d,ROAD_HALF+SIDEWALK-3.1)
 const car=make(position.x,position.z,position.heading-.11,38)
 assert.ok(canDrive(car.x,car.z,car.heading,[],car),'initial curved reservation fits')
 for(let i=0;i<80;i++)tick(car,1,0,.05)
 assert.ok(car.lastImpact,'curve boundary contact occurred without cutting across it')
 assert.ok(Number.isFinite(car.contact.strength)&&Number.isFinite(car.wheelSpin))
})

// Node constructs actual rendered cars and coachwork; only CanvasTexture
// badge drawing is mocked. No WebGL or network needed for deterministic QA.
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
test('actual drive update attaches localized scratch marks, finite sparks, dedups impacts and resets cleanly',()=>{
 const scene=new THREE.Group(),drive=makeCoastalDrive(scene),car=drive.cars[0]
 const spark=drive.group.getObjectByName('Brief collision spark trails'),scratch=car.body.getObjectByName('Persistent scraped coachwork')
 assert.ok(spark&&scratch,'actual drive is wired to collision effects')
 assert.equal(spark.visible,false);assert.equal(scratch.visible,false)
 Object.assign(car,{x:100,z:64.5,heading:0,speed:28})
 let impactTime=-1
 for(let i=0;i<40;i++){
  tick(car,1,0,1/60,drive.cars);drive.update(i/60)
  if(impactTime<0&&car.lastImpact){
   impactTime=i/60
   assert.ok(spark.visible&&spark.geometry.drawRange.count>0&&spark.geometry.drawRange.count<=192,'finite spark burst')
   assert.ok(scratch.visible&&scratch.geometry.drawRange.count>0,'scratches attach to actual coachwork')
   const count=spark.geometry.drawRange.count,markCount=scratch.geometry.drawRange.count
   const pos=Array.from(spark.geometry.attributes.position.array.slice(0,count*3))
   assert.ok(pos.every(Number.isFinite))
   // Spark origin lies near this vehicle shell, not exhaust or a remote car.
   const point=new THREE.Vector3(...pos.slice(0,3));drive.group.localToWorld(point);car.body.worldToLocal(point)
   assert.ok(point.z>1.5&&Math.abs(point.x)<1.2&&point.y>.15,'spark on front panel contact')
   const vertices=scratch.geometry.attributes.position
   for(let j=0;j<markCount;j++){assert.ok(vertices.getZ(j)>1.7&&Math.abs(vertices.getX(j))<1.15,'scrape anchored to front coachwork mesh')}
   drive.update(i/60);drive.update(i/60)
   assert.equal(spark.geometry.drawRange.count,count,'same frame cannot spawn extra sparks')
   assert.equal(scratch.geometry.drawRange.count,markCount,'same event adds one scrape')
  }
 }
 assert.ok(impactTime>=0)
 const storedScratch=scratch.geometry.drawRange.count
 for(let i=40;i<160;i++){tick(car,1,0,1/60,drive.cars);drive.update(i/60)}
 assert.equal(spark.visible,false,'sparks expire even with throttle held into curb')
 assert.equal(scratch.geometry.drawRange.count,storedScratch,'visible marks persist without multiplying')
 assert.ok(scratch.visible)
 resetCar(car);drive.update(160/60)
 assert.equal(scratch.visible,false,'returning to rental bay clears old damage')
 assert.equal(spark.visible,false)
 // Separate side swipe creates marks on that actual flank, not the front.
 Object.assign(car,{x:205,z:67.6,heading:Math.PI/2-.19,speed:24})
 for(let i=0;i<70;i++){tick(car,1,0,1/60,drive.cars);drive.update(3+i/60)}
 assert.ok(car.lastImpact&&car.lastImpact.side==='left')
 assert.ok(scratch.visible&&scratch.geometry.drawRange.count>0)
 for(let j=0;j<scratch.geometry.drawRange.count;j++)assert.ok(scratch.geometry.attributes.position.getX(j)<-.45,'side abrasion follows left side mesh')
 console.log('Finite spark pool, deduplicated events, persistent surface-traced front/side scratches verified')
})

test('pedestrian rail openings emit no metal damage, vehicle impacts still emit, resumed tabs clear stale sparks',()=>{
 const group=new THREE.Group(),body=new THREE.Group()
 group.add(body)
 const coachwork=buildCarShell(body,new THREE.MeshStandardMaterial({color:0x163e62}),
  [[-2.2,.90,.23,.64],[-1,1,.23,.82],[0,1,.23,.86],[1,1,.23,.80],[2.2,.9,.24,.56]],
  {wheelRadius:.36,cabinRear:-1,cabinFront:.8})
 const car=Object.assign(make(0,60,0),{body,coachwork})
 const fx=makeCarContactFx(group,[car],()=>0,()=>false)
 group.updateMatrixWorld(true)
 const spark=group.getObjectByName('Brief collision spark trails'),scratch=body.getObjectByName('Persistent scraped coachwork')
 const base={side:'left',localX:-1.30,localZ:.15,pointX:-1.30,pointZ:60.15,normalX:1,normalZ:0,tangentX:0,tangentZ:1,strength:.8,normalSpeed:8,slipSpeed:3}
 car.lastImpact={...base,id:1,kind:'road'};car.impactId=1;fx.update(0)
 assert.equal(spark.visible,false,'open rail gap has no sparks')
 assert.equal(scratch.visible,false,'open rail gap has no metal scratch')
 car.lastImpact={...base,id:2,kind:'vehicle'};car.impactId=2;fx.update(.1)
 assert.ok(spark.visible&&scratch.visible,'vehicle contact still makes localized damage')
 fx.update(10);assert.equal(spark.visible,false,'resumed tab cannot retain an old spark burst')
 assert.ok(scratch.visible,'paint scuff persists')
 fx.dispose();assert.equal(group.getObjectByName('Brief collision spark trails'),undefined)
})
