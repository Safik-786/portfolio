import assert from 'node:assert/strict'
import * as THREE from 'three'
import {applyFlightViewRange,FLIGHT_VIEW_RANGES} from '../src/three-world/flightCameraPolicy.js'
const camera=new THREE.PerspectiveCamera(65,1,.06,1450),fog=new THREE.Fog(0xa5c4d4,120,1320)
let rebuilds=0;const original=camera.updateProjectionMatrix.bind(camera);camera.updateProjectionMatrix=()=>{rebuilds++;original()}
for(const name of ['regionalFlight','localFlight','regionalFoot']){
 const p=applyFlightViewRange(camera,fog,name);assert(camera.far>fog.far&&fog.far>fog.near);assert.equal(camera.far,p.far);assert.equal(camera.near,.06,'cockpit near clip preserved')
 const n=rebuilds;applyFlightViewRange(camera,fog,name);assert.equal(rebuilds,n,'no projection rebuild per frame')
}
applyFlightViewRange(camera,fog,'ground');assert.equal(camera.far,FLIGHT_VIEW_RANGES.ground.far);assert.equal(camera.far,1450)
assert(rebuilds===3,'only transitions rebuild camera projection')
console.log('PASS active flight view fog completes before camera clip; normal walking range restored without changing the close cockpit near plane')
