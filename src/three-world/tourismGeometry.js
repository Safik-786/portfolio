import {isAppleMobile} from './deviceProfile.js'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {TOURISM_MARKETS,TOURISM_PARKING,sitePoint} from './tourismLayout.js'

const assetUrls={
 tea:new URL('./assets/tea.glb',import.meta.url).href,
 flower:new URL('./assets/flowers.glb',import.meta.url).href,
 sedan:new URL('./assets/sedan.glb',import.meta.url).href,
 suv:new URL('./assets/suv.glb',import.meta.url).href,
}
const frontHeading=s=>s.axis?-s.side*Math.PI/2:s.side===-1?0:Math.PI
const bounds=(x,z,w,d,h)=>{const c=Math.abs(Math.cos(h)),s=Math.abs(Math.sin(h)),a=(w*c+d*s)/2,b=(w*s+d*c)/2;return [x-a,x+a,z-b,z+b]}
export function makeTourismGeometry(parent,{heightAt,vegetation=null,loader=new GLTFLoader()}){
 const root=new THREE.Group();root.name='Odisha roadside visitor markets and parking';parent.add(root)
 const obstacle=[],markets=[],parking=[],models=new Map(),pending=new Map(),textures=[],ownedMats=[],ownedGeo=[]
 let released=false
 const material=(color,extra={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.78,...extra});ownedMats.push(m);return m}
 const geo=new THREE.BoxGeometry(),flowerGeo=new THREE.IcosahedronGeometry(1,1),stemGeo=new THREE.CylinderGeometry(.04,.05,1,7),basketGeo=new THREE.CylinderGeometry(.45,.35,.32,12);ownedGeo.push(geo,flowerGeo,stemGeo,basketGeo)
 const paving=material(0xbdb4a1),wood=material(0x765138),basket=material(0x9e7843),leaves=material(0x4f7738),flowers=[0xf5a21f,0xe87522,0xf8e08c,0xd73e62,0xe7ece0].map(c=>material(c))
 function box(g,m,x,y,z,w,h,d,name){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 function patch(g,r){const pos=[],idx=[],nx=Math.ceil(r.maxX-r.minX),nz=Math.ceil(r.maxZ-r.minZ)
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=r.minX+(r.maxX-r.minX)*i/nx,z=r.minZ+(r.maxZ-r.minZ)*j/nz;pos.push(x,heightAt(x,z)+.045,z)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setIndex(idx);geom.computeVertexNormals();ownedGeo.push(geom)
  const p=new THREE.Mesh(geom,paving);p.name='Ground-following vendor pedestrian forecourt';g.add(p)
 }
 function attachModel(kind,container,w,h,d){
  const place=(model)=>{
   if(released)return
   const clone=model.clone(true);clone.updateMatrixWorld(true)
   const b=new THREE.Box3().setFromObject(clone),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3())
   if(size.x<=.001||size.y<=.001||size.z<=.001)return
   const pivot=new THREE.Group();pivot.position.set(-c.x,-b.min.y,-c.z);pivot.add(clone)
   const scale=new THREE.Group();scale.scale.set(w/size.x,h/size.y,d/size.z);scale.add(pivot);container.add(scale);scale.name='CC0 '+kind+' fitted model'
  }
  if(models.has(kind)){place(models.get(kind));return}
  if(pending.has(kind)){pending.get(kind).push(place);return}
  pending.set(kind,[place])
  // Browser asset loader; skipped in Node geometry tests unless injected.
  if(typeof window==='undefined'&&loader instanceof GLTFLoader)return
  loader.load(kind==='tea'&&isAppleMobile()?new URL('./assets/tea-ios.glb',import.meta.url).href:assetUrls[kind],gltf=>{if(released){dispose(gltf.scene);return}models.set(kind,gltf.scene);const jobs=pending.get(kind)??[];pending.delete(kind);jobs.forEach(fn=>fn(gltf.scene))},undefined,()=>pending.delete(kind))
 }
 function dispose(model){const geos=new Set(),mats=new Set(),texs=new Set();model.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)texs.add(v)}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());texs.forEach(t=>t.dispose())}
 function stallSign(g,name,isFlower){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');if(!ctx)return
  ctx.fillStyle=isFlower?'#9c4b23':'#244c42';ctx.fillRect(0,0,512,128);ctx.fillStyle='#f8e7c9';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name.toUpperCase(),256,64,480)
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture)
  const m=new THREE.MeshBasicMaterial({map:texture});ownedMats.push(m)
  const geom=new THREE.PlaneGeometry(2.5,.4);ownedGeo.push(geom);const board=new THREE.Mesh(geom,m);board.position.set(0,2.4,1.35);board.name=name+' sign';g.add(board)
 }
 function flowerDisplay(g,index){
  box(g,wood,0,.75,1.33,3.16,.15,.6,'Wooden flower display counter')
  for(let j=0;j<5;j++){
   const x=(j-2)*.58,b=new THREE.Mesh(basketGeo,basket);b.scale.set(.75,.68,.54);b.position.set(x,.9,1.32);g.add(b)
   for(let k=0;k<8;k++){const a=k*Math.PI*2/8,flower=new THREE.Mesh(flowerGeo,flowers[(j+index)%flowers.length]);flower.scale.set(.10,.075,.10);flower.position.set(x+Math.cos(a)*.17,1.06+((k%3)*.035),1.32+Math.sin(a)*.13);g.add(flower)}
   // Hanging marigold garlands in front of the counter and canopy.
   const count=12,mesh=new THREE.InstancedMesh(flowerGeo,flowers[(j+index)%2],count),dummy=new THREE.Object3D()
   for(let k=0;k<count;k++){dummy.position.set(x+.08*Math.sin(k*.55),2.20-k*.082,1.32);dummy.scale.set(.065,.065,.065);dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix)}
   mesh.instanceMatrix.needsUpdate=true;mesh.name='Marigold flower garland';g.add(mesh)
  }
 }
 for(const [index,m] of TOURISM_MARKETS.entries()){
  const s=m.site,g=new THREE.Group();g.name=s.name+' visitor stalls';root.add(g);patch(g,m.rect)
  const h=frontHeading(s)
  for(const [i,p] of m.stalls.entries()){
   const container=new THREE.Group();container.name=p.name+' roadside shop';container.position.set(p.x,heightAt(p.x,p.z)+.045,p.z);container.rotation.y=h;g.add(container)
   const isFlower=p.kind==='flower',kind=p.kind==='tea'?'tea':'flower'
   attachModel(kind,container,3.6,2.8,2.65)
   stallSign(container,p.name,isFlower);if(isFlower)flowerDisplay(container,i)
   obstacle.push(bounds(p.x,p.z,3.65,3.05,h))
  }
  for(const [i,t] of m.trees.entries()){
   vegetation?.add(g,s.id==='coastal'?'palm':'street',t.x,heightAt(t.x,t.z),t.z,s.id==='coastal'?5.7:5.1+(i%2)*.65,index*.8+i,true)
   obstacle.push(bounds(t.x,t.z,.78,.78,0))
  }
  markets.push({site:s,group:g,stalls:m.stalls,trees:m.trees})
 }
 for(const [i,p] of TOURISM_PARKING.entries()){
  const g=new THREE.Group();g.name=p.site.name+' public visitor parking';root.add(g)
  const h=frontHeading(p.site)+Math.PI
  for(const b of p.bays.filter(b=>b.occupied)){
   const container=new THREE.Group();container.name='Parked visitor '+(b.i===3?'SUV':'sedan');container.position.set(b.x,heightAt(b.x,b.z)+.098,b.z);container.rotation.y=h;g.add(container)
   attachModel(b.i===3?'suv':'sedan',container,1.84,b.i===3?1.78:1.48,4.35)
   obstacle.push([b.rect.minX,b.rect.maxX,b.rect.minZ,b.rect.maxZ])
  }
  // Parking sign is set behind the bays, never in the maneuvering aisle.
  const t=sitePoint(p.site,p.site.park+8.0,23.5),sign=new THREE.Group();sign.position.set(t.x,heightAt(t.x,t.z),t.z);sign.rotation.y=frontHeading(p.site);g.add(sign)
  const post=material(0x58706f),blue=material(0x1b4c76);box(sign,post,0,.91,0,.09,1.82,.09,'Parking sign pole');box(sign,blue,0,1.82,0,.55,.55,.09,'Visitor parking sign')
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=128;c.height=128;const ctx=c.getContext('2d');if(ctx){ctx.fillStyle='#1b4c76';ctx.fillRect(0,0,128,128);ctx.fillStyle='white';ctx.font='bold 94px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',64,68);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);const m=new THREE.MeshBasicMaterial({map:tex});ownedMats.push(m);const ge=new THREE.PlaneGeometry(.52,.52);ownedGeo.push(ge);const plane=new THREE.Mesh(ge,m);plane.position.set(0,1.82,.05);sign.add(plane)}}
  obstacle.push(bounds(t.x,t.z,.15,.15,0));parking.push({site:p.site,group:g,bays:p.bays})
 }
 return {root,obstacle,markets,parking,release(){released=true;root.removeFromParent();for(const model of models.values())dispose(model);ownedGeo.forEach(g=>g.dispose());ownedMats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());pending.clear()}}
}
