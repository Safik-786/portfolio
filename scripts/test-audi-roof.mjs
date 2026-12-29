import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(new THREE.Group()).cars[3],r=car.convertibleRoof
assert.ok(r,'Audi Spyder roof is attached to real driveable car')
car.rig.position.set(0,0,0);car.rig.rotation.set(0,0,0);car.body.rotation.set(0,0,0);car.rig.updateMatrixWorld(true)
const ray=new THREE.Raycaster()
function cast(x,z,mesh){car.rig.updateMatrixWorld(true);ray.set(car.body.localToWorld(new THREE.Vector3(x,3,z)),new THREE.Vector3(0,-1,0));return ray.intersectObject(mesh,false)[0]}
const shape=()=>Array.from(r.roof.geometry.attributes.position.array)
assert.equal(r.progress,0);assert.ok(r.roof.visible)
const sealed=shape()
assert.ok(cast(-.32,.1,r.roof)?.point.y>1.35)
const windscreenBefore=car.exterior.glass.geometry.index.array.slice()
const coachworkBefore=car.exterior.paint.geometry.index.array.slice()
r.setProgress(.48);assert.ok(r.roof.visible);assert.ok(r.lid.rotation.x<-.9);assert.ok(r.sideGlass.position.y<-.4);assert.notDeepEqual(shape(),sealed)
const intermediate=shape()
r.setProgress(.64);assert.ok(r.roof.visible);assert.ok(r.roof.geometry.boundingSphere.radius<.9)
r.setProgress(1);assert.equal(r.roof.visible,false);assert.ok(Math.abs(r.lid.rotation.x)<.001);assert.equal(r.rearWindow.visible,false)
assert.equal(cast(-.32,.1,car.exterior.paint),undefined,'no hidden coupe roof over driver')
assert.ok(cast(0,1.05,car.exterior.glass),'fixed windshield remains')
assert.deepEqual(car.exterior.glass.geometry.index.array,windscreenBefore)
assert.deepEqual(car.exterior.paint.geometry.index.array,coachworkBefore)
r.setProgress(.48);assert.deepEqual(shape(),intermediate,'reverse path returns exactly to same geometry')
r.setProgress(0);assert.deepEqual(shape(),sealed);assert.ok(r.roof.visible);assert.ok(r.rearWindow.visible);assert.equal(r.sideGlass.position.y,-0)
console.log('Audi: original windshield and coachwork remain unchanged, independent glazing, visible folding textile, hinged storage lid and exact reversible geometry PASS')
