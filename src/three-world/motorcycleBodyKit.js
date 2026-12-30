import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Closed, curved automotive panels, not infinitely thin decal triangles.
// Dimensions are in metres, in the existing motorcycle chassis frame.
const textureSize=128
let carbonMaps=null
function weaveMaps(){
 if(carbonMaps)return carbonMaps
 const n=textureSize,base=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),height=new Float32Array(n*n)
 const h=(u,v)=>{const a=Math.sin(u*Math.PI*16),b=Math.cos(v*Math.PI*16),cross=Math.sin((u+v)*Math.PI*8);return a*b*.55+cross*.20}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,v=h(x/n,y/n),c=Math.round(35+v*9),off=i*4
  height[i]=v;base.set([c,c+2,c+4,255],off);rough.set([255,Math.round(88+v*16),0,255],off)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=(xx,yy)=>height[((yy+n)%n)*n+(xx+n)%n],nx=(a(x-1,y)-a(x+1,y))*.7,ny=(a(x,y-1)-a(x,y+1))*.7,l=Math.hypot(nx,ny,1)
  normal.set([Math.round((nx/l*.5+.5)*255),Math.round((ny/l*.5+.5)*255),Math.round((1/l*.5+.5)*255),255],(y*n+x)*4)
 }
 const tex=(data,srgb=false)=>{const t=new THREE.DataTexture(data,n,n);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
 carbonMaps={map:tex(base,true),normalMap:tex(normal),roughnessMap:tex(rough)}
 return carbonMaps
}
const carbon=new THREE.MeshPhysicalMaterial({name:'Woven satin carbon composite',...weaveMaps(),metalness:.02,roughness:1,clearcoat:.35,clearcoatRoughness:.31,normalScale:new THREE.Vector2(.34,.34)})
const edge=new THREE.MeshStandardMaterial({name:'Recessed black panel gasket',color:0x171b1e,metalness:.04,roughness:.82})
const boltMat=new THREE.MeshStandardMaterial({name:'Machined titanium kit fasteners',color:0xaeb5b8,metalness:1,roughness:.34})
const boltGeometry=new THREE.CylinderGeometry(.006,.009,.005,10)
boltGeometry.rotateZ(Math.PI/2)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// The contour consists of positive-X dimensions and (y,z) positions. Each
// mirror is a watertight three-ring shell with inset bevels and real thickness.
export function solidBikePanel(parent,side,contour,material,name,{thickness=.013,bevel=.008,edgeMaterial=edge}={}){
 const c=contour.reduce((acc,p)=>[acc[0]+p[0]/contour.length,acc[1]+p[1]/contour.length,acc[2]+p[2]/contour.length],[0,0,0])
 const n=contour.length,positions=[],uv=[],indices=[]
 for(let layer=0;layer<3;layer++)for(const p of contour){
  const dx=p[1]-c[1],dz=p[2]-c[2],d=Math.hypot(dx,dz)||1,k=layer===0?clamp(1-bevel/d,.72,.96):1
  const x=side*(p[0]+(layer===0?bevel*.65:layer===2?-thickness:0)),y=c[1]+dx*k,z=c[2]+dz*k
  positions.push(x,y,z);uv.push(z/.064,y/.064)
 }
 const at=(layer,i)=>layer*n+i
 const triangle=(a,b,c,desired)=>{
  const ay=positions[a*3+1],az=positions[a*3+2],by=positions[b*3+1],bz=positions[b*3+2],cy=positions[c*3+1],cz=positions[c*3+2]
  const sign=(by-ay)*(cz-az)-(bz-az)*(cy-ay)
  indices.push(...(sign*desired>=0?[a,b,c]:[a,c,b]))
 }
 const shape=contour.map(p=>new THREE.Vector2(p[1],p[2])),tri=THREE.ShapeUtils.triangulateShape(shape,[])
 for(const [a,b,d] of tri)triangle(a,b,d,side)
 const faceCount=indices.length
 // Orient ring quads with the contour's actual orientation and mirror.
 const ccw=THREE.ShapeUtils.area(shape)>0
 for(let layer=0;layer<2;layer++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=at(layer,i),b=at(layer,j),d=at(layer+1,i),e=at(layer+1,j)
  indices.push(...(ccw===(side>0)?[a,d,b,b,d,e]:[a,b,d,b,e,d]))
 }
 for(const [a,b,d] of tri)triangle(at(2,a),at(2,b),at(2,d),-side)
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox()
 geo.addGroup(0,faceCount,0);geo.addGroup(faceCount,indices.length-faceCount,1)
 const mesh=new THREE.Mesh(geo,[material,edgeMaterial]);mesh.name=name+' '+(side>0?'right':'left');mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
 return mesh
}
const bolt=(group,sign,p)=>{
 const m=new THREE.Mesh(boltGeometry,boltMat);m.position.set(sign*(p[0]+.008),p[1],p[2]);m.name='Recessed body-kit fastener';group.add(m);return m
}
const panel=(g,s,points,m,name,options)=>solidBikePanel(g,s,points,m,name,options)
export function makeMotorcycleBodyKit(body,{style,color,stripe,dark}){
 const group=new THREE.Group();group.name=style==='sport'?'BMW motorsport aero coachwork kit':style==='classic'?'Classic graphite touring body kit':'Z900 naked streetfighter body kit';body.add(group)
 const panels=[]
 for(const s of [-1,1]){
  if(style==='sport'){
   // Sculpted lower cowl and subtle composite splitter remain behind the
   // front wheel, preserving the existing steering sweep and ground clearance.
   panels.push(panel(group,s,[[.20,.43,-.30],[.268,.48,.04],[.282,.45,.31],[.25,.32,.34],[.16,.275,.17],[.14,.285,-.22]],color,'Painted integrated belly pan',{thickness:.022,bevel:.014}))
   panels.push(panel(group,s,[[.242,.36,-.20],[.272,.37,.12],[.253,.31,.29],[.168,.256,.17],[.15,.273,-.20]],carbon,'Carbon lower aero splitter',{thickness:.018,bevel:.012}))
   panels.push(panel(group,s,[[.293,.82,.10],[.305,.78,.23],[.27,.73,.41],[.265,.65,.31],[.289,.69,.12]],carbon,'Sculpted side intake surround',{thickness:.013}))
   panels.push(panel(group,s,[[.282,.79,-.17],[.295,.78,.08],[.285,.72,.14],[.244,.65,-.15]],stripe,'Blue aerodynamic side blade',{thickness:.011}))
   panels.push(panel(group,s,[[.138,.92,-.89],[.181,.89,-.68],[.166,.835,-.55],[.122,.86,-.79]],color,'Tail cowl bodywork',{thickness:.014}))
   for(const p of [[.268,.46,.08],[.257,.40,.273],[.287,.76,.16],[.171,.88,-.69]])bolt(group,s,p)
  }else if(style==='classic'){
   // A restrained classic kit: retain the exposed engine, round headlamp,
   // teardrop tank and rider silhouette; no sportbike fairing on this model.
   panels.push(panel(group,s,[[.158,.76,-.50],[.201,.75,-.34],[.207,.65,-.14],[.184,.55,-.23],[.15,.54,-.45]],color,'Graphite metal toolbox cover',{thickness:.02,bevel:.012}))
   panels.push(panel(group,s,[[.195,.735,-.40],[.208,.719,-.21],[.199,.695,-.15],[.191,.69,-.33]],stripe,'Copper side cover accent',{thickness:.007,bevel:.005}))
   panels.push(panel(group,s,[[.19,.968,-.19],[.196,.952,.04],[.191,.885,.09],[.172,.855,-.17]],edge,'Textured knee grip pad',{thickness:.013,bevel:.009}))
   panels.push(panel(group,s,[[.145,.38,-.20],[.174,.36,.15],[.162,.27,.23],[.133,.245,.03],[.135,.255,-.18]],dark,'Curved lower engine guard',{thickness:.018,bevel:.012}))
   for(const p of [[.198,.715,-.35],[.174,.575,-.27],[.168,.338,.12]])bolt(group,s,p)
  }else{
   // Exposed engine and radiator still visible: replace paper-like thin
   // accents with shaped, mechanically attached streetfighter shrouds.
   panels.push(panel(group,s,[[.201,.99,.36],[.292,.855,.33],[.281,.74,.17],[.192,.681,-.036],[.162,.843,.12]],color,'Thick angular radiator shroud',{thickness:.024,bevel:.014}))
   panels.push(panel(group,s,[[.296,.847,.309],[.287,.757,.18],[.219,.726,.055],[.242,.816,.215]],carbon,'Recessed carbon radiator insert',{thickness:.012,bevel:.009}))
   panels.push(panel(group,s,[[.16,.395,-.26],[.23,.42,.03],[.235,.40,.27],[.19,.285,.26],[.14,.25,-.05],[.135,.28,-.22]],dark,'Streetfighter short belly pan',{thickness:.022,bevel:.013}))
   panels.push(panel(group,s,[[.139,.958,-.90],[.197,.925,-.68],[.177,.855,-.54],[.147,.88,-.80]],color,'Sculpted angular rear cowl',{thickness:.016}))
   for(const p of [[.279,.835,.28],[.229,.392,.19],[.183,.913,-.69]])bolt(group,s,p)
  }
 }
 // Merge the closed shells by material (including gasket backs/beveled
 // edges). Keep per-panel audit metadata, but only one draw per surface finish.
 const descriptions=panels.map(mesh=>({name:mesh.name,bounds:mesh.geometry.boundingBox.clone(),vertices:mesh.geometry.attributes.position.count}))
 const batches=new Map()
 for(const mesh of panels){
  const geo=mesh.geometry.toNonIndexed()
  for(const slice of mesh.geometry.groups){
   const subset=new THREE.BufferGeometry()
   for(const key of ['position','normal','uv']){
    const attr=geo.attributes[key],start=slice.start*attr.itemSize,end=(slice.start+slice.count)*attr.itemSize
    subset.setAttribute(key,new THREE.BufferAttribute(attr.array.slice(start,end),attr.itemSize))
   }
   const material=mesh.material[slice.materialIndex],list=batches.get(material)??[];list.push(subset);batches.set(material,list)
  }
  geo.dispose();mesh.removeFromParent();mesh.geometry.dispose()
 }
 for(const [material,list] of batches){
  const merged=mergeGeometries(list,false);for(const geo of list)geo.dispose()
  const mesh=new THREE.Mesh(merged,material);mesh.name='Solid kit panels · '+material.name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
 }
 // Fasteners are instanced; panel count stays bounded with no new lights.
 const bolts=group.children.filter(o=>o.geometry===boltGeometry)
 if(bolts.length){const instances=new THREE.InstancedMesh(boltGeometry,boltMat,bolts.length);instances.name='Batched body-kit titanium fasteners';for(const [i,o] of bolts.entries()){o.updateMatrix();instances.setMatrixAt(i,o.matrix);o.removeFromParent()}instances.computeBoundingSphere();group.add(instances)}
 return {root:group,panels:descriptions,drawCalls:group.children.length}
}
