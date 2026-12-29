import {junctionMarkingClear} from './highwayJunctionLayout.js'
import * as THREE from 'three'
import {templeFrontApproach} from './templeSiteLayout.js'
import {metroAccessContains} from './metroAccess.js'
import {landmarkRailOpening} from './landmarkRoads.js'
import {tourismRailOpening} from './tourismLayout.js'
import {ROAD_LENGTH,ROAD_HALF,BEACH_ROAD_Z,CROSS_X,PARK,CITY_STREETS,STREET_HALF,SIDEWALK,JUNCTION_CORNERS,cornerPoint,roadPoint,roadClearance} from './roadLayout.js'

const RAIL_HALF=.085, OFFSET=RAIL_HALF+.012, GRID=8
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})
const segmentDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
// Zebra crossing on either coastline curb, parking driveways, and regular
// access to the city blocks. The exact parking reservation stays unobstructed.
function pedestrianGate(x,z){
 // Cut the visual beam AND its collision segments at station entrances.
 if(junctionMarkingClear(x,z)||metroAccessContains(x,z,.9)||landmarkRailOpening(x,z,1.1)||tourismRailOpening(x,z,1.1))return true
 // The short heritage drop-off is an open pedestrian plaza approach.
 if(templeFrontApproach(x,z,2))return true
 if(Math.abs(Math.abs(z-BEACH_ROAD_Z)-(ROAD_HALF+SIDEWALK))<.45&&Math.abs(x-CROSS_X)<2.5)return true
 if(z>=PARK.minZ-1&&z<=PARK.maxZ+1&&x>=PARK.minX-1&&x<=PARK.maxX+1)return true
 if(z<BEACH_ROAD_Z-22){
  if(Math.abs(x/95-Math.round(x/95))*95<1.85&&Math.abs(x)>60)return true
  if(Math.abs(z/95-Math.round(z/95))*95<1.85)return true
 }
 return false
}
function outerNormal(p){
 const d=.14,nx=roadClearance(p.x-d,p.z)-roadClearance(p.x+d,p.z),nz=roadClearance(p.x,p.z-d)-roadClearance(p.x,p.z+d),n=Math.hypot(nx,nz)
 return n>.001?{x:nx/n,z:nz/n}:null
}
const offset=(p,n,d=OFFSET)=>({x:p.x+n.x*d,z:p.z+n.z*d})
export function makeGuardrailLayout(){
 const segments=[],seen=new Set()
 function run(length,point){
  const count=Math.ceil(length/2.0)
  for(let i=0;i<count;i++){
   const a=point(i/count),b=point((i+1)/count),mid=lerp(a,b,.5),n=outerNormal(mid)
   if(!n||pedestrianGate(mid.x,mid.z)||Math.abs(roadClearance(mid.x,mid.z))>.055)continue
   // Reject internal borders of overlapping avenues/driveways; require
   // pavement on one side and non-road terrain on the other.
   if(roadClearance(mid.x-n.x*.18,mid.z-n.z*.18)<.10||roadClearance(mid.x+n.x*.18,mid.z+n.z*.18)>-.10)continue
   const na=outerNormal(a)||n,nb=outerNormal(b)||n
   // At a seam, sample the next section's normal only if it agrees.
   const aa=offset(a,na.x*n.x+na.z*n.z>.75?na:n),bb=offset(b,nb.x*n.x+nb.z*n.z>.75?nb:n)
   const key=[Math.round(mid.x*3),Math.round(mid.z*3)].join(',')
   if(seen.has(key))continue;seen.add(key);segments.push({a:aa,b:bb,boundaryA:a,boundaryB:b,n})
  }
 }
 for(const s of [-1,1]){
  run(ROAD_LENGTH,t=>roadPoint(t*ROAD_LENGTH,s*(ROAD_HALF+SIDEWALK)))
  for(const r of CITY_STREETS){
   const dx=r.x1-r.x0,dz=r.z1-r.z0,L=Math.hypot(dx,dz),w=s*((r.half??STREET_HALF)+SIDEWALK)
   run(L,t=>({x:r.x0+dx*t+dz/L*w,z:r.z0+dz*t-dx/L*w}))
  }
 }
 for(const c of JUNCTION_CORNERS)run(Math.PI*4,t=>cornerPoint(c,t,SIDEWALK))
 const grid=new Map(),key=(x,z)=>x+':'+z
 for(const s of segments){
  const x0=Math.floor((Math.min(s.a.x,s.b.x)-.5)/GRID),x1=Math.floor((Math.max(s.a.x,s.b.x)+.5)/GRID)
  const z0=Math.floor((Math.min(s.a.z,s.b.z)-.5)/GRID),z1=Math.floor((Math.max(s.a.z,s.b.z)+.5)/GRID)
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)}
 }
 function contains(x,z,r=.25){
  const reach=r+RAIL_HALF+.035
  for(let ix=Math.floor((x-reach)/GRID);ix<=Math.floor((x+reach)/GRID);ix++)for(let iz=Math.floor((z-reach)/GRID);iz<=Math.floor((z+reach)/GRID);iz++){
   for(const s of grid.get(key(ix,iz))||[])if(segmentDistance(x,z,s.a,s.b)<reach)return true
  }
  return false
 }
 return {segments,contains}
}
export function makeGuardrails(parent,heightAt){
 const layout=makeGuardrailLayout(),{segments}=layout
 const group=new THREE.Group();group.name='Galvanized steel roadside guardrails';parent.add(group)
 const steel=new THREE.MeshStandardMaterial({color:0xc7d0d3,metalness:.48,roughness:.34,side:THREE.DoubleSide})
 const postMat=new THREE.MeshStandardMaterial({color:0xa3acb0,metalness:.48,roughness:.45})
 const reflective=new THREE.MeshStandardMaterial({color:0xe5e0c4,roughness:.36,emissive:0x4b3a13,emissiveIntensity:.36})
 // Continuous rounded W-beam with a folded lower/upper lip. Each piece
 // is cut at the shared node and graded with the same terrain as sidewalk.
 const profile=[[-.045,.60],[-.085,.69],[-.04,.755],[-.085,.86],[-.045,.92],[.045,.93],[.078,.86],[.035,.755],[.078,.69],[.045,.60]]
 const tiles=new Map(),postPoints=[],postKeys=new Set()
 for(const [i,s] of segments.entries()){
  const a=s.a,b=s.b,dx=b.x-a.x,dz=b.z-a.z,len=distance(a,b),nx=s.n.x,nz=s.n.z
  const key=Math.floor(a.x/128)+':'+Math.floor(a.z/128);if(!tiles.has(key))tiles.set(key,{pos:[],idx:[]})
  const {pos,idx}=tiles.get(key),base=pos.length/3
  if(len<.02)continue
  // Millimeter overlap avoids hairline gaps at consecutive graded beams.
  for(const [p,side] of [[a,-1],[b,1]]){const x=p.x+dx/len*.007*side,z=p.z+dz/len*.007*side,h=heightAt(x,z)
   for(const [w,y] of profile)pos.push(x+nx*w,h+y,z+nz*w)}
  for(let j=0;j<profile.length;j++){const k=(j+1)%profile.length,m=profile.length;idx.push(base+j,base+k,base+m+j,base+k,base+m+k,base+m+j)}
  const start=!segments[i-1]||distance(segments[i-1].b,a)>.20,end=!segments[i+1]||distance(b,segments[i+1].a)>.20
  for(let j=1;j<profile.length-1;j++){if(start)idx.push(base,base+j+1,base+j);if(end){const k=base+profile.length;idx.push(k,k+j,k+j+1)}}
  // One post about every 4 m and at visible end caps; no doubled posts.
  if(i%2===0||!segments[i-1]||distance(segments[i-1].b,a)>.20||!segments[i+1]||distance(b,segments[i+1].a)>.20){
   const p=i%2===0?a:lerp(a,b,.5),k=Math.round(p.x*.65)+':'+Math.round(p.z*.65)
   if(!postKeys.has(k)){postKeys.add(k);postPoints.push({x:p.x+nx*.09,z:p.z+nz*.09,nx,nz,heading:Math.atan2(dx,dz)})}
  }
 }
 for(const {pos,idx} of tiles.values()){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();const beam=new THREE.Mesh(geo,steel);beam.name='Road-facing continuous folded steel rail';group.add(beam)}
 const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.13,1.05,.15),postMat,postPoints.length)
 posts.name='Galvanized roadside posts'
 const reflectors=new THREE.InstancedMesh(new THREE.BoxGeometry(.095,.055,.19),reflective,Math.ceil(postPoints.length/5))
 reflectors.name='Roadside reflector markers'
 const dummy=new THREE.Object3D();let n=0
 for(let i=0;i<postPoints.length;i++){const p=postPoints[i],h=heightAt(p.x,p.z);dummy.position.set(p.x,h+.41,p.z);dummy.rotation.set(0,p.heading,0);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix)
  if(i%5===0){dummy.position.set(p.x-p.nx*.22,h+.91,p.z-p.nz*.22);dummy.updateMatrix();reflectors.setMatrixAt(n++,dummy.matrix)}}
 posts.instanceMatrix.needsUpdate=true;reflectors.instanceMatrix.needsUpdate=true;group.add(posts,reflectors)
 return {...layout,group}
}
