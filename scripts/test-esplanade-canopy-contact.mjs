import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildEsplanadeArchitecture} from '../src/three-world/regional/esplanadeArchitecture.js'
import {ESPLANADE_LAYOUT as L} from '../src/three-world/regional/rasulgarhVisit.js'
const audit=process.argv.includes('--audit'),site=buildEsplanadeArchitecture(new THREE.Group(),L,L.center);site.root.updateMatrixWorld(true)
const canopy=site.root.getObjectByName('Continuous sculptural wave canopy');assert(canopy)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0)
const dark=[];site.root.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===0x292c2e)dark.push(o)})
const local=(x,z,y)=>{const p=L.toWorld(x,z);return new THREE.Vector3(p.x-L.center.x,y,p.z-L.center.z)}
let columns=0,samples=0,miss=0,gaps=0,maxGap=-Infinity,minGap=Infinity
for(let x=-L.hw+6;x<L.hw-3;x+=11){
 columns++
 for(const [dx,dz] of [[0,0],[.21,0],[-.21,0],[0,.21],[0,-.21]]){
  const z=L.hd+4+dz
  ray.set(local(x+dx,z,8),down);ray.far=4
  const cap=ray.intersectObjects(dark)[0];assert(cap&&cap.point.y>4)
  ray.set(local(x+dx,z,cap.point.y-1),up);ray.far=2
  const hit=ray.intersectObject(canopy)[0]; samples++
  if(!hit){miss++;continue}const gap=hit.point.y-cap.point.y;maxGap=Math.max(maxGap,gap);minGap=Math.min(minGap,gap);if(gap>.002)gaps++
 }
}
let edges=0,thicknessProbes=0
if(!audit){
 const inds=canopy.geometry.index.array,map=new Map()
 for(let i=0;i<inds.length;i+=3)for(let j=0;j<3;j++){
  const a=inds[i+j],b=inds[i+(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b),v=map.get(k)??[0,0]
  v[0]++;v[1]+=a<b?1:-1;map.set(k,v)
 }
 for(const [n,d] of map.values()){assert.equal(n,2);assert.equal(d,0);edges++}
 for(let i=0;i<51;i++)for(const z of [L.hd+.2,L.hd+1.6,L.hd+3.9]){
  const x=-L.hw+1.25+(L.width-2.5)*(i+.29)/51
  ray.set(local(x,z,9),down);ray.far=5
  const top=ray.intersectObject(canopy)[0];ray.set(local(x,z,4),up);ray.far=5
  const bottom=ray.intersectObject(canopy)[0];assert(top&&bottom);assert(Math.abs(top.point.y-bottom.point.y-.18)<.0001);thicknessProbes++
 }
}
console.log({columns,samples,miss,gaps,maxGap,minGap,edges,thicknessProbes,canopyTriangles:(canopy.geometry.index?.count??canopy.geometry.attributes.position.count)/3})
site.release()
if(!audit){assert.equal(miss,0);assert.equal(gaps,0);assert(minGap>=-.06);assert(thicknessProbes===153&&edges>900);console.log('Esplanade canopy contact PASS')}
