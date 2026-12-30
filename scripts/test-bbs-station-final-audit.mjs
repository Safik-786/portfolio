import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {INTERCITY_PLATFORMS as P,INTERCITY_TICKET_KIOSKS as K,INTERCITY_HALL_COUNTERS as D,intercityTicketNearby} from '../src/three-world/intercity/intercityStationLayout.js'
import {BBS_FACADE_COLUMNS,bbsStationExteriorBlocks} from '../src/three-world/intercity/bbsStationExterior.js'
import {BBS_RAIL_LIFT as L,BBS_RAIL_LIFTS,bbsRailLiftSurface,createBbsRailLifts} from '../src/three-world/intercity/bbsRailLifts.js'
import {TERMINAL_RAIL_COUNTER_STAFF} from '../src/three-world/intercity/intercityStationStaffLayout.js'
import {bbsTerminalWorld,bbsNorthBridgeGround,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {RAIL_GATE_Z,RAIL_GATE_LANES,RAIL_GATE_OUTER_Z,createRailAccess,railAccessWalkable,buyRailAccess,requestRailGate,stepRailAccess} from '../src/three-world/intercity/intercityFareAccess.js'
import {bbsStationVisible,BBS_STATION_VISIBILITY} from '../src/three-world/intercity/bbsStationJourneyGuide.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const scene=new THREE.Group(),yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true,runningRails:false});scene.add(yard.root);yard.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),root=yard.root
let floors=0,blocked=0
const floor=(x,z,y,meshes,tol=.012)=>{
 ray.set(new THREE.Vector3(x,y+.06,z),down);ray.far=.12
 assert(ray.intersectObjects(meshes,true).some(h=>Math.abs(h.point.y-y)<tol),'rendered floor '+[x,z,y]);floors++
}
const isBlocked=(x,z,y=.24)=>{assert.equal(privateTerminalSurface(x,z,y,.24,'BBS'),null,'physical obstacle '+[x,z,y]);blocked++}
const hall=[root.getObjectByName('hallTile'),root.getObjectByName('granite')]
for(const lane of [-6.25,0,6.25])for(const dx of [-.9,-.45,0,.45,.9])for(let z=-30.8;z<=16.8;z+=.6){
 const x=lane+dx
 assert.equal(privateTerminalSurface(x,z,.24,.24,'BBS'),.24,'actual entrance-to-scanner corridor '+[x,z])
 floor(x,z,.24,hall)
}
for(const x of [-9.45,-3.15,3.15,9.45]){
 ray.set(new THREE.Vector3(x,1.92,-1),new THREE.Vector3(0,0,-1));ray.far=5
 assert(ray.intersectObject(root,true).some(h=>Math.abs(h.point.z+4)<.5),'solid entrance frame')
 isBlocked(x,-4)
}
for(const c of BBS_FACADE_COLUMNS){isBlocked(c.x,c.z);assert(bbsStationExteriorBlocks(c.x,c.z))}
for(const side of [-1,1])for(let z=-30.2;z<=-5.8;z+=.6){
 ray.set(new THREE.Vector3(side*26,1.9,z),new THREE.Vector3(side,0,0));ray.far=5
 const hit=ray.intersectObject(root,true)[0];assert(hit&&Math.abs(hit.point.x)>28.7&&Math.abs(hit.point.x)<29.5)
 isBlocked(side*28.85,z);isBlocked(side*29.30,z)
 assert.equal(privateTerminalSurface(side*28.55,z,.24,.24,'BBS'),.24,'free inner hall wall clearance')
}
for(const side of [-1,1]){isBlocked(side*29.30,-5);assert.equal(privateTerminalSurface(side*28.85,-5,.24,.24,'BBS'),.24)}
for(const k of K){isBlocked(k.x,k.z);for(const dx of [-.20,0,.20]){assert(intercityTicketNearby(k.approach.x+dx,k.approach.z,.24,true,'BBS'));assert.equal(privateTerminalSurface(k.approach.x+dx,k.approach.z,.24,.24),.24);floor(k.approach.x+dx,k.approach.z,.24,hall)}}
for(const d of D)isBlocked(d.x,d.z)
for(const s of TERMINAL_RAIL_COUNTER_STAFF)isBlocked(s.x,s.z)
for(const p of P){
 for(let x=-54.5;x<=54.5;x+=1.25)for(const dz of [-2.65,-2.5,2.5,2.65]){
  const z=p.z+dz
  assert.equal(privateTerminalSurface(x,z,p.height,.24,'BBS'),p.height,'continuous protected aisle '+[x,z])
  floor(x,z,p.height,[root.getObjectByName('platformStone')])
 }
 for(const side of [-1,1])if(p.number!==1||side!==1)isBlocked(0,p.z+side*(p.width/2+.03),p.height)
}
for(const [i,l] of BBS_RAIL_LIFTS.entries()){
 const shaft=yard.railLifts.root.children[i]
 for(const [x,y,side] of [[L.east,L.low,1],[L.west,L.high,-1]]){
  ray.set(new THREE.Vector3(x+side*.5,y+1.1,l.z),new THREE.Vector3(-side,0,0));ray.far=.8
  const hit=ray.intersectObject(shaft,true).find(h=>h.object.name==='Lift landing door panels');assert(hit,'closed rendered landing')
  const insideMargin=hit.point.x+side*.20
  assert.equal(bbsRailLiftSurface(insideMargin,l.z,y,.24),null,'no collision bleed into closed door')
  blocked++
 }
 for(const side of [-1,1])isBlocked((L.west+L.east)/2,l.z+side*(L.halfZ-.05),L.low)
 assert.equal(privateTerminalSurface(L.east+.30,l.z,L.low,.24),.92,'clear lower lift approach')
 assert.equal(privateTerminalSurface(L.west-.30,l.z,L.high,.24),L.high,'clear upper lift approach')
}
// Entire gate boundary is closed until a real ticket is scanned. Only one
// physical lane may allow passage during its open phase.
const gate=createRailAccess()
for(let x=-59;x<=59;x+=.25){assert(!railAccessWalkable(gate,x,RAIL_GATE_Z));blocked++}
assert(buyRailAccess(gate,'platform'));assert(requestRailGate(gate,0,RAIL_GATE_OUTER_Z));stepRailAccess(gate,.6);yard.setFareGate(gate.lane,gate.amount)
for(const x of [-6.25,6.25])assert(!railAccessWalkable(gate,x,RAIL_GATE_Z))
for(let x=-1.1;x<=1.1;x+=.1)assert(railAccessWalkable(gate,x,RAIL_GATE_Z))
yard.setFareGate(null,0)
// Connected street forecourt extension, exact rendered public surface.
const road=makeBbsStationRoad(scene,{northExtension:true,connectorOnly:true});road.setOrigin({x:0,z:0});scene.updateMatrixWorld(true)
const roadMeshes=[road.root.getObjectByName('Continuous BBS station public forecourt extension'),road.root.getObjectByName('pedestrian pavement · Connected broad public promenade and flush pavements'),road.root.getObjectByName('continuous connected public road')]
for(let z=17.2;z<=33.5;z+=.35)for(const x of [-2,-1,0,1,2]){
 const q=bbsTerminalWorld(x,z),y=bbsNorthBridgeGround(q.x,q.z,.24);assert(y!==null,'real public forecourt corridor');floor(q.x,q.z,y,roadMeshes,.035)
}
road.release()
function budget(r){
 let draws=0,instances=0,triangles=0,instanced=0;const geometry=new Set(),material=new Set(),texture=new Set()
 r.traverseVisible(o=>{if(!o.isMesh)return;draws++;const n=o.count??1;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*n;if(o.isInstancedMesh){instanced++;instances+=n}geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){material.add(m);for(const k of ['map','bumpMap','normalMap'])if(m[k])texture.add(m[k])}})
 return {draws,instances,triangles,instanced,geometry:geometry.size,materials:material.size,textures:texture.size}
}
yard.setCoachService(1,'blue',-1);yard.setCoachService(2,'vande',1);yard.setCoachService(3,'private',1)
const local=budget(root),lift=budget(yard.railLifts.root)
assert(local.draws<=461&&local.triangles<=169000&&local.instances<7900,'whole visible station without separate trains, conservative maximum')
assert(lift.draws===32&&lift.triangles===2688,'four stationary shafts batched; moving doors retained')
const initialSigns=yard.signs.length
for(let i=0;i<10;i++){
 const old=yard.coachBoards.get(1),res=new Set()
 for(const g of [...old.groups,old.service])g.traverse(o=>{if(o.isInstancedMesh)res.add(o);if(o.isMesh&&o.material.map){res.add(o.geometry);res.add(o.material);res.add(o.material.map)}})
 let disposed=0;for(const r of res)r.addEventListener('dispose',()=>disposed++)
 assert(yard.setCoachService(1,'blue',i%2===0?1:-1))
 assert.equal(disposed,res.size,'each obsolete sign resource disposed once')
 assert.equal(yard.signs.length,initialSigns,'bounded sign count during service changes')
 const fresh=yard.coachBoards.get(1);yard.setCoachService(1,'blue',i%2===0?1:-1);assert.equal(yard.coachBoards.get(1),fresh,'stable service identity')
}
const liftState=createBbsRailLifts();for(let i=0;i<250;i++){
 liftState.states[0].door=(i%25)/25;liftState.states[0].y=L.low+(L.high-L.low)*(i/250);yard.railLifts.set(liftState.states)
}
assert.deepEqual(budget(root),local,'no dynamic lift/sign mesh or texture allocation')
const near=bbsTerminalWorld(0,0),far=bbsTerminalWorld(BBS_STATION_VISIBILITY.hide+40,0),between=bbsTerminalWorld(710,0)
assert(bbsStationVisible(near,false));assert(!bbsStationVisible(far,true));assert(bbsStationVisible(between,true)&&!bbsStationVisible(between,false))
root.visible=bbsStationVisible(far,true);assert.equal(budget(root).draws,0)
root.visible=bbsStationVisible(near,false);assert.deepEqual(budget(root),local)
const cabinFloor=yard.railLifts.root.getObjectByName('Lift physical cabin floor'),owned=new Set([cabinFloor.geometry,cabinFloor.material]);let disposed=0
for(const o of owned)o.addEventListener('dispose',()=>disposed++)
yard.release();yard.release();assert.equal(disposed,owned.size,'station release idempotently disposes owned lift resources once');assert.equal(scene.children.length,0)
console.log(JSON.stringify({floors,blocked,local,lift,farVisibleDraws:0}))
console.log('PASS full BBS geometry/support sweep, actual shaft/entry/wall boundaries, forecourt, fare gate, dynamic resource lifecycle and bounded local/far draw eligibility.')
