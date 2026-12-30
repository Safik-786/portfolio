import * as THREE from 'three'
// Cull only distant, static scenery while viewing a moving train cabin.
// Never change geometry, collision state or material quality; restore every
// original flag on exit. Bounds are cached, not recomputed every frame.
export function createCabinSceneryCulling(root,{exclude=[]}={}){
 const original=new Map(),bounds=new WeakMap(),box=new THREE.Box3(),sphere=new THREE.Sphere(),excluded=new Set(exclude)
 let last=-Infinity,pending=[],cursor=0
 function restore(){for(const [o,visible] of original)o.visible=visible;original.clear();last=-Infinity;pending=[];cursor=0}
 function update(active,camera,time,range=310){
  if(!active){if(original.size)restore();return}
  if(cursor>=pending.length){
   if(time-last<250)return
   last=time;pending=root.children.flatMap(top=>excluded.has(top)?[]:/Inland city district|Extended coastal city skyline/.test(top.name)?top.children:[top]);cursor=0
  }
  // Amortize first-time bounds across frames, rather than introducing an
  // expensive traversal right when a user boards the train.
  const deadline=performance.now()+2.4
  for(let count=0;cursor<pending.length&&(count<3||count<64&&performance.now()<deadline);count++){
   const o=pending[cursor++];if(excluded.has(o)||o.userData.dynamicVegetation)continue
   let b=bounds.get(o);if(!b){box.setFromObject(o);if(box.isEmpty())continue;box.getBoundingSphere(sphere);b={x:sphere.center.x,z:sphere.center.z,r:sphere.radius};bounds.set(o,b)}
   if(!original.has(o))original.set(o,o.visible)
   o.visible=original.get(o)&&Math.hypot(b.x-camera.x,b.z-camera.z)-b.r<range
  }
 }
 return {update,restore}
}
