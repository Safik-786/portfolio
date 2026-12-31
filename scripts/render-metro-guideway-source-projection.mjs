// Offline diagnostic for user-provided cockpit screenshot. Render actual
// game mesh triangles, using an identical camera at the troublesome bend.
// No WebGL or synthetic substitute model is required.
import * as THREE from 'three'
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {makeMetro} from '../src/three-world/metroGeometry.js'
import {metroPoint} from '../src/three-world/metroLayout.js'
const [base,out]=process.argv.slice(2)
if(!base||!out)throw Error('Usage: node scripts/render-metro-guideway-source-projection.mjs /path/to/base-checkout output.json')
const {makeMetro:before}=await import(pathToFileURL(resolve(base,'src/three-world/metroGeometry.js')))
const W=1000,H=550,camera=new THREE.PerspectiveCamera(56,W/H,.15,150)
const eye=metroPoint(448),aim=metroPoint(522)
camera.position.set(eye.x,eye.y+2.9,eye.z);camera.lookAt(aim.x,aim.y+2.05,aim.z);camera.updateMatrixWorld(true)
const normal=new THREE.Vector3(),light=new THREE.Vector3(-.7,1,.35).normalize()
function project(make){
 const parent=new THREE.Group(),metro=make(parent)
 parent.updateMatrixWorld(true)
 const tris=[],matrix=new THREE.Matrix4(),worldMatrix=new THREE.Matrix4(),wp=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]
 for(const obj of metro.track.layer.children){
  const sphere=obj.boundingSphere
  if(Math.hypot(sphere.center.x-eye.x,sphere.center.z-eye.z)>sphere.radius+135)continue
  const {geometry}=obj,attr=geometry.getAttribute('position'),index=geometry.index
  const col=obj.material.color.clone()
  for(let i=0;i<obj.count;i++){
   obj.getMatrixAt(i,matrix);worldMatrix.multiplyMatrices(obj.matrixWorld,matrix)
   for(let k=0;k<(index?.count??attr.count);k+=3){
    for(let j=0;j<3;j++)wp[j].fromBufferAttribute(attr,index?index.getX(k+j):k+j).applyMatrix4(worldMatrix)
    if(wp.some(p=>!Number.isFinite(p.x)))continue
    normal.subVectors(wp[1],wp[0]).cross(new THREE.Vector3().subVectors(wp[2],wp[0])).normalize()
    const center=new THREE.Vector3().addVectors(wp[0],wp[1]).add(wp[2]).multiplyScalar(1/3)
    if(normal.dot(camera.position.clone().sub(center))<=0)continue
    const p=wp.map(v=>v.clone().project(camera))
    if(p.some(v=>v.z>1||v.z< -1))continue
    if(p.every(v=>v.x< -1)||p.every(v=>v.x>1)||p.every(v=>v.y< -1)||p.every(v=>v.y>1))continue
    const shaded=col.clone().multiplyScalar(.62+Math.max(0,normal.dot(light))*.38).getHexString()
    tris.push({xy:p.flatMap(v=>[(v.x+1)*W/2,(1-v.y)*H/2]),z:p.reduce((s,v)=>s+v.z,0)/3,color:'#'+shaded})
   }
  }
 }
 return tris.sort((a,b)=>b.z-a.z)
}
writeFileSync(out,JSON.stringify({width:W,height:H,before:project(before),after:project(makeMetro)}))
