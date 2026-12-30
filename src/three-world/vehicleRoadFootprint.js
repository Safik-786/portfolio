import * as THREE from 'three'

// Derive the road-boundary footprint once from the *finished visible body*,
// including mirrors, tires at maximum steering and the closed convertible
// geometry. Do not include hidden proxy shells, FX or the seated avatar.
// The older symmetric parking/SAT half extents stay unchanged.
export function measureVehicleRoadFootprint(car){
 const bounds=new THREE.Box3(),p=new THREE.Vector3(),transform=new THREE.Matrix4(),inverse=new THREE.Matrix4()
 const front=car.wheels.filter(w=>w.front).map(w=>({pivot:w.pivot,angle:w.pivot.rotation.y}))
 for(const turn of [0,-.26,.26]){
  for(const {pivot,angle} of front)pivot.rotation.y=angle+turn
  car.rig.updateWorldMatrix(true,true);inverse.copy(car.rig.matrixWorld).invert()
  car.rig.traverse(o=>{
   if(!o.isMesh||!o.geometry||o.isInstancedMesh)return
   for(let n=o;n&&n!==car.rig;n=n.parent)if(!n.visible)return
   const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox
   if(!b||b.isEmpty())return
   transform.multiplyMatrices(inverse,o.matrixWorld)
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])bounds.expandByPoint(p.set(x,y,z).applyMatrix4(transform))
  })
 }
 for(const {pivot,angle} of front)pivot.rotation.y=angle
 car.rig.updateWorldMatrix(true,true)
 if(bounds.isEmpty())return null
 const pad=.045
 return Object.freeze({minX:bounds.min.x-pad,maxX:bounds.max.x+pad,minZ:bounds.min.z-pad,maxZ:bounds.max.z+pad})
}
