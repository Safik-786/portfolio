import * as THREE from 'three'
import {makeWorld} from '../src/three-world/geometry.js'
import {makeCoastalLandscape} from '../src/three-world/coastalLandscape.js'
import {rooms,roomSpawn} from '../src/three-world/worldData.js'
import {safePoint,findPath} from '../src/three-world/navigation.js'
import crypto from 'node:crypto'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({measureText:t=>({width:String(t).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
globalThis.Image=class{set src(_v){}}
THREE.TextureLoader.prototype.load=function(){return new THREE.Texture()}
const world=makeWorld(),points=rooms.map(r=>safePoint(roomSpawn(r),world.colliders)).filter(Boolean),routes=[]
for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)routes.push([points[i],points[j]])
const paths=routes.map(([a,b])=>findPath(a,b,world.colliders));const hash=crypto.createHash('sha256').update(JSON.stringify(paths)).digest('hex')
const ms=[]
for(let j=0;j<3;j++)for(const [a,b] of routes){const t=performance.now();findPath(a,b,world.colliders);ms.push(performance.now()-t)}
ms.sort((a,b)=>a-b)
const landscape=new THREE.Group(),data=makeCoastalLandscape(landscape);landscape.updateMatrixWorld(true)
const cameras=[['tower west window',[0,72,20],[-150,25,0]],['tower city window',[0,72,20],[0,25,-400]],['beach toward tower',[75,5,30],[0,20,0]],['coastal driving',[240,3,-75],[240,4,-360]],['coastal looking east',[0,5,-150],[500,20,-150]]]
function count(cam){const fr=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));let calls=0,triangles=0,all=0,meshes=0
 landscape.traverseVisible(o=>{if(!o.isMesh)return;const geometry=o.geometry,tri=(geometry.index?.count??geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);all+=tri;meshes++;if(!o.frustumCulled||fr.intersectsObject(o)){calls++;triangles+=tri}})
 return {calls,triangles:Math.round(triangles),allTriangles:Math.round(all),meshes}
}
const metrics=cameras.map(([name,pos,target])=>{const cam=new THREE.PerspectiveCamera(62,16/9,.06,1450);cam.position.set(...pos);cam.lookAt(...target);cam.updateMatrixWorld(true);return {name,...count(cam)}})
console.log(JSON.stringify({navigation:{colliders:world.colliders.length,routes:routes.length,successful:paths.filter(p=>p.length).length,hash,p50:ms[Math.floor(ms.length*.5)],p95:ms[Math.floor(ms.length*.95)],total:ms.reduce((a,b)=>a+b,0)},metrics},null,2))
data.release();world.release()
