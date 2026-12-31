import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BARAMUNDA_TERMINAL as T} from '../src/three-world/regional/baramundaRoute.js'
import {BARAMUNDA_ENTRANCE as D,BARAMUNDA_FOYER as F,BARAMUNDA_PUBLIC_PATH,BARAMUNDA_BAYS,buildBaramundaTerminal,terminalWalkable} from '../src/three-world/regional/baramundaTerminal.js'
import {BARAMUNDA_LOBBY_TILE_METERS as tile} from '../src/three-world/regional/baramundaLobbyStone.js'
import {pointInRing,ringDistance} from '../src/three-world/regional/binduSagarGeometry.js'
const root=new THREE.Group(),site=buildBaramundaTerminal(root,T.center);site.root.updateMatrixWorld(true)
const floor=site.root.getObjectByName('Actual building footprint walkable terminal lobby'),mat=floor.material
assert.equal(mat.color.getHex(),0xe1dacd);assert.equal(mat.metalness,0);assert.equal(BARAMUNDA_BAYS.length,50)
assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace);assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace)
assert.equal(mat.aoMap,mat.roughnessMap)
let textureBytes=0,maxEdge=0
const maps=[mat.map,mat.normalMap,mat.roughnessMap]
for(const t of maps){assert.equal(t.image.width,128);assert.equal(t.image.height,128);assert.equal(t.wrapS,THREE.RepeatWrapping);assert.equal(t.wrapT,THREE.RepeatWrapping);textureBytes+=t.image.data.byteLength}
const data=mat.map.image.data,n=128
for(let i=0;i<n;i++){
 maxEdge=Math.max(maxEdge,Math.abs(data[(i*n)*4]-data[(i*n+n-1)*4]),Math.abs(data[i*4]-data[((n-1)*n+i)*4]))
}
assert(maxEdge<=6,'periodic material color seam remains aligned')
assert(data[(64*n+64)*4]-data[(64*n)*4]>35,'flush grouted tile visible')
const normal=mat.normalMap.image.data,rough=mat.roughnessMap.image.data
for(let i=0;i<normal.length;i+=4){
 const x=normal[i]/127.5-1,y=normal[i+1]/127.5-1,z=normal[i+2]/127.5-1;assert(Math.abs(Math.hypot(x,y,z)-1)<.015)
 assert(rough[i+1]>=Math.round(255*.43)&&rough[i+1]<=Math.round(255*.63));assert.equal(rough[i+2],0)
}
const p=floor.geometry.attributes.position,uv=floor.geometry.attributes.uv
const ix=(F.x-D.x)/7,iz=(F.z-D.z)/7
for(let i=0;i<p.count;i++){
 const x=p.getX(i)-(D.x-T.center.x),z=-p.getY(i)-(D.z-T.center.z)
 assert(Math.abs((uv.getX(i)**2+uv.getY(i)**2)-(x*x+z*z)/(tile*tile))<.003,'metric orthogonal tile grid')
}
assert(Math.abs(floor.position.y-.08)<1e-7)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),bounds=new THREE.Box3().setFromObject(floor),ring=T.building.slice(0,-1).map(q=>({x:q.x-T.center.x,z:q.z-T.center.z}))
let probes=0
for(let x=bounds.min.x-1;x<=bounds.max.x+1;x+=4.21)for(let z=bounds.min.z-1;z<=bounds.max.z+1;z+=4.37){
 if(ringDistance(x,z,ring)<.02)continue
 ray.set(new THREE.Vector3(x,1,z),down)
 assert.equal(ray.intersectObject(floor).some(h=>Math.abs(h.point.y-.08)<1e-5),pointInRing(x,z,ring),'unchanged genuine floor footprint');probes++
}
for(const q of BARAMUNDA_PUBLIC_PATH)assert(terminalWalkable(q.x,q.z,.32))
let disposed=0;for(const t of maps)t.addEventListener('dispose',()=>disposed++)
site.release();assert.equal(disposed,3);assert.equal(root.children.length,0)
console.log({textureBytes,maxEdge,footprintProbes:probes,tileMeters:tile,existingFloorDraws:1,unchangedTop:.08},'PASS')
