import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createWorldStream} from '../src/three-world/worldStream.js'
import {hullSampler} from '../src/three-world/hullSampler.js'
import {makeMetroAccessPaths} from '../src/three-world/metroAccessGeometry.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {streamedAirportJet} from '../src/three-world/selectableAirportJet.js'
import {makeMetro} from '../src/three-world/metroGeometry.js'

const stream=createWorldStream(),camera=new THREE.PerspectiveCamera(65,1.6,.1,1500)
const bounds=new THREE.Box3(new THREE.Vector3(-830,0,-570),new THREE.Vector3(-810,30,-530))
const root=new THREE.Group(),jet=streamedAirportJet(root,'executive',stream,bounds)
const paths=makeMetroAccessPaths(root,()=>0,stream)
assert.equal(paths.children.length,0)
camera.position.set(0,2,30)
camera.lookAt(bounds.getCenter(new THREE.Vector3()))
stream.prepare(camera,true)
assert.equal(root.children.length,1,'jet hidden behind reception walls')
assert(paths.children.length>0,'near paths prepared')
const pending=stream.remaining
camera.position.set(-800,2,-535)
stream.prepare(camera)
assert(stream.remaining<pending)
const count=root.children.length
assert.equal(jet.rig.parent,root)
assert.equal(root.children.length,count,'jet already built at destination')
jet.flight.x+=12
jet.update(0,false)
assert.equal(jet.rig.position.x,jet.flight.x)
jet.selectStyle('sport')
assert.equal(jet.flight.aircraftStyle,'sport')
jet.selectStyle('executive')
const other=createWorldStream(),direct=streamedAirportJet(root,'executive',other,bounds)
assert(direct.boarding)
assert.equal(other.remaining,0,'boarding can force construction')
const yard=makeIntercityRailYard({deferStock:true})
assert(yard.trains.every(t=>!t.loaded))
const model=yard.trains[1].model
assert(model.root.parent===yard.root)
assert.equal(yard.trains.filter(t=>t.loaded).length,1)
yard.release()
assert(!yard.trains[0].loaded,'release skips unused stock')
const metro=makeMetro(root,{progressive:true})
assert.equal(metro.forwardExteriors.length,0)
metro.updateFleet(0,null,{x:1e4,z:1e4})
assert.equal(metro.reverseExteriors.length,0)
metro.updateFleet(10)
assert(metro.forwardExteriors.length>0&&metro.reverseExteriors.length>0)
const first=metro.forwardExteriors[0]
metro.updateFleet(12,null,{x:1e4,z:1e4})
assert(!first.root.visible)
metro.updateFleet(14)
assert.equal(metro.forwardExteriors[0],first)
for(const side of [THREE.DoubleSide,THREE.FrontSide,THREE.BackSide]){
 const geometry=new THREE.SphereGeometry(2,24,12),mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side}))
 const sample=hullSampler(geometry,side)
 for(let i=-20;i<=20;i++){
  const ray=new THREE.Raycaster(new THREE.Vector3(4,.12,i/8),new THREE.Vector3(-1,0,0))
  const point=sample(ray.ray),expected=ray.intersectObject(mesh,false)[0]?.point
  assert.deepEqual(point??null,expected??null)
 }
}
console.log('PASS: streaming, airport arrival and direct access, train reuse, lazy yard cleanup, exact hull intersections')
