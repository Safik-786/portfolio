import assert from 'node:assert/strict'
import {createIntercityJourney} from '../src/three-world/intercity/intercityJourney.js'
import {INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,trainWalkable,trainFurniture} from '../src/three-world/intercity/intercityTrainLayout.js'
for(const type of ['blue','vande'])for(const [from,to] of [['PURI','BBS'],['BBS','PURI']]){
 let j=createIntercityJourney(type,from,to);const centers=INTERCITY_CAR_OFFSETS.slice(0,type==='blue'?4:5)
 function travel(x,z){for(let i=0;i<4000;i++){const p=j.state.local,dx=x-p.x,dz=z-p.z;if(Math.hypot(dx,dz)<.045)return;const n=Math.hypot(dx,dz),v=Math.min(n,.17);j.move(dx/n*v,dz/n*v)}assert.fail('blocked '+type+' '+JSON.stringify(j.state.local)+' → '+x+','+z)}
 // Every doorway, including being on its outer edge as the door closes.
 for(const c of centers)for(const d of INTERCITY_DOORS){
  j=createIntercityJourney(type,from,to);j.state.phase='boarding';j.state.doors=1;j.state.station=j.state.trip.from;j.state.local={x:-1.7,z:c+d};j.start();j.update(.15);for(let n=0;n<8;n++)j.update(.15)
  assert(trainWalkable(type,j.state.local.x,j.state.local.z),'door closure recovered')
  travel(0,c+d);travel(0,centers[0]-8.2);travel(0,centers.at(-1)+8.2)
 }
 // Straight ahead from the vestibule wall should auto-guide into the aisle.
 j.state.doors=0;j.state.local={x:1.08,z:centers[0]-8.2}
 for(let i=0;i<150;i++)j.move(0,.09)
 assert(j.state.local.z>centers[0]+3,'longitudinal input through taper')
 // Every seat/berth and continuous gangway remain accessible in motion.
 for(const f of trainFurniture(type)){
  travel(0,j.state.local.z);travel(0,f.approach.z);travel(f.approach.x,f.approach.z)
  assert(j.choose(f.kind),'use nearest furniture');assert(j.state.furniture);assert(j.choose());assert(trainWalkable(type,j.state.local.x,j.state.local.z))
 }
 console.log(type,from,'all doors, all coaches and seat/berth positions accessible')
}
