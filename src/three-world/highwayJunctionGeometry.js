import * as THREE from 'three'
import {BYPASS_ISLAND_CENTER as C,BYPASS_ISLAND_OUTLINE as outline,BYPASS_SLIP_LENGTH,BYPASS_SLIP_HALF,bypassSlipAt,islandClearance,CITY_NH_MEDIAN_RANGES} from './highwayJunctionLayout.js'

export function makeHighwayJunction(parent,roadHeight,{asphalt,pavement,ivory,yellow}){
 const root=new THREE.Group();root.name='Puri bypass channelized three-way junction';parent.add(root)
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.78,...extra})
 const stone=mat(0x928779),polished=mat(0xd7c9ad),bronze=mat(0x927041,{metalness:.72,roughness:.40}),darkBronze=mat(0x745634,{metalness:.65,roughness:.50}),grass=mat(0x6f9158),curbWhite=mat(0xe7e5d9),curbBlack=mat(0x333a3a)
 const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,16,10)
 function box(g,m,x,y,z,w,h,d,name){const o=new THREE.Mesh(cube,m);o.name=name??'';o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
 function ellipsoid(g,m,x,y,z,a,b,c,name){const o=new THREE.Mesh(sphere,m);o.name=name??'';o.position.set(x,y,z);o.scale.set(a,b,c);g.add(o);return o}
 function cylinder(g,m,x,y,z,r1,r2,h,segments=24){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);o.position.set(x,y,z);g.add(o);return o}
 function limb(g,m,from,to,r1,r2){const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),v=b.clone().sub(a);const o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,v.length(),12),m);o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(o);return o}
 // Real raised paved slip road: same terrain sampler and collision path.
 function ribbon(name,m,l,r,segments,lift){const pos=[],idx=[]
  for(const [a,b] of segments){const steps=Math.max(1,Math.ceil((b-a)/1.2)),base=pos.length/3
   for(let i=0;i<=steps;i++){const d=a+(b-a)*i/steps;for(const o of [l,r]){const p=bypassSlipAt(d,o);pos.push(p.x,roadHeight(p.x,p.z)+lift,p.z)}
    if(i<steps){const k=base+i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2)}}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();m.side=THREE.DoubleSide;const o=new THREE.Mesh(geo,m);o.name=name;root.add(o)
 }
 const length=BYPASS_SLIP_LENGTH,full=[[0,length]],inner=[[10,length-12]]
 ribbon('Bypass asphalt slip lanes',asphalt,-BYPASS_SLIP_HALF,BYPASS_SLIP_HALF,full,.013)
 for(const side of [-1,1]){const a=side*BYPASS_SLIP_HALF,b=side*(BYPASS_SLIP_HALF+3.1);ribbon('Bypass paved verge',pavement,Math.min(a,b),Math.max(a,b),full,-.012)
  const k=side*(BYPASS_SLIP_HALF-.25);ribbon('Continuous slip lane edge',ivory,k-.07,k+.07,inner,.035)}
 const dashes=[];for(let d=12;d<length-14;d+=9)dashes.push([d,d+3.7])
 ribbon('Slip lane center dashes',yellow,-.08,.08,dashes,.042)
 // Raised rounded triangular garden. Geometry follows the terrain exactly.
 const face=outline.map(p=>new THREE.Vector2(p.x,p.z)),triangles=THREE.ShapeUtils.triangulateShape(face,[]),pos=[]
 for(const p of outline)pos.push(p.x,roadHeight(p.x,p.z)+.20,p.z)
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(triangles.flat());geo.computeVertexNormals();grass.side=THREE.DoubleSide
 const island=new THREE.Mesh(geo,grass);island.name='Rounded triangular landscaped traffic island';root.add(island)
 const kerbSegments=[]
 for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.7))
  for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,x1=a.x+(b.x-a.x)*t,z1=a.z+(b.z-a.z)*t,x2=a.x+(b.x-a.x)*u,z2=a.z+(b.z-a.z)*u
   kerbSegments.push({x:(x1+x2)/2,z:(z1+z2)/2,l:Math.hypot(x2-x1,z2-z1),heading:Math.atan2(x2-x1,z2-z1)})}}
 const dummy=new THREE.Object3D()
 for(const [side,m] of [[0,curbWhite],[1,curbBlack]]){const items=kerbSegments.filter((_,i)=>i%2===side),mesh=new THREE.InstancedMesh(cube,m,items.length);mesh.name='Black and white raised traffic island kerbs'
  items.forEach((p,i)=>{dummy.position.set(p.x,roadHeight(p.x,p.z)+.16,p.z);dummy.rotation.set(0,p.heading,0);dummy.scale.set(.52,.38,p.l+.045);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.computeBoundingSphere();root.add(mesh)}
 const base=roadHeight(C.x,C.z)+.20,sculpture=new THREE.Group();sculpture.name='Bronze civic heritage statue';sculpture.position.set(C.x,base,C.z);sculpture.rotation.y=Math.PI/3;root.add(sculpture)
 // Monument with tiered granite plinth, polished name plate and a
 // stylized original bronze figure. Not a likeness of a named individual.
 cylinder(sculpture,stone,0,.21,0,4.5,4.65,.42,36)
 cylinder(sculpture,polished,0,.55,0,3.65,3.95,.30,36)
 box(sculpture,stone,0,1.59,0,2.9,1.82,2.9,'Solid granite pedestal')
 box(sculpture,polished,0,2.57,0,3.12,.24,3.12,'Pedestal capital')
 box(sculpture,darkBronze,0,1.53,1.48,2.25,.63,.07,'Civic plaque')
 const figure=new THREE.Group();figure.position.y=2.69;figure.scale.setScalar(1.55);sculpture.add(figure)
 for(const side of [-1,1]){ellipsoid(figure,darkBronze,side*.23,.15,.1,.22,.15,.38,'Sculpted bronze foot');limb(figure,bronze,[side*.22,.20,0],[side*.19,1.30,0],.15,.20);ellipsoid(figure,bronze,side*.19,1.15,0,.21,.42,.22)}
 const robeProfile=[new THREE.Vector2(.43,1.02),new THREE.Vector2(.43,1.28),new THREE.Vector2(.35,1.72),new THREE.Vector2(.40,2.08),new THREE.Vector2(.53,2.20),new THREE.Vector2(.45,2.37),new THREE.Vector2(.23,2.48),new THREE.Vector2(.16,2.52)]
 const robe=new THREE.Mesh(new THREE.LatheGeometry(robeProfile,28),bronze);robe.scale.z=.68;robe.name='Flowing sculpted garment';figure.add(robe)
 ellipsoid(figure,bronze,0,2.49,0,.18,.22,.17);ellipsoid(figure,bronze,0,2.83,.02,.26,.37,.24,'Sculpted head');ellipsoid(figure,darkBronze,0,3.04,-.05,.26,.15,.22,'Sculpted hair');ellipsoid(figure,bronze,0,2.83,.235,.068,.075,.065,'Face detail')
 for(const side of [-1,1]){ellipsoid(figure,bronze,side*.45,2.25,0,.19,.23,.19);limb(figure,bronze,[side*.46,2.25,0],[side*.49,1.82,.06],.17,.135);limb(figure,bronze,[side*.49,1.82,.06],[side*.17,1.95,.39],.135,.10);ellipsoid(figure,bronze,side*.17,1.95,.39,.12,.15,.12,'Folded hands')}
 // Stylized folds add definition without loading another large asset.
 for(const side of [-1,1])for(let i=0;i<3;i++){const fold=limb(figure,darkBronze,[side*(.12+i*.10),1.18,.25],[side*(.06+i*.08),2.10,.30],.022,.014);fold.name='Bronze garment fold'}
 const bushMat=mat(0x335d36),flowerMat=mat(0xf1bb5f),plants=[]
 for(const p of outline.filter((_,i)=>i%3===0)){const dx=C.x-p.x,dz=C.z-p.z,l=Math.hypot(dx,dz)||1,x=p.x+dx/l*2.7,z=p.z+dz/l*2.7;if(islandClearance(x,z)<-.8&&Math.hypot(x-C.x,z-C.z)>5.3)plants.push({x,z})}
 const foliage=new THREE.InstancedMesh(sphere,bushMat,plants.length),flowers=new THREE.InstancedMesh(sphere,flowerMat,plants.length)
 plants.forEach((p,i)=>{const y=roadHeight(p.x,p.z)+.20;dummy.position.set(p.x,y+.48,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(.9,.62,.88);dummy.updateMatrix();foliage.setMatrixAt(i,dummy.matrix);dummy.position.y=y+.97;dummy.scale.set(.24,.20,.24);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix)})
 foliage.computeBoundingSphere();flowers.computeBoundingSphere();root.add(foliage,flowers)
 // Same planted divider continues down the city-side four-lane approach.
 const hedge=[],verts=[],tri=[]
 for(const [a,b] of CITY_NH_MEDIAN_RANGES){
  const n=Math.ceil((b-a)/2),start=verts.length/3
  for(let i=0;i<=n;i++){const z=a+(b-a)*i/n;for(const x of [602-.84,602+.84])verts.push(x,roadHeight(x,z)+.10,z);if(i<n){const j=start+i*2;tri.push(j,j+2,j+1,j+1,j+2,j+3)}}
  for(let z=a+2;z<b-2;z+=4)hedge.push({x:602,z})
 }
 const medianGeo=new THREE.BufferGeometry();medianGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));medianGeo.setIndex(tri);medianGeo.computeVertexNormals()
 const median=new THREE.Mesh(medianGeo,grass);median.name='City NH316 planted median';root.add(median)
 const hedges=new THREE.InstancedMesh(sphere,bushMat,hedge.length);hedges.name='Continuous planted divider shrubs'
 hedge.forEach((p,i)=>{dummy.position.set(p.x,roadHeight(p.x,p.z)+.48,p.z);dummy.rotation.set(0,0,0);dummy.scale.set(.65,.46,.8);dummy.updateMatrix();hedges.setMatrixAt(i,dummy.matrix)});hedges.computeBoundingSphere();root.add(hedges)
 return root
}
