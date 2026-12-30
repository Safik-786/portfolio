import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {fleetClearance,FLEET_HUBS} from './fleetHubLayout.js'
import {createVegetation} from '../vegetation.js'
import {DHAULI_CENTER as C,DHAULI_LENGTH,DHAULI_PARK,DHAULI_PARKED,DHAULI_STALL,DHAULI_PARK_HEIGHT,DHAULI_RIVER,DHAULI_TREES,DHAULI_STUPA_HEIGHT,DHAULI_TERRACE_RADIUS,DHAULI_TERRACE_HEIGHT,DHAULI_RADIUS,DHAULI_LOWER_HEIGHT,DHAULI_STAIR_START,DHAULI_STAIR_END,DHAULI_FOOT_LENGTH,DHAULI_CLIMB_START,DHAULI_APPROACH_STEPS,DHAULI_FRONT_STEPS,dhauliAt,dhauliFootAt,dhauliFrontHeight,dhauliTerrainHeight,dhauliPlazaHeight} from './dhauliRoute.js'
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.88,...extra})
export function makeDhauliScene(parent){
 const root=new THREE.Group();root.name='Dhauli north hill approach and Shanti Stupa';parent.add(root)
 const grounds=new THREE.Group();grounds.name='Dhauli hilltop public grounds';root.add(grounds)
 const m={field:mat(0x91a16b),grass:mat(0x788b55),rock:mat(0x9e9584),road:mat(0x53595b),verge:mat(0xb5a68c),line:mat(0xeee8d6),white:mat(0xf2f0e8,{roughness:.65}),light:mat(0xe6e2d6),panel:mat(0xd9d4c5),ochre:mat(0xc6a37c),stone:mat(0x9d8c79),step:mat(0xb5aa96),dark:mat(0x655e4e),gold:mat(0xd1aa52,{metalness:.35,roughness:.43}),bronze:mat(0xb39a68),rail:mat(0xb6c1c2,{metalness:.5}),water:mat(0x46847f,{metalness:.1,roughness:.3}),leaf:mat(0x5e8051)}
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,64),smallCyl=new THREE.CylinderGeometry(1,1,1,16),ball=new THREE.SphereGeometry(1,18,12),torus=new THREE.TorusGeometry(1,.06,10,40),veg=typeof window!=='undefined'?createVegetation():{add(){},release(){}}
 let released=false;const textures=[]
 const mesh=(g,geo,material,x,y,z,w,h,d,name='')=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const box=(g,material,x,y,z,w,h,d,name)=>mesh(g,cube,material,x,y,z,w,h,d,name)
 const column=(g,material,x,y,z,r,h,name,small=false)=>mesh(g,small?smallCyl:cyl,material,x,y,z,r,h,r,name)
 const ellipsoid=(g,material,x,y,z,w,h,d,name)=>mesh(g,ball,material,x,y,z,w,h,d,name)
 const ground=(g,material,x,z,w,d,y,name)=>box(g,material,x,y-.08,z,w,.16,d,name)
 const coord=p=>[p.x-C.x,p.z-C.z]
 // Data-based terrain with road and pedestrian cuts. Fine near the summit;
 // lower-resolution broad field backdrop keeps the view bounded on mobile.
 ground(root,m.field,0,0,4300,4300,-2.6,'Daya valley rural field backdrop')
 const parking=FLEET_HUBS.find(h=>h.id==='dhauli'),gradedTerrain=(x,z)=>{const raw=dhauliTerrainHeight(x,z),gap=fleetClearance(x,z);if(gap<-15||raw<parking.surfaceY-.16)return raw;const t=THREE.MathUtils.smoothstep(gap,-15,-7);return THREE.MathUtils.lerp(raw,parking.surfaceY-.16,t)}
 const terrainPos=[],terrainColor=[],terrainIdx=[],size=1000,step=5,n=size/step,grass=new THREE.Color(0x7b905a),rock=new THREE.Color(0xb1a18c)
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
  const x=-size/2+i*step,z=-size/2+j*step,y=gradedTerrain(C.x+x,C.z+z)
  terrainPos.push(x,y,z);const h=gradedTerrain(C.x+x+2,C.z+z),v=gradedTerrain(C.x+x,C.z+z+2),s=Math.min(1,Math.hypot(h-y,v-y)*.35),c=grass.clone().lerp(rock,s*.72);c.multiplyScalar(.93+.07*Math.sin(x*.05+z*.07));terrainColor.push(c.r,c.g,c.b)
  if(i<n&&j<n){const k=j*(n+1)+i;terrainIdx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)}
 }
 const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(terrainPos,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(terrainColor,3));tg.setIndex(terrainIdx);tg.computeVertexNormals()
 const terrain=new THREE.Mesh(tg,mat(0xffffff,{vertexColors:true}));terrain.name='Copernicus DEM hill with authored visitor path grading';root.add(terrain)
 // Match the actual triangulated terrain, not a separate continuous
 // sample of the DEM. Masonry can then meet the visible ground exactly.
 function renderedHillY(x,z){
  const u=(x+size/2)/step,v=(z+size/2)/step
  if(u<0||v<0||u>n||v>n)return gradedTerrain(C.x+x,C.z+z)
  const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v)),a=u-i,b=v-j,k=j*(n+1)+i
  const h0=terrainPos[3*k+1],h1=terrainPos[3*(k+1)+1],h2=terrainPos[3*(k+n+1)+1],h3=terrainPos[3*(k+n+2)+1]
  return a+b<=1?h0+(h1-h0)*a+(h2-h0)*b:h3+(h2-h3)*(1-a)+(h1-h3)*(1-b)
 }
 const masonryPos=[],masonryIdx=[]
 function masonryQuad(a,b,c,d){
  const k=masonryPos.length/3;masonryPos.push(...a,...b,...c,...d);masonryIdx.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 const beneath=(x,z,y)=>[x,Math.min(y-.12,renderedHillY(x,z)-.12),z]
 function masonryEdge(a,b){
  masonryQuad(a,b,beneath(a[0],a[2],a[1]),beneath(b[0],b[2],b[1]))
 }

 // Actual road centerline with smooth supported road surface and field verge
 // outside hill terrain; broad neutral asphalt and narrow shoulder.
 const batches=new Map()
 function ribbon(l,r,y,material,from=0,to=DHAULI_LENGTH,step=4){
  const pos=[],idx=[],n=Math.ceil((to-from)/step)
  for(let i=0;i<=n;i++){const d=from+(to-from)*i/n;for(const off of [l,r]){const p=dhauliAt(d,off);pos.push(p.x-C.x,p.y+y,p.z-C.z)}if(i<n){let k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();let a=batches.get(material);if(!a)batches.set(material,a=[]);a.push(g)
 }
 // The terrain already supplies the hill ground. A wide horizontal
 // road-following field ribbon was self-intersecting across tighter bends
 // and hiding asphalt. Provide sloped support only outside that DEM area;
 // feather its last cross-sections below the real DEM at the transition.
 const fillPos=[],fillIdx=[],fillOffsets=[-33,-18,-5.1,0,5.1,18,33]
 const fillStep=6,fillCount=Math.ceil(DHAULI_LENGTH/fillStep)
 let prevFill=-1
 for(let i=0;i<=fillCount;i++){
  const d=DHAULI_LENGTH*i/fillCount,p=dhauliAt(d)
  if(Math.max(Math.abs(p.x-C.x),Math.abs(p.z-C.z))<size/2-36){prevFill=-1;continue}
  const first=fillPos.length/3
  for(const off of fillOffsets){
   const q=dhauliAt(d,off),localX=q.x-C.x,localZ=q.z-C.z,inside=Math.max(Math.abs(localX),Math.abs(localZ))<=size/2
   const t=THREE.MathUtils.smoothstep(Math.abs(off),5.1,33),slope=THREE.MathUtils.lerp(q.y-.06,-2.72,t)
   const y=inside?Math.min(slope,gradedTerrain(q.x,q.z)-.08):slope
   fillPos.push(localX,y,localZ)
  }
  if(prevFill>=0)for(let k=0;k<fillOffsets.length-1;k++){
   const a=prevFill+k,b=first+k;fillIdx.push(a,a+1,b,a+1,b+1,b)
  }
  prevFill=first
 }
 const fillGeometry=new THREE.BufferGeometry()
 fillGeometry.setAttribute('position',new THREE.Float32BufferAttribute(fillPos,3));fillGeometry.setIndex(fillIdx);fillGeometry.computeVertexNormals()
 batches.set(m.field,[fillGeometry])
 ribbon(-5.1,5.1,-.025,m.verge,0,DHAULI_LENGTH,2);ribbon(-3.5,3.5,.005,m.road,0,DHAULI_LENGTH,1.8)
 for(const s of [-1,1])ribbon(s*3.22-.045,s*3.22+.045,.02,m.line,0,DHAULI_LENGTH,3)
 for(let d=15;d<DHAULI_LENGTH-10;d+=13)ribbon(-.045,.045,.024,m.line,d,d+3,3)
 for(const [mat,parts] of batches){mat.side=THREE.DoubleSide;const model=new THREE.Mesh(mergeGeometries(parts),mat);model.name=mat===m.road?'Grounded graded Dhauli public road':'Dhauli road shoulders';root.add(model);parts.forEach(g=>g.dispose())}
 // Daya public river centreline, interpreted water width, no false survey.
 const rp=[],ri=[]
 for(let i=0;i<DHAULI_RIVER.length;i++){
  const p=DHAULI_RIVER[i],a=DHAULI_RIVER[Math.max(0,i-1)],b=DHAULI_RIVER[Math.min(DHAULI_RIVER.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,w=47+11*Math.sin(i*.9)
  rp.push(p.x-C.x-dz/l*w,-1.8,p.z-C.z+dx/l*w,p.x-C.x+dz/l*w,-1.8,p.z-C.z-dx/l*w)
  if(i<DHAULI_RIVER.length-1){const k=i*2;ri.push(k,k+1,k+2,k+1,k+3,k+2)}
 }
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setIndex(ri);rg.computeVertexNormals();m.water.side=THREE.DoubleSide;const river=new THREE.Mesh(rg,m.water);river.name='Daya River scenic valley';root.add(river)
 const [px,pz]=coord(DHAULI_PARK),ph=DHAULI_PARK_HEIGHT
 ground(grounds,m.road,px,pz,22,20,ph+.06,'Hill visitor parking lot')
 for(let z=-7.5;z<=7.5;z+=3.05)box(grounds,m.line,px-7.8,ph+.071,pz+z,5.4,.012,.08,'Parking bay stripes')
 // Reuse the already licensed CC0 parked car assets. Their geometry
 // joins the real parking bays and matching walking collision bounds.
 const loader=new GLTFLoader()
 for(const [i,p] of DHAULI_PARKED.entries()){
  const [x,z]=coord(p),g=new THREE.Group();g.name='Parked visitor '+(i?'SUV':'sedan');g.position.set(x,ph+.07,z);g.rotation.y=p.heading;grounds.add(g)
  if(typeof window!=='undefined'){
   const url=i?new URL('../assets/suv.glb',import.meta.url).href:new URL('../assets/sedan.glb',import.meta.url).href
   loader.loadAsync(url).then(({scene})=>{if(released){scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});return}
    scene.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(scene),v=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),pivot=new THREE.Group();pivot.position.set(-c.x,-b.min.y,-c.z);pivot.add(scene);const scale=new THREE.Group();scale.scale.set(1.82/v.x,(i?1.75:1.45)/v.y,4.35/v.z);scale.add(pivot);g.add(scale)
   }).catch(()=>{})
  }
 }
 // Flanking shade and public refreshment shops, outside walking corridor.
 for(const p of DHAULI_TREES){const [x,z]=coord(p);veg.add(grounds,'street',x,dhauliTerrainHeight(p.x,p.z),z,5.6,x*.1,true)}
 // Real segmented approach treads on the mapped footway. Wide final
 // staircase and stainless handrails match the public exterior character.
 const stairGeos=[],postPositions=[],stairFootprints=[]
 function tread(d0,d1,height,half){
  const ps=[dhauliFootAt(d0,-half),dhauliFootAt(d0,half),dhauliFootAt(d1,-half),dhauliFootAt(d1,half)]
  const vertices=ps.flatMap(p=>[p.x-C.x,height,p.z-C.z])
  stairFootprints.push([ps[0],ps[1],ps[3],ps[2]].map(p=>[p.x-C.x,p.z-C.z]))
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();stairGeos.push(g)
  // Conceal exposed undersides without changing any walk surface.
  // The existing tread and riser meshes are the visible upper faces.
  const e=ps.map(p=>[p.x-C.x,height-.008,p.z-C.z])
  masonryEdge(e[0],e[2]);masonryEdge(e[3],e[1])
  masonryQuad(beneath(e[0][0],e[0][2],e[0][1]),beneath(e[1][0],e[1][2],e[1][1]),beneath(e[2][0],e[2][2],e[2][1]),beneath(e[3][0],e[3][2],e[3][1]))
  if(d0===0)masonryEdge(e[1],e[0])
  if(Math.abs(d1-DHAULI_FOOT_LENGTH)<1e-6)masonryEdge(e[2],e[3])

 }
 for(let d=0;d<DHAULI_CLIMB_START;d+=.75)tread(d,Math.min(d+.75,DHAULI_CLIMB_START),ph+.08,2.18)
 for(let i=0;i<DHAULI_APPROACH_STEPS;i++){
  const d0=DHAULI_CLIMB_START+i*(DHAULI_FOOT_LENGTH-DHAULI_CLIMB_START)/DHAULI_APPROACH_STEPS,d1=DHAULI_CLIMB_START+(i+1)*(DHAULI_FOOT_LENGTH-DHAULI_CLIMB_START)/DHAULI_APPROACH_STEPS
  const h=dhauliFootAt(d0+.0001).y+.08;tread(d0,d1,h,2.18)
  const a=dhauliFootAt(d1,-2.18),b=dhauliFootAt(d1,2.18),rise=(DHAULI_LOWER_HEIGHT-ph)/DHAULI_APPROACH_STEPS
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([a.x-C.x,h,a.z-C.z,b.x-C.x,h,b.z-C.z,a.x-C.x,h+rise,a.z-C.z,b.x-C.x,h+rise,b.z-C.z],3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();stairGeos.push(g)
 }
 m.step.side=THREE.DoubleSide;const treadMesh=new THREE.Mesh(mergeGeometries(stairGeos),m.step);treadMesh.name='Continuous public hill staircase actual treads and risers';grounds.add(treadMesh);stairGeos.forEach(g=>g.dispose())
 const bar=(g,material,a,b,r=.045,name='Rail')=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),l=d.length(),o=new THREE.Mesh(smallCyl,material);o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());o.scale.set(r,l,r);o.name=name;g.add(o);return o}
 for(const side of [-1,1]){let last=null
  for(let d=0;d<=DHAULI_FOOT_LENGTH+.1;d+=2.5){const q=dhauliFootAt(Math.min(d,DHAULI_FOOT_LENGTH),side*2.18),a=[q.x-C.x,q.y+.08,q.z-C.z];column(grounds,m.rail,a[0],a[1]+.48,a[2],.045,.96,'Anchored hill stair rail post',true)
   if(last)for(const h of [.43,.96])bar(grounds,m.rail,[last[0],last[1]+h,last[2]],[a[0],a[1]+h,a[2]],.038,'Sloped stair handrail')
   last=a
  }
 }
 const fx=DHAULI_STAIR_START.x-C.x,ex=DHAULI_STAIR_END.x-C.x,h0=DHAULI_LOWER_HEIGHT,top=DHAULI_TERRACE_HEIGHT,stepW=(ex-fx)/DHAULI_FRONT_STEPS
 // The original high rectangle overlapped the climbing visitor
 // stair: the game allowed walking at the lower tread heights underneath.
 // Preserve its public footprint while grading the side landing to the
 // EXISTING walk-height function and cutting the actual stair footprint.
 const plazaX0=fx-6.6,plazaX1=fx+.4,plazaZ0=-7,plazaZ1=7
 const area=poly=>poly.reduce((sum,a,i)=>{const b=poly[(i+1)%poly.length];return sum+a[0]*b[1]-b[0]*a[1]},0)*.5
 const ccw=poly=>area(poly)<0?[...poly].reverse():poly
 const clips=[...stairFootprints,[[fx,-4.4],[ex,-4.4],[ex,4.4],[fx,4.4]]].map(ccw)
  .filter(p=>Math.max(...p.map(a=>a[0]))>plazaX0&&Math.min(...p.map(a=>a[0]))<plazaX1&&Math.max(...p.map(a=>a[1]))>plazaZ0&&Math.min(...p.map(a=>a[1]))<plazaZ1)
 const split=(poly,a,b)=>{
  const inside=[],outside=[],cross=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],dp=cross(p),dq=cross(q),pin=dp>=-1e-8,qin=dq>=-1e-8
   ;(pin?inside:outside).push(p)
   if(pin!==qin){const t=dp/(dp-dq),v=[THREE.MathUtils.lerp(p[0],q[0],t),THREE.MathUtils.lerp(p[1],q[1],t)];inside.push(v);outside.push(v)}
  }
  return {inside,outside}
 }
 const valid=p=>p.length>=3&&Math.abs(area(p))>1e-7
 const subtract=(poly,clip)=>{
  const result=[];let remaining=poly
  for(let i=0;i<clip.length&&valid(remaining);i++){
   const {inside,outside}=split(remaining,clip[i],clip[(i+1)%clip.length])
   if(valid(outside))result.push(outside);remaining=inside
  }
  return result
 }
 const plazaPos=[],plazaIdx=[],plazaEdges=new Map()
 const point=([x,z])=>[x,dhauliPlazaHeight(C.x+x),z]
 const edgeKey=p=>p[0].toFixed(5)+':'+p[2].toFixed(5)
 // A 0.45m sampling grid follows the graded side landings beside
 // the unchanged discrete stair treads. Exact footprint subtraction prevents
 // coplanar floor overlap or an overhead obstruction across the aisle.
 const nx=Math.ceil((plazaX1-plazaX0)/.45),nz=Math.ceil((plazaZ1-plazaZ0)/.45)
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const x=THREE.MathUtils.lerp(plazaX0,plazaX1,i/nx),xx=THREE.MathUtils.lerp(plazaX0,plazaX1,(i+1)/nx),z=THREE.MathUtils.lerp(plazaZ0,plazaZ1,j/nz),zz=THREE.MathUtils.lerp(plazaZ0,plazaZ1,(j+1)/nz)
  let pieces=[[[x,z],[xx,z],[xx,zz],[x,zz]]]
  for(const clip of clips){
   if(Math.max(...clip.map(a=>a[0]))<=x||Math.min(...clip.map(a=>a[0]))>=xx||Math.max(...clip.map(a=>a[1]))<=z||Math.min(...clip.map(a=>a[1]))>=zz)continue
   pieces=pieces.flatMap(poly=>subtract(poly,clip))
  }
  for(const poly of pieces){
   const p=ccw(poly).map(point),k=plazaPos.length/3;plazaPos.push(...p.flat())
   for(let i=1;i<p.length-1;i++)plazaIdx.push(k,k+i+1,k+i)
   for(let n=0;n<p.length;n++){
    const a=p[n],b=p[(n+1)%p.length],key=[edgeKey(a),edgeKey(b)].sort().join('|')
    if(edgeKey(a)===edgeKey(b))continue
    if(plazaEdges.has(key))plazaEdges.delete(key);else plazaEdges.set(key,[a,b])
   }
  }
 }
 // Only exposed edges get retaining masonry. Interior grid edges are
 // shared, and the actual stair geometry occupies the removed polygons.
 for(const [a,b] of plazaEdges.values())masonryEdge([a[0],a[1]-.008,a[2]],[b[0],b[1]-.008,b[2]])
 const plazaGeometry=new THREE.BufferGeometry()
 plazaGeometry.setAttribute('position',new THREE.Float32BufferAttribute(plazaPos,3));plazaGeometry.setIndex(plazaIdx);plazaGeometry.computeVertexNormals()
 const plaza=new THREE.Mesh(plazaGeometry,m.step);plaza.name='Graded lower viewing plaza with clear stair opening';grounds.add(plaza)
 const masonryGeometry=new THREE.BufferGeometry()
 masonryGeometry.setAttribute('position',new THREE.Float32BufferAttribute(masonryPos,3));masonryGeometry.setIndex(masonryIdx);masonryGeometry.computeVertexNormals()
 const masonry=new THREE.Mesh(masonryGeometry,mat(0xa89c89,{side:THREE.DoubleSide}));masonry.name='Continuous grounded stair and plaza retaining masonry';grounds.add(masonry)

 for(let i=0;i<DHAULI_FRONT_STEPS;i++){const x=fx+(i+.5)*stepW,h=dhauliFrontHeight(C.x+x)+.08;box(grounds,m.step,x,h0+(h-h0)/2-.16,0,stepW+.018,h-h0+.32,8.8,'Broad monumental stone stair tread')}
 for(const s of [-1,1]){
  for(let i=0;i<DHAULI_FRONT_STEPS;i++){const x=fx+(i+.5)*stepW,y=dhauliFrontHeight(x+C.x)+.08;box(grounds,m.light,x,y+.31,s*4.57,stepW+.02,.62,.36,'Stone front-stair parapet')}
  bar(grounds,m.rail,[fx,h0+.88,s*4.57],[ex,top+.88,s*4.57],.045,'Broad staircase handrail')
 }
 // Raised circular monument podium with a genuinely walkable ring.
 column(grounds,m.light,0,top-1.00,0,DHAULI_TERRACE_RADIUS,2.10,'Wide circular terrace stone base')
 column(grounds,m.white,0,top+.015,0,DHAULI_TERRACE_RADIUS,.13,'Circular paved public terrace')
 for(let i=0;i<72;i++){const a=i*Math.PI*2/72,b=(i+1)*Math.PI*2/72;if(Math.abs(Math.sin((a+b)/2))*DHAULI_TERRACE_RADIUS<4.8&&Math.cos((a+b)/2)<0)continue
  const x=Math.cos(a)*DHAULI_TERRACE_RADIUS,z=Math.sin(a)*DHAULI_TERRACE_RADIUS
  column(grounds,m.light,x,top+.54,z,.21,1.08,'Terrace parapet column',true)
  bar(grounds,m.light,[x,top+.55,z],[Math.cos(b)*DHAULI_TERRACE_RADIUS,top+.55,Math.sin(b)*DHAULI_TERRACE_RADIUS],.13,'Stone terrace guardrail')
  if(i%4===0){const o=mesh(grounds,torus,m.panel,x*.985,top-.44,z*.985,.60,.60,.60,'Circular carved wall relief');o.rotation.y=Math.PI/2-a}
 }
 const stupa=new THREE.Group();stupa.name='Dhauli Shanti Stupa white dome and five umbrellas';stupa.position.y=top+.08;grounds.add(stupa)
 const tier=(r,y,h,material,name)=>column(stupa,material,0,y,0,r,h,name)
 tier(14.92,.23,.46,m.white,'Rounded foundation');tier(14.54,.66,.40,m.panel,'Lower carved plinth band');tier(13.9,2.62,3.52,m.white,'Circular shrine drum')
 tier(14.18,4.46,.34,m.light,'Projecting white cornice');tier(13.02,4.95,.64,m.white,'Upper carved drum');tier(12.10,5.55,.58,m.light,'Dome supporting frieze')
 // Photo-inspired smooth white dome; lathe profile is an original model.
 const profile=[new THREE.Vector2(12.05,5.84)]
 for(let i=0;i<=40;i++){const angle=i*Math.PI/2/40;profile.push(new THREE.Vector2(11.75*Math.cos(angle),5.95+10.7*Math.sin(angle)))}
 const dome=new THREE.Mesh(new THREE.LatheGeometry(profile,96),m.white);dome.name='Smooth white hemispherical peace pagoda dome';stupa.add(dome)
 tier(11.78,6.1,.20,m.panel,'Dome cornice ring')
 // Four public exterior niches and stone relief panels, not a shrine interior.
 function niche(a){
  const g=new THREE.Group();g.position.set(Math.sin(a)*13.56,.0,Math.cos(a)*13.56);g.rotation.y=a;stupa.add(g)
  box(g,m.dark,0,2.02,.05,3.85,3.60,.20,'Exterior Buddha niche shadow')
  for(const x of [-2.14,2.14]){box(g,m.white,x,2.33,.16,.56,4.66,.74,'Niche supporting pilaster');box(g,m.panel,x,4.60,.22,.76,.35,.98,'Carved pilaster capital')}
  box(g,m.white,0,4.52,.24,5.15,.40,.86,'Niche canopy')
  box(g,m.white,0,.43,.36,3.1,.58,.86,'Exterior statue pedestal')
  // Original respectful seated sculptural form: lotus base, crossed legs,
  // torso, draped robe, hands and head with halo in a frontal pose.
  const statue=new THREE.Group();statue.name='Original exterior seated Buddha relief';statue.position.set(0,0,.42);g.add(statue)
  ellipsoid(statue,m.bronze,-.42,.94,.02,.64,.23,.37,'Seated crossed leg');ellipsoid(statue,m.bronze,.42,.94,.02,.64,.23,.37,'Seated crossed leg')
  ellipsoid(statue,m.bronze,0,1.63,-.03,.61,.78,.31,'Robed torso');ellipsoid(statue,m.gold,0,2.62,0,.37,.45,.29,'Head');ellipsoid(statue,m.bronze,0,3.05,-.02,.16,.20,.14,'Ushnisha')
  for(const s of [-1,1]){ellipsoid(statue,m.bronze,s*.49,1.63,.02,.18,.49,.20,'Robed arm');ellipsoid(statue,m.gold,s*.23,1.20,.25,.32,.13,.15,'Resting hand')}
  const halo=mesh(statue,torus,m.gold,0,2.65,-.22,.62,.62,.62,'Circular halo');halo.rotation.y=0
  for(let i=0;i<5;i++){box(g,m.white,(i-2)*.55,6.65,.09,.22,3.65,.32,'Vertical lotus-tipped facade rib');ellipsoid(g,m.white,(i-2)*.55,8.48,.08,.15,.25,.18,'Rib bud detail')}
  box(g,m.gold,0,5.17,.30,3.33,.52,.16,'Gold decorative dharma panel')
 }
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])niche(a)
 for(let i=0;i<36;i++){const a=i*Math.PI*2/36,x=Math.cos(a)*13.95,z=Math.sin(a)*13.95
  if(i%9===0||i%9===1||i%9===8)continue
  const g=new THREE.Group();g.position.set(x,2.55,z);g.rotation.y=Math.PI/2-a;stupa.add(g)
  box(g,m.ochre,0,0,.015,1.78,1.02,.12,'Ochre narrative relief panel')
  for(let j=0;j<3;j++){ellipsoid(g,m.panel,(j-1)*.50,.02,.09,.17,.33,.09,'Shallow relief figure');ellipsoid(g,m.light,(j-1)*.50,.38,.08,.11,.13,.08,'Relief ornament')}
 }
 // Square harmika, layered cap, golden dharma decoration and five disc
 // umbrellas (centre + four at corners), visually distinctive silhouette.
 box(stupa,m.white,0,17.16,0,3.6,1.15,3.6,'Square harmika')
 for(let i=0;i<4;i++)box(stupa,m.white,0,17.85+i*.21,0,3.9+i*.27,.23,3.9+i*.27,'Layered harmika cornice')
 for(const x of [-1.64,1.64])for(const z of [-1.64,1.64])column(stupa,m.white,x,18.8,z,.19,1.1,'Corner umbrella support',true)
 for(const [x,z,h,r] of [[0,0,20.37,1.50],[-1.68,-1.68,19.96,1.08],[1.68,-1.68,19.96,1.08],[-1.68,1.68,19.96,1.08],[1.68,1.68,19.96,1.08]]){
  column(stupa,m.white,x,h-.65,z,.13,1.35,'Umbrella finial pole',true);ellipsoid(stupa,m.white,x,h,z,r,.20,r,'Five Buddhist umbrella finial discs')
  column(stupa,m.gold,x,h+.21,z,.095,.22,'Golden finial knob',true)
 }
 column(stupa,m.gold,0,DHAULI_STUPA_HEIGHT-.45,0,.075,.90,'Peace pagoda highest finial',true)
 // Gold guardian lion forms on grounded stone pedestals at stair shoulders.
 for(const z of [-5.18,5.18]){
  const g=new THREE.Group();g.name='Golden guardian lion exterior sculpture';g.position.set(ex-.45,top+.08,z);grounds.add(g)
  box(g,m.white,0,.65,0,1.3,1.3,1.3,'Lion pedestal');ellipsoid(g,m.gold,0,1.92,0,.56,.67,.43,'Lion chest');ellipsoid(g,m.gold,-.14,2.37,0,.41,.43,.40,'Lion mane');ellipsoid(g,m.gold,-.43,2.34,0,.20,.18,.27,'Lion snout')
  for(const zz of [-.28,.28]){ellipsoid(g,m.gold,-.16,1.48,zz,.32,.20,.20,'Lion paw');ellipsoid(g,m.gold,-.11,2.64,zz,.12,.14,.14,'Lion ear')}
 }
 // Simple parking-side refreshment canopy, away from the memorial itself.
 const stand=new THREE.Group();stand.name='Hill visitor refreshment stall';stand.position.set(DHAULI_STALL.x-C.x,ph,DHAULI_STALL.z-C.z);grounds.add(stand)
 for(const x of [-1.45,1.45])for(const z of [-1,1])box(stand,m.stone,x,1.12,z,.12,2.24,.12,'Vendor stall upright')
 box(stand,m.ochre,0,2.3,0,3.4,.16,2.5,'Vendor shade roof');box(stand,m.dark,0,.83,0,2.65,.18,.9,'Vendor counter')
 // Batch all repeated masonry and structural geometry by material.
 root.updateMatrixWorld(true);const groups=new Map(),inv=grounds.matrixWorld.clone().invert()
 grounds.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||![cube,cyl,smallCyl,ball,torus].includes(o.geometry))return;const k=o.geometry.id+':'+o.material.id,a=groups.get(k)||[];a.push(o);groups.set(k,a)})
 for(const a of groups.values()){if(a.length<3)continue;const inst=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);inst.name='Batched '+a[0].name;a.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();grounds.add(inst)}
 return {root,grounds,stupa,setOrigin(origin){root.position.set(C.x-origin.x,0,C.z-origin.z)},release(){released=true;veg.release();root.removeFromParent();const ge=new Set(),ma=new Set(),tx=new Set(textures);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ma.add(m);for(const v of Object.values(m))if(v?.isTexture)tx.add(v)}});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());tx.forEach(t=>t.dispose())}}
}
