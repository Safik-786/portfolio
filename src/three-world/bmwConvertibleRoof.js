// Original panel-bow convertible mechanism, informed by BMW Group's public
// 2021 4 Series Convertible description: three soft-top bows fold into a Z
// configuration behind the seats. Not a source-model scan of the factory roof.
import * as THREE from 'three'
import {sweepTrim} from './vehicleSurfaces.js'

const PI=Math.PI
const smooth=(p,a,b)=>THREE.MathUtils.smoothstep(p,a,b)
const mix=THREE.MathUtils.lerp
const vec=(x,y,z)=>new THREE.Vector3(x,y,z)
const row=(z,centre,half,drop)=>({z,centre,half,drop})
// These dimensions mate with the baked source windshield header (z=.107,
// y=1.358), existing beltline and the actual folding roof deck (z=-1.218).
const rows=[
 row(.108,1.366,.558,.064),row(.00,1.445,.586,.068),row(-.16,1.526,.613,.071),row(-.32,1.542,.626,.074),row(-.49,1.540,.631,.075),
 row(-.66,1.522,.632,.082),row(-.89,1.432,.623,.097),row(-1.03,1.321,.616,.110),row(-1.16,1.176,.606,.082),row(-1.24,1.078,.575,.016)
]
const turns=[0,4,6,9]
const centre=r=>vec(0,r.centre,r.z)
const at=(r,u)=>vec(r.half*u,r.centre-r.drop*Math.pow(Math.abs(u),2.25),r.z)
function interpolated(a,b,t){return row(mix(a.z,b.z,t),mix(a.centre,b.centre,t),mix(a.half,b.half,t),mix(a.drop,b.drop,t))}
function mesh(parent,geo,mat,name){
 const o=new THREE.Mesh(geo,mat);o.name=name;parent.add(o);return o
}
function fabricBump(){
 const N=32,data=new Uint8Array(N*N)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)data[y*N+x]=128+18*Math.sin(x*PI/2)*Math.cos(y*PI/2)+9*Math.cos((x+y)*PI/2)
 const t=new THREE.DataTexture(data,N,N,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(32,32);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t
}
function panel(group,start,end,fabric,rearGlass,lining){
 const rear=centre(rows[end]),N=16,positions=[],uv=[],indices=[],groups=[[],[]],profile=[]
 for(let i=start;i<end;i++)for(let k=0;k<5;k++)profile.push(interpolated(rows[i],rows[i+1],k/5))
 profile.push(rows[end])
 const count=profile.length-1
 for(let i=0;i<=count;i++)for(let j=0;j<=N;j++){const v=at(profile[i],j*2/N-1).sub(rear);positions.push(...v.toArray());uv.push(j/N,i/count)}
 for(let i=0;i<count;i++)for(let j=0;j<N;j++){
  const a=i*(N+1)+j,b=a+N+1
  // Flush, shaped glass rear screen within the fabric rear bow.
  const glass=start===6&&i>=3&&i<count-3&&j>=3&&j<N-3&&!(i===3&&(j===3||j===N-4))
  groups[glass?1:0].push(a,b,a+1,b,b+1,a+1)
 }
 indices.push(...groups[0],...groups[1])
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.addGroup(0,groups[0].length,0)
 if(groups[1].length)g.addGroup(groups[0].length,groups[1].length,1)
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const skin=mesh(group,g,[fabric,rearGlass],'Tailored BMW cloth bow / integrated rear window')
 // Soft fabric hems along the curved edges, rather than a box profile.
 for(const u of [-1,1])sweepTrim(group,profile.map(r=>at(r,u).sub(rear)),lining,.009,'Bound soft-top side hem')
 return {skin,front:centre(rows[start]).sub(rear),start,end,rear}
}
function polygon(parent,points,material,name){
 const g=new THREE.BufferGeometry(),pos=points.flatMap(p=>p),index=[]
 for(let i=1;i<points.length-1;i++)index.push(0,i,i+1)
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals()
 return mesh(parent,g,material,name)
}
// The bake appends 6 rows × 26 quads (312 triangles) belonging to the
// reconstructed convertible deck. Separate only this precise source-adapted
// patch from the original painted coachwork, with its existing normals/UVs.
function detachDeck(body,paintMesh){
 const src=paintMesh.geometry,idx=src.index.array,cnt=312*3
 const selected=idx.slice(idx.length-cnt),pos=src.attributes.position,uv=src.attributes.uv
 const hinge=vec(0,1.073,-1.819)
 const p=[],t=[],ix=[],map=new Map()
 for(const old of selected){
  const point=[pos.getX(old)-hinge.x,pos.getY(old)-hinge.y,pos.getZ(old)-hinge.z],key=point.join(',')
  if(!map.has(key)){map.set(key,p.length/3);p.push(...point);t.push(uv.getX(old),uv.getY(old))}
  ix.push(map.get(key))
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const bounds=g.boundingBox
 // Assert the source cut is still the exact known tonneau. This protects
 // against accidentally moving bumpers when the source is changed later.
 if(bounds.max.z>.63||bounds.min.z<-.015||bounds.max.y>.10||bounds.min.y<-.04)throw new Error('BMW roof deck extraction no longer matches its baked source patch')
 src.setIndex(new THREE.BufferAttribute(idx.slice(0,idx.length-cnt),1))
 const lid=new THREE.Group();lid.name='BMW rear soft-top compartment cover';lid.position.copy(hinge);body.add(lid)
 mesh(lid,g,paintMesh.material,'Original painted tonneau surface, articulated')
 return {lid,hinge}
}
// A thin conforming latch gasket overlaps the original windscreen header
// rather than leaving a bright gap. It travels with the first bow.
function headerSeal(panel,material){
 const N=16,p=[],ix=[],a=rows[0],b=row(.165,1.344,.553,.058)
 for(let j=0;j<=N;j++)for(const r of [a,b])p.push(...at(r,j*2/N-1).sub(panel.rear).toArray())
 for(let j=0;j<N;j++){const k=j*2;ix.push(k,k+2,k+1,k+1,k+2,k+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
 mesh(panel.group,g,material,'Contoured windscreen latch and weather seal')
}
function supportLink(parent,material,name){
 const pivot=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1,12),material);pivot.name=name;parent.add(pivot)
 return (a,b,visible)=>{
  pivot.visible=visible
  const d=b.clone().sub(a);pivot.position.copy(a).addScaledVector(d,.5)
  pivot.quaternion.setFromUnitVectors(vec(0,1,0),d.clone().normalize());pivot.scale.y=Math.max(.001,d.length())
 }
}
function makeBridge(root,first,second,material,index){
 const N=16,geometry=new THREE.BufferGeometry(),pos=new Float32Array((N+1)*2*3),indices=[]
 for(let j=0;j<N;j++){const a=j*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
 geometry.setAttribute('position',new THREE.BufferAttribute(pos,3));geometry.setIndex(indices)
 const skin=mesh(root,geometry,material,'Flexible cloth at moving bow hinge '+index);skin.frustumCulled=false
 return ()=>{
  for(let j=0;j<=N;j++){
   const u=j*2/N-1,r=rows[first.end]
   // The two rotating local panel edges share their central hinge, while
   // the fabric folds naturally across the curved outer bow profile.
   const a=at(r,u).sub(first.rear).applyMatrix4(first.group.matrix),b=at(r,u).sub(second.rear).applyMatrix4(second.group.matrix)
   pos.set(a.toArray(),j*6);pos.set(b.toArray(),j*6+3)
  }
  geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals()
 }
}
export function makeBMWConvertibleRoof(car,paintMesh){
 const {body}=car,roof=new THREE.Group();roof.name='BMW three articulated fabric roof bows';body.add(roof)
 const fabric=new THREE.MeshStandardMaterial({color:0x0b0d10,roughness:.96,metalness:.02,side:THREE.DoubleSide,bumpMap:fabricBump(),bumpScale:.0017})
 const lining=new THREE.MeshStandardMaterial({color:0x14171b,roughness:.94,side:THREE.DoubleSide})
 const glass=new THREE.MeshPhysicalMaterial({color:0x68838e,roughness:.15,metalness:.05,transparent:true,opacity:.40,depthWrite:false,side:THREE.DoubleSide,clearcoat:.9})
 const rearGlass=glass.clone();rearGlass.color.setHex(0x53636b);rearGlass.opacity=.52
 const panels=turns.slice(0,-1).map((start,i)=>{
  const group=new THREE.Group();group.name=['Front panel bow','Middle panel bow','Rear panel bow with glass'][i];roof.add(group)
  return {...panel(group,start,turns[i+1],fabric,rearGlass,lining),group}
 })
 headerSeal(panels[0],lining)
 const bridges=panels.slice(0,-1).map((p,i)=>makeBridge(roof,p,panels[i+1],fabric,i))
 const metal=new THREE.MeshStandardMaterial({color:0x353d42,metalness:.72,roughness:.34})
 const struts=[-1,1].map(side=>({side,bow:supportLink(body,metal,'Hydraulic roof bow linkage'),cover:supportLink(body,metal,'Tonneau cover lifting linkage')}))
 for(const panel of panels)sweepTrim(panel.group,Array.from({length:15},(_,i)=>at(rows[panel.end],i/7-1).sub(panel.rear).add(vec(0,-.017,0))),lining,.012,'Folding roof structural bow')
 const {lid,hinge}=detachDeck(body,paintMesh)
 // Recessed under-deck storage: the compartment opens to receive the roof.
 const tray=new THREE.Mesh(new THREE.BoxGeometry(1.20,.09,.80),lining);tray.name='Recessed roof storage well';tray.position.set(0,.69,-1.62);body.add(tray)
 for(const side of [-1,1]){
  const wall=mesh(body,new THREE.BoxGeometry(.055,.31,.80),lining,'Storage well side lining');wall.position.set(side*.60,.84,-1.62)
 }
 const windows=[]
 for(const side of [-1,1]){
  const mirror=points=>points.map(([x,y,z])=>[x*side,y,z])
  const a=polygon(body,mirror([[.64,1.005,.586],[.753,.974,-.49],[.631,1.465,-.49],[.558,1.30,.11]]),glass,'Frameless front door glazing')
  const b=polygon(body,mirror([[.753,.974,-.49],[.665,1.055,-1.16],[.612,1.094,-1.20],[.623,1.335,-.89],[.631,1.465,-.49]]),glass,'Frameless rear quarter glazing')
  windows.push(a,b)
 }
 const start=[0,1,2].map(i=>Math.atan2(panels[i].front.y,panels[i].front.z))
 // Final panel directions alternate rearward / forward / rearward: a Z
 // stack, not a roof that vanishes or a single lid that simply flips away.
 const end=[start[0]-(PI-.11),start[1]-.075,start[2]-(PI-.11)]
 const axis=vec(1,0,0),scratch=vec(0,0,0)
 let progress=0
 function setProgress(value){
  progress=THREE.MathUtils.clamp(Number.isFinite(value)?value:0,0,1)
  const p=progress,fold=smooth(p,.15,.68),store=smooth(p,.67,.89),lowerGlass=smooth(p,0,.13)
  // Open the existing painted cover before the first major bow movement;
  // translate its hinge slightly aft as a compact four-bar link would.
  const openLid=smooth(p,.045,.28)*(1-smooth(p,.88,1))
  lid.rotation.x=-1.45*openLid;lid.position.copy(hinge);lid.position.z-=.25*openLid
  const r=panels[2],m=panels[1],f=panels[0]
  // Raise the front bow first, then fold the centre and rear bows together;
  // the sequence stays the same when played backwards to close.
  f.group.rotation.x=mix(0,end[0],smooth(p,.13,.52))
  m.group.rotation.x=mix(0,end[1],smooth(p,.38,.68))
  r.group.rotation.x=mix(0,end[2],smooth(p,.32,.68))
  const lift=.22*Math.sin(PI*fold/2)*(1-store)
  r.group.position.copy(r.rear);r.group.position.y+=lift-.39*store;r.group.position.z+=.025*fold
  m.group.position.copy(r.group.position).add(scratch.copy(r.front).applyAxisAngle(axis,r.group.rotation.x))
  f.group.position.copy(m.group.position).add(scratch.copy(m.front).applyAxisAngle(axis,m.group.rotation.x))
  roof.scale.x=mix(1,.91,store);roof.visible=true
  for(const panel of panels)panel.group.updateMatrix()
  lid.updateMatrix()
  for(const {side,bow,cover} of struts){
   bow(vec(side*.57,.95,-1.26),vec(side*.54,-.04,0).applyMatrix4(r.group.matrix),p>.15&&p<.88)
   cover(vec(side*.56,.84,-1.88),vec(side*.54,0,.28).applyMatrix4(lid.matrix),openLid>.04)
  }
  for(const bridge of bridges)bridge()
  // Frameless panes retract into the doors before the front latch releases.
  for(const win of windows){win.position.y=-.59*lowerGlass;win.visible=lowerGlass<.9999}
 }
 setProgress(0)
 return {root:roof,lid,panels,windows,setProgress,get progress(){return progress}}
}
