import * as THREE from 'three'

// Quiet, local tank-water surface. Periodic original wave field; no copied
// image, depth simulation, global lighting or per-frame geometry update.
export function createBinduWaterFinish(){
 const size=128,normal=new Uint8Array(size*size*4),tonal=new Uint8Array(normal.length),roughness=new Uint8Array(normal.length),tau=Math.PI*2
 const waves=[[2,1,.065,.2],[3,-2,.045,1.3],[1,4,.060,2.4],[5,3,.040,4.1],[-4,1,.047,5.3],[6,-4,.034,2.1],[2,5,.042,3.7],[7,2,.024,1.1]]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;let dx=0,dy=0,variation=0
  for(const [kx,ky,strength,phase] of waves){const a=tau*(kx*u+ky*v)+phase,d=strength*Math.cos(a)/Math.hypot(kx,ky);dx+=d*kx;dy+=d*ky;variation+=Math.sin(a)}
  const a=tau*(u-v),b=tau*(2*u+v)
  const length=Math.hypot(dx,dy,1),i=4*(y*size+x)
  normal[i]=Math.round(127.5*(1-dx/length));normal[i+1]=Math.round(127.5*(1-dy/length));normal[i+2]=Math.round(127.5*(1+1/length));normal[i+3]=255
  const subtle=Math.round(244+1.0*variation),shine=Math.round(239+3*Math.sin(a+b)+2.0*variation)
  tonal[i]=tonal[i+1]=tonal[i+2]=subtle;tonal[i+3]=255
  roughness[i]=roughness[i+1]=roughness[i+2]=shine;roughness[i+3]=255
 }
 const texture=(data,srgb=false)=>{const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t}
 const map=texture(tonal,true),normalMap=texture(normal),roughnessMap=texture(roughness)
 return {map,normalMap,roughnessMap,release(){map.dispose();normalMap.dispose();roughnessMap.dispose()}}
}
