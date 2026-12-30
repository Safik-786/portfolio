import * as THREE from 'three'

// Original procedural sandstone & shallow leaf/bead relief. No photograph,
// scanned sculpture or copy of a sacred interior. Power-of-two shared maps.
const SIZE=128
const noise=(x,y)=>{let v=Math.imul(x+1657,1597334677)^Math.imul(y+991,3812015801);v=Math.imul(v^(v>>>16),2246822519);return ((v^(v>>>13))>>>0)/4294967295}
const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function templeStoneMaps(kind='ashlar'){
 const rgb=new Uint8Array(SIZE*SIZE*4),height=new Uint8Array(rgb.length),normal=new Uint8Array(rgb.length),orm=new Uint8Array(rgb.length)
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const u=x/SIZE,v=y/SIZE,row=Math.floor(v*4),bx=(u*3+(row%2)*.5)%1,by=(v*4)%1
  const grain=(noise(x,y)-.5)*.10+(noise(x>>2,y>>2)-.5)*.07+(Math.sin(x*.17+y*.08)*Math.sin(y*.20-x*.04))*(kind==='dressed'?.009:.035)
  let shape=1,variation=0
  if(kind==='ashlar'||kind==='paver'){
   const seam=Math.min(bx,1-bx,by,1-by)+(noise(x>>2,y>>2)-.5)*.008;shape=smooth(.008,.046,seam);variation=(noise(Math.floor(u*3+(row%2)*.5),row)-.5)*.10
  }else if(kind==='relief'){
   // symmetrical foliated lozenge, beaded borders, scrolling stems
   const a=(u*4)%1,du=Math.abs(a-.5),dv=Math.abs(v-.50),leaf=1-smooth(.14,.21,du+dv*.68),vein=1-smooth(.011,.033,Math.abs(du-.18*Math.sin(dv*6.5))),bead=1-smooth(.07,.12,Math.hypot((u*12)%1-.5,(dv-.37)*5))
   shape=.24+.43*leaf+.12*leaf*vein+.38*bead+.22*smooth(.43,.49,dv)
  }
  const p=(y*SIZE+x)*4,value=THREE.MathUtils.clamp((kind==='relief'?.62:.70)+(kind==='relief'?.36:.25)*shape+variation+grain,0,1),base=kind==='paver'?[213,202,184]:[231,225,216]
  for(let ch=0;ch<3;ch++){rgb[p+ch]=Math.round(base[ch]*value);height[p+ch]=Math.round(THREE.MathUtils.clamp(.23+.66*shape+grain*.48,0,1)*255)}rgb[p+3]=height[p+3]=255
 }
 // Derive a seamless tangent-space normal and packed roughness/AO from
 // the same original stone height field. The albedo/relief pattern is not
 // replaced or misaligned. Keep the existing height map for compatibility.
 const pixel=(x,y)=>height[4*(((y+SIZE)%SIZE)*SIZE+(x+SIZE)%SIZE)]/255
 // Light periodic low-pass filtering keeps fine grain in the albedo rather
 // than making every pixel a specular microfacet. Preserve carved seams.
 const filtered=(x,y)=>(pixel(x,y)*4+2*(pixel(x-1,y)+pixel(x+1,y)+pixel(x,y-1)+pixel(x,y+1)) +pixel(x-1,y-1)+pixel(x-1,y+1)+pixel(x+1,y-1)+pixel(x+1,y+1))/16
 const strength=kind==='relief'?1.25:kind==='paver'?.65:kind==='dressed'?.5:.85
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const i=4*(y*SIZE+x),h=pixel(x,y),dx=(filtered(x+1,y)-filtered(x-1,y))*strength,dy=(filtered(x,y+1)-filtered(x,y-1))*strength,len=Math.hypot(dx,dy,1)
  normal[i]=Math.round(127.5*(1-dx/len));normal[i+1]=Math.round(127.5*(1-dy/len));normal[i+2]=Math.round(127.5*(1+1/len));normal[i+3]=255
  const low=kind==='dressed'?.79:.84,rough=THREE.MathUtils.clamp(low+.075*(1-h)+.045*(noise(x>>2,y>>2)-.5),.76,.97)
  orm[i]=Math.round(255*(.93-.12*(1-h)));orm[i+1]=Math.round(255*rough);orm[i+2]=0;orm[i+3]=255
 }
 function map(data,color){const t=new THREE.DataTexture(data,SIZE,SIZE);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t}
 return {map:map(rgb,true),bump:map(height,false),normal:map(normal,false),orm:map(orm,false)}
}

