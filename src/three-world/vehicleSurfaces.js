import * as THREE from 'three'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const sgn=x=>x<0?-1:1
// Shape-preserving Hermite interpolation: continuous tangent through each
// section, without the bulges/flat spots introduced by independent ease curves.
export function profileAt(sections,z){
 const n=sections.length,i=clamp(sections.findIndex(r=>r[0]>=z)-1,0,n-2)
 const k=z>=sections[n-1][0]?n-2:i
 const a=sections[k],b=sections[k+1],h=b[0]-a[0],t=clamp((z-a[0])/h,0,1)
 return a.slice(1).map((v,c)=>{
  const j=c+1,d=(b[j]-a[j])/h
  const slope=(p,q,r)=>{const x=(q[j]-p[j])/(q[0]-p[0]),y=(r[j]-q[j])/(r[0]-q[0]);return x*y<=0?0:2*x*y/(x+y)}
  const m0=k>0?slope(sections[k-1],a,b):d
  const m1=k+2<n?slope(a,b,sections[k+2]):d
  return (2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*b[j]+(t*t*t-t*t)*h*m1
 })
}

const samples=(sections,step)=>{
 const out=[sections[0][0]]
 for(let k=1;k<sections.length;k++){
  const a=sections[k-1][0],b=sections[k][0],n=Math.max(1,Math.ceil((b-a)/step))
  for(let i=1;i<=n;i++)out.push(THREE.MathUtils.lerp(a,b,i/n))
 }
 return out
}
const smooth=(z,a,b)=>THREE.MathUtils.smoothstep(z,a,b)
function surfaceGeometry(points,indices,groups=[]){
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices)
 for(const {start,count,material} of groups)g.addGroup(start,count,material)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 return g
}
export function sweepTrim(parent,points,material,radius=.012,name='Flush coachwork trim'){
 if(points.length<2)return null
 const curve=new THREE.CatmullRomCurve3(points.map(p=>Array.isArray(p)?new THREE.Vector3(...p):p),false,'centripetal')
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(8,points.length*2),radius,6,false),material)
 mesh.name=name;parent.add(mesh);return mesh
}
export function rodBetween(parent,material,a,b,radius=.025,name='Structural mount'){
 const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from)
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),10),material)
 mesh.name=name;mesh.position.copy(from).add(to).multiplyScalar(.5)
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());parent.add(mesh);return mesh
}

// Every body uses a single continuous surface. The cabin recess and wheel arches
// are shaped directly into it; nosed/fender stations stay joined without separate
// intersecting boxes. Profile coordinates are local, so the car rig and wheel
// animation retain exactly the same attachment model.
export function buildCarShell(parent,material,sections,{wheelRadius,cabinRear,cabinFront,sideInset=.72,archLip=.025,name='Sculpted monocoque'}){
 const zs=samples(sections,.066),positions=[],indices=[],n=24
 const section=z=>{
  let [w,bot,top]=profileAt(sections,z)
  const d=Math.min(Math.abs(z-1.42),Math.abs(z+1.42)),archR=wheelRadius+.085
  const opening=d<archR?wheelRadius+Math.sqrt(Math.max(0,archR*archR-d*d)):bot
  // Soften the terminus of the arch rather than leaving a sharp square notch.
  const arch=Math.max(bot,opening),flank=arch
  const axleTop=profileAt(sections,z<0?-1.42:1.42)[2]
  const fenderLift=Math.max(0,wheelRadius*2+.11-axleTop)*Math.exp(-((d/.63)**2))
  const sideTop=Math.max(top+fenderLift,arch+.075)
  w+=Math.exp(-((d/.51)**2))*archLip
  const cut=smooth(z,cabinRear,cabinRear+.18)*(1-smooth(z,cabinFront-.22,cabinFront))
  const shoulder=sideTop-.022,floor=bot+.05
  return {w,bot,top,sideTop,flank,shoulder,cut,floor}
 }
 const outline=z=>{
  const {w,bot,top,sideTop,flank,shoulder,cut,floor}=section(z)
  const inner=THREE.MathUtils.lerp(top+.012,floor,cut)
  const lip=THREE.MathUtils.lerp(top+.012,top-.045,cut)
  const recess=THREE.MathUtils.lerp(top+.012,floor+.055,cut)
  const side=[
   [-.72,bot],[-.86,flank],[-.97,flank+.012],[-1,flank+.018],
   [-.995,THREE.MathUtils.lerp(flank,shoulder,.44)],
   [-.96,THREE.MathUtils.lerp(flank,shoulder,.8)],
   [-.90,shoulder],[-.81,sideTop],[-sideInset,lip],
   [-(sideInset-.015),THREE.MathUtils.lerp(top+.008,recess,cut)],
   [-(sideInset-.10),inner],[-.35,inner],
  ]
  return [...side,...side.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x*w,y,z])
 }
 for(const z of zs)for(const p of outline(z))positions.push(...p)
 for(let i=0;i<zs.length-1;i++)for(let j=0;j<n;j++){
  const a=i*n+j,b=i*n+(j+1)%n;indices.push(a,a+n,b,b,a+n,b+n)
 }
 // Both fasciae close on the very same front/rear section, not floating trim.
 for(let j=1;j<n-1;j++){indices.push(0,j,j+1);const k=(zs.length-1)*n;indices.push(k,k+j+1,k+j)}
 const geometry=surfaceGeometry(positions,indices)
 const mesh=new THREE.Mesh(geometry,material);mesh.name=name;parent.add(mesh)
 return {mesh,section,topAt(z,x){
  const p=outline(z);let best=-Infinity
  for(let k=0;k<p.length-1;k++){
   const a=p[k],b=p[k+1]
   if(x<Math.min(a[0],b[0])-1e-5||x>Math.max(a[0],b[0])+1e-5)continue
   const d=b[0]-a[0]
   best=Math.max(best,Math.abs(d)<1e-6?Math.max(a[1],b[1]):THREE.MathUtils.lerp(a[1],b[1],clamp((x-a[0])/d,0,1)))
  }
  return Number.isFinite(best)?best:section(z).top
 },sidePoint(z,yFraction=.7,side=1){
  const d=section(z)
  // A door seam/handle on the upper flank, just outside the painted surface.
  const y=THREE.MathUtils.lerp(d.flank+.018,d.shoulder,clamp(yFraction,0,1))
  const x=d.w*THREE.MathUtils.lerp(1,.902,clamp(yFraction,0,1))+.009
  return [side*x,y,z]
 },sillPoint(z,side=1){const d=section(z);return [side*d.w*sideInset,d.top+.023,z]}}
}

