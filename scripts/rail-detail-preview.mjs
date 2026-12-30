import * as THREE from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
import {makeIntercityTrain} from '../src/three-world/intercity/intercityTrainGeometry.js'
import {addRailSet,makeSleeperGeometry,makeRailFastenerGeometry,RAIL_SLEEPER_Y} from '../src/three-world/intercity/railTrackProfile.js'
globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(v=>{this.result=v;this.onloadend?.()})}readAsDataURL(blob){blob.arrayBuffer().then(v=>{this.result='data:'+blob.type+';base64,'+Buffer.from(v).toString('base64');this.onloadend?.()})}}
const scene=new THREE.Scene(),model=makeIntercityTrain('blue',{driverCab:true}),loco=model.cars[4],coach=model.cars[3]
loco.removeFromParent();loco.position.z=0;coach.removeFromParent();coach.position.z=-22;scene.add(loco,coach)
// GLTF instancing is supported by the game, but expand it for broad
// compatibility with renderers inspecting this isolated preview file.
scene.traverse(o=>o.updateMatrixWorld(true));const instances=[];scene.traverse(o=>{if(o.isInstancedMesh)instances.push(o)})
const mat=new THREE.Matrix4();for(const o of instances){const parent=o.parent;for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);const child=new THREE.Mesh(o.geometry,o.material);child.matrix.copy(mat);child.matrixAutoUpdate=false;parent.add(child)}o.removeFromParent()}
const steel=new THREE.MeshStandardMaterial({color:0x717d84,metalness:.62,roughness:.40}),shine=new THREE.MeshStandardMaterial({color:0xc2c8c9,metalness:.72,roughness:.30}),tieMat=new THREE.MeshStandardMaterial({color:0xaaa8a0}),ballast=new THREE.MeshStandardMaterial({color:0x938a7a}),tie=makeSleeperGeometry(),fastener=makeRailFastenerGeometry()
const pose=d=>({x:0,z:d,nx:-1,nz:0,heading:0});addRailSet(scene,pose,[0],-46,24,{x:0,z:0},steel,shine)
const bed=new THREE.Mesh(new THREE.BoxGeometry(4,.2,70),ballast);bed.position.set(0,.095,-11);scene.add(bed)
for(let d=-46;d<24;d+=.72){const t=new THREE.Mesh(tie,tieMat);t.position.set(0,RAIL_SLEEPER_Y,d);scene.add(t);const p=new THREE.Mesh(fastener,steel);p.position.z=d;scene.add(p)}
const result=await new GLTFExporter().parseAsync(scene,{binary:true});writeFileSync(process.argv[2]??'/tmp/rail-detail-preview.glb',Buffer.from(result))
