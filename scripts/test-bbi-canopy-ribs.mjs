import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeBbiAirportScene,BBI_PUBLIC_LOBBIES,bbiCanopyRibSpec,bbiContinuousRibGeometry} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1 as T1} from '../src/three-world/regional/bbiAirportRoute.js'
const site=makeBbiAirportScene(new THREE.Group());site.root.updateMatrixWorld(true)
const roofs=site.root.children.filter(o=>o.name==='Departure terminal sweeping silver canopy'),ground=site.root.children.find(o=>o.name==='City district ground'),white=site.root.children.find(o=>o.name==='Batched airport facade and public foyer'&&o.material.color.getHex()===0xe9e8df),steel=site.root.children.find(o=>o.name==='Batched airport facade and public foyer'&&o.material.color.getHex()===0xbac5c9)
assert(roofs.length===2&&ground&&white&&steel)
const vec=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0),up=down.clone().negate(),ray=new THREE.Raycaster(),key=(x,y,z)=>[x,y,z].map(n=>Math.round(Math.fround(n)*1e4)).join(',')
const vertexSet=o=>{const v=o.geometry.attributes.position,s=new Set();for(let i=0;i<v.count;i++)s.add(key(v.getX(i),v.getY(i),v.getZ(i)));return s},actual=vertexSet(white)
let ribs=0,capProbes=0,groundProbes=0,edges=0,rungs=0,samples=0,plateProbes=0,min=Infinity,max=-Infinity
for(const [i,l] of BBI_PUBLIC_LOBBIES.entries()){
 const s=bbiCanopyRibSpec(l)
 for(const pair of s.pairs){
  for(const c of pair.ribs){
   ribs++;const g=bbiContinuousRibGeometry(c.rings),p=g.attributes.position,ix=g.index.array,counts=new Map()
   for(let j=0;j<ix.length;j+=3){const t=[...ix.slice(j,j+3)].map(k=>key(p.getX(k),p.getY(k),p.getZ(k)));assert(new Set(t).size===3);for(let h=0;h<3;h++){const a=t[h],b=t[(h+1)%3],k=[a,b].sort().join('|'),v=counts.get(k)??[0,0];v[0]++;v[1]+=a<b?1:-1;counts.set(k,v)}}
   for(const [n,w] of counts.values()){assert.equal(n,2);assert.equal(w,0)}edges+=counts.size;g.dispose()
   for(const ring of c.rings)for(const p of ring){assert(actual.has(key(p.x,p.y,p.z)),'rib vertex absent from actual merged façade');samples++}
   for(const p of c.rings.at(-1)){ray.set(vec.set(p.x,40,p.z),down);const a=ray.intersectObject(roofs[i])[0];ray.set(vec.set(p.x,0,p.z),up);const b=ray.intersectObject(roofs[i])[0];assert(a&&b);const insertion=p.y-b.point.y;assert(insertion>.043&&insertion<.047);assert(a.point.y-p.y>.17);min=Math.min(min,insertion);max=Math.max(max,insertion);capProbes++}
   for(const p of c.rings[0]){ray.set(vec.set(p.x,2,p.z),down);const a=ray.intersectObject(ground)[0];assert(a&&Math.abs(p.y-a.point.y)<.006);groundProbes++}
   const center=l.world(c.x,s.zAt(0))
   const half=c.plateWidth/2;for(const dx of [-half,0,half])for(const dz of [-half,0,half]){const q=l.world(c.x+dx,s.zAt(0)+dz);assert(!l.walkable(q.x,q.z,.28),'plate overlaps character-clearance route');if(c.plateWidth>.23)assert(!l.walkable(q.x,q.z,0),'expanded plate overlaps original unbuffered public route');if(dx===0&&dz===0){ray.set(vec.set(center.x-T1.center.x,.06,center.z-T1.center.z),down);ray.far=.11;const h=ray.intersectObject(steel)[0];assert(h&&Math.abs(h.point.y-.055)<.001,'grounded footplate actual top');ray.far=Infinity}plateProbes++}
  }
  for(const [j,r] of pair.rungs.entries()){
   const t=(j+1)/7,z=s.zAt(t)
   for(const [k,p] of [r.a,r.b].entries()){const y=k?r.by:r.ay,c=pair.ribs[k];assert(Math.abs(y-c.yAt(t))<1e-6);const local=l.local(p.x,p.z);assert(Math.abs(local.x-c.x)<1e-6&&Math.abs(local.z-z)<1e-6);ray.set(vec.set(p.x-T1.center.x,y+.08,p.z-T1.center.z),down);ray.far=.16;assert(ray.intersectObject(steel).length,'actual rung at support center');ray.far=Infinity;rungs++}
  }
 }
}
assert(ribs>=46&&ribs<=56,'long frontage has repeated paired supports');assert.equal(capProbes,ribs*4);assert.equal(rungs,ribs*6);const spec=bbiCanopyRibSpec(BBI_PUBLIC_LOBBIES[0]);assert(spec.span>170&&spec.span<190);assert(spec.height(spec.minX,-2.4)>=23&&spec.height(spec.minX+spec.span/4,-9)>=18.3)
console.log({ribs,capProbes,groundProbes,plateProbes,edges,samples,rungEndContacts:rungs,minInsertion:min,maxInsertion:max});site.release();console.log('BBI continuous canopy supports seated to actual closed roof, ground and rung ends; public route kept clear PASS')
