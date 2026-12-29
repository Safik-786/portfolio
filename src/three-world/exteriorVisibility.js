import * as THREE from 'three'
// Conservative window-aware visibility. Never hide exterior scenery in
// reception, the lift, corridor, entrance, roof or outdoors, and never
// replace the real view through an observation window.
export function createExteriorVisibility(root,roomById,towerHeight){
 root.updateMatrixWorld(true)
 const windows=[],windowsByRoom=new Map(),portals=new Map(),frustum=new THREE.Frustum(),matrix=new THREE.Matrix4()
 root.traverse(o=>{if(o.isMesh&&o.name==='Transparent exterior window'){
  const box=new THREE.Box3().setFromObject(o).expandByScalar(.45);windows.push(box)
  for(const r of Object.values(roomById)){let p=o;while(p&&p!==root){if(p.name===r.name+' · permanent architecture'){const list=windowsByRoom.get(r.id)||[];list.push(box);windowsByRoom.set(r.id,list);break}p=p.parent}}
 }})
 // If the camera can see the corridor door, any other room's window may
 // contribute to the view. Otherwise the opaque wall encloses this room,
 // and only its own openings can expose the exterior.
 for(const r of Object.values(roomById))if(r.side){const [x,z]=r.position,w=r.size[0],doorX=x-r.side*w/2;portals.set(r.id,new THREE.Box3(new THREE.Vector3(doorX-.6,towerHeight-.2,z-2.1),new THREE.Vector3(doorX+.6,towerHeight+3.45,z+2.1)))}
 const entrance=roomById.entrance
 if(entrance){const [x,z]=entrance.position,[w,d]=entrance.size;windows.push(new THREE.Box3(new THREE.Vector3(x-w/2-1,towerHeight-.5,z+d/2-1),new THREE.Vector3(x+w/2+1,towerHeight+6.5,z+d/2+1)))}
 function show(camera,current,{fullyInside=false,shadows=false}={}){
  if(!fullyInside||shadows||!windows.length)return true
  const room=roomById[current]
  if(!room?.side)return true // entrance and corridor stay conservative
  const [cx,cz]=room.position,[w,d]=room.size,p=camera.position
  if(Math.abs(p.x-cx)>=w/2-.12||Math.abs(p.z-cz)>=d/2-.12||p.y<towerHeight+.05||p.y>towerHeight+4.15)return true
  camera.updateMatrixWorld(true);frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const portal=portals.get(current),maySeeCorridor=!portal||portal.distanceToPoint(p)<2.5||frustum.intersectsBox(portal),candidates=maySeeCorridor?windows:(windowsByRoom.get(current)??windows)
  return candidates.some(b=>b.distanceToPoint(p)<2.5||frustum.intersectsBox(b))
 }
 return {show,windows,windowsByRoom,portals}
}
