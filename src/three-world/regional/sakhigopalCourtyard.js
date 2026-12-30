import * as THREE from 'three';

// Original seamless 2 m honed stone surface; replaces raised intersecting
// line boxes while retaining the exact solid slab beneath the visitor.
const N=256,meters=2
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const hash=(x,y)=>{let v=Math.imul(x+111,0x45d9f3b)^Math.imul(y+317,0x119de1f3);v=Math.imul(v^(v>>>16),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967295}
function noise(x,y,n){
 const a=x*n/N,b=y*n/N,i=Math.floor(a),j=Math.floor(b),u=THREE.MathUtils.smoothstep(a-i,0,1),v=THREE.MathUtils.smoothstep(b-j,0,1),wrap=k=>((k%n)+n)%n
 const h=(i,j)=>hash(wrap(i),wrap(j))
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(i,j),h(i+1,j),u),THREE.MathUtils.lerp(h(i,j+1),h(i+1,j+1),u),v)
}
const wrap=n=>((n%N)+N)%N
function seam(x,y){
 x=wrap(x);y=wrap(y)
 const d=Math.min(x+.5,y+.5,N-x-.5,N-y-.5)
 return THREE.MathUtils.smoothstep(d,.60,1.65)
}
function height(x,y){x=wrap(x);y=wrap(y);return .16+.73*seam(x,y)+.08*(noise(x,y,32)-.5)+.03*(noise(x,y,8)-.5)}
function texture(data,srgb=false){
 const t=new THREE.DataTexture(data,N,N);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t
}
export function createSakhigopalCourtyard(){
 const albedo=new Uint8Array(N*N*4),normal=new Uint8Array(albedo.length),orm=new Uint8Array(albedo.length)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4,s=seam(x,y),variation=(noise(x,y,4)-.5)*9+(noise(x,y,24)-.5)*5+(hash(x,y)-.5)*3
  for(let k=0;k<3;k++)albedo[i+k]=Math.round(clamp(THREE.MathUtils.lerp([173,151,120][k],[203,189,166][k],s)+variation,0,255))
  albedo[i+3]=255
  const dx=(height(x+1,y)-height(x-1,y))*.48,dy=(height(x,y+1)-height(x,y-1))*.48,l=Math.hypot(dx,dy,1)
  normal[i]=Math.round(127.5*(1-dx/l));normal[i+1]=Math.round(127.5*(1-dy/l));normal[i+2]=Math.round(127.5*(1+1/l));normal[i+3]=255
  orm[i]=Math.round(THREE.MathUtils.lerp(215,250,s));orm[i+1]=Math.round(255*clamp(.82+.075*noise(x,y,16)+.045*(1-s)));orm[i+2]=0;orm[i+3]=255
 }
 const packed=texture(orm)
 const material=new THREE.MeshStandardMaterial({name:'Original honed courtyard stone with sealed metric joints',color:0xffffff,map:texture(albedo,true),normalMap:texture(normal),normalScale:new THREE.Vector2(.35,.35),roughness:1,roughnessMap:packed,aoMap:packed,aoMapIntensity:.55,metalness:0})
 const geometry=new THREE.BoxGeometry(59,.16,58),p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(Math.abs(n.getY(i))>.5)uv.setXY(i,x/meters,-z/meters)
  else if(Math.abs(n.getX(i))>.5)uv.setXY(i,z/meters,y/meters)
  else uv.setXY(i,x/meters,y/meters)
 }
 geometry.computeBoundingBox()
 const slab=new THREE.Mesh(geometry,material);slab.name='Stone public courtyard';slab.userData.tileMetres=meters;return slab
}
