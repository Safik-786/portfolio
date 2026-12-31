import * as THREE from 'three'

// A compact, deterministic rural land-cover atlas; the fields are visual
// only. No new colliders, dynamic instances, or per-frame texture updates.
export const AERIAL_GROUND_PERIOD=2048
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const hash=(a,b)=>{let n=Math.imul(a,374761393)^Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
const trackColor=[155,139,103],hedgeColor=[75,99,54],leveeColor=[109,115,67]
const palette=[[112,130,69],[126,146,83],[91,115,60],[143,148,87],[151,135,85],[121,142,91],[104,132,75],[170,151,103],[116,119,71]]
const wrap=(x,n)=>((x%n)+n)%n
const tau=Math.PI*2
const configure=(t,name)=>{t.name=name;t.userData.airportAerialShared=true;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t}
const tex=(pixels,size,name)=>configure(new THREE.DataTexture(pixels,size,size),name)
let cache=null, refs=0
function build(){
 const size=1024,pixels=new Uint8Array(size*size*4)
 const shifts=Array.from({length:16},(_,i)=>hash(i,71)*64)
 const bendX=Array.from({length:size},(_,j)=>13*Math.sin(tau*j/256)+9*Math.sin(tau*j/128))
 const bendZ=Array.from({length:size},(_,i)=>15*Math.sin(tau*i/512))
 const grainX=Array.from({length:size},(_,i)=>tau*i/128),grainZ=Array.from({length:size},(_,j)=>tau*j/256)
 const parcels=Array.from({length:16},(_,i)=>Array.from({length:32},(_,j)=>({split:38+hash(i,j+89)*51,colors:[palette[Math.floor(hash(i*2,j)*palette.length)],palette[Math.floor(hash(i*2+1,j)*palette.length)]]})))
 // Broad, irregular rice/crop parcels: periodic curves, staggered blocks,
 // occasional earthen access tracks and narrow vegetated levees.
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i*2,z=j*2, u=x+bendX[j],v=z+bendZ[i]
  const cx=Math.floor(u/128),cw=cx&15,shift=shifts[cw]
  const vv=v+shift,cz=Math.floor(vv/64),rw=cz&31
  const localX=wrap(u,128),localZ=wrap(vv,64),parcel=parcels[cw][rw],split=parcel.split
  const part=localX>split?1:0, base=parcel.colors[part]
  const thin=Math.min(localX,128-localX,localZ,64-localZ,Math.abs(localX-split))
  const track=(cw%5===0&&localX<5)||(rw%7===0&&localZ<4)
  const row=Math.sin(tau*(part?x:z)/8)*1.9
  const grain=(hash(i,j)-.5)*10+3*Math.sin(grainX[i]+grainZ[j])
  const edge=thin<2.9, vegetation=edge&&hash(i+411,j+29)>.77
  const color=track?trackColor:vegetation?hedgeColor:edge?leveeColor:base
  const noise=grain+(edge?0:row),k=(j*size+i)*4
  pixels[k]=clamp(color[0]+noise,0,255);pixels[k+1]=clamp(color[1]+noise,0,255);pixels[k+2]=clamp(color[2]+noise,0,255);pixels[k+3]=255
 }
 // Close-trimmed airport turf only, so no crop rows cross the runways.
 const n=256,turf=new Uint8Array(n*n*4)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  // Softly mottled grass with broad dry patches and faint mowing bands,
  // periodic at the atlas borders but without harsh repeating tile seams.
  const mac=Math.sin(tau*i/n+1.6*Math.sin(tau*j/n))*Math.sin(tau*j/n)+.5*Math.sin(tau*(i+j)/n)
  const dry=Math.max(0,mac-.14)*7,mow=2.1*Math.cos(tau*j/32+.6*Math.sin(tau*i/n)),d=mac*5+mow+(hash(i,j)-.5)*8,k=(j*n+i)*4
  turf[k]=112+d+dry*.6;turf[k+1]=130+d-dry*.7;turf[k+2]=79+d+dry*.45;turf[k+3]=255
 }
 return {farmland:tex(pixels,size,'Rural Odisha agricultural parcels'),turf:tex(turf,n,'Short airfield turf')}
}
function bakedTexture(file,name,color){
 // Upload a tiny valid grass placeholder immediately; load the small baked
 // WebP asynchronously and never synthesize megabytes on the mobile main thread.
 const c=document.createElement('canvas');c.width=c.height=2
 const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,2,2)
 const texture=configure(new THREE.CanvasTexture(c),name)
 texture.flipY=false
 let alive=true;texture.addEventListener('dispose',()=>{alive=false})
 const base=import.meta.env?.BASE_URL||'/'
 new THREE.ImageLoader().load(base+'assets/airport-aerial/'+file+'.webp',image=>{if(alive){texture.image=image;texture.needsUpdate=true}},undefined,()=>{})
 return texture
}
export function acquireAirportAerialGround(){
 // Shared lease: no duplicate GPU upload if airport is recreated.
 cache??=(typeof window!=='undefined'&&typeof document!=='undefined'?{farmland:bakedTexture('farmland','Rural Odisha agricultural parcels','#778451'),turf:bakedTexture('turf','Short airfield turf','#70824f')}:build());refs++;let released=false
 return {...cache,release(){if(released)return;released=true;if(--refs===0){cache.farmland.dispose();cache.turf.dispose();cache=null}}}
}
export function airportGroundUV(x,z){return [x/AERIAL_GROUND_PERIOD,z/AERIAL_GROUND_PERIOD]}
