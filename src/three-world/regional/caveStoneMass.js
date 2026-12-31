import * as THREE from 'three'

// Closed, original irregular sandstone cap/rock back, in the cave's local
// frame. Its underside stays above the public opening until behind the
// existing back wall, then drops into terrain on the inaccessible side.
export function caveStoneMassProfile(L) {
 const rani=L.id==='rani',hh=L.id==='hathi'?3.15:2.8
 return rani?{roofTop:7.38,roofBottom:6.70,wallFront:-6.64,rearWallBack:-7.36,
  z:[-4.25,-5.12,-6.02,-6.75,-7.48,-8.18],height:[.68,1.45,1.85,1.52,1.13,.54],base:-2.7}
 :{roofTop:hh+.80,roofBottom:hh,wallFront:-4.25,rearWallBack:-4.95,
  z:[-.94,-1.88,-2.87,-4.55,-5.08,-5.72],height:[.46,1.06,1.53,1.29,.92,.44],base:-2.3}
}
export function buildCaveStoneMass(L){
 const s=caveStoneMassProfile(L),columns=Math.max(14,Math.ceil(L.w/.85)),rows=s.z.length,n=columns+1,count=n*rows
 const pos=[],uv=[],idx=[],half=L.w/2+.28,phase=L.id==='rani'?.8:L.id==='hathi'?2.1:L.id==='ganesh'?3.3:4.4
 const sample=(i,j)=>{
  const u=i/columns,t=2*u-1,v=j/(rows-1),edge=Math.abs(t),x=half*t*(.96+.035*Math.sin(Math.PI*v))+
   Math.sin(i*1.71+j*.9+phase)*.045*(1-edge)
  const z=s.z[j]+Math.sin(i*.78+phase+j*.41)*(.12+.06*Math.sin(j))*(.4+.6*edge)
  const weather=Math.sin(x*.47+phase+j*.45)*.20+Math.sin(x*1.27-j*.82+phase)*.12+
   Math.cos(x*2.2+j*1.4)*.065
  const y=s.roofTop+s.height[j]*(.93-.13*edge)+weather
  const bottom=j===rows-1?s.base:s.roofTop-.10
  return {x,z,y,bottom}
 }
 for(let layer=0;layer<2;layer++)for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const p=sample(i,j),y=layer?p.bottom:p.y;pos.push(p.x,y,p.z);uv.push(p.x/3,(p.z+y*.55)/3)
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<columns;i++){
  const a=j*n+i,b=a+1,c=a+n,d=c+1
  // z decreases across rows; the upper face points up.
  if((i+j)%2===0){idx.push(a,b,c,b,d,c,count+a,count+c,count+b,count+b,count+c,count+d)}
  else{idx.push(a,b,d,a,d,c,count+a,count+d,count+b,count+a,count+c,count+d)}
 }
 const boundary=[]
 for(let i=0;i<n;i++)boundary.push(i)
 for(let j=1;j<rows;j++)boundary.push(j*n+columns)
 for(let i=columns-1;i>=0;i--)boundary.push((rows-1)*n+i)
 for(let j=rows-2;j>0;j--)boundary.push(j*n)
 for(let i=0;i<boundary.length;i++){
  const a=boundary[i],b=boundary[(i+1)%boundary.length]
  idx.push(count+a,count+b,b,count+a,b,a)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return g
}
