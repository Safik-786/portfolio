import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES as L,BBI_VISITOR_PAVEMENT_Y as Y} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1 as T1} from '../src/three-world/regional/bbiAirportRoute.js'
const scene=new THREE.Group(),site=makeBbiAirportScene(scene);site.root.updateMatrixWorld(true)
const floors=site.root.children.filter(o=>o.isMesh&&o.name.endsWith(' floor')),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0)
assert.equal(floors.length,2)
let floorProbes=0,doorProbes=0,collisionProbes=0
function surface(p,door=false){
 const x=p.x-T1.center.x,z=p.z-T1.center.z
 ray.set(new THREE.Vector3(x,Y+3,z),down);ray.far=4
 const hits=ray.intersectObjects(floors)
 assert(hits.length,'walkable coordinate has no rendered slab: '+JSON.stringify(p))
 assert(hits.every(v=>Math.abs(v.point.y-Y)<.0001),'non-flush floor')
 // Rays coincident with a triangulation edge can report two hits on the
 // same valid surface. No separate overlapping public floor objects.
 assert.equal(new Set(hits.map(h=>h.object)).size,1)
 ray.set(new THREE.Vector3(x,Y-.8,z),up);ray.far=1
 const bottom=ray.intersectObjects(floors)[0]
 assert(bottom&&Math.abs(bottom.point.y-(Y-.30))<.0001,'missing physical underside')
 floorProbes++;if(door)doorProbes++
}
for(const [i,l] of L.entries()){
 assert(l.width>=(i?38:64)&&l.depth>=(i?46:56),'large accessible concourse')
 for(let x=-l.width/2+.31;x<l.width/2;x+=.63)for(let z=.32;z<l.depth;z+=.67){const p=l.world(x,z);if(l.walkable(p.x,p.z,.25))surface(p)}
 // Exact doorway and cross-door approach path seamless at solver datum.
 for(let z=l.local(l.path[0].x,l.path[0].z).z;z<2;z+=.17)for(const x of [-1.8,-.8,0,.8,1.8]){const p=l.world(x,z);assert(l.walkable(p.x,p.z));surface(p,true)}
 for(const x of [-2,-1,0,1,2])for(let z=0;z<l.depth-.4;z+=.29){const p=l.world(x,z);assert(l.walkable(p.x,p.z),'central clear route');surface(p)}
 for(const a of [...l.amenities,...l.staff]){
  const p=l.world(a.x,a.z);assert(!l.walkable(p.x,p.z,.25),'fixture/staff collision synchronized')
  assert(Math.abs(a.x)-a.w/2>2.5,'fixture obstructs central aisle')
  collisionProbes++
 }
 const t=l.world(0,l.depth+.8);assert(!l.walkable(t.x,t.z,.25),'physical rear partition blocks exit from visitor hall')
 const floor=floors[i];assert(floor.material.map&&floor.material.normalMap&&floor.material.roughnessMap&&floor.geometry.attributes.uv1)
 // Manifold closed envelope (Float32-quantized winding and edge counts).
 const g=floor.geometry,p=g.attributes.position,idx=g.index?.array??Array.from({length:p.count},(_,j)=>j),edges=new Map()
 const key=j=>[p.getX(j),p.getY(j),p.getZ(j)].map(v=>Math.round(v*1e4)).join(',')
 for(let j=0;j<idx.length;j+=3){const t=[key(idx[j]),key(idx[j+1]),key(idx[j+2])];assert.equal(new Set(t).size,3);for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],q=[a,b].sort().join('|'),v=edges.get(q)??[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(q,v)}}
 for(const [q,[n,w]] of edges){assert.equal(n,2,'open edge '+q);assert.equal(w,0,'bad winding '+q)}
}
const staff=site.root.getObjectByName('BBI public service counter staff');assert.equal(staff.children[0].count,14)
console.log({floorProbes,doorProbes,collisionProbes,lobbies:L.map(l=>({id:l.id,w:l.width,d:l.depth,area:l.width*l.depth})),staff:staff.children[0].count})
site.release()
console.log('BBI playable concourses: continuous closed floors, cleared central routes, fixture collision, staffed service desks, PBR and exact doorway supports PASS')
