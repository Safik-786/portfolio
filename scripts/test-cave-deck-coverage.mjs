import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildCaveHills,CAVE_LAYOUTS,CAVE_TRAILS,caveWalkHeight,caveWalkable} from '../src/three-world/regional/caveHills.js'
import {BARAMUNDA_TERMINAL as T} from '../src/three-world/regional/baramundaRoute.js'
const audit=process.argv.includes('--audit')
const site=buildCaveHills(new THREE.Group(),T.center);site.root.updateMatrixWorld(true)
const groups=site.root.children.filter(o=>o.isGroup)
assert.equal(groups.length,5)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let probes=0,doubleFloor=0,trailOverlap=0,gaps=0,outsideFloor=0,routeProbes=0,routeMiss=0,tri=0,draws=0
site.root.traverse(o=>{if(o.isMesh){draws++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
for(const [i,L] of CAVE_LAYOUTS.entries()){
 const floor=groups[i].children.filter(o=>o.isMesh&&o.material.color?.getHex()===0xada08c);assert.equal(floor.length,1)
 let hereDouble=0,hereTrail=0
 const {minX,maxX,minZ,maxZ}=L.courtyard
 const scan=(x,z,expected)=>{
  const p=L.toWorld(x,z);ray.set(new THREE.Vector3(p.x-T.center.x,L.height+.75,p.z-T.center.z),down);ray.far=1
  const hits=ray.intersectObjects(floor).filter(h=>Math.abs(h.point.y-(L.height+.04))<.003)
  if(expected){probes++;if(!hits.length)gaps++;if(hits.length>1){doubleFloor++;hereDouble++}
   const trail=ray.intersectObject(site.trails).filter(h=>Math.abs(h.point.y-(L.height+.04))<.004)
   if(trail.length){trailOverlap++;hereTrail++}
  }else if(hits.length)outsideFloor++
 }
 for(let x=minX+.173;x<maxX;x+=.563)for(let z=minZ+.231;z<maxZ;z+=.619)scan(x,z,true)
 for(let x=-L.w/2-2.5+.183;x<L.w/2+2.5;x+=.563)for(let z=maxZ+.219;z<maxZ+4;z+=.491)scan(x,z,true)
 for(let j=0;j<22;j++){
  const z=minZ+(maxZ-minZ)*(j+.31)/22;scan(minX-.16,z,false);scan(maxX+.16,z,false)
  const x=-L.w/2-2.5+(L.w+5)*(j+.29)/22;scan(x,maxZ+4.15,false)
 }
 console.log(L.id,{floorDuplicates:hereDouble,coincidentTrail:hereTrail})
}
for(const [j,s] of CAVE_TRAILS.entries()){
 if(j%17)continue
 for(const t of [.13,.43,.77]){
  const x=s.a.x+(s.b.x-s.a.x)*t,z=s.a.z+(s.b.z-s.a.z)*t
  if(!caveWalkable(x,z,.2))continue
  const y=caveWalkHeight(x,z),p=new THREE.Vector3(x-T.center.x,y+.7,z-T.center.z)
  ray.set(p,down);ray.far=1.4
  const hits=ray.intersectObject(site.root,true).filter(h=>Math.abs(h.point.y-y)<.15);if(!hits.length)routeMiss++
  routeProbes++
 }
}
console.log({probes,doubleFloor,trailOverlap,gaps,outsideFloor,routeProbes,routeMiss,draws,tri})
site.release()
if(!audit){assert(probes>2000);assert.equal(doubleFloor,0,'coincident floor top');assert.equal(trailOverlap,0,'coincident trail overlay');assert.equal(gaps,0,'solid deck coverage');assert.equal(outsideFloor,0,'unchanged deck footprint');assert(routeProbes>20);assert.equal(routeMiss,0,'existing sampled visual trail support');console.log('Cave decks and clipped trail transitions PASS')}