// Continuous upper cabin surface, laid over the sill station-by-station.
// Material assignment produces opaque roof and pillars in the SAME surface
// that carries the windshield and side windows. All surrounding trim samples
// the actual curved skin rather than using disconnected rectangular blocks.
export function buildCarCanopy(parent,{paint,glass,trim,sections,roofRange,pillars=[],exponent=2.8,convertible=false,name='Integrated glazed cabin'}){
 const zList=samples(sections,.055),angles=48
 const point=(z,a,offset=0)=>{
  const [w,base,roof]=profileAt(sections,z),c=Math.cos(a),s=Math.max(0,Math.sin(a))
  const p=2/exponent
  return [sgn(c)*Math.pow(Math.abs(c),p)*(w+offset),base+(roof-base+offset)*Math.pow(s,p),z]
 }
 const pos=[],buckets=[[],[]]
 for(const z of zList)for(let i=0;i<=angles;i++)pos.push(...point(z,Math.PI*i/angles))
 // Closed cabin: roof cap, glass bands and dark pillars share vertices.
 // The convertible only uses a continuous curved glass windshield, trimmed
 // with an A-pillar arch whose base is carried by the beltline at both ends.
 const roofHalfAngle=Math.PI*.20
 for(let k=0;k<zList.length-1;k++)for(let i=0;i<angles;i++){
  const z=(zList[k]+zList[k+1])/2,a=Math.PI*(i+.5)/angles
  const isRoof=!convertible&&z>roofRange[0]&&z<roofRange[1]&&a>Math.PI/2-roofHalfAngle&&a<Math.PI/2+roofHalfAngle
  const isPillar=!convertible&&pillars.some(p=>Math.abs(z-p.z)<p.width/2)&&Math.abs(a-Math.PI/2)>roofHalfAngle
  const material=isRoof||isPillar?0:1
  const a0=k*(angles+1)+i,a1=a0+1,b0=a0+angles+1,b1=b0+1
  buckets[material].push(a0,a1,b0,a1,b1,b0)
 }
 const groups=[{start:0,count:buckets[0].length,material:0},{start:buckets[0].length,count:buckets[1].length,material:1}].filter(g=>g.count)
 const mesh=new THREE.Mesh(surfaceGeometry(pos,buckets.flat(),groups),[paint,glass]);mesh.name=name;parent.add(mesh)
 // Roof/sill contact plus smoothly curving side window surround, A/C arches.
 const front=sections.at(-1)[0],rear=sections[0][0]
 for(const side of [0,1]){
  const a=side?Math.PI:0
  sweepTrim(parent,zList.filter((_,i)=>i%2===0||i===zList.length-1).map(z=>point(z,a,.006)),trim,.018,'Continuous cabin beltline')
 }
 // Edge arches are on the real window skin. For a convertible windshield,
 // only the rear/top arch and sides are required; the base joins the dash.
 for(const z of convertible?[rear]:[rear,front]){
  const points=Array.from({length:21},(_,i)=>point(z,Math.PI*i/20,.013))
  sweepTrim(parent,points,trim,convertible?.032:.022,'Continuous windshield / rear-glass surround')
 }
 if(!convertible){
  for(const z of roofRange){
   const points=Array.from({length:19},(_,i)=>point(z,Math.PI*i/18,.009))
   sweepTrim(parent,points,paint,.022,'Roof to glazing structural hoop')
  }
  for(const p of pillars)for(const side of [0,1]){
   const a0=side?Math.PI:0,a1=side?Math.PI/2+roofHalfAngle:Math.PI/2-roofHalfAngle
   sweepTrim(parent,Array.from({length:10},(_,i)=>point(p.z,THREE.MathUtils.lerp(a0,a1,i/9),.014)),trim,.014,'Side glazing frame')
  }
  for(const a of [Math.PI/2-roofHalfAngle,Math.PI/2+roofHalfAngle]){
   const z0=roofRange[0],z1=roofRange[1]
   sweepTrim(parent,Array.from({length:24},(_,i)=>point(THREE.MathUtils.lerp(z0,z1,i/23),a,.009)),trim,.014,'Longitudinal roof gutter trim')
  }
 }
 return {mesh,point,sections}
}

