import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Shared original mineral grain and flush sealed joints. Neither the floor
// support nor the traversable geometry is changed. Textures use metre-scale
// UVs rather than stretched per-instance box UVs or raised intersecting bars.
const N=256
function hash(x,y){let n=Math.imul(x+151,0x45d9f3b)^Math.imul(y+197,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295}
const wrap=x=>((x%N)+N)%N
function noise(x,y,n){
 const a=x*n/N,b=y*n/N,i=Math.floor(a),j=Math.floor(b),u=THREE.MathUtils.smoothstep(a-i,0,1),v=THREE.MathUtils.smoothstep(b-j,0,1),w=k=>((k%n)+n)%n
 const h=(i,j)=>hash(w(i),w(j))
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(i,j),h(i+1,j),u),THREE.MathUtils.lerp(h(i,j+1),h(i+1,j+1),u),v)
}
function joint(x,y){x=wrap(x);y=wrap(y);return THREE.MathUtils.smoothstep(Math.min(x+.5,y+.5,N-x-.5,N-y-.5),.46,1.22)}
function relief(x,y){x=wrap(x);y=wrap(y);return .25+.6*joint(x,y)+.11*(noise(x,y,48)-.5)+.04*(noise(x,y,7)-.5)}
function texture(data,srgb=false){
 const t=new THREE.DataTexture(data,N,N);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
function floorBox(w,h,d,x,y,z,tileX,tileZ,originX,originZ){
 const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z)
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){
  const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
  if(Math.abs(n.getY(i))>.5)uv.setXY(i,(a-originX)/tileX,-(c-originZ)/tileZ)
  else if(Math.abs(n.getX(i))>.5)uv.setXY(i,(c-originZ)/tileZ,b/tileX)
  else uv.setXY(i,(a-originX)/tileX,b/tileZ)
 }
 return g
}
export function makeBbsStoneFloor(platforms){
 const color=new Uint8Array(N*N*4),normal=new Uint8Array(color.length),orm=new Uint8Array(color.length)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4,s=joint(x,y),variation=(noise(x,y,5)-.5)*8+(noise(x,y,35)-.5)*4+(hash(x,y)-.5)*2
  const tone=Math.round(THREE.MathUtils.clamp(THREE.MathUtils.lerp(191,252,s)+variation,0,255))
  color[i]=color[i+1]=color[i+2]=tone;color[i+3]=255
  const dx=(relief(x+1,y)-relief(x-1,y))*.28,dy=(relief(x,y+1)-relief(x,y-1))*.28,len=Math.hypot(dx,dy,1)
  normal[i]=Math.round(127.5*(1-dx/len));normal[i+1]=Math.round(127.5*(1-dy/len));normal[i+2]=Math.round(127.5*(1+1/len));normal[i+3]=255
  orm[i]=Math.round(THREE.MathUtils.lerp(218,250,s));orm[i+1]=Math.round(255*THREE.MathUtils.clamp(.82+.10*noise(x,y,13)+.07*(1-s),0,1));orm[i+2]=0;orm[i+3]=255
 }
 const albedo=texture(color,true),normalMap=texture(normal),packed=texture(orm)
 const material=(color,roughness)=>new THREE.MeshStandardMaterial({color,map:albedo,normalMap,normalScale:new THREE.Vector2(.20,.20),roughness,roughnessMap:packed,aoMap:packed,aoMapIntensity:.45,metalness:0})
 const pm=material(0xbfc2bf,.58),hm=material(0xe3ded3,.47)
 const parts=platforms.map(p=>floorBox(112,.18,p.width,0,p.height-.09,p.z,2,1.2,-54,p.z-p.width/2))
 const pg=mergeGeometries(parts);parts.forEach(g=>g.dispose());pg.computeBoundingBox();pg.computeBoundingSphere()
 const hg=floorBox(60,.24,28,0,.12,-18,3,3,-28,-30);hg.computeBoundingBox();hg.computeBoundingSphere()
 const platform=new THREE.Mesh(pg,pm);platform.name='platformStone'
 const hall=new THREE.Mesh(hg,hm);hall.name='hallTile'
 let released=false
 return {platform,hall,release(){if(released)return;released=true;pg.dispose();hg.dispose();pm.dispose();hm.dispose();for(const t of [albedo,normalMap,packed])t.dispose()}}
}
