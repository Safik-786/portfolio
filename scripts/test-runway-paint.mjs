import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {RUNWAY,AIRPORT_Y,taxiSurface} from '../src/three-world/airportLayout.js'
const scene=new THREE.Group(),airport=makeAirport(scene)
const p=airport.root.getObjectByName('Continuous runway centerline, edge and threshold markings'),m=p.material
assert(p.isMesh&&!p.isInstancedMesh&&m.isMeshStandardMaterial&&m.map&&m.roughnessMap&&m.metalness===0&&!m.transparent)
const old=[]
for(const side of [-1,1])old.push([RUNWAY.x+side*(RUNWAY.halfWidth-.58),(RUNWAY.minZ+RUNWAY.maxZ)/2,.23,RUNWAY.length-4])
for(let z=RUNWAY.minZ+37;z<RUNWAY.maxZ-22;z+=30)old.push([RUNWAY.x,z,.28,15])
for(const end of [RUNWAY.minZ+9,RUNWAY.maxZ-9])for(let j=0;j<12;j++)old.push([RUNWAY.x+(j-5.5)*2.65,end,1.18,7.4])
const pos=p.geometry.attributes.position,uv=p.geometry.attributes.uv,n=p.geometry.attributes.normal
assert.equal(pos.count,old.length*4);assert.equal(p.geometry.index.count,old.length*6)
scene.updateMatrixWorld(true);const ray=new THREE.Raycaster();let probes=0
for(const [i,[x,z,w,d]] of old.entries()){
 for(let j=0;j<4;j++){const k=i*4+j;assert(Math.abs(pos.getY(k)-AIRPORT_Y-.03)<1e-6);assert(n.getY(k)===1);assert(Math.abs(uv.getX(k)-pos.getX(k)/2.56)<.0005);assert(Math.abs(uv.getY(k)+pos.getZ(k)/2.56)<.0005)}
 for(const [a,b] of [[0,0],[-.44,-.44],[.44,.44]]){ray.set(new THREE.Vector3(x+w*a,AIRPORT_Y+.2,z+d*b),new THREE.Vector3(0,-1,0));ray.far=.25;const hit=ray.intersectObject(p)[0];assert(hit&&Math.abs(hit.point.y-AIRPORT_Y-.03)<1e-6);probes++}
 assert(taxiSurface(x,z),'existing mark inside original runway')
}
const pixels=m.map.image.data,rough=m.roughnessMap.image.data
assert.equal(pixels.length+rough.length,131072)
let worn=0,bright=0
for(let i=0;i<pixels.length;i+=4){if(pixels[i]<180)worn++;if(pixels[i]>205)bright++;assert.equal(pixels[i+3],255);assert(rough[i+1]>=150&&rough[i+1]<=230)}
assert(worn>200&&bright>pixels.length/4*.65,'varied but readable original paint')
let disposed=0;for(const t of [m.map,m.roughnessMap,p.geometry,m])t.addEventListener('dispose',()=>disposed++)
airport.release();assert.equal(disposed,4)
console.log('Runway paint: '+old.length+' existing mark footprints, '+probes+' visible probes, 1 batch, '+p.geometry.index.count/3+' triangles and two 128px textures PASS',{worn,bright})
