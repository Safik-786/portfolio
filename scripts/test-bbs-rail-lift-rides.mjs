import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
import {BBS_RAIL_LIFT as L} from '../src/three-world/intercity/bbsRailLifts.js'
const center=(L.west+L.east)/2
function walk(ride,x,z){
 for(let i=0;i<1800;i++){
  const f=ride.foot,dx=x-f.x,dz=z-f.z,n=Math.hypot(dx,dz);if(n<.1)return
  ride.update(.05,{forward:dz/n,side:dx/n,orbit:0,pace:2.3})
 }throw Error('real ride walk blocked '+JSON.stringify(ride.foot)+' → '+[x,z])
}
for(const privateTrain of [true,false]){
 const scene=new THREE.Group(),ride=privateTrain?createPrivateRailRide(scene):createRegionalRailRide(scene,{type:'vande',local:{x:-.85,z:-9.15}})
 if(privateTrain){Object.assign(ride.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});ride.update(0);assert(ride.disembark())}
 else{ride.start();for(let i=0;i<2000&&!ride.journey.state.finished;i++)ride.journey.update(.15);assert(ride.journey.state.finished);ride.update(.01);assert(ride.requestExit());for(let i=0;i<180&&!ride.foot;i++)ride.update(.1)}
 assert.equal(ride.foot.code,'BBS')
 walk(ride,ride.foot.x,-65.5);walk(ride,L.east+.71,-65.5);walk(ride,L.east+.71,-63)
 assert.equal(ride.status().railLift.action,'call');assert(ride.railLiftAction())
 for(let i=0;i<50;i++)ride.update(.05)
 walk(ride,center,-63);assert.equal(ride.status().railLift.action,'travel');assert(ride.railLiftAction())
 const old={...ride.foot};for(let i=0;i<140;i++){ride.update(.05);assert(Math.hypot(ride.foot.x-old.x,ride.foot.z-old.z)<.001)}
 assert.equal(ride.foot.y,L.high);walk(ride,46,-63);walk(ride,46,-51)
 assert(ride.status().railLift.action==='call');assert(ride.railLiftAction())
 for(let i=0;i<140;i++)ride.update(.05)
 walk(ride,center,-51);assert(ride.railLiftAction());for(let i=0;i<140;i++)ride.update(.05)
 assert.equal(ride.foot.y,L.low);walk(ride,L.east+.71,-51)
 ride.release();assert.equal(scene.children.length,0)
}
console.log('PASS actual private train and Vande Bharat arrival controllers, two independent lifts, physical manual boarding/exit, vertical carry and release.')
