import * as THREE from 'three'

// Original worn painted asphalt decal, confined to the existing fictional
// runway markings. All marks share one mesh and two tiny repeating textures.
const N=128,TILE=2.56
const hash=(x,y)=>{let n=Math.imul((x&127)+19,0x45d9f3b)^Math.imul((y&127)+57,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295}
const smooth=t=>t*t*(3-2*t)
function noise(x,y,step){
 const i=Math.floor(x/step)*step,j=Math.floor(y/step)*step,a=smooth((x-i)/step),b=smooth((y-j)/step)
 return (hash(i,j)*(1-a)+hash(i+step,j)*a)*(1-b)+(hash(i,j+step)*(1-a)+hash(i+step,j+step)*a)*b
}
function dataTexture(data,srgb){
 const tex=new THREE.DataTexture(data,N,N,THREE.RGBAFormat)
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.anisotropy=4;tex.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;tex.needsUpdate=true
 return tex
}
export function makeRunwayPaint(rectangles,y){
 const rgba=new Uint8Array(N*N*4),rough=new Uint8Array(rgba.length)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=(j*N+i)*4,grain=hash(i,j),patch=noise(i,j,8),wear=Math.max(0,Math.min(.48,(grain-.84)*2.8+(patch-.62)*.48)),light=(grain-.5)*5+(noise(i,j,4)-.5)*8+(noise(i,j,32)-.5)*5
  for(let c=0;c<3;c++){rgba[k+c]=Math.round([224,221,208][c]*(1-wear)+[80,82,82][c]*wear+light)}
  rgba[k+3]=255;rough[k]=255;rough[k+1]=Math.round(255*(.61+.19*wear+.09*grain));rough[k+2]=0;rough[k+3]=255
 }
 const map=dataTexture(rgba,true),roughnessMap=dataTexture(rough,false)
 const material=new THREE.MeshStandardMaterial({color:0xffffff,map,roughness:1,roughnessMap,metalness:0,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})
 const positions=[],uv=[],normals=[],indices=[]
 for(const [x,z,w,d] of rectangles){
  const q=positions.length/3
  for(const [a,b] of [[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z-d/2],[x+w/2,z+d/2]]){
   positions.push(a,y,b);uv.push(a/TILE,-b/TILE);normals.push(0,1,0)
  }
  indices.push(q,q+1,q+2,q+2,q+1,q+3)
 }
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeBoundingSphere()
 const mesh=new THREE.Mesh(g,material);mesh.name='Continuous runway centerline, edge and threshold markings'
 let released=false
 return {mesh,release(){if(released)return;released=true;g.dispose();material.dispose();map.dispose();roughnessMap.dispose()}}
}
