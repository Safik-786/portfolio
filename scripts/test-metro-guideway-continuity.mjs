import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetro} from '../src/three-world/metroGeometry.js'
import {METRO_LENGTH,METRO_TRACK_SEPARATION,METRO_STATIONS,metroPoint} from '../src/three-world/metroLayout.js'

// Use the actual gameplay guideway, not a mocked model. Project vertical
// rays through deck and rail at both exact strip joins and curve midpoints.
const room=new THREE.Group(),metro=makeMetro(room),layer=metro.track.layer
room.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
const groups={}
for(const mesh of layer.children)(groups[mesh.name]??=[]).push(mesh)
const measure=(p,name)=>{
 ray.set(new THREE.Vector3(p.x,p.y+3,p.z),down);ray.far=5
 const nearby=groups[name].filter(o=>Math.hypot(o.boundingSphere.center.x-p.x,o.boundingSphere.center.z-p.z)<o.boundingSphere.radius+1)
 const hit=ray.intersectObjects(nearby,false)[0]
 return hit?hit.point.y-p.y:null
}
const close=(v,w,msg,eps=.06)=>assert(v!==null&&Math.abs(v-w)<=eps,msg+': '+v+' vs '+w)
const n=Math.ceil(METRO_LENGTH/3),step=METRO_LENGTH/n
let count=0,maxDeckError=0,maxRailError=0
const verify=(distance,offset)=>{
 for(const lat of [-1.80,0,1.80]){
  const p=metroPoint(distance,offset+lat),deck=measure(p,'Precast viaduct deck')
  close(deck,-.31,'deck clearance '+distance.toFixed(2)+' offset '+offset+' lateral '+lat)
  maxDeckError=Math.max(maxDeckError,Math.abs(deck+.31));count++
 }
 for(const side of [-1,1]){
  const p=metroPoint(distance,offset+side*.718),rail=measure(p,'Continuous polished rail head')
  close(rail,0,'rail continuity '+distance.toFixed(2)+' offset '+offset+' side '+side)
  maxRailError=Math.max(maxRailError,Math.abs(rail));count++
 }
}
for(const offset of [0,METRO_TRACK_SEPARATION]){
 for(let i=0;i<n;i+=5){verify(i*step,offset);verify((i+.5)*step,offset)}
 // Dense coverage around user screenshot's specific reverse-facing descent
 // and both tightest bends, plus all station centers and loop closure.
 for(const [a,b] of [[430,550],[900,970],[1430,1490]])for(let d=a;d<b;d+=.37)verify(d,offset)
 for(const s of METRO_STATIONS)for(const d of [-32,0,32])verify(s.distance+d,offset)
 for(const d of [METRO_LENGTH-.01,0,.01])verify(d,offset)
}
const sweeps=layer.children.filter(o=>o.userData.sweptSections)
assert.equal(sweeps.reduce((n,m)=>n+m.userData.sweptSections,0),metro.track.sweptSections)
assert(metro.track.sweptSections>=n*16&&metro.track.sweptSections<30000)
assert(sweeps.every(m=>m.count===1&&m.geometry.index.count===m.userData.sweptSections*24),'four continuous surfaces per strip, no redundant internal caps')
assert(sweeps.every(m=>m.geometry.getAttribute('normal').normalized&&m.geometry.getAttribute('normal').array instanceof Int8Array),'mobile packed normals')
assert(layer.children.length<600)
console.log('PASS actual gameplay guideway: '+count+' downward deck/rail rays across two tracks, tight curves, level platforms and seam; max deck deviation '+maxDeckError.toFixed(4)+'m; max rail deviation '+maxRailError.toFixed(4)+'m; '+sweeps.length+' swept culling buckets.')
