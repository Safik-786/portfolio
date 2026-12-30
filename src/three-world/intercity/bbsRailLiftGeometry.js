import * as THREE from 'three'
import {BBS_RAIL_LIFT as L,BBS_RAIL_LIFTS} from './bbsRailLifts.js'
export function makeBbsRailLiftGeometry({sign}={}){
 const root=new THREE.Group();root.name='BBS four working railway platform lifts'
 const geo=new THREE.BoxGeometry(),mats={
 steel:new THREE.MeshStandardMaterial({color:0x8b9aa0,metalness:.65,roughness:.32}),
 dark:new THREE.MeshStandardMaterial({color:0x33434e,metalness:.3,roughness:.55}),
 floor:new THREE.MeshStandardMaterial({color:0xb5bfc2,metalness:.4,roughness:.47}),
 glass:new THREE.MeshStandardMaterial({color:0x89becf,opacity:.26,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,roughness:.17}),
 lamp:new THREE.MeshBasicMaterial({color:0xe8f6ff}),door:new THREE.MeshStandardMaterial({color:0xc2cdd1,metalness:.65,roughness:.34})
 }
 function box(parent,m,x,y,z,w,h,d,name){const o=new THREE.Mesh(geo,mats[m]);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;parent.add(o);return o}
 const dummy=new THREE.Object3D()
 function batch(parent,material,items,name){
  const mesh=new THREE.InstancedMesh(geo,mats[material],items.length);mesh.name=name
  function apply(i,q){dummy.position.set(q.x,q.y,q.z);dummy.scale.set(q.w,q.h,q.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)}
  items.forEach((q,i)=>apply(i,q));mesh.computeBoundingSphere();parent.add(mesh)
  return {mesh,apply}
 }
 const center=(L.west+L.east)/2,w=L.east-L.west,top=L.high+2.7,staticItems=new Map();let released=false
 const elements=BBS_RAIL_LIFTS.map(l=>{
  sign?.('LIFT · P'+l.platform,L.east+.085,L.low+2.42,l.z,1.78,.28,Math.PI/2,.025);sign?.('LIFT · P'+l.platform,L.west-.085,L.high+2.42,l.z,1.78,.28,-Math.PI/2,.025)
  const frame=new THREE.Group();frame.name='BBS lift '+l.platform+' · grounded shaft and moving cabin';frame.position.z=l.z;root.add(frame)
  const landingItems=[],cabinItems=[]
  const b=(m,x,y,z,w,h,d,n)=>{if(!staticItems.has(m))staticItems.set(m,[]);staticItems.get(m).push({x,y,z:z+l.z,w,h,d,n})}
  for(const x of [L.west+.06,L.east-.06])for(const z of [-L.halfZ+.06,L.halfZ-.06])b('steel',x,(top+L.ground)/2,z,.12,top-L.ground,.12,'Lift anchored corner column')
  for(const z of [-L.halfZ,L.halfZ]){
   b('glass',center,(top+L.ground)/2,z,w-.12,top-L.ground,.065,'Lift full-height side glazing')
   for(const y of [L.low+.08,L.high-.12,L.high+2.20,top-.07])b('steel',center,y,z,w,.13,.11,'Lift glazed frame crossrail')
  }
  b('dark',center,top+.10,0,w+.12,.20,L.halfZ*2+.10,'Lift attached shaft roof')
  const doors=[]
  for(const [level,x,y] of [[0,L.east,L.low],[1,L.west,L.high]]){
   // Closed transparent facing outside the doorway; actual structural
   // entrance jambs and sliding doors occupy the same physical footprint.
   for(const side of [-1,1])b('steel',x,y+1.12,side*(L.doorHalf+(L.halfZ-L.doorHalf)/2),.12,2.24,L.halfZ-L.doorHalf,'Lift landing doorway jamb')
   b('steel',x,y+2.23,0,.14,.17,L.halfZ*2,'Lift landing door head')
   b('glass',x,y+(top-y-2.30)/2+2.30,0,.065,Math.max(.05,top-y-2.30),L.halfZ*2-.12,'Lift enclosed shaft upper face')
   if(level===1)b('glass',x,(L.high+L.low)/2,0,.065,L.high-L.low,L.halfZ*2-.12,'Lift enclosed lower west wall')
   b('steel',x,y-.025,0,.20,.05,1.82,'Lift fixed landing threshold')
   b('lamp',x+(level===1?-.075:.075),y+1.13,1.04,.035,.17,.11,'Lift call panel')
   const leaves=[-1,1].flatMap(side=>[0,1].map(i=>{const q={side,i,x:x+(i-.5)*.04,y:y+1.10,z:side*(i+.5)*L.doorHalf/2,w:.042,h:2.17,d:L.doorHalf/2,index:landingItems.length};landingItems.push(q);return q}))
   doors.push({level,leaves})
  }
  const cabin=new THREE.Group();cabin.name='Lift actual moving cabin';cabin.position.y=L.low;frame.add(cabin)
  box(cabin,'floor',center,-.09,0,w-.10,.18,L.halfZ*2-.14,'Lift physical cabin floor')
  box(cabin,'dark',center,2.23,0,w-.13,.14,L.halfZ*2-.15,'Lift moving ceiling')
  box(cabin,'lamp',center,2.14,0,w-.56,.05,.56,'Lift cabin light')
  batch(cabin,'glass',[-L.halfZ+.09,L.halfZ-.09].map(z=>({x:center,y:1.09,z,w:w-.18,h:2.18,d:.045})),'Lift cabin side glazing')
  const rails=[]
  for(const side of [-1,1]){rails.push({x:center,y:1.0,z:side*(L.halfZ-.13),w:w-.46,h:.065,d:.045});for(const x of [center-.8,center+.8])rails.push({x,y:1.0,z:side*(L.halfZ-.08),w:.07,h:.07,d:.10})}
  batch(cabin,'steel',rails,'Lift cabin attached handrails')
  batch(cabin,'lamp',[{x:center-.67,y:1.20,z:L.halfZ-.12,w:.15,h:.26,d:.045}],'Lift cabin destination buttons')
  const cabinDoors=[0,1].map(level=>({level,leaves:[-1,1].flatMap(side=>[0,1].map(i=>{const q={side,i,x:(level===1?L.west+.13:L.east-.13)+(i-.5)*.04,y:1.10,z:side*(i+.5)*L.doorHalf/2,w:.042,h:2.17,d:L.doorHalf/2,index:cabinItems.length};cabinItems.push(q);return q}))}))
  const landingBatch=batch(frame,'door',landingItems,'Lift landing door panels'),cabinBatch=batch(cabin,'door',cabinItems,'Lift moving cabin telescopic door panels')
  return {cabin,doors,cabinDoors,landingBatch,cabinBatch,last:null}
 })
 // Four stationary shafts share each material batch. Moving cabins and
 // interlocked doors retain independent transforms and physical raycasts.
 for(const [m,items] of staticItems)batch(root,m,items,'Lift static shaft '+m)
 function set(states){
  if(released||!states)return
  states.forEach((s,i)=>{
   const e=elements[i];e.cabin.position.y=s.y
   const key=s.level+':'+s.door;if(e.last===key)return;e.last=key
   for(const [doors,group] of [[e.doors,e.landingBatch],[e.cabinDoors,e.cabinBatch]]){
    for(const d of doors)for(const leaf of d.leaves){const a=s.level===d.level?s.door:0,start=(leaf.i+.5)*L.doorHalf/2,end=L.doorHalf+.18;group.apply(leaf.index,{...leaf,z:leaf.side*(start+(end-start)*a)})}
    group.mesh.instanceMatrix.needsUpdate=true;group.mesh.computeBoundingSphere()
   }
  })
 }
 return {root,set,release(){if(released)return;released=true;root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});geo.dispose();for(const m of Object.values(mats))m.dispose()}}
}
