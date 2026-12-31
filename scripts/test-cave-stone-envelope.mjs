import assert from 'node:assert/strict'
import * as THREE from 'three'
import {CAVE_LAYOUTS,caveWalkable,caveTerrainHeight} from '../src/three-world/regional/caveHills.js'
import {buildRockCutCave} from '../src/three-world/regional/caveArchitecture.js'
import {buildCaveStoneMass,caveStoneMassProfile} from '../src/three-world/regional/caveStoneMass.js'
const audit=process.argv.includes('--audit')
const ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0),back=new THREE.Vector3(0,0,-1)
let ceilingProbes=0,lowCeiling=0,seamProbes=0,seamMissing=0,upperProbes=0,upperGap=0,draws=0,triangles=0,manifoldEdges=0,terrainContacts=0,roofContacts=0
for(const L of CAVE_LAYOUTS){
 const copy={...L,center:{x:0,z:0},heading:0,height:0},site=buildRockCutCave(new THREE.Group(),copy,{x:0,z:0})
 site.root.updateMatrixWorld(true)
 site.root.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
 const rani=L.id==='rani',hh=L.id==='hathi'?3.15:2.8,ceiling=rani?6.70:hh,opening=rani?L.w-1:L.w*(L.id==='hathi'?.63:.52)
 let low=0,missing=0,gap=0
 for(let i=0;i<Math.ceil(opening/.2);i++){
  const x=-opening/2+.15+i*.2;if(x>opening/2-.12)continue
  for(const z of rani?[-5.8,-5.5,-5.2,-4.9]:[-3.4,-3.0,-2.6,-2.2,-1.8]){
   ray.set(new THREE.Vector3(x,rani?4.05:.1,z),up);ray.far=8
   const hit=ray.intersectObject(site.root,true)[0];ceilingProbes++
   if(!hit||hit.point.y<ceiling-.022){lowCeiling++;low++}
  }
 }
 const front=rani?-6.64:-4.25,edge=L.courtyard.minZ
 for(let i=0;i<32;i++){
  const x=-L.w/2+.4+(L.w-.8)*(i+.23)/32
  for(const t of [.15,.45,.75]){
   const z=front+(edge-front)*t
   ray.set(new THREE.Vector3(x,.25,z),down);ray.far=.31
   const h=ray.intersectObject(site.root,true)[0];seamProbes++
   if(!h||Math.abs(h.point.y-.04)>.004){seamMissing++;missing++}
  }
 }
 if(rani)for(let i=0;i<40;i++){
  const x=-L.w/2+.4+(L.w-.8)*(i+.27)/40
  ray.set(new THREE.Vector3(x,3.875,-5.6),back);ray.far=1.0
  upperProbes++;if(!ray.intersectObject(site.root,true).length){upperGap++;gap++}
 }
 console.log(L.id,{lowCeiling:low,seamMissing:missing,upperGap:gap});site.release()
 if(!audit){
  const rock=buildCaveStoneMass(L),profile=caveStoneMassProfile(L),pos=rock.attributes.position,inds=rock.index.array,edges=new Map()
  for(let i=0;i<inds.length;i+=3)for(let j=0;j<3;j++){
   const a=inds[i+j],b=inds[i+(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),e=edges.get(key)??[0,0]
   e[0]++;e[1]+=a<b?1:-1;edges.set(key,e)
  }
  for(const [n,d] of edges.values()){assert.equal(n,2,'closed topological edge');assert.equal(d,0,'consistent face winding');manifoldEdges++}
  for(let i=pos.count/2;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),p=L.toWorld(x,z)
   if(y<0){assert(y+L.height<=caveTerrainHeight(p.x,p.z)+.04,'rear stone base seated under terrain');assert(!caveWalkable(p.x,p.z,.28),'no walkable posterior base');terrainContacts++}
   else {assert(y>=profile.roofBottom&&y<profile.roofTop,'rock seated in roof not cave interior');roofContacts++}
  }
  rock.dispose()
 }
}
console.log({ceilingProbes,lowCeiling,seamProbes,seamMissing,upperProbes,upperGap,draws,triangles,manifoldEdges,terrainContacts,roofContacts})
if(!audit){
 assert(ceilingProbes>800);assert.equal(lowCeiling,0,'rock mass must not project below nominal ceiling');assert.equal(seamMissing,0,'rear floor support');assert.equal(upperGap,0,'upper wall must reach terrace');assert(triangles<31852,'continuous rock mass triangle reduction');assert(draws<=37,'reuse original material batches');assert(manifoldEdges>2000&&terrainContacts>80&&roofContacts>400)
 console.log('Cave stone roof and rear closure PASS')
}
