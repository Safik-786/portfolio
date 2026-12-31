import assert from 'node:assert/strict'
import * as THREE from 'three'
import {buildEsplanadeArchitecture,MALL_LEVEL_HEIGHT as F} from '../src/three-world/regional/esplanadeArchitecture.js'
import {ESPLANADE_LAYOUT as L} from '../src/three-world/regional/rasulgarhVisit.js'
const audit=process.argv.includes('--audit'),scene=buildEsplanadeArchitecture(new THREE.Group(),L,L.center);scene.root.updateMatrixWorld(true)
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0)
const point=(x,z,y)=>{const p=L.toWorld(x,z);return new THREE.Vector3(p.x-L.center.x,y,p.z-L.center.z)}
let topProbes=0,topMiss=0,underMissing=0,underMismatch=0,voidProbes=0,voidSpill=0,entryProbes=0,entryMissing=0,dra=0,tri=0,closedEdges=0
const covered=(level,x,z)=>{
 if(Math.abs(x)>L.hw-1||Math.abs(z)>L.hd-1)return false
 if(level===0)return !(Math.abs(x-L.lift.x)<2.12&&Math.abs(z-L.lift.z)<2.12)
 if(level===2)return Math.abs(z)>Math.max(7,L.atrium.rz*Math.sqrt(Math.max(0,1-(x/L.atrium.rx)**2)))+.12
 if((x/L.atrium.rx)**2+(z/L.atrium.rz)**2<1.03)return false
 if(Math.abs(x-L.lift.x)<2.12&&Math.abs(z-L.lift.z)<2.12)return false
 return true
}
for(let level=0;level<4;level++){
 const y=level*F+.08,meshes=[]
 scene.root.traverse(o=>{if(o.isMesh&&(o.name===`Walkable polished public mall floor ${level}`||level===2&&o.name==='Level 2 retail balcony beside open metro corridor'))meshes.push(o)})
 assert.equal(meshes.length,level===2?2:1)
 for(const m of meshes){dra++;tri+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3
  if(!audit){const pos=m.geometry.attributes.position,ind=m.geometry.index?.array??Array.from({length:pos.count},(_,i)=>i),edges=new Map()
   const id=i=>[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*1e5)).join(':')
   for(let i=0;i<ind.length;i+=3)for(let j=0;j<3;j++){
    const a=id(ind[i+j]),b=id(ind[i+(j+1)%3]);assert.notEqual(a,b,'nondegenerate slab face')
    const k=a<b?a+'|'+b:b+'|'+a,v=edges.get(k)??[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(k,v)
   }
   for(const [n,d] of edges.values()){assert.equal(n,2);assert.equal(d,0);closedEdges++}
  }
 }
 let localTop=0,localUnder=0
 for(let x=-L.hw+1.4;x<L.hw-1.4;x+=2.13)for(let z=-L.hd+1.4;z<L.hd-1.4;z+=2.21){
  if(!covered(level,x,z))continue
  ray.set(point(x,z,y+.5),down);ray.far=1
  const h=ray.intersectObjects(meshes)[0]
  topProbes++;if(!h||Math.abs(h.point.y-y)>.0001){topMiss++;localTop++}
  ray.set(point(x,z,y-.6),up);ray.far=.8
  const b=ray.intersectObjects(meshes)[0]
  if(!b){underMissing++;localUnder++}
  else if(Math.abs(b.point.y-(y-.28))>.0001)underMismatch++
 }
 // Explicit preserved voids well within atrium, shaft and track gaps.
 const holes=[]
 if(level!==2){
  if(level>0)for(let x=-L.atrium.rx*.8;x<L.atrium.rx*.8;x+=2.1)for(let z=-L.atrium.rz*.7;z<L.atrium.rz*.7;z+=2.2){if((x/L.atrium.rx)**2+(z/L.atrium.rz)**2<.8)holes.push([x,z])}
  for(const x of [-1.5,0,1.5])for(const z of [-1.5,0,1.5])holes.push([L.lift.x+x,L.lift.z+z])
 }
 if(level===2)for(let x=-L.hw+3;x<L.hw-3;x+=2.3)for(const z of [-6,-5,0,5,6])holes.push([x,z])
 for(const [x,z] of holes){ray.set(point(x,z,y+.45),down);ray.far=.85;voidProbes++;if(ray.intersectObjects(meshes).length)voidSpill++}
 if(level===0)for(let x=-L.doorHalf+.3;x<L.doorHalf-.3;x+=.75)for(const z of [L.hd-.88,L.hd-.53,L.hd-.17]){
  ray.set(point(x,z,y+.45),down);ray.far=.85;entryProbes++;if(!ray.intersectObjects(meshes).length)entryMissing++
 }
 console.log({level,topMiss:localTop,underMissing:localUnder})
}
console.log({topProbes,topMiss,underMissing,underMismatch,voidProbes,voidSpill,entryProbes,entryMissing,draws:dra,triangles:tri,closedEdges})
scene.release()
if(!audit){assert.equal(topMiss,0);assert.equal(underMissing,0);assert.equal(underMismatch,0);assert.equal(voidSpill,0);assert.equal(entryMissing,0);assert(topProbes>4500&&voidProbes>450&&entryProbes>40);assert.equal(dra,5);assert(closedEdges>3300);console.log('Five original public slab envelopes and portal transition PASS')}
