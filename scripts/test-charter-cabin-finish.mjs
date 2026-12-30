import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeCharterPlane,createCharterState,CHARTER} from '../src/three-world/puriPassengerFlight.js'
const root=new THREE.Group(),plane=makeCharterPlane(root);plane.update({...createCharterState(),x:0,y:0,z:0,heading:0})
const hull=root.getObjectByName('Passenger fuselage with physical open boarding doorway')
const ray=new THREE.Raycaster(),vector=(x,y,z)=>new THREE.Vector3(x,y,z)
const near=(a,b)=>Math.abs(a-b)<1e-5
// Center and off-axis rays strike the actual sealed end rings.
let caps=0
for(const [z,dir,r] of [[-17.5,1,.15],[8.5,-1,.10]]){
 for(let i=0;i<9;i++){
  const a=i*Math.PI/4,d=i===8?0:r*.65
  ray.set(vector(d*Math.cos(a),2.25+d*Math.sin(a),z-dir*.4),vector(0,0,dir));ray.far=.6
  const h=ray.intersectObject(hull).filter(h=>h.face.materialIndex===0)[0];assert(h&&near(h.point.z,z));caps++
 }
}
const finish=[];root.traverse(o=>{if(o.isMesh&&o.name.startsWith('Charter cabin ·'))finish.push(o)})
assert.equal(finish.length,5)
const partitions=finish.filter(o=>o.name.includes('solid end partition'))
assert.equal(partitions.length,2)
for(const p of partitions){
 const b=new THREE.Box3().setFromObject(p);assert(near(b.min.y,CHARTER.floor));assert(b.min.z<-14.1||b.min.z>5.65)
 for(const x of [-.48,0,.48])for(const y of [1.45,1.85,2.25,2.65]){
  ray.set(vector(x,y, (b.min.z+b.max.z)/2-1),vector(0,0,1));ray.far=2
  assert(ray.intersectObject(p).length>0,'solid partition')
 }
}
ray.set(vector(-4.35,2.35,4.8),vector(1,0,0));ray.far=4.5
assert(!ray.intersectObjects([hull,...finish]).length,'boarding side aperture remains open')
const spine=finish.find(o=>o.name.includes('overhead liner'))
const ceiling=new THREE.Box3().setFromObject(spine)
assert(ceiling.min.y>3.4&&ceiling.max.y<=3.62001&&ceiling.max.z<3.95&&ceiling.min.z>-14.16)
const channels=finish.find(o=>o.name.includes('overhead channels'));const channelBox=new THREE.Box3().setFromObject(channels);assert(channelBox.max.y>=ceiling.min.y&&channelBox.min.y<ceiling.min.y)
assert(near(plane.anchor.position.x,.78)&&near(plane.anchor.position.y,1.62)&&near(plane.anchor.position.z,-.24))
const tris=finish.reduce((sum,o)=>sum+(o.count??1)*(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0)
assert(tris<1000)
plane.update({...createCharterState(),x:50,y:30,z:20,heading:1,phase:'flying'})
assert(new THREE.Box3().setFromObject(spine).min.y>30)
console.log('Both charter end rings closed at original coordinates: '+caps+' cap rays, 24 bulkhead rays, original boarding aperture and anchor, '+finish.length+' finish draws '+tris+' tris PASS')
