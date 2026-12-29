import assert from 'node:assert/strict'
import {ROOF_SECONDS,DOOR_SECONDS,requestRoofToggle,stepVehicleArticulation,roofUi,setArticulation,articulationState,articulationBusy,canMoveWithArticulation,advanceScissorSequence} from '../src/three-world/vehicleArticulation.js'
const rig=()=>({p:0,setProgress(p){this.p=p}})
const fixed={speed:0}
assert.equal(requestRoofToggle(fixed),false)
assert.equal(roofUi(fixed).roofAvailable,false)
const car={speed:5,convertibleRoof:rig()}
assert(requestRoofToggle(car),'roof toggle while driving');assert(roofUi(car).roofMoving&&roofUi(car).roofOpen)
assert(canMoveWithArticulation(car),'roof animation does not prevent driving');assert(!requestRoofToggle(car),'do not interrupt moving roof')
const samples=[]
for(let i=0;i<Math.ceil(60*ROOF_SECONDS)+2;i++){stepVehicleArticulation(car,1/60);samples.push(car.convertibleRoof.p)}
assert(samples[0]>.0&&samples[0]<.001,'ease starts gently')
assert(samples.some(x=>x>.1&&x<.9))
assert(samples.every((x,i)=>!i||x>=samples[i-1]));assert.equal(car.convertibleRoof.p,1);assert(canMoveWithArticulation(car));assert(roofUi(car).roofOpen&&!roofUi(car).roofMoving)
assert(requestRoofToggle(car))
for(let i=0;i<Math.ceil(60*ROOF_SECONDS)+2;i++)stepVehicleArticulation(car,1/60)
assert.equal(car.convertibleRoof.p,0);assert(canMoveWithArticulation(car))
const a={speed:0,convertibleRoof:rig()},b={speed:0,convertibleRoof:rig()};requestRoofToggle(a);requestRoofToggle(b)
for(let i=0;i<60;i++)stepVehicleArticulation(a,1/30)
for(let i=0;i<120;i++)stepVehicleArticulation(b,1/60)
assert(Math.abs(a.convertibleRoof.p-b.convertibleRoof.p)<1e-10,'frame-independent roof progress')
const lambo={speed:0,convertibleRoof:rig(),scissorDoor:rig()}
for(const action of ['enter','exit']){
 setArticulation(lambo,'scissorDoor',true);assert(!canMoveWithArticulation(lambo));assert(!requestRoofToggle(lambo))
 const seq={vehicle:lambo,phase:'opening',action},events=[];let finished=false
 for(let i=0;i<300;i++){
  stepVehicleArticulation(lambo,1/60)
  if(advanceScissorSequence(seq,1/60,()=>{events.push(action);assert.equal(lambo.scissorDoor.p,1,'occupant transfers only through fully open door')})){finished=true;break}
 }
 assert(finished);assert.deepEqual(events,[action]);assert.equal(lambo.scissorDoor.p,0);assert(canMoveWithArticulation(lambo))
}
assert.equal(setArticulation(fixed,'scissorDoor',true),false)
assert(DOOR_SECONDS>0)
console.log('Convertible roof controls: moving roof toggle, eased and reversible 30/60FPS motion, door transfer only fully open, close after entry/exit PASS')

// Integration: real authored licensed vehicles expose the button exactly
// where requested and only the Aventador has the upward door mechanism.
const [{default:THREE},{makeCoastalDrive}]=await Promise.all([import('three').then(m=>({default:m})),import('../src/three-world/coastalDrive.js')])
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const drive=makeCoastalDrive(new THREE.Group())
assert.deepEqual(drive.cars.filter(c=>c.convertibleRoof).map(c=>c.index),[0,1,3])
assert.deepEqual(drive.cars.filter(c=>c.scissorDoor).map(c=>c.index),[1])
for(const car of drive.cars.filter(c=>c.convertibleRoof)){
 if(roofUi(car).roofOpen){assert(requestRoofToggle(car));for(let i=0;i<240;i++)stepVehicleArticulation(car,1/60);assert.equal(car.convertibleRoof.progress,0)}
 car.speed=14;assert(requestRoofToggle(car))
 for(let i=0;i<240;i++)stepVehicleArticulation(car,1/60)
 assert.equal(car.convertibleRoof.progress,1,car.label+' actual rig opens')
 assert(requestRoofToggle(car))
 for(let i=0;i<240;i++)stepVehicleArticulation(car,1/60)
 assert.equal(car.convertibleRoof.progress,0,car.label+' actual rig closes')
}
const aventador=drive.cars[1]
setArticulation(aventador,'scissorDoor',true);for(let i=0;i<75;i++)stepVehicleArticulation(aventador,1/60)
assert.equal(aventador.scissorDoor.progress,1);assert.equal(aventador.scissorDoor.side,-1)
setArticulation(aventador,'scissorDoor',false);for(let i=0;i<75;i++)stepVehicleArticulation(aventador,1/60)
assert.equal(aventador.scissorDoor.progress,0)
console.log('Actual three licensed convertible rigs and Aventador-only scissor door wired to common controls PASS')
