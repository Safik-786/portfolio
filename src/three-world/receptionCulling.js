import {groundSections} from './groundSections.js'
import {Box3,Frustum,Matrix4,Plane,Sphere,Vector3} from 'three'

// A conservative cone from the eye through a rectangular opening. The near
// plane and four side planes reject only spheres wholly outside one plane.
function opening(box,axis){
  const center=box.getCenter(new Vector3())
  // The padded lift bounds extend farther into the room than outside.
  // Project from the wall itself, keeping the whole aperture at z=36.
  if(axis==='z')center.z=36
  const corners=Array.from({length:4},(_,i)=>{
    const point=center.clone()
    const lateral=axis==='x'?'z':'x'
    point[lateral]=i===0||i===3?box.min[lateral]:box.max[lateral]
    point.y=i<2?box.min.y:box.max.y
    return point
  })
  const planes=corners.map(()=>new Plane())
  return {
    active:false,
    update(eye,frustum){
      this.active=frustum.intersectsBox(box)
      if(!this.active)return
      for(let i=0;i<4;i++){
        const plane=planes[i].setFromCoplanarPoints(eye,corners[i],corners[(i+1)%4])
        if(plane.distanceToPoint(center)<0)plane.negate()
      }
    },
    intersects(box3){
      if(!this.active||box3.max[axis]<box.min[axis])return false
      for(const plane of planes){
        const n=plane.normal
        const x=n.x>0?box3.max.x:box3.min.x
        const y=n.y>0?box3.max.y:box3.min.y
        const z=n.z>0?box3.max.z:box3.min.z
        if(n.x*x+n.y*y+n.z*z+plane.constant<0)return false
      }
      return true
    },
    admits(sphere){
      if(!this.active||sphere.center[axis]+sphere.radius<box.min[axis])return false
      for(const plane of planes)if(plane.distanceToPoint(sphere.center)<-sphere.radius)return false
      return true
    }
  }
}

export function createReceptionCulling([east,north],ground){
  const exit=opening(east,'x'),lift=opening(north,'z')
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere()
  const hidden=[],groundMeshes=new Map()
  const intersects=box=>frustum.intersectsBox(box)&&(exit.intersects(box)||lift.intersects(box))
  let enabled=false
  function accepts(bound){
    return !enabled||exit.admits(bound)||lift.admits(bound)
  }
  function restore(){
    for(const object of hidden)object.visible=true
    hidden.length=0
    if(enabled)for(const sections of groundMeshes.values())sections.restore()
    enabled=false
  }
  const movingBounds=new Box3(),fixedBounds=new WeakMap()
  function hideIfOutside(object,bounds){
    if(!object.visible||exit.intersects(bounds)||lift.intersects(bounds))return
    hidden.push(object)
    object.visible=false
  }
  // Station structures include the entire lift shafts. Pad the measured
  // bounds to contain moving gates, signs and other small animated parts.
  function station(object){
    if(!object.visible)return
    let bounds=fixedBounds.get(object)
    if(!bounds){
      bounds=new Box3().setFromObject(object).expandByScalar(5)
      fixedBounds.set(object,bounds)
    }
    hideIfOutside(object,bounds)
  }
  function consist({root}){
    if(!root.visible)return
    // Three 16 m cars, including their swing and grade on a curve.
    movingBounds.min.copy(root.position).addScalar(-30)
    movingBounds.max.copy(root.position).addScalar(30)
    hideIfOutside(root,movingBounds)
  }
  function filter(object){
    if(!object.visible||!object.isMesh||!object.frustumCulled||object.castShadow||object.isSkinnedMesh||object.children.length)return
    if(object.userData.sectionedGround){
      let sections=groundMeshes.get(object)
      if(!sections){sections=groundSections(object);groundMeshes.set(object,sections)}
      sections.select(intersects)
      return
    }
    const source=object.isInstancedMesh?object:object.geometry
    if(!source.boundingSphere)source.computeBoundingSphere()
    sphere.copy(source.boundingSphere).applyMatrix4(object.matrixWorld)
    if(!accepts(sphere)){
      hidden.push(object)
      object.visible=false
    }
  }
  function prepare(camera,inside,roots,metro){
    restore()
    const p=camera.position
    if(!inside||Math.abs(p.x)>=5.5||p.z<=24.25||p.z>=35.4||p.y<=ground||p.y>=ground+3.75)return
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    exit.update(p,frustum)
    lift.update(p,frustum)
    enabled=true
    if(metro?.root.visible){
      for(const s of metro.stations)station(s.group)
      station(metro.driverBay.root)
      consist(metro.train)
      for(const train of metro.forwardExteriors)consist(train)
      for(const train of metro.reverseExteriors)consist(train)
    }
    if(roots)filterMeshes(roots)
  }
  function filterMeshes(roots){
    if(enabled)for(const root of roots)root.traverseVisible(filter)
  }
  return {prepare,filterMeshes,accepts,restore,dispose(){
    restore()
    for(const sections of groundMeshes.values())sections.dispose()
    groundMeshes.clear()
  }}
}