// A civilian helicopter fuselage is one continuous loft from tail to nose.
// Painted structure and panoramic glazing share surface vertices; the center
// roof, window pillars and lower shell are material bands, not overlapping hulls.
export function buildHelicopterShell(parent,{paint,glass,black,sections,trim=black}){
 const zs=samples(sections,.08),angles=80,points=[],buckets=[[],[],[]]
 const point=(z,a,offset=0)=>{
  const [w,cy,r]=profileAt(sections,z),c=Math.cos(a),s=Math.sin(a)
  const exponent=1+(z>-2&&z<2.1?.20:.04)
  const p=1/exponent
  return [sgn(c)*Math.pow(Math.abs(c),p)*(w+offset),cy+sgn(s)*Math.pow(Math.abs(s),p)*(r+offset),z]
 }
 for(const z of zs)for(let i=0;i<angles;i++)points.push(...point(z,2*Math.PI*i/angles))
 for(let k=0;k<zs.length-1;k++)for(let i=0;i<angles;i++){
  const z=(zs[k]+zs[k+1])/2,a=2*Math.PI*(i+.5)/angles
  const sideWindow=a>.09&&a<Math.PI-.09&&z>-1.73&&z<2.56
  const roof=a>.94&&a<Math.PI-.94&&z<.68
  const pillar=[-1.62,-.76,.44].some(v=>Math.abs(z-v)<.047)&&!roof&&sideWindow
  const radome=z>2.55&&a<Math.PI
  const material=sideWindow&&!roof&&!pillar?1:radome||pillar?2:0
  const n=k*angles+i,m=k*angles+(i+1)%angles
  buckets[material].push(n,m,n+angles,m,m+angles,n+angles)
 }
 // Seal the tapering nose and tail with caps at their actual ring geometry.
 for(let i=1;i<angles-1;i++){
  buckets[0].push(0,i+1,i)
  const a=(zs.length-1)*angles
  buckets[0].push(a,a+i,a+i+1)
 }
 let offset=0;const groups=[]
 for(let i=0;i<buckets.length;i++){const count=buckets[i].length;if(count)groups.push({start:offset,count,material:i});offset+=count}
 const mesh=new THREE.Mesh(surfaceGeometry(points,buckets.flat(),groups),[paint,glass,black]);mesh.name='Continuous aerodynamic fuselage with integrated panoramic glazing';parent.add(mesh)
 const between=(a,z0,z1,n=32)=>Array.from({length:n},(_,i)=>point(THREE.MathUtils.lerp(z0,z1,i/(n-1)),a,.010))
 for(const a of [.09,Math.PI-.09])sweepTrim(parent,between(a,-1.73,2.56),trim,.018,'Integrated windshield and cabin sill')
 for(const a of [.94,Math.PI-.94])sweepTrim(parent,between(a,-1.63,.68),trim,.021,'Upper side-window frame')
 for(const z of [-1.65,-.76,.44,.68,2.56]){
  const complete=z===.68||z===2.56
  for(const side of [0,1]){
   const a0=side?Math.PI-.09:.09,a1=complete?Math.PI/2:side?Math.PI-.94:.94
   sweepTrim(parent,Array.from({length:14},(_,i)=>point(z,THREE.MathUtils.lerp(a0,a1,i/13),.012)),trim,.025,'Curved cabin structural frame')
  }
 }
 sweepTrim(parent,between(Math.PI/2,.68,2.56),trim,.022,'Central windscreen mullion')
 return {mesh,point}
}

// Low-profile headlamp lenses follow the painted hood/fender, including its
// raised wheel crown. A shaped dark bezel and a narrow luminous insert give
// the lamp a real seam rather than an embedded cube that vanishes in the body.
export function headlampPatch(parent,body,material,sections,side,offset=.016,name='Flush headlamp'){
 const pos=[],idx=[],n=16,m=8
 for(let i=0;i<=n;i++){
  const t=i/n,z=THREE.MathUtils.lerp(sections[0][0],sections.at(-1)[0],t),[center,width]=profileAt(sections,z)
  for(let k=0;k<=m;k++){
   const x=side*(center+width*(2*k/m-1)/2)
   pos.push(x,body.topAt(z,x)+offset,z)
  }
 }
 for(let i=0;i<n;i++)for(let k=0;k<m;k++){
  const a=i*(m+1)+k,b=a+m+1
  if(side===1)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b)
 }
 const mesh=new THREE.Mesh(surfaceGeometry(pos,idx),material);mesh.name=name;parent.add(mesh);return mesh
}
