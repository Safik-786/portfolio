import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeMotorcycles,updateMotorcyclePose} from '../src/three-world/motorcycleGeometry.js'
import {MOTORCYCLE_HOMES} from '../src/three-world/roadLayout.js'
import {solidBikePanel} from '../src/three-world/motorcycleBodyKit.js'

const testRoot=new THREE.Group(),mat=new THREE.MeshStandardMaterial()
for(const sign of [-1,1]){
 const mesh=solidBikePanel(testRoot,sign,[[.20,.80,.1],[.24,.78,.3],[.23,.6,.25],[.18,.64,.03]],mat,'Test solid panel')
 const geometry=mesh.geometry,edges=new Map()
 const ix=geometry.index.array
 for(let i=0;i<ix.length;i+=3)for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){
  const k=[a,b].sort((a,b)=>a-b).join(':');edges.set(k,(edges.get(k)||0)+1)
 }
 assert([...edges.values()].every(v=>v===2),'closed manifold, no paper-thin mesh or open edges')
 assert(geometry.attributes.uv.count===geometry.attributes.position.count)
 assert([...geometry.attributes.normal.array].every(Number.isFinite))
}
const scene=new THREE.Group(),bikes=makeMotorcycles(scene,MOTORCYCLE_HOMES)
assert.equal(bikes.length,3)
for(const bike of bikes){
 const kit=bike.customBodyKit
 assert(kit.panels.length>=8&&kit.drawCalls<=7,'bounded batched model-specific bodywork')
 assert(kit.panels.every(p=>p.bounds.min.y>.23&&p.bounds.max.y<1.12&&p.bounds.min.x>-.45&&p.bounds.max.x<.45),'body kit retains original collision envelope and ground clearance')
 assert(kit.root.children.some(o=>o.isInstancedMesh),'batched physical fasteners')
 assert(kit.root.children.filter(o=>o.material?.normalMap).every(o=>o.geometry.attributes.uv),'normal mapped UV data')
 const bodyName=kit.root.name
 assert(bodyName.includes(bike.bikeStyle==='sport'?'BMW':bike.bikeStyle==='classic'?'Classic':'Z900'))
 if(bike.bikeStyle!=='classic')assert(kit.root.children.some(o=>o.material?.normalMap),'actual carbon normals')
 assert(!kit.root.children.some(o=>o.isLight),'no neon or global HDR effects')
 updateMotorcyclePose(bike,0,0,0)
 assert.equal(kit.root.parent,bike.body,'moves with real chassis and never modifies the steering geometry')
 console.log('PASS',bike.label,kit.panels.length,'closed kit panels',kit.drawCalls,'draws')
}
