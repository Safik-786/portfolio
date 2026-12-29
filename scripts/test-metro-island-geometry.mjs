import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMetro,METRO_TRAIN_HALF_WIDTH} from '../src/three-world/metroGeometry.js'
import {METRO_STATIONS,stationPoint,METRO_TRACK_SEPARATION} from '../src/three-world/metroLayout.js'
import {DUAL_TRACKS} from '../src/three-world/metroDualLayout.js'
const root=new THREE.Group(),metro=makeMetro(root,{terrainHeight:()=>0})
root.updateMatrixWorld(true)
for(const st of metro.stations){
 const s=st.station
 for(const x of [0,METRO_TRACK_SEPARATION])for(const dx of [-1.25,0,1.25])for(const h of [1.25,2.6]){
  const a=stationPoint(s,x+dx,-31),b=stationPoint(s,x+dx,31),eye=new THREE.Vector3(a.x,s.y+h,a.z),end=new THREE.Vector3(b.x,s.y+h,b.z)
  const ray=new THREE.Raycaster(eye,end.sub(eye).normalize(),0,62)
  assert.equal(ray.intersectObject(st.group,true).length,0,s.id+' clear rolling stock envelope '+x+' '+dx)
 }
 assert.equal(st.reverseDoors.length,6)
 st.setScreen(0,1)
 for(const d of st.reverseDoors)assert(Math.abs(d.panel.position.z-d.z)>1,'real second side doors slide')
 st.setScreen(1,0)
 for(const d of st.reverseDoors)assert.equal(d.panel.position.z,d.z,'second side independently interlocked')
 const station=DUAL_TRACKS[1].stations.find(t=>t.id===s.id),p=DUAL_TRACKS[1].point(station.distance-6),b=stationPoint(s,METRO_TRACK_SEPARATION,6)
 assert(Math.hypot(p.x-b.x,p.z-b.z)<.02,'track2 middle carriage aligns with island gate')
 const [p0,p1]=[2.24,METRO_TRACK_SEPARATION-2.24].map(x=>stationPoint(s,x,-10))
 for(const p of [p0,p1]){
  const ray=new THREE.Raycaster(new THREE.Vector3(p.x,s.y+.08,p.z),new THREE.Vector3(0,-1,0),0,.16)
  assert(ray.intersectObject(st.group,true).length,'physical island platform under both boarding sides')
 }
}
console.log('Dual island geometry: both rolling-stock envelopes clear, twelve gate leaves, measured reverse door alignment, solid island floor PASS. Tower roof bridge and fleet integration pending.')
