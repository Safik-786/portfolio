import {addRailRuns,RAIL_GAUGE,RAIL_SLEEPER_SPACING,makeSleeperGeometry} from './railTrackProfile.js'
import * as THREE from 'three'
import {mappedRailAt,MAPPED_RAIL_TILE_COUNT,MAPPED_RAIL_STATIONS,mappedRailTileRange,mappedRailOrigin,desiredMappedRailTiles,mappedRailBridgeAt,mappedRailBridgeSegments,MAPPED_RAIL_FORK,MAPPED_RAIL_MERGE,MAPPED_RAIL_COMMON_BBS} from '../regional/mappedRailwayRoute.js'
import {REGIONAL_RAIL_LENGTH} from '../regional/regionalRailwayRoute.js'
import {extendedRailPose} from './intercityJourney.js'

export const MAPPED_RAIL_GEOMETRY=Object.freeze({
 pose:mappedRailAt,at:mappedRailAt,range:mappedRailTileRange,count:MAPPED_RAIL_TILE_COUNT,
 origin:mappedRailOrigin,desired:desiredMappedRailTiles,stations:MAPPED_RAIL_STATIONS,
 bridgeAt:mappedRailBridgeAt,bridgeSegments:mappedRailBridgeSegments,authoredSakhi:false
})
// The non-active branch is visible at each common throat. No extra overlay
// rail before the shared point (or after the merge); the selected geometry
// remains the live three-track route, while the real divider fans out.
export function makeRailSwitchPreview(parent){
 const groups={},definitions={},geo=new THREE.BoxGeometry(),sleeperGeo=makeSleeperGeometry(),steel=new THREE.MeshStandardMaterial({color:0x9aa6ae,metalness:.6,roughness:.42}),shine=new THREE.MeshStandardMaterial({color:0xc2c8c9,metalness:.7,roughness:.29}),housing=new THREE.MeshStandardMaterial({color:0x514c42,roughness:.82}),ties=new THREE.MeshStandardMaterial({color:0x999991,roughness:.88}),ballast=new THREE.MeshStandardMaterial({color:0x918678,roughness:.9}),obj=new THREE.Object3D()
 function branch(key,pose,start,end,other,offset){
  const root=new THREE.Group(),base=pose(start,1),runs=[],sleep=[],beds=[]
  const vec=(d,tr,off,y)=>{const p=pose(d,tr);return new THREE.Vector3(p.x+p.nx*off-base.x,y,p.z+p.nz*off-base.z)}
  const clearance=(d,p,rail=false)=>{
   let min=Infinity
   for(const t of [0,1,2]){
    const q=other(d+offset,t)
    for(const off of rail?[-.838,.838]:[0])min=Math.min(min,Math.hypot(p.x+base.x-q.x-q.nx*off,p.z+base.z-q.z-q.nz*off))
   }
   return min
  }
  for(const tr of [0,1,2]){
   for(const side of [-1,1]){
    let opened=null
    for(let d=start;d<end;d+=2){
     const e=Math.min(end,d+2),a=vec(d,tr,side*RAIL_GAUGE/2,.36),b=vec(e,tr,side*RAIL_GAUGE/2,.36)
     const visible=clearance(d,a,true)>.13&&clearance(e,b,true)>.13
     if(visible&&opened===null)opened=d
     if(!visible&&opened!==null){if(d-opened>.2)runs.push({track:tr,side,start:opened,end:d});opened=null}
    }
    if(opened!==null)runs.push({track:tr,side,start:opened,end})
   }
   for(let d=start;d<end;d+=RAIL_SLEEPER_SPACING){const p=pose(d,tr),v=vec(d,tr,0,.265);if(clearance(d,v)<2.1)continue;obj.position.copy(v);obj.rotation.set(0,p.heading,0);obj.scale.set(1,1,1);obj.updateMatrix();sleep.push(obj.matrix.clone())}
   for(let d=start;d<end;d+=4){
    const a=vec(d,tr,0,.095),b=vec(Math.min(end,d+4),tr,0,.095),delta=b.clone().sub(a)
    if(clearance(d,a)<3.4)continue
    obj.position.copy(a).addScaledVector(delta,.5);obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),delta.clone().normalize());obj.scale.set(3.58,.19,delta.length()+.025);obj.updateMatrix();beds.push(obj.matrix.clone())
   }
  }
  if(runs.length)addRailRuns(root,pose,runs,base,steel,shine,{step:2})
  // Point-machine housing sits safely beyond the outer track, with a cast
  // transverse stretcher bar below the rail crown. It remains visual only;
  // the existing shared-throat route interlock controls the train.
  const switchD=key.endsWith('puri')?start+35:end-35,sw=pose(switchD,1),at=vec(switchD,1,15,.22)
  const motor=new THREE.Mesh(geo,housing);motor.name='Turnout point-machine housing';motor.position.copy(at);motor.rotation.y=sw.heading;motor.scale.set(.68,.44,1.15);root.add(motor)
  for(const tr of [0,1,2]){const q=pose(switchD,tr),rod=new THREE.Mesh(geo,steel);rod.name='Turnout stretcher linkage';rod.position.copy(vec(switchD,tr,0,.32));rod.rotation.y=q.heading;rod.scale.set(2.28,.045,.05);root.add(rod)}
  for(const [mat,list] of [[ties,sleep],[ballast,beds]]){const m=new THREE.InstancedMesh(mat===ties?sleeperGeo:geo,mat,list.length);list.forEach((v,i)=>m.setMatrixAt(i,v));m.computeBoundingSphere();root.add(m)}
  root.name='Visible railway divider · '+key;root.visible=false;parent.add(root);groups[key]={root,base}
 }
 const compactMerge=REGIONAL_RAIL_LENGTH-MAPPED_RAIL_COMMON_BBS
 const register=(key,pose,start,end,other,offset)=>definitions[key]={pose,start,end,other,offset,base:pose(start,1)}
 register('mapped-puri',mappedRailAt,MAPPED_RAIL_FORK+4,MAPPED_RAIL_FORK+480,extendedRailPose,0)
 register('compact-puri',extendedRailPose,MAPPED_RAIL_FORK+4,MAPPED_RAIL_FORK+480,mappedRailAt,0)
 register('mapped-bbs',mappedRailAt,MAPPED_RAIL_MERGE-480,MAPPED_RAIL_MERGE-4,extendedRailPose,compactMerge-MAPPED_RAIL_MERGE)
 register('compact-bbs',extendedRailPose,compactMerge-480,compactMerge-4,mappedRailAt,MAPPED_RAIL_MERGE-compactMerge)
 return {update(route,position,origin){
  for(const [name,def] of Object.entries(definitions)){
   const opposite=name.startsWith('mapped')?route==='compact':route==='mapped',visible=opposite&&Math.hypot(position.x-def.base.x,position.z-def.base.z)<720
   if(visible&&!groups[name])branch(name,def.pose,def.start,def.end,def.other,def.offset)
   const g=groups[name];if(g){g.root.visible=visible;g.root.position.set(g.base.x-origin.x,0,g.base.z-origin.z)}
  }
 },release(){for(const g of Object.values(groups)){g.root.removeFromParent();g.root.traverse(o=>{if(o.isMesh&&o.geometry!==geo&&o.geometry!==sleeperGeo)o.geometry.dispose()})}geo.dispose();sleeperGeo.dispose();steel.dispose();shine.dispose();housing.dispose();ties.dispose();ballast.dispose()}}
}
