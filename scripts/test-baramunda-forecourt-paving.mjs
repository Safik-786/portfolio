import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BARAMUNDA_TERMINAL as T} from '../src/three-world/regional/baramundaRoute.js'
import {BARAMUNDA_PUBLIC_PATH as PATH,BARAMUNDA_BAYS,baramundaPavingPolygons,buildBaramundaTerminal,terminalWalkable} from '../src/three-world/regional/baramundaTerminal.js'
const p=baramundaPavingPolygons(),source=[...p.paths,...p.tiles,...p.whites],pieces=[...p.pathPieces,...p.tilePieces,...p.whitePieces]
assert.equal(source.length,80);assert.equal(BARAMUNDA_BAYS.length,50)
const contains=(poly,q,eps)=>poly.every((a,i)=>{const b=poly[(i+1)%poly.length];return (b.x-a.x)*(q.z-a.z)-(b.z-a.z)*(q.x-a.x)>=eps})
const parent=new THREE.Group(),site=buildBaramundaTerminal(parent,T.center);site.root.updateMatrixWorld(true)
const floor=site.root.children.filter(o=>o.name==='Batched terminal structure'&&[0xe1dacd,0xe8e6df].includes(o.material.color?.getHex()))
assert.equal(floor.length,2)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3()
let pavementTopTriangles=0
for(const m of floor){const ix=m.geometry.index,pos=m.geometry.attributes.position;for(let i=0;i<ix.count;i+=3){a.fromBufferAttribute(pos,ix.getX(i));b.fromBufferAttribute(pos,ix.getX(i+1));c.fromBufferAttribute(pos,ix.getX(i+2));if([a.y,b.y,c.y].every(y=>Math.abs(y-.07)<1e-5)){assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14);pavementTopTriangles++}}}
let probes=0,covered=0,outside=0
for(const poly of source){
 const c=poly.reduce((r,q)=>({x:r.x+q.x/poly.length,z:r.z+q.z/poly.length}),{x:0,z:0})
 for(const v of poly)for(const t of [.17,.43,.78,.93,1.07,1.19]){
  const q={x:c.x+(v.x-c.x)*t+.00013,z:c.z+(v.z-c.z)*t-.00031}
  const old=source.some(s=>contains(s,q,-1e-6)),found=pieces.filter(s=>contains(s,q,-1e-6))
  assert.equal(found.length>0,old,'preserved original sampled footprint')
  assert(pieces.filter(s=>contains(s,q,1e-6)).length<=1,'no overlapping interiors')
  ray.set(new THREE.Vector3(q.x,.8,q.z),down)
  const top=ray.intersectObjects(floor).filter(h=>Math.abs(h.point.y-.07)<1e-5)
  assert.equal(top.length>0,old,'actual physical top coverage')
  assert(top.length<=1,'no coplanar duplicated top face')
  if(old){covered++;if(p.paths.some(s=>contains(s,q,1e-5)))assert.equal(top[0].object.material.color.getHex(),0xe1dacd,'path has overlap priority')}
  else outside++
  probes++
 }
}
let routeProbes=0
for(let i=1;i<PATH.length;i++){
 const a=PATH[i-1],b=PATH[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.25)
 for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(terminalWalkable(x,z,.32));ray.set(new THREE.Vector3(x-T.center.x,1,z-T.center.z),down);assert(ray.intersectObjects([...floor,site.root.getObjectByName('Actual building footprint walkable terminal lobby')]).some(h=>[.07,.08].some(y=>Math.abs(h.point.y-y)<1e-5)));routeProbes++}
}
site.release();assert.equal(parent.children.length,0)
console.log({probes,covered,outside,routeProbes,originalPolygons:source.length,unionPieces:pieces.length,pavementTopTriangles,pavingBatches:floor.length},'PASS')
