import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCounterStaff,counterStaffBlocks} from '../src/three-world/counterStaff.js'
import {PURI_RAIL_COUNTER_STAFF,TERMINAL_RAIL_COUNTER_STAFF,railCounterStaffBlocks} from '../src/three-world/intercity/intercityStationStaffLayout.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {intercityYardWalkable,intercityYardSurface,intercityTicketNearby,INTERCITY_TICKET_KIOSKS} from '../src/three-world/intercity/intercityStationLayout.js'
import {makeDistrictGeometry} from '../src/three-world/districtGeometry.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),m=new THREE.Matrix4(),box=new THREE.Box3()
function verify(staff,scene,terminal){
 scene.updateMatrixWorld(true);assert(staff.mesh.isInstancedMesh&&staff.mesh.count===3);assert(!staff.mesh.isSkinnedMesh,'no animated NPC rigs')
 assert(staff.mesh.geometry.index.count/3<9000,'bounded real-body mesh per employee');assert(staff.mesh.geometry.attributes.color.count===staff.mesh.geometry.attributes.position.count);assert(!staff.mesh.material.map&&!staff.mesh.castShadow)
 const placements=terminal?TERMINAL_RAIL_COUNTER_STAFF:PURI_RAIL_COUNTER_STAFF
 for(const [i,p] of placements.entries()){
  staff.mesh.getMatrixAt(i,m);box.copy(staff.mesh.geometry.boundingBox).applyMatrix4(m)
  assert(Math.abs(box.min.y-p.y)<.002&&Math.abs(box.max.y-p.y-p.height)<.015,'soles grounded and human scale')
  assert(p.role&&p.z<(terminal?-26-.525:-29-.85),'real desk rear position');assert(box.max.z<(terminal?-26-.525:-29-.85),'person does not intersect counter')
  assert(railCounterStaffBlocks(p.x,p.z,.25,terminal));assert(counterStaffBlocks(placements,p.x,p.z,.25,p.y));assert.equal(intercityYardSurface(p.x,p.z,p.y,.25,terminal),null,'employee physical occupied footprint')
  const floor=staff.root.localToWorld(new THREE.Vector3(p.x,p.y,p.z));ray.set(floor.clone().addScaledVector(down,-.03),down);ray.far=.06
  assert(ray.intersectObject(scene,true).some(h=>h.object!==staff.mesh&&Math.abs(h.point.y-floor.y)<.012),'real station floor under feet')
  const face=staff.root.localToWorld(new THREE.Vector3(p.x,p.y+p.height*.90,p.z+.06)),eye=staff.root.localToWorld(new THREE.Vector3(p.x,p.y+1.58,terminal?-24.15:-26.55));ray.set(eye,face.clone().sub(eye).normalize());ray.far=eye.distanceTo(face)+.15
  assert.equal(ray.intersectObject(scene,true)[0]?.object,staff.mesh,'staff face visible from the actual public counter at eye height')
 }
 for(const x of terminal?[-17,17]:[-18,18])assert(!intercityYardWalkable(x,terminal?-26:-29,.25,terminal),'actual desk itself is solid')
 const deskZ=terminal?-24.65:-27.40
 for(const x of terminal?[-19,-15]:[-21,-15]){assert(intercityYardWalkable(x,deskZ,.25,terminal));assert(intercityTicketNearby(x,deskZ,.24,terminal),'actual staff ticket approach stays interactive')}
 for(const k of INTERCITY_TICKET_KIOSKS){assert(intercityYardWalkable(k.approach.x,k.approach.z,.25,terminal));assert(!railCounterStaffBlocks(k.approach.x,k.approach.z,.25,terminal),'self-service kiosk not staffed or blocked')}
 assert(intercityYardWalkable(0,-26,.25,terminal),'clear central concourse')
}
for(const name of ['Bhubaneswar Railway Station','Nandankanan Park Access · virtual station','Grand Central Railway · Puri arrival terminal']){
 const yard=makeIntercityRailYard({name,parked:false,terminal:true});verify(yard.counterStaff,yard.root,true);yard.release();assert.equal(yard.counterStaff.root.parent,null,'released staff resources')
}
const scene=new THREE.Group(),district=makeDistrictGeometry(scene,METRO_STATIONS,{heightAt:()=>0});assert.equal(district.staffGroups.length,1);verify(district.staffGroups[0],scene,false);district.release()
const airport=makeCounterStaff(new THREE.Group(),[{x:1,y:2,z:3,heading:Math.PI/2}],{uniform:'airport'});assert(airport.mesh.count===1);airport.release();airport.release()
console.log('PASS: actual Puri/BBS/NAND counters with three grounded staff, clear eye-level customer sightlines, no blocked ticket machines or approach, physical staff collision and single bounded instanced draw per terminal.')
