import * as THREE from 'three'

// Reception has solid floor, ceiling, south/west walls and a transparent
// east beach portal and north panoramic lift glazing. Keep both real views; the rest of
// the city cannot contribute pixels when the camera is inside the hall.
export function createReceptionVisibility({groundHeight,exitZ,exitHalf}) {
  const portal=new THREE.Box3(
    new THREE.Vector3(5.55,groundHeight-.2,exitZ-exitHalf-.35),
    new THREE.Vector3(6.45,groundHeight+3.4,exitZ+exitHalf+.35))
  const liftPortal=new THREE.Box3(
    new THREE.Vector3(-2.45,groundHeight-.2,35.45),
    new THREE.Vector3(2.45,groundHeight+3.45,36.25))
  const portals=[portal,liftPortal]
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4()
  return {
    portals,
    show(camera,{fullyInside=false}={}) {
      const p=camera.position
      if(!fullyInside || Math.abs(p.x)>=5.72 || p.z<=24.25 || p.z>=35.85 ||
        p.y<=groundHeight || p.y>=groundHeight+3.75 ||
        portals.some(box=>box.distanceToPoint(p)<2.5)) return true
      camera.updateMatrixWorld(true)
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      return portals.some(box=>frustum.intersectsBox(box))
    }
  }
}

// Sample the actual starting view and three orthogonal turns behind the
// loading cover. A real render warms geometry, textures and shaders, even
// without KHR_parallel_shader_compile. Yield between views and stop before
// the cover is removed, so no probe can overwrite the live camera frame.
export async function warmStartupViews({draw,nextFrame,active,now,budgetMs=4500,angles=[0,-Math.PI/2,Math.PI/2,Math.PI],required=1}) {
  const start=now()
  let count=0
  for(const offset of angles) {
    if(!active() || (count>=required&&now()-start>=budgetMs)) break
    await nextFrame()
    if(!active() || (count>=required&&now()-start>=budgetMs)) break
    draw(offset)
    count++
  }
  return count
}

// A deliberate location change gets the same running-character cover as
// initial startup. Progress is tied to actual scene work, not a timer.
export async function prepareTeleportViews({active,nextFrame,now,move,draw,finish,progress,budgetMs=4200}){
 progress(5,'Preparing destination')
 await nextFrame();await nextFrame()
 if(!active()||!move())return false
 progress(24,'Preparing local scenery')
 let drawn=0
 await warmStartupViews({active,nextFrame,now,budgetMs,draw:offset=>{draw(offset);progress(30+(++drawn)*14,'Preparing destination views')}})
 if(!active())return false
 progress(92,'Finishing destination')
 finish()
 progress(100,'Ready to explore')
 await nextFrame()
 return true
}
