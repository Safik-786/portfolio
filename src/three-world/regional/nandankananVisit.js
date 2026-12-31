import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {NAND_ENTRY as O,NAND_PARK,NAND_LAKE,NAND_BOUNDARY,NAND_PEDESTRIAN_APPROACH,NAND_PATHS,NAND_STOPS,NAND_ROAD_NETWORK} from './nandankananRoute.js'
import {pointInRing,ringDistance} from './binduSagarGeometry.js'
import {pavedUnion,pavedRect,pavedDisk,pavedPrism} from './oldTownPavedUnion.js'
import {createOldTownUrban} from './oldTownUrban.js'
import {createVegetation} from '../vegetation.js'
import {OLD_TOWN_BBS,OLD_TOWN_EXIT} from './oldTownRoute.js'
import {RASULGARH_HIGHWAY_EXIT,RASULGARH_SQUARE} from './rasulgarhRoute.js'
import {makeIntercityRailYard} from '../intercity/intercityStationGeometry.js'
const local=(x,z)=>({x:x-O.x,z:z-O.z}),world=(x,z)=>({x:x+O.x,z:z+O.z}),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function segDist(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}
const pd=(x,z,pts)=>Math.min(...pts.slice(1).map((b,i)=>segDist(x,z,pts[i],b)))
const roadDistance=(x,z)=>Math.min(...NAND_ROAD_NETWORK.map(r=>pd(x,z,r.points)))
export const NAND_PUBLIC_PATH=[NAND_PARK,...NAND_PEDESTRIAN_APPROACH.flatMap(p=>p.slice(1))]
// An explicitly game-authored educational trail inside a fictional visitor
// gallery area. No actual animal enclosure or operational site is mapped.
export const NAND_FOREST_TRAIL=[O,...[[-23,-3],[-45,-20],[-66,-40],[-66,-91],[-115,-91],[-120,-100],[-140,-98],[-145,-86],[-131,-45],[-103,-43],[-76,-22],[-48,-3],[-31,0],[-23,-3]].map(([x,z])=>world(x,z))]
export const NAND_VIEWPOINT=world(-140,-98)
// Original slab footprints: the former separate boxes and twelve-sided
// cylinders had coincident top faces at every path joint. Keep their exact
// extent, with tile preferred only where the two paving surfaces overlap.
function nandPavingFootprints(points,width){
 const p=points.map(q=>local(q.x,q.z)),out=[]
 for(let i=1;i<p.length;i++)if(d(p[i-1],p[i])>1e-7)out.push(pavedRect(p[i-1],p[i],width,.04))
 for(const q of p)out.push(pavedDisk(q,width/2,12))
 return out
}
export function nandPavingPolygons(){
 const tile=[...nandPavingFootprints(NAND_PUBLIC_PATH,6.4),pavedDisk(local(NAND_VIEWPOINT.x,NAND_VIEWPOINT.z),5.4,12)]
 const stone=nandPavingFootprints(NAND_FOREST_TRAIL,6.2)
 const tilePieces=pavedUnion(tile),all=pavedUnion([...tile,...stone])
 return {tile,stone,tilePieces,stonePieces:all.slice(tilePieces.length)}
}
// The old rail already ended at the 31st angular point; supply that
// missing terminal post without narrowing or extending the existing opening.
export function nandViewpointRailPoints(){
 const v=local(NAND_VIEWPOINT.x,NAND_VIEWPOINT.z)
 return Array.from({length:14},(_,i)=>{const angle=(i+18)*Math.PI/16;return {x:v.x+5.1*Math.cos(angle),z:v.z+5.1*Math.sin(angle),angle}})
}
const meadow={x0:-111,x1:-75,z0:-82,z1:-51}
const inMeadow=(x,z,r=0)=>x>=meadow.x0-r&&x<=meadow.x1+r&&z>=meadow.z0-r&&z<=meadow.z1+r
const amenities=[{x:-7,z:8,w:4,h:2},{x:-17,z:8,w:4,h:2},{x:-30,z:-12,w:2,h:1.2},{x:-134,z:-91,w:2,h:1.2}]
export function nandWalkable(x,z,r=.28){
 const p=local(x,z)
 if(pointInRing(x,z,NAND_LAKE)||ringDistance(x,z,NAND_LAKE)<1.5+r||inMeadow(p.x,p.z,r)||amenities.some(a=>Math.abs(p.x-a.x)<a.w/2+r&&Math.abs(p.z-a.z)<a.h/2+r))return false
 return d({x,z},NAND_PARK)<7-r||pd(x,z,NAND_PUBLIC_PATH)<3.2-r||pd(x,z,NAND_FOREST_TRAIL)<3.1-r||d({x,z},NAND_VIEWPOINT)<5.2-r
}
const stopsFor=id=>NAND_STOPS[id].map(s=>({...s,name:s.id==='nandankanan'?'Nandankanan Zoological Park':s.name,walkable:s.id==='nandankanan'?nandWalkable:(x,z,r=.28)=>d({x,z},s.park)<8-r,walkHeight:()=>.08,inside:()=>false}))
const mat=(c,opts={})=>new THREE.MeshStandardMaterial({color:c,roughness:.82,...opts})
export function makeNandankananScene(parent,routeId='zoo-tour',{localOnly=false}={}){
 const root=new THREE.Group();root.name='Nandankanan forest and visitor district';parent.add(root)
 const earth=mat(0x9a9f76),tile=mat(0xd1c2a3),stone=mat(0xbca280),wood=mat(0x805d39),steel=mat(0x5a645b,{metalness:.48}),jade=mat(0x194d38),leaf=mat(0x5c7849),white=mat(0xe8e4d5),gold=mat(0xd8bb82),water=new THREE.MeshPhysicalMaterial({color:0x327d8b,roughness:.22,metalness:.12,clearcoat:.55,reflectivity:.45}),dark=mat(0x453a2a)
 const mats=[earth,tile,stone,wood,steel,jade,leaf,white,gold,water,dark],cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,12),batches=new Map(),textures=[],animalMixers=[],animalRoots=[],animalAssets=[],loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),vegetation=typeof document!=='undefined'?createVegetation():{add(){},release(){}}
 let released=false,age=0
 const add=(m,g)=>{if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
 function box(m,x,y,z,w,h,dep,angle=0){const g=cube.clone();g.scale(w,h,dep);g.rotateY(angle);g.translate(x,y,z);add(m,g)}
 function cyl(m,x,y,z,r,h){const g=round.clone();g.scale(r,h,r);g.translate(x,y,z);add(m,g)}
 function line(m,a,b,y,h,w){const dx=b.x-a.x,dz=b.z-a.z;box(m,(a.x+b.x)/2,y,(a.z+b.z)/2,Math.hypot(dx,dz)+.04,h,w,Math.atan2(-dz,dx))}
 function shape(r,y,m,name,hole=null){const sh=new THREE.Shape(r.map(q=>new THREE.Vector2(q.x-O.x,-(q.z-O.z))));if(hole)sh.holes.push(new THREE.Path(hole.map(q=>new THREE.Vector2(q.x-O.x,-(q.z-O.z)))));const g=new THREE.ShapeGeometry(sh),o=new THREE.Mesh(g,m);o.name=name;o.rotation.x=-Math.PI/2;o.position.y=y;root.add(o)}
 function sign(text,x,y,z,w,h,angle=Math.PI/2){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=192;const ctx=c.getContext('2d');ctx.fillStyle='#123c2d';ctx.fillRect(0,0,1024,192);ctx.fillStyle='#efe1bf';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 43px Arial';ctx.fillText(text,512,96,995);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});mats.push(m);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=angle;o.name=text;root.add(o)}
 const path=NAND_PATHS[routeId],ret=NAND_PATHS['zoo-to-station'],all=localOnly?[...NAND_LAKE,...NAND_PUBLIC_PATH,{x:NAND_PARK.x+750,z:NAND_PARK.z+150},{x:NAND_PARK.x+750,z:NAND_PARK.z-150}]:[...path.points,...ret.points,...NAND_LAKE],minX=Math.min(...all.map(q=>q.x))-160,maxX=Math.max(...all.map(q=>q.x))+160,minZ=Math.min(...all.map(q=>q.z))-160,maxZ=Math.max(...all.map(q=>q.z))+160
 shape([{x:minX,z:minZ},{x:maxX,z:minZ},{x:maxX,z:maxZ},{x:minX,z:maxZ}],-.045,earth,'City and forest terrain',NAND_LAKE)
 shape(NAND_LAKE,-.045,water,'Kanjia Lake · mapped shoreline')
 // A disjoint, continuous slab; no coplanar circles or duplicated top
 // faces, including the crossing of the visitor loop and viewing patio.
 const paving=nandPavingPolygons()
 for(const [m,pieces,name] of [[tile,paving.tilePieces,'Nandankanan continuous entrance and patio paving'],[stone,paving.stonePieces,'Nandankanan continuous forest trail paving']]){
  const geos=pieces.map(p=>pavedPrism(p,.08,0)).filter(g=>{if(g.index.count)return true;g.dispose();return false})
  if(geos.length){const mesh=new THREE.Mesh(mergeGeometries(geos),m);mesh.name=name;root.add(mesh);geos.forEach(g=>g.dispose())}
 }
 // Main entry pavilion, open central walkway, broad stone plinth, shaded
 // ticketing displays and green canopy styled for a wildlife destination.
 for(const s of [-1,1]){
  // The existing post bottoms previously ended 45mm above the terrain;
  // seat the column and rear post on shallow plinths outside the path.
  box(stone,.1,-.005,s*4.6,1.14,.10,1.14)
  box(stone,.1,2.0,s*4.6,1.0,4.0,1.0)
  box(white,.1,4.15,s*4.6,1.5,.30,1.5)
  box(white,.1,4.375,s*4.6,1.16,.19,1.16) // seated header bearing; overlaps both members
  box(jade,.1,1.9,s*4.6,1.16,1.6,1.16)
  box(stone,7,-.005,s*4.6,.50,.10,.50)
  box(steel,7,.063,s*4.6,.34,.036,.34)
  box(wood,7,2.25,s*4.6,.24,4.5,.24)
  box(wood,3.6,4.57,s*4.6,7.6,.36,.28) // the original soffit is unchanged; roof now supported
  box(jade,4.0125,4.7525,s*5.305,6.625,.225,.16) // inset fascia: no coplanar roof exterior or end overlaps
 }
 box(wood,7,4.57,0,.30,.36,9.46) // rear cross member links both existing posts into the roof
 box(jade,7.405,4.7525,0,.16,.225,10.77)
 box(jade,.0,4.65,0,1.4,.42,10.7);box(gold,.0,4.95,0,1.7,.18,11.2);box(jade,3.6,4.8,0,7.8,.16,10.8);sign('NANDANKANAN ZOOLOGICAL PARK',.78,4.6,0,10.1,.62)
 for(const p of amenities.slice(0,2)){box(wood,p.x,1.1,p.z,p.w,2.2,p.h);box(jade,p.x,2.55,p.z,p.w+.8,.20,p.h+.6);box(gold,p.x,1.30,p.z-1.02,p.w-.4,.48,.12);sign('VISITOR INFORMATION',p.x,2.15,p.z-1.1,p.w,.44,0)}
 // Measured game visitor trail stays away from both the map lake shore and
 // the fictional animal meadow. Users cannot enter the animal area.
 for(const [x0,z0,x1,z1] of [[meadow.x0,meadow.z0,meadow.x1,meadow.z0],[meadow.x1,meadow.z0,meadow.x1,meadow.z1],[meadow.x1,meadow.z1,meadow.x0,meadow.z1],[meadow.x0,meadow.z1,meadow.x0,meadow.z0]]){
  const len=Math.hypot(x1-x0,z1-z0),steps=Math.ceil(len/2.3),a={x:x0,z:z0},b={x:x1,z:z1};line(wood,a,b,.98,.10,.12);line(wood,a,b,.23,.10,.12)
  for(let i=0;i<=steps;i++){const t=i/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;box(wood,x,.67,z,.13,1.34,.13);for(let k=1;k<4;k++)box(steel,x+(x1-x0)/steps*k/4,.66,z+(z1-z0)/steps*k/4,.028,1.1,.028)}
 }
 box(leaf,(meadow.x0+meadow.x1)/2,.04,(meadow.z0+meadow.z1)/2,meadow.x1-meadow.x0,.07,meadow.z1-meadow.z0);sign('WILDLIFE MEADOW · VIRTUAL EXHIBIT',-94,1.55,-83.2,7.8,.58,0)
 for(const p of amenities.slice(2)){box(wood,p.x,.46,p.z,p.w,.16,p.h);box(wood,p.x,.85,p.z+.5,p.w,.58,.13);for(const s of [-1,1])box(steel,p.x+s*.7,.23,p.z,.13,.46,.80)}
 // Large lake viewing patio with a safe railing and shaded benches.
 const v=local(NAND_VIEWPOINT.x,NAND_VIEWPOINT.z)
 const rail=nandViewpointRailPoints()
 for(const p of rail){
  // Seated metal shoe and restrained cap; no floating terminal.
  box(steel,p.x,.105,p.z,.18,.05,.18,-p.angle)
  box(wood,p.x,.66,p.z,.13,1.12,.13,-p.angle)
  box(wood,p.x,1.225,p.z,.165,.035,.165,-p.angle)
 }
 for(let i=1;i<rail.length;i++){
  const a=rail[i-1],b=rail[i],angle=Math.atan2(-(b.z-a.z),b.x-a.x)
  line(wood,a,b,1.14,.10,.10)
  line(wood,a,b,.27,.10,.10)
  // Solid, visually connected infill inside the original rail footprint.
  // All existing wood/steel geometry remains in the same static batches.
  for(let k=1;k<8;k++){const t=k/8;box(steel,THREE.MathUtils.lerp(a.x,b.x,t),.705,THREE.MathUtils.lerp(a.z,b.z,t),.026,.83,.035,angle)}
 }
 sign('KANJIA LAKE · VIEWPOINT',v.x,1.85,v.z+2.8,5.8,.6,0)
 // Real licensed forest trees reused from the project, plus very cheap
 // distant woodland silhouettes to keep mobile rendering bounded.
 const rand=i=>{const n=Math.sin(i*9283.271+18.61)*43758.5453;return n-Math.floor(n)}
 const farTrees=[],sphere=new THREE.IcosahedronGeometry(1,1)
 for(let i=0;i<320;i++){const x=-185+rand(i*3)*205,z=-140+rand(i*3+1)*200,p=world(x,z),h=4+rand(i*3+2)*6
  if(!pointInRing(p.x,p.z,NAND_BOUNDARY)||pointInRing(p.x,p.z,NAND_LAKE)||ringDistance(p.x,p.z,NAND_LAKE)<4||pd(p.x,p.z,NAND_FOREST_TRAIL)<5.8||pd(p.x,p.z,NAND_PUBLIC_PATH)<9||inMeadow(x,z,6)||Math.hypot(x,z)<20)continue
  if(farTrees.length<75&&typeof document!=='undefined'){vegetation.add(root,'street',x,.03,z,h,rand(i)*Math.PI*2,true);farTrees.push(x)}
  else{cyl(dark,x,h*.28,z,.19,h*.56);const g=sphere.clone();g.scale(h*.33,h*.42,h*.33);g.translate(x,h*.70,z);add(leaf,g)}
 }
 sphere.dispose()
 const animalSpecs=[['deer',-99,-67,1.0],['deer',-86,-61,.9],['stag',-95,-57,1.3],['deer',-83,-71,1.0]]
 const urls={deer:new URL('../assets/nandankanan-deer.glb',import.meta.url).href,stag:new URL('../assets/nandankanan-stag.glb',import.meta.url).href}
 if(typeof window!=='undefined')for(const kind of ['deer','stag'])loader.loadAsync(urls[kind]).then(gltf=>{
  if(released){gltf.scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});return}animalAssets.push(gltf.scene);const src=gltf.scene;src.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(src),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3())
  for(const [k,x,z,h] of animalSpecs.filter(a=>a[0]===kind)){const mesh=clone(src),pivot=new THREE.Group();pivot.position.set(-center.x,-bounds.min.y,-center.z);pivot.add(mesh);const a=new THREE.Group();a.name='CC0 animated '+kind;a.add(pivot);a.scale.setScalar(h/size.y);a.position.set(x,.09,z);a.rotation.y=rand(x)*Math.PI*2;root.add(a);const mix=new THREE.AnimationMixer(mesh),walking=x===-99||x===-83,clip=gltf.animations.find(c=>c.name===(walking?'Walk':'Eating'))??gltf.animations.find(c=>c.name==='Idle');if(clip)mix.clipAction(clip).play();animalMixers.push(mix);animalRoots.push({root:a,x,z,walking,phase:rand(x)*Math.PI*2})}
 }).catch(()=>{})
 const blocked=(x,z,r)=>pointInRing(x,z,NAND_BOUNDARY)||pointInRing(x,z,NAND_LAKE)||ringDistance(x,z,NAND_BOUNDARY)<r+10||d({x,z},OLD_TOWN_BBS.center)<80+r||d({x,z},RASULGARH_SQUARE.center)<27+r
 const urban=localOnly?null:createOldTownUrban(root,{origin:O,length:path.length,at:path.at,stops:stopsFor(routeId),pointBlocked:blocked,nearRoad:roadDistance,network:NAND_ROAD_NETWORK})
 const station=localOnly?null:makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true}),p=OLD_TOWN_BBS.entrancePhotoReference,heading=Math.atan2(OLD_TOWN_BBS.publicApproach.x-OLD_TOWN_BBS.center.x,OLD_TOWN_BBS.publicApproach.z-OLD_TOWN_BBS.center.z);if(station){station.root.position.set(p.x-O.x+Math.sin(heading)*4,0,p.z-O.z+Math.cos(heading)*4);station.root.rotation.y=heading;root.add(station.root)}
 for(const [m,gs] of batches){for(const indexed of [true,false]){const subset=gs.filter(g=>Boolean(g.index)===indexed);if(!subset.length)continue;const o=new THREE.Mesh(mergeGeometries(subset),m);o.name='Batched wildlife visitor architecture';root.add(o)}gs.forEach(g=>g.dispose())}
 return {root,setOrigin(q){root.position.set(O.x-q.x,0,O.z-q.z)},updateAnimals(dt){age+=Math.max(0,dt);for(const m of animalMixers)m.update(dt);for(const a of animalRoots)if(a.walking){const t=age*.16+a.phase;a.root.position.x=a.x+2.1*Math.cos(t);a.root.position.z=a.z+1.5*Math.sin(t);a.root.rotation.y=Math.atan2(-2.1*Math.sin(t),1.5*Math.cos(t))}},release(){released=true;animalMixers.forEach(m=>m.stopAllAction());station?.release();urban?.release();vegetation.release();const ge=new Set([cube,round]),ma=new Set(mats);root.traverse(o=>{if(o.geometry)ge.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])ma.add(m)});ge.forEach(g=>g.dispose());ma.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent()}}
}
function destination(routeId,id,exit){const path=NAND_PATHS[routeId],ret=NAND_PATHS['zoo-to-station'];return {id,name:'Nandankanan Zoological Park',road:'Jayadev Vihar · Nandankanan Road',connectedOnly:true,exit,center:O,park:NAND_PARK,length:path.length,at:path.at,points:path.points,stops:stopsFor(routeId),returnAt:ret.at,returnLength:ret.length,returnPoints:ret.points,returnTarget:'old-town',returnLabel:'Return to Bhubaneswar railway station',walkable:nandWalkable,inside:()=>false,makeScene:p=>makeNandankananScene(p,routeId)}}
export const NANDANKANAN_DESTINATION=destination('zoo-tour','nandankanan-district',OLD_TOWN_EXIT)
export const NANDANKANAN_RASULGARH_DESTINATION={...destination('rasulgarh-zoo','nandankanan-rasulgarh',RASULGARH_HIGHWAY_EXIT),mapHidden:true}
