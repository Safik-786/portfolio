import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createVegetation} from '../vegetation.js'
import {DASIA_CENTER as C,DASIA_PARKING as P,DASIA_LENGTH,DASIA_HEIGHT,DASIA_ROADSIDE_GATE_DISTANCE,dasiaAt} from './dasiaRoute.js'
const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.86,...extra})
export function makeDasiaScene(parent){
 const root=new THREE.Group();root.name='Nirmala Bauri gate and Baligaon visitor precinct';parent.add(root)
 const m={grass:material(0x849b64),field:material(0xa5ad6b),road:material(0x555b5e),soil:material(0xb6a68b),paint:material(0xf6ecd8),pink:material(0xd9aa90),pale:material(0xf0d9c1),dark:material(0x83634e),stone:material(0xb18c6d),black:material(0x39332f),red:material(0xb54c3a),gold:material(0xd4ab53,{metalness:.4}),marble:material(0xe4dfd2),trim:material(0xac937c),water:material(0x4e8885,{roughness:.29,metalness:.15}),leaf:material(0x57783d),lotus:material(0xe9a5ab)}
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24),sphere=new THREE.SphereGeometry(1,12,8),ring=new THREE.TorusGeometry(1,.07,8,24),veg=typeof window!=='undefined'?createVegetation():{add(){},release(){}}
 let released=false;const textures=[],assetCache=new Map()
 const box=(g,mat,x,y,z,w,h,d,name='')=>{const o=new THREE.Mesh(cube,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const col=(g,mat,x,y,z,r,h,name='')=>{const o=new THREE.Mesh(cyl,mat);o.position.set(x,y,z);o.scale.set(r,h,r);o.name=name;g.add(o);return o}
 const ball=(g,mat,x,y,z,w,h,d,name='')=>{const o=new THREE.Mesh(sphere,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 const ground=(g,mat,x,z,w,d,y,name)=>box(g,mat,x,y-.075,z,w,.15,d,name)
 const group=new THREE.Group();group.name='Bhakta Dasia Pitha public temple architecture';root.add(group)
 const batches=new Map()
 function ribbon(left,right,y,mat,from=0,to=DASIA_LENGTH,step=4){
  const pos=[],idx=[],n=Math.ceil((to-from)/step)
  for(let i=0;i<=n;i++){for(const offset of [left,right]){const p=dasiaAt(from+(to-from)*i/n,offset);pos.push(p.x-C.x,y,p.z-C.z)}if(i<n){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const a=batches.get(mat)||[];a.push(g);batches.set(mat,a)
 }
 ribbon(-55,55,-.1,m.field,0,DASIA_LENGTH,14);ribbon(-15,15,-.075,m.grass,0,DASIA_LENGTH,9)
 ribbon(-4.7,4.7,.025,m.soil);ribbon(-3.4,3.4,.05,m.road,0,DASIA_LENGTH,2)
 for(const side of [-1,1])ribbon(side*3.18-.045,side*3.18+.045,.059,m.paint)
 for(let d=20;d<DASIA_LENGTH-14;d+=13)ribbon(-.045,.045,.06,m.paint,d,d+3,3)
 for(const [mat,list] of batches){mat.side=THREE.DoubleSide;const mesh=new THREE.Mesh(mergeGeometries(list),mat);mesh.name=mat===m.road?'Mapped Baligaon village public road':'Fields, road verge and paint';root.add(mesh);list.forEach(g=>g.dispose())}
 // Distinct roadside entrance arch, interpreted from reports of the gate
 // west of the highway. Both supports are off the drivable carriageway.
 const gp=dasiaAt(DASIA_ROADSIDE_GATE_DISTANCE),arch=new THREE.Group();arch.name='Nirmala Dasia Bauri roadside entrance arch';arch.position.set(gp.x-C.x,0,gp.z-C.z);arch.rotation.y=gp.heading;root.add(arch)
 for(const x of [-4.65,4.65]){box(arch,m.stone,x,.2,0,1.32,.4,1.32,'Gateway grounded foot');box(arch,m.pale,x,2.75,0,.98,5.5,.96,'Roadside gate column');for(const y of [.55,4.8,5.25])box(arch,m.dark,x,y,0,1.15,.21,1.12,'Gateway decorative course')}
 box(arch,m.pink,0,5.83,0,10.6,.68,1.1,'Clear overhead landmark sign beam')
 for(let i=0;i<5;i++)box(arch,m.pink,0,6.22+i*.18,0,10.8-i*1.3,.19,1.55-i*.18,'Layered gate crown')
 col(arch,m.red,0,7.2,0,.26,.62,'Gate finial')
 function sign(g,title,x,y,z,width,height,rot=0){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas');c.width=1024;c.height=192;const ctx=c.getContext('2d');if(!ctx)return
  ctx.fillStyle='#7e4532';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff0cb';ctx.font='bold 60px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,512,96,980)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex)
  const o=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex}));o.position.set(x,y,z);o.rotation.y=rot;g.add(o)
 }
 sign(arch,'BHAKTA DASIA BAURI PITHA',0,5.82,.56,9.4,.49)
 sign(arch,'BHAKTA DASIA BAURI PITHA',0,5.82,-.56,9.4,.49,Math.PI)
 for(const offset of [-8,8]){const p=dasiaAt(DASIA_ROADSIDE_GATE_DISTANCE,offset);veg.add(root,'palm',p.x-C.x,0,p.z-C.z,7,offset,true)}
 // Broad courtyard with a separate parking approach and paved gateway.
 ground(root,m.road,(P.minX+P.maxX)/2-C.x,(P.minZ+P.maxZ)/2-C.z,P.maxX-P.minX,P.maxZ-P.minZ,.058,'Public visitor parking')
 for(let z=P.minZ+1.5;z<P.maxZ-1;z+=3.05)box(root,m.paint,P.maxX-C.x-3.2,.065,z-C.z,5.4,.014,.08,'Visitor parking markings')
 ground(group,m.marble,0,0,49,49,.08,'Stone tiled public courtyard')
 ground(group,m.marble,31,0,14,11,.08,'Public entrance approach')
 for(let a=-24;a<=24;a+=2){box(group,m.trim,a,.085,0,.017,.01,48);box(group,m.trim,0,.085,a,48,.01,.017)}
 for(const z of [-25,25]){box(group,m.pale,0,1.21,z,50,2.42,.7,'Boundary wall');box(group,m.pink,0,2.47,z,50,.18,.97)}
 box(group,m.pale,-25,1.21,0,.7,2.42,50,'West compound wall')
 for(const z of [-13.5,13.5])box(group,m.pale,25,1.21,z,.7,2.42,23,'East compound wall')
 for(const z of [-2.55,2.55]){box(group,m.stone,25,1.8,z,1.4,3.6,1.1,'Public temple gate jamb');box(group,m.pink,25,3.55,z,1.6,.22,1.3)}
 box(group,m.pink,25,3.85,0,1.65,.5,6.5,'Public temple gate header');for(let i=0;i<5;i++)box(group,m.pale,25,4.16+i*.18,0,1.8-i*.21,.18,6.7-i*.8,'Gate cornice')
 sign(group,'DASIA PITHA',25.85,3.85,0,4.0,.37,Math.PI/2)
 // Reference: rose-toned shikhara above a low flat canopy, grounded
 // tan masonry columns and carved bands. Main 55ft x 25ft approximate.
 const main=-11,w=25*.3048
 box(group,m.dark,main,.40,0,w+2.1,.8,w+2.1,'Dressed plinth')
 box(group,m.pink,main,2.64,0,w,3.68,w,'Rose temple ashlar base')
 for(const y of [.88,1.4,2.15,3.25,4.42])box(group,m.stone,main,y,0,w+.22,.16,w+.22,'Plinth moulding')
 const y0=4.48,y1=14.5
 for(let i=0;i<42;i++){
  const t=i/42,half=w/2*(1-.68*t**2.25),h=(y1-y0)/42,y=y0+(i+.5)*h
  box(group,i%7===0?m.stone:m.pink,main,y,0,half*2,h+.013,half*2,'Curved rose shikhara stone course')
  for(const s of [-1,1])for(const k of [-.64,0,.64]){
   box(group,m.stone,main+s*(half+.07),y,half*k,.19,h+.012,half*.30,'Vertical temple ratha');box(group,m.stone,main+half*k,y,s*(half+.07),half*.30,h+.012,.19,'Vertical temple ratha')
  }
 }
 col(group,m.stone,main,14.56,0,1.15,.20,'Crown neck')
 ball(group,m.pink,main,15.05,0,1.83,.43,1.83,'Ribbed rose amalaka')
 for(let i=0;i<36;i++){let a=i*Math.PI*2/36;ball(group,m.pink,main+Math.cos(a)*1.59,15.05,Math.sin(a)*1.59,.21,.43,.21,'Amalaka rib')}
 col(group,m.dark,main,15.69,0,.32,.48,'Crown stem')
 ball(group,m.gold,main,DASIA_HEIGHT-.26,0,.26,.26,.26,'Main tower finial')
 // Canopied front hall exterior with detailed sandstone pillars. Public
 // courtyard can be explored; door and shrine stair are not pass-through.
 // Fill the original 20cm unsupported gap beneath the raised floor.
 box(group,m.stone,-2,.18,0,20.5,.20,15.8,'Grounded pavilion masonry foundation')
 ground(group,m.marble,-2,0,20.5,15.8,.43,'Raised pavilion floor')
 box(group,m.pink,-2,4.8,0,22,.4,17.0,'Low rose flat pavilion roof')
 for(let i=0;i<3;i++)box(group,m.pink,-2,5.10+i*.17,0,21.1-i*1.6,.18,16.2-i*1.5,'Pavilion roof tier')
 for(const x of [-12,-7,-2,3,8])for(const z of [-7.25,7.25]){
  box(group,m.stone,x,2.56,z,.72,4.3,.72,'Sandstone pavilion column')
  for(const y of [.60,.85,4.47,4.70])box(group,m.dark,x,y,z,.96,.19,.96,'Carved column capital and foot')
 }
 for(let x=-12;x<=8;x+=.45)for(const z of [-8.25,8.25])ball(group,m.gold,x,4.69,z,.14,.13,.09,'Carved floral exterior fascia')
 box(group,m.black,-6.75,2.36,0,.1,2.8,2.17,'Closed sacred doorway')
 for(let i=0;i<22;i++)box(group,m.stone,-5.5+i*.238,.8-(i+.5)*.033,0,.25,Math.max(.09,.8-i*.033),3.3,'Ceremonial stone staircase')
 // Tulsi beds and the documented lotus-pond tradition are interpreted
 // landscape elements in the public garden, not exact private layouts.
 ground(group,m.dark,-11,16,14,12,.11,'Grounded lotus pond bed')
 // Four joined masonry sides, with a dressed cap above the actual water.
 // Keep the interpreted garden feature inside its existing exclusion bounds.
 for(const z of [10.35,21.65]){
  box(group,m.stone,-11,.215,z,14,.21,.7,'Lotus pond retaining wall')
  box(group,m.trim,-11,.355,z,14,.07,.7,'Lotus pond dressed cap')
 }
 for(const x of [-17.65,-4.35]){
  box(group,m.stone,x,.215,16,.7,.21,10.6,'Lotus pond retaining wall')
  box(group,m.trim,x,.355,16,.7,.07,10.6,'Lotus pond dressed cap')
 }
 box(group,m.water,-11,.12,16,12.6,.02,10.6,'Gotha Gadia inspired recessed lotus pond')
 for(let i=0;i<25;i++){
  const x=-16.7+(i%5)*2.45,z=11.8+Math.floor(i/5)*2.13;ball(group,m.leaf,x,.165,z,.38,.025,.36,'Lotus leaf')
  if(i%3===0)for(let j=0;j<6;j++){const a=j*Math.PI/3;ball(group,m.lotus,x+Math.cos(a)*.1,.23,z+Math.sin(a)*.1,.09,.075,.09,'Lotus bloom')}
 }
 for(const x of [-15,-11,-7])for(const z of [-18,-14]){box(group,m.stone,x,.19,z,2.0,.38,2.0,'Tulsi garden planter');for(let j=0;j<7;j++)ball(group,m.leaf,x+Math.sin(j)*.55,.59,z+Math.cos(j)*.55,.3,.34,.3,'Tulsi garden foliage')}
 for(const [x,z] of [[-21,-21],[18,-20],[20,20],[-21,20]])veg.add(group,'palm',x,.08,z,7.5,x*z,true)
 const garage=new GLTFLoader()
 function fitAsset(url,g,w,h,d){
  if(typeof window==='undefined')return
  let promise=assetCache.get(url)
  if(!promise){promise=garage.loadAsync(url).then(data=>data.scene).catch(()=>null);assetCache.set(url,promise)}
  promise.then(scene=>{if(!scene)return;if(released){scene.traverse(o=>o.geometry?.dispose());return}
   const mesh=scene.clone(true);mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());const pivot=new THREE.Group();pivot.position.set(-c.x,-b.min.y,-c.z);pivot.add(mesh);const scale=new THREE.Group();scale.scale.set(w/s.x,h/s.y,d/s.z);scale.add(pivot);g.add(scale)
  })
 }
 for(const z of [-8,11]){const shop=new THREE.Group();shop.name='Baligaon flower and puja stall';shop.position.set(32,.08,z);shop.rotation.y=-Math.PI/2;group.add(shop)
  fitAsset(new URL('../assets/flowers.glb',import.meta.url).href,shop,3.3,2.7,2.5)
  box(shop,m.stone,0,.85,1.15,2.7,.2,.56,'Flower counter')
  for(let i=0;i<11;i++)ball(shop,i%3===0?m.lotus:m.gold,-1.15+i*.23,1.02,1.15,.12,.13,.13,'Flower bouquet')
  sign(shop,'PHULA · PUJA',0,2.32,1.35,2.6,.35)
 }
 for(const z of [-6,11]){const g=new THREE.Group();g.name='Parked visitor car';g.position.set(49,.065,z);g.rotation.y=Math.PI/2;group.add(g);fitAsset(new URL('../assets/sedan.glb',import.meta.url).href,g,1.85,1.48,4.35)}
 // Instance repeated masonry and landscaping ornaments, with bounded draws.
 root.updateMatrixWorld(true);const list=new Map(),inverse=group.matrixWorld.clone().invert()
 group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||![cube,cyl,sphere,ring].includes(o.geometry))return;const k=o.geometry.id+':'+o.material.id,a=list.get(k)||[];a.push(o);list.set(k,a)})
 for(const a of list.values()){if(a.length<3)continue;const inst=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);inst.name='Batched '+a[0].name;a.forEach((o,i)=>{inst.setMatrixAt(i,inverse.clone().multiply(o.matrixWorld));o.removeFromParent()});inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();group.add(inst)}
 return {root,group,arch,setOrigin(origin){root.position.set(C.x-origin.x,0,C.z-origin.z)},release(){released=true;veg.release();root.removeFromParent();const ge=new Set(),ma=new Set(),tx=new Set(textures);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ma.add(m);for(const v of Object.values(m))if(v?.isTexture)tx.add(v)}});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());tx.forEach(t=>t.dispose())}}
}
