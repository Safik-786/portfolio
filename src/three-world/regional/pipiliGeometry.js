import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createVegetation} from '../vegetation.js'
import {PIPILI_CENTER as C,PIPILI_LENGTH,PIPILI_MARKET_START,PIPILI_MARKET_END,PIPILI_SHOPS,PIPILI_TREES,PIPILI_PARK_FRAME,PIPILI_PARKED,pipiliAt} from './pipiliRoute.js'
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.88,...extra})
const palettes=[
 ['#a51f36','#f6b842','#e8d4a7','#173e55'],['#193b60','#eeaa29','#b52643','#faf0cb'],
 ['#236f5a','#f9cd62','#a83348','#f4e9cf'],['#9d3f15','#f4c267','#23485a','#f7e8c5'],
 ['#572f65','#e4a651','#e3d7ba','#367d72'],['#252831','#f4d266','#b53b36','#f7e9c7'],
]
function appliqueTexture(palette,variant){
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas');c.width=512;c.height=512;const ctx=c.getContext('2d');if(!ctx)return null
 const [base,accent,light,contrast]=palette,disc=(x,y,r,color)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
 ctx.fillStyle=base;ctx.fillRect(0,0,512,512)
 // Original symmetrical cloth motifs: nested borders, stitched diamonds,
 // petals, mirror-work dots. No copied commercial textile pattern.
 for(const [inset,width,color] of [[9,13,accent],[28,5,light],[44,11,contrast],[60,4,accent]]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(inset,inset,512-2*inset,512-2*inset)}
 for(let i=0;i<16;i++)for(const rotate of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  ctx.save();ctx.translate(256,256);ctx.rotate(rotate);const x=-196+i*26,y=-192
  ctx.fillStyle=i%2?accent:light;ctx.beginPath();ctx.moveTo(x,y-10);ctx.lineTo(x+9,y);ctx.lineTo(x,y+10);ctx.lineTo(x-9,y);ctx.closePath();ctx.fill();ctx.restore()
 }
 const rosette=(x,y,r,n)=>{ctx.save();ctx.translate(x,y)
  for(let i=0;i<n;i++){ctx.save();ctx.rotate(i*2*Math.PI/n);ctx.fillStyle=i%2?accent:light;ctx.beginPath();ctx.ellipse(0,-r*.62,r*.19,r*.39,0,0,Math.PI*2);ctx.fill();ctx.restore()}
  disc(0,0,r*.32,contrast);disc(0,0,r*.19,accent);disc(0,0,r*.075,'#fff1ca');ctx.restore()}
 if(variant%3===0){rosette(256,256,130,12);for(const x of [119,393])for(const y of [119,393])rosette(x,y,35,8)}
 else if(variant%3===1){for(const x of [157,355])for(const y of [157,355])rosette(x,y,63,8);rosette(256,256,75,10)}
 else{
  // A paired stylized peacock motif with scalloped tails.
  for(const side of [-1,1]){ctx.save();ctx.translate(256+side*83,252);ctx.scale(side,1)
   for(let j=0;j<7;j++){ctx.save();ctx.rotate(-1.05+j*.35);ctx.fillStyle=j%2?accent:light;ctx.beginPath();ctx.ellipse(0,-78,17,51,0,0,Math.PI*2);ctx.fill();disc(0,-104,6,contrast);ctx.restore()}
   ctx.fillStyle=contrast;ctx.beginPath();ctx.ellipse(0,15,33,48,-.45,0,Math.PI*2);ctx.fill();ctx.lineWidth=17;ctx.strokeStyle=contrast;ctx.beginPath();ctx.moveTo(10,-8);ctx.quadraticCurveTo(37,-23,32,-53);ctx.stroke();disc(32,-56,13,accent);disc(37,-58,3,'#111');ctx.restore()
  }rosette(256,365,42,8)
 }
 for(let i=0;i<20;i++){const a=i*Math.PI/10;disc(256+Math.cos(a)*160,256+Math.sin(a)*160,3.2,light)}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;return tex
}
export function makePipiliScene(parent){
 const root=new THREE.Group();root.name='Pipili old town Chandua craft market';parent.add(root)
 const market=new THREE.Group();market.name='Pipili Chandua roadside shops';root.add(market)
 const m={field:mat(0x93a56a),soil:mat(0xaf9e83),road:mat(0x565a5b),walk:mat(0xc1baa9),line:mat(0xf0e8d3),cream:mat(0xe2d1af),brick:mat(0xac6852),wood:mat(0x775033),iron:mat(0x3b4345,{metalness:.35}),dark:mat(0x56453a),gold:mat(0xcb9a45,{metalness:.4}),roof:mat(0x847c72),glass:mat(0xc3d7ce,{roughness:.25}),shade:mat(0x5f685e),signFrame:mat(0x514c42),signFace:mat(0x254940)}
 const walls=[0xe7d7b7,0xcba98d,0xc2c9b2,0xe3c0a6,0xb5c5bd,0xe0d0af].map(c=>mat(c)),textures=palettes.map((p,i)=>appliqueTexture(p,i)),cloth=palettes.map((p,i)=>mat(textures[i]?0xffffff:p[0],{map:textures[i],side:THREE.DoubleSide,roughness:.97})),solid=palettes.map(p=>mat(p[1]))
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,14),cone=new THREE.ConeGeometry(1,.58,20,1,true),lamp=new THREE.CylinderGeometry(.66,.86,1,16,1,true),torus=new THREE.TorusGeometry(1,.055,6,20),sphere=new THREE.SphereGeometry(1,10,6),fabric=new THREE.PlaneGeometry(1,1,12,10),signPanel=new THREE.PlaneGeometry(1,1)
 const arr=fabric.attributes.position;for(let i=0;i<arr.count;i++){const x=arr.getX(i),y=arr.getY(i);arr.setZ(i,.045*Math.sin(x*19+y*4)*(.55-y))}fabric.computeVertexNormals()
 const veg=typeof window!=='undefined'?createVegetation():{add(){},release(){}},extraTex=[],cache=new Map();let released=false
 const mesh=(g,geo,material,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const box=(g,material,x,y,z,w,h,d,name)=>mesh(g,cube,material,x,y,z,w,h,d,name)
 const column=(g,material,x,y,z,w,h,name)=>mesh(g,cyl,material,x,y,z,w,h,w,name)
 const ground=(g,material,x,z,w,d,y,name)=>box(g,material,x,y-.075,z,w,.15,d,name)
 const batches=new Map()
 function ribbon(l,r,y,material,from=0,to=PIPILI_LENGTH,step=4){
  const pos=[],idx=[],n=Math.ceil((to-from)/step)
  for(let i=0;i<=n;i++){const d=from+(to-from)*i/n;for(const side of [l,r]){const p=pipiliAt(d,side);pos.push(p.x-C.x,y,p.z-C.z)}if(i<n){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const a=batches.get(material)||[];a.push(g);batches.set(material,a)
 }
 ribbon(-44,44,-.09,m.field,0,PIPILI_LENGTH,13)
 ribbon(-4.8,4.8,.025,m.soil);ribbon(-3.5,3.5,.05,m.road,0,PIPILI_LENGTH,2)
 const start=PIPILI_MARKET_START+9,end=PIPILI_MARKET_END
 for(const side of [-1,1]){ribbon(side*3.55,side*6.8,.08,m.walk,start,end,2);ribbon(side*3.45-.06,side*3.45+.06,.086,m.line,start,end,2)}
 for(let d=20;d<PIPILI_LENGTH-10;d+=12)ribbon(-.05,.05,.057,m.line,d,d+3,3)
 for(const [material,parts] of batches){material.side=THREE.DoubleSide;const model=new THREE.Mesh(mergeGeometries(parts),material);model.name=material===m.road?'Mapped old Pipili main road':'Market road sidewalk and verge';root.add(model);parts.forEach(g=>g.dispose())}
 // Crosswalks at multiple points connect the two commercial frontages.
 for(let d=start+28;d<end-12;d+=74){const p=pipiliAt(d),g=new THREE.Group();g.name='Market pedestrian crossing';g.position.set(p.x-C.x,0,p.z-C.z);g.rotation.y=p.heading;root.add(g);for(let i=-4;i<=4;i++)box(g,m.line,i*.73,.063,0,.36,.012,2.5,'Zebra crossing block')}
 const signs=new Map()
 function sign(parent,label,x,y,z,w,h){
  // Rigid framed fascia projects past the roof lip. The old sign reused
  // rippled cloth geometry at the roof plane, hiding parts of its lettering.
  let material=signs.get(label)
  if(!material&&typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=512;c.height=120;const ctx=c.getContext('2d')
   if(ctx){ctx.fillStyle='#254940';ctx.fillRect(0,0,512,120)
    ctx.strokeStyle='#dbca9d';ctx.lineWidth=2;ctx.strokeRect(7,7,498,106)
    ctx.fillStyle='#f3e6c8';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,60,478)
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;extraTex.push(tex)
    material=new THREE.MeshStandardMaterial({map:tex,roughness:.8});signs.set(label,material)}
  }
  box(parent,m.signFrame,x,y,z,w+.055,h+.055,.14,'Rigid artisan sign mount')
  mesh(parent,signPanel,material??m.signFace,x,y,z+.071,w,h,1,'Planar artisan shop sign')
 }
 function hanging(g,index,x,y,z,w,h,rot=0){const a=mesh(g,fabric,cloth[index%cloth.length],x,y,z,w,h,1,'Hand-appliqué cloth wall hanging');a.rotation.y=rot;return a}
 function umbrella(g,index,x,y,z,size){
  column(g,m.wood,x,y-.59,z,.037,1.45,'Traditional umbrella shaft')
  mesh(g,cone,cloth[index%cloth.length],x,y+.20,z,size,1.0,size,'Chandua decorative umbrella')
  const edge=mesh(g,torus,solid[index%solid.length],x,y-.09,z,size,size,.50,'Umbrella scalloped border');edge.rotation.x=Math.PI/2
  for(let i=0;i<10;i++){const a=i*Math.PI*2/10;mesh(g,sphere,solid[index%solid.length],x+Math.cos(a)*size,y-.13,z+Math.sin(a)*size,.063,.10,.063,'Cloth tassel')}
 }
 function shade(g,index,x,y,z){
  column(g,m.iron,x,y+.36,z,.012,.40,'Suspended lampshade wire')
  mesh(g,lamp,cloth[index%cloth.length],x,y,z,.31,.53,.31,'Hanging appliqué lantern')
  for(const yy of [-.28,.28]){const a=mesh(g,torus,solid[index%solid.length],x,y+yy,z,.26,.26,.18,'Lampshade cloth seam');a.rotation.x=Math.PI/2}
  mesh(g,sphere,solid[index%solid.length],x,y-.35,z,.035,.10,.035,'Lantern fringe')
 }
 const labels=['CHANDUA','APPLIQUÉ WORKS','CRAFT STUDIO','CLOTH UMBRELLAS','HANDMADE TEXTILES','ARTISAN WORKSHOP']
 for(const s of PIPILI_SHOPS){
  const g=new THREE.Group();g.name='Walk-in Pipili artisan shop '+s.index;g.position.set(s.x-C.x,0,s.z-C.z);g.rotation.y=s.heading;market.add(g)
  const i=s.index+(s.side===1?3:0),wall=walls[i%walls.length],h=3.2+(i%3)*.18
  ground(g,m.walk,0,0,s.width,s.depth,.08,'Level walk-in storefront floor')
  box(g,wall,0,h/2,-3.03,s.width,h,.23,'Plastered back wall')
  for(const x of [-3,3])box(g,wall,x,h/2,0,.22,h,6.10,'Shop masonry side wall')
  box(g,m.roof,0,h+.03,0,6.42,.24,6.4,'Terraced flat masonry shop roof')
  box(g,m.brick,0,h+.19,2.97,6.42,.29,.26,'Modest roofline cornice')
  for(const x of [-2.86,2.86]){box(g,m.wood,x,1.38,2.94,.20,2.76,.24,'Front structural shutter jamb');box(g,m.wood,x,.17,2.94,.34,.34,.34,'Front column footing')}
  box(g,m.wood,0,2.83,2.98,6.0,.27,.23,'Open shop lintel')
  box(g,cloth[i%cloth.length],0,2.96,3.13,5.7,.10,1.05,'Fabric shop sunshade')
  sign(g,labels[i%labels.length],0,h+.03,3.265,3.2,.38)
  // Open front and central aisle; goods at sides and counters behind it.
  box(g,m.wood,0,.56,-1.62,5.34,1.12,.80,'Handicraft counter')
  box(g,m.cream,0,1.13,-1.62,5.43,.09,.86,'Polished counter top')
  for(const x of [-2.25,2.25]){box(g,m.wood,x,.66,-.5,.54,1.32,2.24,'Display shelf');for(let k=0;k<3;k++)box(g,cloth[(i+k)%cloth.length],x,.65+k*.25,-.42,.52,.15,1.64,'Folded Chandua fabrics')}
  for(const [k,x] of [-1.8,0,1.8].entries()){hanging(g,i+k,x,2.17,-2.87,1.63,1.63)}
  for(const [k,x] of [-2.14,2.14].entries()){hanging(g,i+k+2,x,2.06,1.60,1.32,1.52);shade(g,i+k,x,2.51,2.46)}
  umbrella(g,i,-1.9,1.81,-.87,.80);umbrella(g,i+2,1.94,1.81,-.87,.78)
  for(let k=0;k<4;k++){const x=-1.85+k*1.2;box(g,cloth[(i+k+3)%cloth.length],x,1.26,-1.60,.95,.20,.62,'Folded applique cushion');box(g,m.wood,x,1.39,-1.60,.99,.07,.62,'Textile display tray')}
 }
 // Roadside public parking with real marked bays and static licensed cars.
 const parking=new THREE.Group();parking.name='Pipili visitor parking';parking.position.set(PIPILI_PARK_FRAME.x-C.x,0,PIPILI_PARK_FRAME.z-C.z);parking.rotation.y=PIPILI_PARK_FRAME.heading;market.add(parking)
 ground(parking,m.road,0,-.5,20,15,.057,'Visitor parking lot pavement')
 for(let i=-3;i<=3;i++){box(parking,m.line,i*3.2,.063,3.2,.08,.014,5.1,'Parking bay stripe')}
 box(parking,m.line,0,.063,5.7,19.2,.014,.08,'Parking end line')
 const loader=new GLTFLoader()
 function parkedAsset(g,kind){
  if(typeof window==='undefined')return
  const url=kind==='suv'?new URL('../assets/suv.glb',import.meta.url).href:new URL('../assets/sedan.glb',import.meta.url).href
  let promise=cache.get(url);if(!promise){promise=loader.loadAsync(url).then(x=>x.scene).catch(()=>null);cache.set(url,promise)}
  promise.then(scene=>{if(!scene)return;if(released){scene.traverse(o=>o.geometry?.dispose());return}
   const model=scene.clone(true);model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),c=bounds.getCenter(new THREE.Vector3()),pivot=new THREE.Group();pivot.position.set(-c.x,-bounds.min.y,-c.z);pivot.add(model);const scale=new THREE.Group();scale.scale.set(1.82/size.x,(kind==='suv'?1.75:1.45)/size.y,4.35/size.z);scale.add(pivot);g.add(scale)
  })
 }
 for(const [i,p] of PIPILI_PARKED.entries()){const g=new THREE.Group();g.name='Licensed parked visitor car';g.position.set(p.x-C.x,.076,p.z-C.z);g.rotation.y=p.heading;market.add(g);parkedAsset(g,i?'suv':'sedan')}
 for(const [i,p] of PIPILI_TREES.entries())veg.add(market,i%3===0?'palm':'street',p.x-C.x,.08,p.z-C.z,5.5+(i%2),i*.6,true)
 // Keep CPU overhead low: repeated shop pieces become instance batches
 // shared across the street, preserving actual open-front geometry.
 root.updateMatrixWorld(true);const groups=new Map(),inv=market.matrixWorld.clone().invert()
 market.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||![cube,cyl,cone,lamp,torus,sphere,fabric,signPanel].includes(o.geometry))return;const key=o.geometry.id+':'+o.material.id,a=groups.get(key)||[];a.push(o);groups.set(key,a)})
 for(const a of groups.values()){if(a.length<3)continue;const inst=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);inst.name='Batched '+a[0].name;a.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();market.add(inst)}
 return {root,market,setOrigin(origin){root.position.set(C.x-origin.x,0,C.z-origin.z)},release(){released=true;veg.release();root.removeFromParent();const ge=new Set(),ma=new Set(),tx=new Set([...textures.filter(Boolean),...extraTex]);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ma.add(m);for(const v of Object.values(m))if(v?.isTexture)tx.add(v)}});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());tx.forEach(t=>t.dispose())}}
}