// Five ratha projections on each face, a continuous curving deul surface.
// Strip seams remain sharp along the carved vertical ribs but never split
// into stacked disjoint cuboids. Ring order is clockwise seen from above.
const face=[[-1,0],[-.82,0],[-.82,.055],[-.59,.055],[-.59,0],[-.37,0],[-.37,.095],[-.23,.095],[-.23,.03],[.23,.03],[.23,.095],[.37,.095],[.37,0],[.59,0],[.59,.055],[.82,.055],[.82,0],[1,0]]
function outline(w,d,rib=1){const a=w/2,b=d/2,p=[];for(let s=0;s<4;s++)for(const [t,r] of face.slice(0,-1)){const q=r*rib; p.push(s===0?[t*a,b+q*d]:s===1?[a+q*w,-t*b]:s===2?[-t*a,-b-q*d]:[-a-q*w,t*b])}return p}
export function rekhaStoneGeometry(w,d,height,{rings=28,rib=1}={}){
 const rows=[];for(let i=0;i<=rings;i++){const t=i/rings;rows.push(outline(w*(1-.72*t**4.2),d*(1-.76*t**4),rib*(1-.29*t)))}
 const positions=[],uv=[],indices=[],n=rows[0].length
 // Each vertical strip shares vertices over height so the silhouette is smooth.
 for(let j=0;j<n;j++){
  const next=(j+1)%n,start=positions.length/3
  for(let i=0;i<=rings;i++){const [x,z]=rows[i][j],[xx,zz]=rows[i][next],y=i/rings*height;positions.push(x,y,z,xx,y,zz);uv.push(0,y/1.7,Math.hypot(xx-x,zz-z)/1.5,y/1.7)}
  for(let i=0;i<rings;i++){const a=start+i*2,b=a+2;indices.push(a,a+1,b,b,a+1,b+1)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.name='Kalinga five-ratha continuous carved tower';return g
}
// Square/octagonal bevelled pillar with dressed base, shaft collar and
// stepped flared capital in one mesh. Sized to the existing collider.
export function stoneColumnGeometry(){
 const profile=[[.45,0],[.45,.035],[.37,.075],[.37,.12],[.30,.18],[.30,.44],[.34,.47],[.29,.54],[.28,.76],[.36,.85],[.36,.90],[.45,.96],[.45,1]]
 const pos=[],uv=[],idx=[];const ring=r=>[[-r,-r*.79],[-r*.79,-r],[r*.79,-r],[r,-r*.79],[r,r*.79],[r*.79,r],[-r*.79,r],[-r,r*.79]]
 for(let j=0;j<8;j++){
  const start=pos.length/3;for(const [r,y] of profile){const a=ring(r),[x,z]=a[j],[xx,zz]=a[(j+1)%8];pos.push(x,y,z,xx,y,zz);uv.push(0,y,1,y)}
  for(let i=0;i<profile.length-1;i++){const a=start+i*2,b=a+2;idx.push(a,b,a+1,a+1,b,b+1)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.name='Beveled sandstone column with integral base and capital';return g
}

// Standard box UVs stretch across the full instance. Derive the metric
// mapping from the existing instance transform rather than duplicating
// geometries/draws per wall. Curved profiles carry their own metric UVs.
export function metricStoneUV(material,{u=2.1,v=1.7}={}){
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_INSTANCING
 vec3 stoneScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vec3 absNormal=abs(normal);
 vec2 stoneMetric=absNormal.x>.8 ? vec2(stoneScale.z,stoneScale.y) : (absNormal.y>.8 ? vec2(stoneScale.x,stoneScale.z) : vec2(stoneScale.x,stoneScale.y));
 // Keep a small nonzero scale on moulding faces and use a phase offset to
 // avoid a mortar seam exactly on every bevel edge.
 vec2 tileScale=max(vec2(.08),stoneMetric/vec2(${u.toFixed(4)},${v.toFixed(4)}));
 #ifdef USE_MAP
 vMapUv=vMapUv*tileScale+vec2(.17,.11);
 #endif
 #ifdef USE_BUMPMAP
 vBumpMapUv=vBumpMapUv*tileScale+vec2(.17,.11);
 #endif
 #ifdef USE_NORMALMAP
 vNormalMapUv=vNormalMapUv*tileScale+vec2(.17,.11);
 #endif
 #ifdef USE_ROUGHNESSMAP
 vRoughnessMapUv=vRoughnessMapUv*tileScale+vec2(.17,.11);
 #endif
 #ifdef USE_AOMAP
 vAoMapUv=vAoMapUv*tileScale+vec2(.17,.11);
 #endif
#endif`)
 }
 material.customProgramCacheKey=()=>`templeMetricUV:${u}:${v}`
 material.needsUpdate=true;return material
}
