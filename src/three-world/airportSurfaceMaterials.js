import * as THREE from 'three'

// Original, seamless procedural surfaces, isolated to paved airport meshes.
// No global lighting/shader changes, external textures or runtime updates.
const N=128
const profiles={
 asphalt:{rgb:[67,69,70],grain:13,variation:7,rough:[.78,.91],bump:1.2,tile:4},
 shoulder:{rgb:[91,93,91],grain:12,variation:7,rough:[.83,.95],bump:1,tile:4},
 concrete:{rgb:[151,149,143],grain:6,variation:10,rough:[.82,.94],bump:.7,tile:5},
 walkway:{rgb:[186,182,171],grain:5,variation:8,rough:[.80,.94],bump:.55,tile:3},
 floor:{rgb:[217,211,197],grain:2,variation:7,rough:[.51,.69],bump:.25,tile:3}
}
const clamp=(a,lo=0,hi=255)=>Math.max(lo,Math.min(hi,a))
function hash(x,y){let n=Math.imul(x+173,0x45d9f3b)^Math.imul(y+319,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967295}
const smooth=t=>t*t*(3-2*t)
function noise(x,y,grid){const a=x*grid/N,b=y*grid/N,i=Math.floor(a),j=Math.floor(b),u=smooth(a-i),v=smooth(b-j),wrap=n=>((n%grid)+grid)%grid;const h=(k,l)=>hash(wrap(k),wrap(l));return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
function texture(data,srgb=false){const t=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t}
const rawProfiles=new Map()
function pixels(profile){
 if(rawProfiles.has(profile))return rawProfiles.get(profile)
 const albedo=new Uint8Array(N*N*4),normal=new Uint8Array(albedo.length),orm=new Uint8Array(albedo.length)
 const wrap=n=>(n+N)%N
 const height=(x,y)=>{x=wrap(x);y=wrap(y);return (hash(x,y)-.5)*.4+(noise(x,y,32)-.5)*.7+(noise(x,y,8)-.5)*.25}
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=4*(y*N+x),n=hash(x,y)-.5,v=(noise(x,y,4)-.5)*profile.variation+(noise(x,y,16)-.5)*profile.variation*.65+n*profile.grain
  for(let k=0;k<3;k++)albedo[i+k]=clamp(profile.rgb[k]+v);albedo[i+3]=255
  const dx=(height(x+1,y)-height(x-1,y))*profile.bump,dy=(height(x,y+1)-height(x,y-1))*profile.bump,len=Math.hypot(dx,dy,1)
  normal[i]=Math.round(127.5*(1-dx/len));normal[i+1]=Math.round(127.5*(1-dy/len));normal[i+2]=Math.round(127.5*(1+1/len));normal[i+3]=255
  orm[i]=Math.round(249-10*Math.max(0,-height(x,y)));orm[i+1]=Math.round(255*(profile.rough[0]+(profile.rough[1]-profile.rough[0])*noise(x,y,16)));orm[i+2]=0;orm[i+3]=255
 }
 const result={albedo,normal,orm};rawProfiles.set(profile,result);return result
}
function make(profile){
 // Reuse immutable CPU pixel data between independently owned texture leases.
 // Re-entering an airport no longer runs all of the procedural noise loops.
 const {albedo,normal,orm}=pixels(profile)
 const map=texture(albedo,true),normalMap=texture(normal),packed=texture(orm)
 const material=new THREE.MeshStandardMaterial({color:0xffffff,map,normalMap,normalScale:new THREE.Vector2(.55,.55),roughness:1,roughnessMap:packed,aoMap:packed,aoMapIntensity:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 material.userData.airportTileMeters=profile.tile
 return {material,textures:[map,normalMap,packed]}
}
export function makeAirportSurfaceMaterials(){
 const entries=Object.fromEntries(Object.entries(profiles).map(([k,p])=>[k,make(p)])),materials=Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,v.material]))
 let released=false
 return {...materials,release(){if(released)return;released=true;for(const e of Object.values(entries)){for(const t of e.textures)t.dispose();e.material.dispose()}}}
}
// Bake physically scaled UVs into slab vertices. XZ UVs align adjacent
// paving without stretching over kilometres. Vertical edges use XY/ZY.
export function airportPavedUV(geometry,material,{x=0,y=0,z=0,w=1,h=1,d=1}={}){
 const uv=geometry.getAttribute('uv')??new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*2),2)
 const p=geometry.attributes.position,n=geometry.attributes.normal,t=material.userData.airportTileMeters
 if(!t)return geometry
 for(let i=0;i<p.count;i++){
  const a=x+p.getX(i)*w,b=y+p.getY(i)*h,c=z+p.getZ(i)*d
  if(Math.abs(n.getY(i))>.3)uv.setXY(i,a/t,-c/t)
  else if(Math.abs(n.getX(i))>.5)uv.setXY(i,c/t,b/t)
  else uv.setXY(i,a/t,b/t)
 }
 geometry.setAttribute('uv',uv);uv.needsUpdate=true
 return geometry
}
