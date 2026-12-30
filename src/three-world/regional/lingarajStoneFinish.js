// Original, reusable stone microdetail for the exterior-only model. The
// existing stone palette, silhouette, public boundaries and geometry remain.
import * as THREE from 'three'
import {templeStoneMaps,metricStoneUV} from '../templeStonework.js'
export function createLingarajStoneFinish(){
 const textures=[]
 const profiles={}
 for(const [kind,lo,hi] of [['dressed',239,255],['ashlar',211,255],['paver',221,255]]){
  const profile=templeStoneMaps(kind),p=profile.map.image.data
  // Neutral multiplier rather than tinting/darkening the historic palette
  // a second time. Existing procedural height, normal and AO remain aligned.
  for(let i=0;i<p.length;i+=4){
   const intensity=(p[i]+p[i+1]+p[i+2])/3
   const t=THREE.MathUtils.clamp((intensity-130)/94,0,1)
   const neutral=Math.round(lo+(hi-lo)*t)
   p[i]=p[i+1]=p[i+2]=neutral
  }
  profile.map.needsUpdate=true;profile.bump.dispose()
  profiles[kind]=profile;textures.push(profile.map,profile.normal,profile.orm)
 }
 function apply(material,kind,{u=2.1,v=1.7,normal=.32,metric=true}={}){
  const t=profiles[kind]
  material.map=t.map;material.normalMap=t.normal;material.normalScale.set(normal,normal)
  material.roughnessMap=t.orm;material.aoMap=t.orm;material.aoMapIntensity=.29
  material.needsUpdate=true
  return metric?metricStoneUV(material,{u,v}):material
 }
 return {apply,textures,release(){for(const t of textures)t.dispose()}}
}
