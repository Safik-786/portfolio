import * as THREE from 'three'

// All livery and side-window rays travel along X in the unrotated hull's
// local space. Match Three's front/back-face rules and original face order.
export function hullSampler(geometry,side){
  const position=geometry.attributes.position,index=geometry.index
  const buckets=new Map(),scale=8
  const vertex=i=>index?index.getX(i):i
  for(let i=0;i<(index?.count??position.count);i+=3){
    const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
    const za=position.getZ(a),zb=position.getZ(b),zc=position.getZ(c)
    const end=Math.floor(Math.max(za,zb,zc)*scale)
    for(let k=Math.floor(Math.min(za,zb,zc)*scale);k<=end;k++){
      if(!buckets.has(k))buckets.set(k,[])
      buckets.get(k).push(a,b,c)
    }
  }
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone(),hit=a.clone(),closest=a.clone()
  return ray=>{
    const candidates=buckets.get(Math.floor(ray.origin.z*scale))
    if(!candidates)return null
    let best=Infinity
    for(let i=0;i<candidates.length;i+=3){
      a.fromBufferAttribute(position,candidates[i])
      b.fromBufferAttribute(position,candidates[i+1])
      c.fromBufferAttribute(position,candidates[i+2])
      if(!ray.intersectTriangle(side===THREE.BackSide?c:a,b,side===THREE.BackSide?a:c,side!==THREE.DoubleSide,hit))continue
      const distance=hit.distanceToSquared(ray.origin)
      if(distance<best){best=distance;closest.copy(hit)}
    }
    return best===Infinity?null:closest
  }
}
