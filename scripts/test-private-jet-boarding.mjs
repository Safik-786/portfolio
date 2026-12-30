import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {pilotStairSurface,pilotStairGuard,pilotStairBottom,pilotThreshold,pilotLocal,pilotWorld,PILOT_ENTRY} from '../src/three-world/privateJetBoarding.js'
import {AIRPORT_Y} from '../src/three-world/airportLayout.js'
const a=makeAirport(new THREE.Group()),j=a.jet,h=j.flight
const bottom=pilotStairBottom(h),top=pilotThreshold(h)
assert(a.pilotBoarding.stairs.visible)
assert(a.pilotBoarding.door.rotation.y>1)
const r=.25,entry=PILOT_ENTRY
let previous=h.y
for(let x=entry.startX;x<=entry.thresholdX+.0001;x+=.04){const p=pilotWorld(h,x,entry.z),surface=pilotStairSurface(h,...p,r);assert(surface!==null);assert(surface>=previous-.0001&&surface-previous<.03);previous=surface}
assert.equal(pilotStairSurface(h,...top,r),AIRPORT_Y+entry.floor)
assert(pilotStairGuard(h,...pilotWorld(h,-2,entry.z+.51),.25))
assert.equal(pilotStairSurface(h,...pilotWorld(h,-2,entry.z+1),r),null)
j.rig.updateMatrixWorld(true)
const ray=new THREE.Raycaster()
for(const y of [1.75,2.2,2.6,3.05]){
 const origin=j.body.localToWorld(new THREE.Vector3(-3.8,y,entry.z)),target=j.body.localToWorld(new THREE.Vector3(-.35,y,entry.z));ray.set(origin,target.clone().sub(origin).normalize())
 for(const mesh of [j.parts.body,j.parts.glass])assert(!ray.intersectObject(mesh,false).some(hit=>hit.distance<origin.distanceTo(target)),'actual open side aperture '+y)
}
a.pilotBoarding.update(true);assert(!a.pilotBoarding.stairs.visible);assert.equal(a.pilotBoarding.door.rotation.y,0)
const o=j.body.localToWorld(new THREE.Vector3(-3,2.15,entry.z)),t=j.body.localToWorld(new THREE.Vector3(-.4,2.15,entry.z));ray.set(o,t.clone().sub(o).normalize());assert(ray.intersectObject(a.pilotBoarding.door,true).some(hit=>hit.distance<o.distanceTo(t)),'matching closed door skin blocks aperture')
a.pilotBoarding.update(false);assert(a.pilotBoarding.stairs.visible)
h.speed=5;a.pilotBoarding.update(false);assert(!a.pilotBoarding.stairs.visible);assert.equal(pilotStairSurface(h,...top),null)
console.log('Private jet actual cut aperture, fitted landing, solid graded stair, guards, closed door in movement PASS')
