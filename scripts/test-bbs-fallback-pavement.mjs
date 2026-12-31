import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_CITY_ROAD_EDGES,BBS_METRO_STATIONS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {mappedRoadAt,mappedFootSurface} from '../src/three-world/regional/bbsRoadCorridors.js'
import {createBbsCityRoadScene,bbsCityRoadGround} from '../src/three-world/regional/bbsCityRoadScene.js'
import {createBbsBusGround} from '../src/three-world/regional/bbsBusGround.js'

// Recover the actual fallback connector network from the public game graph;
// this test does not make up artificial coordinates or load a mock scene.
const points=new Map(),grid=new Map(),CELL=32,key=(x,z)=>Math.floor(x/CELL)+':'+Math.floor(z/CELL)
let segments=0
for(const {a,b} of BBS_CITY_ROAD_EDGES){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/18))
 for(let i=0;i<n;i++){
  const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},q={x:a.x+(b.x-a.x)*(i+1)/n,z:a.z+(b.z-a.z)*(i+1)/n}
  if([p,{x:(p.x+q.x)/2,z:(p.z+q.z)/2},q].every(v=>mappedRoadAt(v.x,v.z,null,-1)))continue
  segments++;for(const v of [p,q])points.set(v.x+':'+v.z,v)
  for(let x=Math.floor((Math.min(p.x,q.x)-8)/CELL);x<=Math.floor((Math.max(p.x,q.x)+8)/CELL);x++)for(let z=Math.floor((Math.min(p.z,q.z)-8)/CELL);z<=Math.floor((Math.max(p.z,q.z)+8)/CELL);z++){
   const k=x+':'+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push({p,q})
  }
 }
}
const oldPavementContains=(s,x,z)=>{
 const {p,q}=s,dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz),t=((x-p.x)*dx+(z-p.z)*dz)/len
 // Previously strips extended a mere 45mm past the endpoint and end caps
 // covered only 6.4m, compared with the 7.6m advertised collision capsule.
 return t>=-.045&&t<=len+.045&&Math.abs((x-p.x)*dz-(z-p.z)*dx)/len<=7.6||[p,q].some(v=>Math.hypot(x-v.x,z-v.z)<=6.4)
}
const gaps=[]
for(const p of points.values()){
 for(let j=0;j<32;j++){
  const a=Math.PI*j/16,x=p.x+7.15*Math.cos(a),z=p.z+7.15*Math.sin(a)
  if((grid.get(key(x,z))??[]).some(s=>oldPavementContains(s,x,z)))continue
  if(mappedFootSurface(x,z,0)||bbsCityRoadGround(x,z,.25,null,false)===null)continue
  gaps.push({x,z});break
 }
}
assert(segments>1000&&gaps.length>25,'genuine previously unpaved corner samples '+gaps.length)
console.log({segments,uniqueEndpoints:points.size,previouslyUnpavedCorners:gaps.length})
const root=new THREE.Group(),roads=createBbsCityRoadScene(root,{includeHighway:false}),bus=createBbsBusGround({legacyStationRoad:false}),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let checked=0,maxHeightError=0
const districts=new Set()
for(let i=0;i<gaps.length;i+=Math.max(1,Math.floor(gaps.length/60))){
 const p=gaps[i],nearest=BBS_METRO_STATIONS.reduce((a,b)=>Math.hypot(a.center.x-p.x,a.center.z-p.z)<Math.hypot(b.center.x-p.x,b.center.z-p.z)?a:b)
 districts.add(nearest.id);roads.update(p,p);root.updateMatrixWorld(true)
 const meshes=[];root.traverseVisible(o=>{if(o.name==='Connected mapped transit carriageway'||o.name==='Walkable transit pavement')meshes.push(o)})
 ray.set(new THREE.Vector3(0,3,0),down);ray.far=4
 const hit=ray.intersectObjects(meshes)[0]
 assert(hit,'walkable connector bend must have actual pavement: '+JSON.stringify(p))
 const y=bbsCityRoadGround(p.x,p.z,.25,null,false),error=Math.abs(y-hit.point.y)
 assert(error<.026,'walker matches actual paved surface '+error)
 maxHeightError=Math.max(maxHeightError,error)
 if(bus.baySurface(p.x,p.z,0)===null)assert(Math.abs(bus.support(p.x,p.z,0)-hit.point.y)<.026,'tyre support matches actual connector surface '+JSON.stringify({p,support:bus.support(p.x,p.z,0),mesh:hit.point.y}))
 // A character already standing on the surface remains at the same datum.
 assert.equal(bbsCityRoadGround(p.x,p.z,.25,y,false),y)
 checked++
}
assert(checked>=25&&districts.size>=3)
roads.release();assert.equal(root.children.length,0)
console.log('PASS '+checked+' actual floating-origin corner raycasts over '+districts.size+' nearest district areas; maximum walk/mesh height error '+maxHeightError.toFixed(4)+'m; '+[...districts].join(', '))
