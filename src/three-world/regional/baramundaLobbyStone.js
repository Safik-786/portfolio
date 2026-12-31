import * as THREE from 'three'

// Local original mineral finish, not a photograph or extra tile meshes.
// The original floor shape/height remain unchanged; all seams are maps.
const N=128
export const BARAMUNDA_LOBBY_TILE_METERS=1.8
const wrap=x=>((x%N)+N)%N
function hash(x,y){let n=Math.imul(x+131,0x45d9f3b)^Math.imul(y+211,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967295}
function noise(x,y,n){
 const a=x*n/N,b=y*n/N,i=Math.floor(a),j=Math.floor(b),u=THREE.MathUtils.smoothstep(a-i,0,1),v=THREE.MathUtils.smoothstep(b-j,0,1),w=k=>((k%n)+n)%n
 const h=(i,j)=>hash(w(i),w(j))
 return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(i,j),h(i+1,j),u),THREE.MathUtils.lerp(h(i,j+1),h(i+1,j+1),u),v)
}
function joint(x,y){x=wrap(x);y=wrap(y);return THREE.MathUtils.smoothstep(Math.min(x+.5,y+.5,N-x-.5,N-y-.5),.48,1.25)}
function relief(x,y){x=wrap(x);y=wrap(y);return .24+.58*joint(x,y)+.075*(noise(x,y,39)-.5)+.036*(noise(x,y,5)-.5)}
function map(data,srgb=false){const t=new THREE.DataTexture(data,N,N);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
export function makeBaramundaLobbyStone(){
 const rgba=new Uint8Array(N*N*4),normals=new Uint8Array(rgba.length),orm=new Uint8Array(rgba.length)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=(y*N+x)*4,s=joint(x,y),v=(noise(x,y,6)-.5)*7+(noise(x,y,37)-.5)*3+(hash(x,y)-.5)*1.4
  const tone=Math.round(THREE.MathUtils.clamp(THREE.MathUtils.lerp(201,252,s)+v,0,255))
  rgba[i]=rgba[i+1]=rgba[i+2]=tone;rgba[i+3]=255
  const dx=(relief(x+1,y)-relief(x-1,y))*.24,dy=(relief(x,y+1)-relief(x,y-1))*.24,len=Math.hypot(dx,dy,1)
  normals[i]=Math.round(127.5*(1-dx/len));normals[i+1]=Math.round(127.5*(1-dy/len));normals[i+2]=Math.round(127.5*(1+1/len));normals[i+3]=255
  orm[i]=Math.round(THREE.MathUtils.lerp(224,254,s));orm[i+1]=Math.round(255*(.43+.10*noise(x,y,11)+.1*(1-s)));orm[i+2]=0;orm[i+3]=255
 }
 const albedo=map(rgba,true),normalMap=map(normals),packed=map(orm)
 const material=new THREE.MeshStandardMaterial({color:0xe1dacd,map:albedo,normalMap,normalScale:new THREE.Vector2(.18,.18),roughness:1,roughnessMap:packed,aoMap:packed,aoMapIntensity:.38,metalness:0})
 return {material,textures:[albedo,normalMap,packed]}
}
