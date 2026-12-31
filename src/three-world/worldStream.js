import * as THREE from 'three'

// Builders are synchronous once needed so teleports and fast turns never
// render an incomplete view. Collision and transit state stay independent.
export function createWorldStream(){
  const pending=new Set(),projection=new THREE.Matrix4(),frustum=new THREE.Frustum()
  function defer(bounds,build){
    const task={bounds,build}
    pending.add(task)
    return ()=>{
      if(!pending.delete(task))return
      build()
    }
  }
  function prepare(camera,reception=false){
    if(!pending.size)return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const p=camera.position
    for(const task of pending){
      const box=task.bounds
      // Reception's only outward openings are on +X and +Z. A line from
      // inside to an object entirely behind both planes cannot cross either.
      if(reception&&p.x<5.55&&p.z<35.45&&box.max.x<5.55&&box.max.z<35.45)continue
      if(box.distanceToPoint(p)>180&&!frustum.intersectsBox(box))continue
      pending.delete(task)
      task.build()
    }
  }
  return {defer,prepare,get remaining(){return pending.size},clear(){pending.clear()}}
}
