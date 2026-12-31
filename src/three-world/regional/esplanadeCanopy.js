import * as THREE from 'three'

export const ESPLANADE_CANOPY_THICKNESS=.18
const N=80
const sample=(W,x)=>{
 const wave=Math.cos(x/W*Math.PI*3)
 return {x,y:5.75+.75*wave,extension:6+1.25*wave}
}
function segment(W,x){
 const dx=(W-2)/N,t=THREE.MathUtils.clamp((x+W/2-1)/dx,0,N),i=Math.min(N-1,Math.floor(t))
 return {a:sample(W,-W/2+1+i*dx),b:sample(W,-W/2+1+(i+1)*dx),t:t-i}
}
// Same sampled profile as the visible canopy, to keep post tops seated
// under the curved ribbon. Tiny overlap accommodates the post radius.
export function esplanadeCanopyPostTop(W,x,zOffset=4){
 const {a,b,t}=segment(W,x),height=THREE.MathUtils.lerp(a.y,b.y,t),extent=THREE.MathUtils.lerp(a.extension,b.extension,t)
 return height+.16*(zOffset+.3)/(extent+.3)-ESPLANADE_CANOPY_THICKNESS+.035
}
export function buildEsplanadeCanopy(W,hd){
 const pos=[],idx=[],rgb=[],top=new THREE.Color(0x30363a),under=new THREE.Color(0xb69a73)
 for(let i=0;i<=N;i++){
  const a=sample(W,-W/2+1+(W-2)*i/N)
  pos.push(a.x,a.y,hd-.3,a.x,a.y+.16,hd+a.extension,
   a.x,a.y-ESPLANADE_CANOPY_THICKNESS,hd-.3,a.x,a.y+.16-ESPLANADE_CANOPY_THICKNESS,hd+a.extension)
  rgb.push(top.r,top.g,top.b,top.r,top.g,top.b,under.r,under.g,under.b,under.r,under.g,under.b)
  if(i<N){const k=i*4,n=k+4
   idx.push(k,k+1,n,k+1,n+1,n,
    k+2,n+2,k+3,k+3,n+2,n+3,
    k,n,k+2,k+2,n,n+2,
    k+1,k+3,n+1,k+3,n+3,n+1)
  }
 }
 idx.push(0,2,1,1,2,3,N*4,N*4+1,N*4+2,N*4+1,N*4+3,N*4+2)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.setIndex(idx);g.computeVertexNormals();return g
}
