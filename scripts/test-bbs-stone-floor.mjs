import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {INTERCITY_PLATFORMS as P} from '../src/three-world/intercity/intercityStationLayout.js'
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',terminal:true,parked:false,runningRails:false}),root=yard.root
root.updateMatrixWorld(true)
const platform=root.getObjectByName('platformStone'),hall=root.getObjectByName('hallTile')
assert(platform&&hall&&!platform.isInstancedMesh&&!hall.isInstancedMesh)
assert(!root.getObjectByName('platformJoint')&&!root.getObjectByName('hallJoint'),'no raised crossing joint boxes')
const near=(a,b,tol=1e-5)=>Math.abs(a-b)<tol
const mat=platform.material,hmat=hall.material
assert(mat.map===hmat.map&&mat.normalMap===hmat.normalMap&&mat.roughnessMap===hmat.roughnessMap&&mat.roughnessMap===mat.aoMap)
assert(mat.metalness===0&&hmat.metalness===0&&hmat.roughness<mat.roughness)
assert.equal(mat.map.image.data.length+mat.normalMap.image.data.length+mat.roughnessMap.image.data.length,786432)
const pix=mat.map.image.data,sample=(x,y)=>pix[(y*256+x)*4]
assert(sample(0,128)+30<sample(128,128),'subtle sealed texture seam')
assert.equal(platform.geometry.index.count/3,48);assert.equal(hall.geometry.index.count/3,12)
for(const [mesh,tx,tz,ox,ozFor] of [[platform,2,1.2,-54,z=>P.find(p=>Math.abs(z-p.z)<=p.width/2+1e-4).z-P[0].width/2],[hall,3,3,-28,()=>-30]]){
 const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)if(n.getY(i)>.5){
  assert(near(uv.getX(i),(p.getX(i)-ox)/tx,1e-4)&&near(uv.getY(i),-(p.getZ(i)-ozFor(p.getZ(i)))/tz,1e-4))
 }
}
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);let probes=0,legacyBoxes=0,legacyCrosses=0
for(const p of P){
 let longitudinal=0,transverse=0;for(let x=-54;x<=54;x+=2)longitudinal++;for(let z=-p.width/2+1.2;z<p.width/2-.7;z+=1.2)transverse++
 legacyBoxes+=longitudinal+transverse;legacyCrosses+=longitudinal*transverse
 for(let x=-55.8;x<56;x+=1.8)for(const z of [-3.8,-2.5,-1.05,0,1.05,2.5,3.8]){
  ray.set(new THREE.Vector3(x,p.height+.3,p.z+z),down);ray.far=.34
  assert(near(ray.intersectObject(platform)[0]?.point.y,p.height));probes++
 }
}
let lx=0,lz=0;for(let x=-28;x<30;x+=3)lx++;for(let z=-30;z<-4;z+=3)lz++
legacyBoxes+=lx+lz;legacyCrosses+=lx*lz
for(let x=-29.5;x<30;x+=1.5)for(let z=-31.8;z<-4;z+=1.25){ray.set(new THREE.Vector3(x,.5,z),down);ray.far=.3;assert(near(ray.intersectObject(hall)[0]?.point.y,.24));probes++}
let disposed=0;for(const a of [platform.geometry,hall.geometry,mat,hmat,mat.map,mat.normalMap,mat.roughnessMap])a.addEventListener('dispose',()=>disposed++)
yard.release();assert.equal(disposed,7,'five shared material/texture and two geometry resources released exactly once')
const legacy=makeIntercityRailYard({name:'Grand Central Railway · Puri',terminal:true,parked:false,runningRails:false})
assert(!legacy.root.getObjectByName('hallTile')&&!legacy.root.getObjectByName('platformStone')&&legacy.root.getObjectByName('joint'))
legacy.release()
console.log('BBS five exact solid PBR floors, '+probes+' support rays, '+legacyBoxes+' raised line boxes and '+legacyCrosses+' grid crossings replaced; shared 768KiB and two floor draws PASS')
