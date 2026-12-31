import * as THREE from 'three'

// A batch can span the whole coast. Keep the full bounds and original order,
// but upload only the instances whose bounding spheres intersect this view.
export function createPlantCulling(){
  const batches=[]
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4(),sphere=new THREE.Sphere()
  function add(mesh){
    if(mesh.count<2||mesh.castShadow)return
    const source=mesh.instanceMatrix.array.slice(),bounds=[]
    const matrix=new THREE.Matrix4()
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      bounds.push(mesh.geometry.boundingSphere.clone().applyMatrix4(matrix))
    }
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    batches.push({mesh,source,bounds,indices:new Int32Array(mesh.count).fill(-1)})
  }
  function update(camera,accepts){
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    for(const {mesh,source,bounds,indices} of batches){
      let parent=mesh
      while(parent&&parent.visible)parent=parent.parent
      if(parent)continue
      let count=0,changed=false
      for(let i=0;i<bounds.length;i++){
        sphere.copy(bounds[i]).applyMatrix4(mesh.matrixWorld)
        if(!frustum.intersectsSphere(sphere)||(accepts&&!accepts(sphere)))continue
        if(indices[count]!==i){
          indices[count]=i
          mesh.instanceMatrix.array.set(source.subarray(i*16,i*16+16),count*16)
          changed=true
        }
        count++
      }
      mesh.count=count
      if(changed)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {add,update,clear(){batches.length=0}}
}
