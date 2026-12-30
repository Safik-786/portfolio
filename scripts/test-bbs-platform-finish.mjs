import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_PLATFORMS,INTERCITY_TRACKS,intercityYardHeight} from '../src/three-world/intercity/intercityStationLayout.js'
import {privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {createRegionalRailRide} from '../src/three-world/intercity/regionalRailRide.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {railDoorsForModel} from '../src/three-world/intercity/intercityBoarding.js'
import {REGIONAL_RAIL_LENGTH} from '../src/three-world/regional/regionalRailwayRoute.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false}),root=yard.root
root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let floorSamples=0
for(const p of INTERCITY_PLATFORMS){
 for(let x=-54.5;x<55;x+=1.8)for(const side of [-1,1])for(const dz of [2.5,p.width/2-.20]){
  const z=p.z+side*dz;if(dz===2.5)assert.equal(privateTerminalSurface(x,z,p.height,.24),p.height,'uninterrupted passenger aisle');else if(p.number!==1||side!==1)assert.equal(privateTerminalSurface(x,z,p.height,.24),null,'edge tactile warns before walkable centre limit')
  ray.set(new THREE.Vector3(x,p.height+.055,z),down);ray.far=.10
  const hit=ray.intersectObjects(dz===2.5?[root.getObjectByName('platformStone')]:[root.getObjectByName('platformStone'),root.getObjectByName('BBS platform · flush tactile warning strip'),root.getObjectByName('BBS platform · low-profile raised tactile studs')],false)[0];assert(hit&&Math.abs(hit.point.y-p.height)<.012,'real slab/flush tactile support');floorSamples++
 }
 for(const side of [-1,1])if(p.number!==1||side!==1)assert.equal(privateTerminalSurface(0,p.z+side*(p.width/2+.08),p.height,.24),null,'no unauthorised track crossing')
}
assert.equal(root.getObjectByName('BBS platform · flush tactile warning strip').count,8)
assert.equal(root.getObjectByName('BBS platform · finished crosshead connection plate').count,56)
assert(!root.getObjectByName('12321 • PURI–BBS EXPRESS'),'no misleading fixed assignment in BBS')
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
yard.setCoachService(1,'blue',-1);const coaches=yard.coachBoards.get(1),old=coaches.groups[0]
assert(coaches.groups.every(g=>g.userData.platform===2&&/^S[1-4]$/.test(g.userData.coach)))
yard.setCoachService(1,'blue',-1);assert.equal(yard.coachBoards.get(1).groups[0],old,'stable signs not re-created each frame')
for(const g of coaches.groups){const mount=g.getObjectByName('BBS coach board · connected mounting assembly');assert(mount?.isInstancedMesh&&mount.count>=3);assert(g.userData.blade&&Math.abs(g.rotation.y-Math.PI/2)<.001,'coach blade transverse to walking direction');assert.equal(g.children.filter(m=>m.isMesh&&m.material.map).length,2,'both faces rendered from opposing walking directions')}
yard.clearCoachService(1);assert(!old.parent&&!coaches.service.parent)
let calls=0,tris=0;root.traverse(m=>{if(m.isMesh&&m.name.startsWith('BBS platform ·')){calls++;tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.count??1)}})
assert(calls<=12&&tris<62000,'bounded instanced detail')
yard.release()
const legacy=makeIntercityRailYard({name:'Nandankanan Park Access',terminal:true,parked:false})
assert(!legacy.root.getObjectByName('BBS platform · flush tactile warning strip'));assert(legacy.root.getObjectByName('12321 • PURI–BBS EXPRESS'));legacy.release()
function walk(ride,x,z){
 for(let i=0;i<1800;i++){const p=ride.foot,dx=x-p.x,dz=z-p.z,n=Math.hypot(dx,dz);if(n<.12)return;ride.update(.09,{side:dx/n,forward:dz/n,orbit:0,pace:2.3})}
 throw Error('blocked actual board approach: '+JSON.stringify(ride.foot)+' → '+[x,z])
}
function validateSign(r,frame,g,train){
 const {coach,track,coachIndex,platform,platformSide}=g.userData
 assert.equal(platform,platformSide>0?track:track+1)
 if(coach==='CAB'){const door=railDoorsForModel('private',r.train,frame,1)[0];assert(Math.abs(g.position.x-door.x)<.015);assert.equal(g.userData.platform,3);return}
 const car=train.children.find(o=>o.userData.carriageLabel===coach);assert(car,'actual label exists on real carriage')
 assert.equal(g.userData.coachIndex,coachIndex)
 const pos=frame.worldToLocal(car.getWorldPosition(new THREE.Vector3()))
 assert(Math.abs(g.position.x-pos.x)<.025,'coach sign longitudinally aligned with actual stopped car')
 assert(Math.abs(pos.z-INTERCITY_TRACKS[track-1].z)<.025)
 const p=INTERCITY_PLATFORMS[platform-1];assert(Math.abs(g.position.z-p.z)<p.width/2)
 assert.equal(Math.sign(pos.z-g.position.z),-platformSide)
}
for(const type of ['vande','private']){
 const scene=new THREE.Group(),r=type==='private'?createPrivateRailRide(scene):createRegionalRailRide(scene,{type:'vande',local:{x:-.85,z:-9.15}})
 if(type==='private'){Object.assign(r.drive.state,{distance:REGIONAL_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0});r.update(0);assert(r.disembark())}
 else{r.start();for(let i=0;i<2000&&!r.journey.state.finished;i++)r.journey.update(.15);r.update(.01);assert(r.requestExit());for(let i=0;i<180&&!r.foot;i++)r.update(.1)}
 r.root.updateMatrixWorld(true);const frame=r.root.getObjectByName('Bhubaneswar Railway Station · four intercity platforms')
 const trains=r.root.children.filter(o=>o.name===(type==='private'?'Blue Sleeper Express':'Vande Bharat Express'))
 const signs=frame.children.filter(o=>o.userData.coach)
 assert.equal(signs.length,type==='private'?5:10)
 for(const g of signs){const train=trains[g.userData.track===1?1:0];assert(train);validateSign(r,frame,g,train)}
 if(type==='private'){assert(r.status().privateRailNearEngine);assert(r.boardReturn());for(let i=0;i<160&&r.foot;i++)r.update(.05);assert(!r.foot&&r.status().zone==='intercityDriver')}
 else{walk(r,r.foot.x,-65);walk(r,31,-65);walk(r,31,-63);walk(r,46,-63);walk(r,46,-51);walk(r,31,-51);walk(r,31,-49);walk(r,-9.15,-49);walk(r,-9.15,-48.3);for(let i=0;i<18;i++)r.update(.05);assert(r.status().intercityCanReturn);assert(r.boardReturn());for(let i=0;i<180&&r.foot;i++)r.update(.05);assert(!r.foot&&r.journey.state.trip.direction===-1)}
 r.release()
}
console.log('PASS '+floorSamples+' actual platform/tactile floor samples, physical edge exclusions, exact actual stopped coach/driver door signs and sides, public return boarding and private driver reentry, '+calls+' batches / '+tris+' triangles; NAND unchanged.')
