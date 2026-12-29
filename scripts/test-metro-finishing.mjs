import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetro} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS,stationPoint,METRO_TRACK_SEPARATION} from '../src/three-world/metroLayout.js'
globalThis.document={createElement:()=>({width:640,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const root=new THREE.Group(),metro=makeMetro(root),ray=new THREE.Raycaster()
const world=o=>o.getWorldPosition(new THREE.Vector3())
for(const st of METRO_STATIONS){
 metro.update({distance:st.distance,station:st.index,doorSide:st.side,doors:0,speed:12})
 root.updateMatrixWorld(true)
 const s=metro.stations[st.index],frame=s.frame
 assert(frame,'connected steel frame')
 const matches=[]
 frame.traverse(o=>{if(o.isMesh&&o.material.name==='Neutral satin structural stainless steel')matches.push(o)})
 assert(matches.reduce((n,m)=>n+(m.count??1),0)>30,'real metallic frame')
 // Each track-side column base is grounded onto the continuous ledge.
 // Ray down at each post base hits the real sill or mounting plate.
 for(let i=0;i<9;i++){
  const p=stationPoint(st,-2.18,-30+i*7.5)
  ray.set(new THREE.Vector3(p.x,st.y+.10,p.z),new THREE.Vector3(0,-1,0));ray.far=.8
  assert(ray.intersectObject(frame,true).length,'trackside steel post connected to deck at '+st.id)
 }
 for(const along of [-30,-22.5,15,30]){
  const p=stationPoint(st,METRO_TRACK_SEPARATION+2.18,along)
  ray.set(new THREE.Vector3(p.x,st.y+.1,p.z),new THREE.Vector3(0,-1,0));ray.far=.9
  assert(ray.intersectObject(frame,true).length,'platform steel column foot and girder connected')
 }
 // Track/rolling stock envelope remains unobstructed at passenger height.
 for(const x of [-1.40,0,1.40]){
  const a=stationPoint(st,x,-31.9),b=stationPoint(st,x,31.9),p=new THREE.Vector3(a.x,st.y+1.35,a.z),q=new THREE.Vector3(b.x,st.y+1.35,b.z)
  ray.set(p,q.sub(p).normalize());ray.far=63.8
  assert.equal(ray.intersectObject(frame,true).length,0,'frame not in train clearance')
 }
}
const cabin=metro.train.cars[2].cabin,body=metro.train.cars[2].body,cam=world(cabin.cockpitCamera)
for(let i=0;i<3;i++){
 const screen=cabin.fascia.getObjectByName('Fully visible driver instrument display '+i)
 assert(screen,'screen belongs to one integrated fascia')
 const points=[]
 for(const x of [-.26,0,.26])for(const y of [-.12,0,.12])points.push(screen.localToWorld(new THREE.Vector3(x,y,0)))
 for(const p of points){
  const d=p.clone().sub(cam);ray.set(cam,d.clone().normalize());ray.far=d.length()+.02
  const hit=ray.intersectObject(body,true).find(h=>!h.object.material.transparent)
  assert(hit&&hit.object===screen,'cockpit screen unobstructed: '+screen.name+' hit '+hit?.object.name)
 }
}
console.log('All 8 steel frames grounded and train clearance open; all 27 actual display sightlines clear PASS')
