import {makeCounterStaff} from './counterStaff.js'
import {PURI_RAIL_COUNTER_STAFF} from './intercity/intercityStationStaffLayout.js'
import {STATION_SEAT as SEAT} from './stationSeatPose.js'
import {MATURE_TREE_ROOT_DIAMETER} from './matureVegetation.js'
import {GRAND_CENTRAL_CIVIC,civicFootprints} from './intercity/railwayCivicLayout.js'
import {makeIntercityRailYard} from './intercity/intercityStationGeometry.js'
import {addRailTicketKiosks,addRailBenchSupport} from './intercity/railStationStructure.js'
import {INTERCITY_YARD,INTERCITY_PLATFORMS,INTERCITY_HALL_SEATS,INTERCITY_TICKET_KIOSKS} from './intercity/intercityStationLayout.js'
import * as THREE from 'three'
import {heightAt as terrainHeight} from './coastalLandscape.js'
import {metroStreetPoint} from './metroLayout.js'
import {roadReserved} from './roadLayout.js'
import {makeGrandRoyalMall} from './royalMallGeometry.js'
import {templeStoneMaps,rekhaStoneGeometry,stoneColumnGeometry,metricStoneUV} from './templeStonework.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {templePathRects,templeBypassRects,unionTemplePathRects} from './templePavingLayout.js'
import {TEMPLE_MAPPED_LANDMARKS} from './templePrecinctReference.js'
import {DISTRICT_DEFINITIONS,DISTRICT_PLACEMENTS,TEMPLE_COMPOUND} from './districtLayout.js'
export {DISTRICT_DEFINITIONS,DISTRICT_PLACEMENTS}

// Original, fictional civic landmarks. Jagannath's heritage architecture is
// inspired by Odisha's Kalinga traditions; Pearl Mosque by Mughal courtyard
// mosques. They are not replicas of real-world places of worship.
const palette={infocityRose:0xbb6c5c,infocityEdge:0xd69a82,templeRoof:0x8a8075,templeRib:0x837568,templeCornice:0xa69a89,templeStone:0xa19385,templeShadow:0x3e3831,templeAsh:0xa69279,templeSculpted:0xa29582,templeCarved:0xc0ad91,templeMortar:0x61594e,templeBlockA:0x80715f,templeBlockB:0x968572,templeBlockC:0x746857,templeLateriteA:0xa18f7b,templeLateriteB:0x92816e,templeLateriteC:0x867766,templeCourt:0xbdb2a0,templePaving:0xc3b09a,templeHallFloor:0xa59582,templeCrown:0xdcd7cb,templeKalasha:0xbb8068,templeChakra:0x46605a,templeFlag:0xffd224,mosqueWhite:0xffffff,mosqueTrim:0xe8e7e1,mosqueGold:0xd6b779,mosqueCrystal:0xfff4d8,mosqueCarpet:0x4495b5,mosqueWood:0x52342b,mosqueInlay:0x668071,mosquePetal:0xbb9e82,mosqueBlue:0x7d99ad,sand:0xc7a580,cut:0xb08a60,stone:0x92734f,cream:0xf6efe1,marble:0xf5f3eb,ivory:0xd9d9ce,bronze:0xa18050,black:0x283036,glass:0x315a70,blue:0x6c9daa,green:0x3c7155,grass:0x739768,water:0x5897a8,roof:0x466d71,copper:0x7a5943,red:0x8f302e,amber:0xffd19b,white:0xffffff}
export const TEMPLE_MAIN_HEIGHT=120*.3048
export const TEMPLE_HALL_SCALE_X=1.35,TEMPLE_HALL_SCALE_Z=1.23
export const TEMPLE_PLATFORM_HEIGHT=1.8
const definitions=DISTRICT_DEFINITIONS
const coord=(s,k)=>Number(s[k])
export function makeDistrictGeometry(root,stations,{heightAt=terrainHeight,vegetation=null,progressive=false}={}){
 const coastalObstacles=[],coastalSurfaces=[],districtFootprints=[],districts=[],materials={},geometries=[],textures=[],intercityYards=[],staffGroups=[]
 const unitBox=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,16),sphere=new THREE.SphereGeometry(1,16,10),cone=new THREE.ConeGeometry(1,1,16)
 const foliageLow=new THREE.SphereGeometry(1,10,6)
 geometries.push(unitBox,cyl,sphere,cone,foliageLow)
 const mat=(name)=>materials[name]||=new THREE.MeshStandardMaterial({color:palette[name]??0xffffff,roughness:name==='glass'||name==='water'?.25:.76,metalness:name==='bronze'||name==='glass'?.42:.06,emissive:name==='amber'?0xc78530:0,emissiveIntensity:name==='amber'?.38:0})
 const batches=new Map(),dummy=new THREE.Object3D();let districtId=''
 const districtRoot=new THREE.Group();districtRoot.name='City landmark precincts';root.add(districtRoot)
 const add=(g,geo,name,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();const m=new THREE.Matrix4().multiplyMatrices(g.matrix,dummy.matrix);const key=districtId+geo.uuid+name;if(!batches.has(key))batches.set(key,{geo,mat:mat(name),items:[],districtId});batches.get(key).items.push(m)}
 const box=(g,m,x,y,z,w,h,d)=>add(g,unitBox,m,x,y,z,w,h,d)
 const pillar=(g,m,x,y,z,r,h)=>add(g,cyl,m,x,y,z,r,h,r)
 const round=(g,m,x,y,z,w,h,d)=>add(g,sphere,m,x,y,z,w,h,d)
 function rect(g,x,z,w,d){const p=new THREE.Vector3(x,0,z).applyMatrix4(g.matrix);const a=g.rotation.y,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));return {x:p.x,z:p.z,w:w*Math.abs(g.scale.x)*c+d*Math.abs(g.scale.z)*s,d:w*Math.abs(g.scale.x)*s+d*Math.abs(g.scale.z)*c}}
 function block(g,x,z,w,d,h=0){const b=rect(g,x,z,w,d);coastalObstacles.push([b.x-b.w/2,b.x+b.w/2,b.z-b.d/2,b.z+b.d/2]);if(h>0)districtFootprints.push({...b,h:g.position.y+h})}
 function surface(g,x,z,w,d,y){coastalSurfaces.push({...rect(g,x,z,w,d),y:g.position.y+y})}
 function plaza(g,w,d){const b=rect(g,0,0,w,d);let bottom=g.position.y-.3;for(let i=0;i<=5;i++)for(let j=0;j<=5;j++)bottom=Math.min(bottom,heightAt(b.x+(i/5-.5)*b.w,b.z+(j/5-.5)*b.d)-.2);const depth=g.position.y-bottom;box(g,'ivory',0,-depth/2,0,w,depth,d);surface(g,0,0,w,d,0)
 // Low contrast paving bands, no expensive full-resolution texture.
 for(let x=-w/2+4;x<w/2;x+=8)box(g,'cream',x,.012,0,.13,.025,d-.2);for(let z=-d/2+4;z<d/2;z+=8)box(g,'cream',0,.014,z,w-.2,.028,.13)}
 function sign(g,text,x,y,z,w=20,h=2.6){box(g,'black',x,y,z,w+.3,h+.3,.14);if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle='#172f2c';ctx.fillRect(0,0,1024,160);ctx.strokeStyle='#b99b64';ctx.lineWidth=4;ctx.strokeRect(8,8,1008,144);ctx.fillStyle='#fff5e5';ctx.font='600 54px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,79,960);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const geo=new THREE.PlaneGeometry(w,h);geometries.push(geo);const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:t}));mesh.position.set(x,y,z+.08);mesh.matrixAutoUpdate=false;mesh.updateMatrix();mesh.matrix.premultiply(g.matrix);mesh.matrixWorldNeedsUpdate=true;mesh.userData.districtId=districtId;districtRoot.add(mesh)}
 function bench(g,x,z){box(g,'copper',x,.48,z,2.4,.15,.60);box(g,'black',x-.85,.23,z,.12,.46,.45);box(g,'black',x+.85,.23,z,.12,.46,.45);box(g,'copper',x,.85,z-.25,2.4,.55,.11);block(g,x,z,2.5,.7)}
 function tree(g,x,z,i){
  const p=new THREE.Vector3(x,0,z).applyMatrix4(g.matrix),templeTree=districtId==='temple',height=templeTree?8.8+(i%3)*.5:7.5+i%3
  if(vegetation?.add){
   // The temple's specimens are planted on the existing raised soil beds.
   // The actual bark/root footprint shares the collider's ground origin.
   if(templeTree)vegetation.add(districtRoot,'mature',p.x,g.position.y+.395,p.z,height,i*.71,true)
   else vegetation.add(root,'street',p.x,g.position.y,p.z,height,i*.71,true)
  }else{pillar(g,'copper',x,2.5,z,.19,5);add(g,templeTree?foliageLow:sphere,'green',x,5.6,z,2,2.8,2)}
  const footing=templeTree?height*MATURE_TREE_ROOT_DIAMETER:.8;block(g,x,z,footing,footing)
 }
 function garden(g,x,z,w,d){box(g,'stone',x,.18,z,w,.36,d);box(g,'grass',x,.365,z,w-.45,.06,d-.45);block(g,x,z,w,d)
  if(districtId==='temple'){
   // A mature canopy requires generous soil space. One centered specimen
   // per existing compact garden instead of overlapping several trunks.
   const count=d>=18?2:1;for(let i=0;i<count;i++)tree(g,x,z+(i-(count-1)/2)*8.5,Math.round(Math.abs(x+z))+i)
  }else for(let i=0;i<Math.max(2,Math.floor(d/9));i++)tree(g,x,z-d/2+2.5+i*(d-5)/Math.max(1,Math.floor(d/9)-1),i)
 }
 function lamp(g,x,z){pillar(g,'black',x,2.3,z,.105,4.6);add(g,districtId==='temple'?foliageLow:sphere,'amber',x,4.7,z,.32,.34,.32);block(g,x,z,.42,.42)}
 function plazaFurniture(g,w,d){for(const side of [-1,1])for(let z=-d/2+8;z<d/2-2;z+=14){lamp(g,side*(w/2-3),z);if(z%2===0)bench(g,side*(w/2-6),z+3)}}
 function stairs(g,x,z,w,top,steps=5){for(let i=1;i<=steps;i++){const h=top*i/steps,zz=z-(i-.5)*.48;box(g,'stone',x,h/2,zz,w,h,.49);surface(g,x,zz,w,.50,h)}}
 const archCache=new Map()
 function arch(g,x,y,z,w,h,depth,material='marble',yaw=0){const key=[districtId,w,h,depth].join('/');if(archCache.has(key)){add(g,archCache.get(key),material,x,y,z,1,1,1,0,yaw);return}
 const shape=new THREE.Shape(),r=w/2,shoulder=h*.58;shape.moveTo(-r,0);shape.lineTo(-r,shoulder);shape.quadraticCurveTo(-r,h*.84,0,h);shape.quadraticCurveTo(r,h*.84,r,shoulder);shape.lineTo(r,0);shape.closePath();const hole=new THREE.Path(),inset=.32;hole.moveTo(-r+inset,.02);hole.lineTo(-r+inset,shoulder);hole.quadraticCurveTo(-r+inset,h*.78,0,h-inset);hole.quadraticCurveTo(r-inset,h*.78,r-inset,shoulder);hole.lineTo(r-inset,.02);hole.closePath();shape.holes.push(hole);const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:districtId==='mosque'?6:12});geometries.push(geo);archCache.set(key,geo);add(g,geo,material,x,y,z,1,1,1,0,yaw)}
 const latheCache=new Map()
 function lathe(g,profile,m,x,y,z,segments=28){const key=segments+':'+JSON.stringify(profile);let geo=latheCache.get(key);if(!geo){geo=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),segments);latheCache.set(key,geo);geometries.push(geo)}add(g,geo,m,x,y,z,1,1,1)}
 function temple(g){const W=TEMPLE_COMPOUND.halfWidth,D=TEMPLE_COMPOUND.halfDepth;plaza(g,TEMPLE_SITE.width,TEMPLE_SITE.depth)
 const front=TEMPLE_SITE.depth/2
 // Terrain-to-plaza access ramp, outside the sacred wall. Small contiguous
 // grounded sections preserve the existing walking height sampler.
 for(let i=0;i<8;i++){const z=front+(i+.5),t=(i+.5)/8,top=THREE.MathUtils.lerp(g.position.y,heightAt(g.position.x,g.position.z+front+8)+.12,t),ground=Math.min(top-.12,heightAt(g.position.x,g.position.z+z)-.1);box(g,'templePaving',0,(top+ground)/2-g.position.y,z,9,top-ground,1.06);surface(g,0,z,9,1.06,top-g.position.y)}
 // A second graded entry meets the east-side pedestrian link from the metro.
 for(let i=0;i<10;i++){const x=TEMPLE_SITE.width/2+i+.5,t=(i+.5)/10,top=THREE.MathUtils.lerp(g.position.y,heightAt(g.position.x+TEMPLE_SITE.width/2+10,g.position.z)+.12,t),ground=Math.min(top-.12,heightAt(g.position.x+x,g.position.z)-.1);box(g,'templePaving',x,(top+ground)/2-g.position.y,0,1.06,top-ground,7);surface(g,x,0,1.06,7,top-g.position.y)}


 // Compact original stone maps work in browser and headless scene alike.
 const ashlar=templeStoneMaps('ashlar'),relief=templeStoneMaps('relief'),dressed=templeStoneMaps('dressed');for(const t of [ashlar,relief,dressed])textures.push(t.map,t.bump,t.normal,t.orm)
 const stonePBR=(m,t,strength=.34)=>{m.map=t.map;m.bumpMap=t.bump;m.normalMap=t.normal;m.normalScale.setScalar(strength);m.roughnessMap=t.orm;m.aoMap=t.orm;m.aoMapIntensity=.55;m.roughness=1;m.metalness=0}
 for(const name of ['templeRoof','templeRib','templeCornice','templeStone','templeBlockA','templeBlockB','templeBlockC','templeAsh']){const m=mat(name),t=['templeRib','templeCornice','templeAsh'].includes(name)?dressed:ashlar;stonePBR(m,t);m.bumpScale=.035;metricStoneUV(m)}
 const sculpture=mat('templeSculpted');stonePBR(sculpture,dressed,.24);sculpture.bumpScale=.018;metricStoneUV(sculpture,{u:.9,v:1.15})
 const car=mat('templeCarved');stonePBR(car,relief,.48);car.bumpScale=.065;metricStoneUV(car,{u:1.45,v:.65})
 const columnGeo=stoneColumnGeometry();geometries.push(columnGeo)
 const column=(x,y,z,w,h,d=w)=>add(g,columnGeo,'templeSculpted',x,y,z,w,h,d)
 const carved=(x,y,z,w,h,d)=>box(g,'templeCarved',x,y,z,w,h,d)
 // A single original repeated masonry texture represents the staggered
 // laterite joints on long outer courses, rather than thousands of hidden
 // cube faces. Each alternate course is shifted by half a block.
 if(typeof document!=='undefined'){
  for(const [idx,name] of ['templeLateriteA','templeLateriteB','templeLateriteC'].entries()){
   const c=document.createElement('canvas');c.width=256;c.height=48;const ctx=c.getContext('2d');if(!ctx?.fillRect)continue
   ctx.fillStyle='#655749';ctx.fillRect(0,0,256,48)
   const hues=['#aa9880','#9b8874','#927e68','#a39079']
   for(let j=-1;j<4;j++){const x=j*85+(idx%2?42:0);ctx.fillStyle=hues[(j+idx+4)%4];ctx.fillRect(x+2,2,82,44);ctx.fillStyle='#ffffff20';ctx.fillRect(x+3,3,80,2);ctx.fillStyle='#00000020';ctx.fillRect(x+3,43,80,2)}
   let seed=21+idx;for(let j=0;j<750;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%256,y=(seed>>>9)%44+2;ctx.fillStyle=j%2?'#44382b24':'#f5e3c826';ctx.fillRect(x,y,1+j%3,1)}
   const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(6,1);textures.push(tx);const m=mat(name);m.map=tx;m.color.setHex(0xffffff);m.roughness=.96
  }
 }
 // An authored, car-free 168 x 164m outer precinct inside the existing
 // reserved city lot. Double sandstone enclosure, four cardinal gateways
 // and an uninterrupted accessible paved path from the metro promenade.
 box(g,'templeCourt',0,.026,0,2*W-1,.052,2*D-1);surface(g,0,0,2*W-1,2*D-1,.052)
 // A central processional path and a full perimeter circumambulatory walk.
 // Non-overlapping union of the original exact decorative footprint.
 for(const r of unionTemplePathRects(templePathRects(W,D)))box(g,'templeAsh',(r.x0+r.x1)/2,.062,(r.z0+r.z1)/2,r.x1-r.x0,.025,r.z1-r.z0)

 for(let z=-D+4;z<D;z+=3.2)for(const x of [-6,6])box(g,'templeMortar',x,.078,z,.045,.016,3.05)
 // Large worn stone flags, baked fine mortar and grain. The two copies
 // reuse the same source pixels and only vary their repeat transform.
 const pavers=templeStoneMaps('paver');textures.push(pavers.map,pavers.bump,pavers.normal,pavers.orm)
 for(const [name,repeatX,repeatY] of [['templePaving',Math.round((2*W-1)/3),Math.round((2*D-1)/3.8)],['templeHallFloor',8,11]]){
  const maps=Object.fromEntries(Object.entries(pavers).map(([key,t])=>[key,t.clone()]));for(const t of Object.values(maps)){t.repeat.set(repeatX,repeatY);t.needsUpdate=true;textures.push(t)}
  const m=mat(name);stonePBR(m,maps,.27);m.bumpScale=.016;m.color.setHex(0xffffff)
 }
 box(g,'templePaving',0,.056,0,2*W-1.04,.008,2*D-1.04)
 const wallMaterial=['templeBlockA','templeBlockB','templeBlockC'],laterite=['templeLateriteA','templeLateriteB','templeLateriteC']
 function wallRun(axis,constant,start,end,height,depth){
  const outer=Math.abs(constant)===W||Math.abs(constant)===D
  const span=end-start,mid=(start+end)/2,place=(m,u,y,len,h,th)=>axis==='x'?box(g,m,u,y,constant,len,h,th):box(g,m,constant,y,u,th,h,len)
  place('templeMortar',mid,height*.5,span,height,depth)
  place('templeShadow',mid,.19,span,.38,depth+.20)
  const courses=Math.ceil((height-.64)/.58),course=(height-.64)/courses
  for(let row=0;row<courses;row++){
   // Texture the long outer courses; retain modeled blocks inside the
   // precinct where the player can approach the masonry close up.
   if(outer){place(laterite[row%3],mid,.38+(row+.5)*course,span-.024,course-.027,depth+.035);continue}
   const step=3.0,colors=wallMaterial
   for(let u=start+(row%2?-step/2:0);u<end;u+=step){
    const a=Math.max(start,u),b=Math.min(end,u+step);if(b-a<.03)continue
    place(colors[(Math.round(u*7)+row*11+31+3000)%3],(a+b)/2,.38+(row+.5)*course,b-a-.024,course-.026,depth+.035)
   }
  }
  place('templeCornice',mid,height-.19,span,.23,depth+.32)
  place('templeRoof',mid,height+.02,span,.19,depth+.46)
  for(let u=start+.6;u<end-.4;u+=outer?8.0:2.0){place('templeAsh',u,height+.20,.78,.29,depth+.12);place('templeCornice',u,height+.36,.62,.09,depth+.16)}
  if(axis==='x')block(g,mid,constant,span,depth+.32,height+.36);else block(g,constant,mid,depth+.32,span,height+.36)
 }
 function gate(axis,constant,width,height,outer){
  const pos=(u,v)=>axis==='x'?[u,constant+v]:[constant+v,u]
  const piece=(mat,u,y,v,w,h,d)=>{const [x,z]=pos(u,v);box(g,mat,x,y,z,axis==='x'?w:d,h,axis==='x'?d:w)}
  // True open rectangular passage with a corbelled stone lintel and
  // diminishing tiered pidha roof; no collider spans the opening.
  const jamb=outer?1.48:1.10,pass=width,span=pass+2*jamb,body=height+.55,depth=outer?4.2:3.0
  for(const side of [-1,1]){
   const u=side*(pass/2+jamb/2);piece('templeStone',u,body/2,0,jamb,body,depth)
   for(const y of [.2,.48,body-.55,body-.22])piece('templeCornice',u,y,0,jamb+.38,.16,depth+.38)
   for(const v of [-depth/2-.12,depth/2+.12]){
    const dir=Math.sign(v)
    piece('templeShadow',u,body*.52,v,jamb*.68,body*.65,.18)
    piece('templeCarved',u,body*.54,v+dir*.12,jamb*.43,body*.56,.17)
    if(outer){
     // Framed miniature shrine niches, carved vertical jamb panels,
     // layered capitals and lotus-like diamond relief in the stone.
     for(const off of [-.26,.26])piece('templeCornice',u+off,body*.56,v+dir*.22,.075,body*.48,.15)
     for(const y of [body*.34,body*.73,body*.77])piece('templeCornice',u,y,v+dir*.22,.68,.11,.21)
     for(let k=0;k<4;k++)piece('templeRib',u,body*.73+k*.115,v+dir*.22,.66-k*.13,.11,.22)
     const [px,pz]=pos(u,v+dir*.30)
     add(g,unitBox,'templeAsh',px,body*.55,pz,.28,.28,.10,0,axis==='x'?0:Math.PI/2,Math.PI/4)
    }
   }
   const [x,z]=pos(u,0);block(g,x,z,axis==='x'?jamb+.28:depth+.36,axis==='x'?depth+.36:jamb+.28,body)
  }
  piece('templeStone',0,body+.34,0,span+.20,.68,depth+.20);piece('templeCarved',0,body+.40,0,span+.22,.28,depth+.26)
  const tier=outer?.40:.31,count=outer?8:6
  for(let i=0;i<count;i++){const t=i/count;piece('templeRoof',0,body+.68+(i+.5)*tier,0,(span+.65)*(1-.70*t),tier-.016,(depth+.65)*(1-.72*t));piece('templeCornice',0,body+.68+(i+.92)*tier,0,(span+.73)*(1-.70*t),.08,(depth+.73)*(1-.72*t))}
  const [x,z]=pos(0,0);lathe(g,[[0,0],[.46,0],[.57,.14],[.35,.34],[.16,.48],[0,.50]],'templeCornice',x,body+.68+count*tier,z,20)
 }
 function enclosure(halfX,halfZ,height,depth,pass,outer){
  for(const side of [-1,1]){
   for(const [axis,constant,span] of [['x',side*halfZ,halfX],['z',side*halfX,halfZ]]){
    const gap=pass/2+(outer?1.48:1.1)
    wallRun(axis,constant,-span,-gap,height,depth);wallRun(axis,constant,gap,span,height,depth)
    gate(axis,constant,pass,height,outer)
   }
  }
 }
 enclosure(TEMPLE_COMPOUND.halfWidth,TEMPLE_COMPOUND.halfDepth,5.35,1.12,7.6,true)
 enclosure(35,36,2.65,.83,6.8,false)
 // Gate names follow Puri's cardinal layout; local +Z is the east approach.
 function gateLabel(text,x,z,yaw){const label=new THREE.Group();label.position.set(x,0,z).applyMatrix4(g.matrix);label.rotation.y=g.rotation.y+yaw;label.updateMatrix();sign(label,text,0,6.58,0,6.9,.55)}
 gateLabel('Vyaghradwara • Tiger Gate',0,-D-2.24,Math.PI);gateLabel('Hastidwara • Elephant Gate',-W-2.24,0,-Math.PI/2);gateLabel('Ashwadwara • Horse Gate',W+2.24,0,Math.PI/2)
 // Stylized stone lion guardians and a chlorite-inspired sun pillar near
 // the Singhadwara entrance, with the central visitor route left open.
 const lionGeo=new THREE.SphereGeometry(1,10,6),maneGeo=new THREE.TorusGeometry(.45,.15,5,14);geometries.push(lionGeo,maneGeo)
 for(const side of [-1,1]){
  const x=side*6.1,z=D+3
  box(g,'templeStone',x,.24,z,2.4,.48,2.9);block(g,x,z,2.4,2.9,.5)
  // Compact original sculptural guardians, not an attempt to reproduce
  // specific sacred statuary. Model mane, shoulders, muzzle and paws.
  add(g,lionGeo,'templeSculpted',x,1.12,z,.69,.65,1.04)
  add(g,lionGeo,'templeSculpted',x,1.60,z+.51,.62,.71,.53)
  add(g,maneGeo,'templeRib',x,1.68,z+.84,.96,1.19,.70)
  add(g,lionGeo,'templeSculpted',x,1.76,z+.91,.42,.43,.34)
  add(g,lionGeo,'templeSculpted',x,1.52,z+1.09,.31,.22,.23)
  for(const sign of [-1,1]){
   add(g,lionGeo,'templeSculpted',x+sign*.38,1.99,z+.80,.12,.13,.10)
   add(g,lionGeo,'templeSculpted',x+sign*.40,.70,z+.90,.22,.19,.49)
   add(g,lionGeo,'templeSculpted',x+sign*.46,.95,z-.57,.30,.44,.46)
   add(g,lionGeo,'templeRib',x+sign*.21,1.84,z+1.16,.076,.045,.036)
   for(let i=-1;i<=1;i++)box(g,'templeRib',x+sign*.40+i*.105,.62,z+1.34,.027,.04,.08)
  }
  box(g,'templeShadow',x,1.42,z+1.27,.20,.055,.06)
  box(g,'templeShadow',x,1.62,z+1.30,.17,.085,.07)
  carved(x,.36,z,2.43,.16,2.93)

 }
 box(g,'templeCornice',-11,.21,D+4,2.1,.42,2.1);box(g,'templeRib',-11,.58,D+4,1.65,.32,1.65);pillar(g,'templeShadow',-11,3.4,D+4,.32,5.4);pillar(g,'templeRib',-11,6.16,D+4,.52,.32);round(g,'templeAsh',-11,6.50,D+4,.23,.31,.23);block(g,-11,D+4,2.1,2.1,6.9)
 // Outer arcade pavilions are open toward the court; only the columns,
 // back walls and planter bases are colliders, so visitors can circulate.
 for(const side of [-1,1]){
  const x=side*40
  for(const z of [-23,23]){
   box(g,'templeRoof',x,3.15,z,5.4,.35,16);box(g,'templeCornice',x,3.35,z,5.75,.18,16.4)
   box(g,'templeStone',x+side*2.35,1.5,z,.45,3,16);block(g,x+side*2.35,z,.45,16,3)
   for(const zz of [-7,-3.5,0,3.5,7]){const px=x-side*2.2;pillar(g,'templeRib',px,1.55,z+zz,.26,3.1);box(g,'templeAsh',px,.14,z+zz,.76,.28,.76);block(g,px,z+zz,.76,.76,3.1)}
  }
  for(const z of [-45,45]){garden(g,side*24,z,9,8);lamp(g,side*12,z)}
  for(const z of [-42,-10,10,42]){
   // Plants sit inside the perimeter without narrowing the public walkway.
   const x=side*42
   box(g,'templeStone',x,.18,z,2.9,.36,5.4);box(g,'grass',x,.365,z,2.5,.06,5.0);block(g,x,z,2.9,5.4)
   if(Math.abs(z)===42)tree(g,x,z,3)
   else for(const dz of [-1.6,0,1.6])add(g,lionGeo,'green',x,.72,z+dz,.65,.47,.63)
  }
 }
 // Broad new outer courtyard: landscaping along the outer wall, with
 // clear radial axes from all four gates and an uninterrupted perimeter walk.
 for(const side of [-1,1]){
  for(const z of [-D+25,D-25]){garden(g,side*(W-17),z,7,11);lamp(g,side*(W-23),z)}
  for(const x of [-W+27,W-27]){
   garden(g,x,side*(D-17),10,6);lamp(g,x,side*(D-24))
  }
 }
 // A freestanding small shrine on either side of the inner courtyard.
 function subsidiary(x,z,w,d,h){
  box(g,'templeCornice',x,.22,z,w+.5,.44,d+.5);box(g,'templeStone',x,.44+h*.25,z,w,h*.5,d)
  block(g,x,z,w+.5,d+.5,h+.44);box(g,'templeShadow',x,.44+h*.23,z+d/2+.05,w*.3,h*.38,.12)
  for(let i=0;i<8;i++){const t=i/8,k=Math.abs(z)>40?Math.pow(t,2.65):t;box(g,'templeRoof',x,.44+h*.5+(i+.5)*(h*.42/8),z,w*(1.1-.78*k),h*.42/8,d*(1.1-.78*k));box(g,i%3===0?'templeCarved':'templeRib',x,.44+h*.5+(i+.95)*(h*.42/8),z,w*(1.11-.78*k),.055,d*(1.11-.78*k))}
  carved(x,.44+h*.45,z,w+.13,.18,d+.13)
  lathe(g,[[0,0],[.38,0],[.44,.12],[.28,.28],[0,.32]],'templeCornice',x,.44+h*.92,z,16)
 }
 for(const side of [-1,1]){subsidiary(side*56,-46,5.2,5.8,6.1);subsidiary(side*56,46,4.8,5.4,5.7);subsidiary(side*18,-19,4.7,5.5,5.3);subsidiary(side*18,15,4.1,4.4,4.7);subsidiary(side*21,-6,3.6,4.3,4.1);subsidiary(side*24,25,3.4,4.1,3.9);garden(g,side*26,-22,3.5,11)}
 // Map-anchored public exterior landmarks in the north-east corner of
 // the reserved game precinct. These are original simplified silhouettes,
 // not a surveyed replica or representation of ritual access rules.
 const bazaar=TEMPLE_MAPPED_LANDMARKS.anandaBazaar,bedi=TEMPLE_MAPPED_LANDMARKS.snanBedi
 for(let i=0;i<3;i++){
  const x=bazaar.x+(i-1)*4.1,z=bazaar.z+2.1
  box(g,'templeCornice',x,.17,z,3.6,.34,3.2);box(g,'templeStone',x,.76,z,3.3,1.2,2.6)
  for(const sx of [-1,1])for(const sz of [-1,1])pillar(g,'templeRib',x+sx*1.46,1.69,z+sz*1.16,.12,3.04)
  box(g,'templeRoof',x,3.13,z,3.75,.28,3.1);box(g,'templeAsh',x,3.36,z,3.26,.19,2.76)
  for(const off of [-.8,0,.8])lathe(g,[[0,0],[.19,0],[.28,.14],[.22,.29],[.13,.35],[.18,.39]],'templeKalasha',x+off,1.36,z+1.25,12)
  block(g,x,z,3.6,3.2,3.4)
 }
 sign(g,'Ananda Bazaar',bazaar.x,3.75,bazaar.z+3.75,6.1,.51)
 // Snan Bedi is visible from the walk, without depicting access to
 // ceremonial areas. Its stone parapets and recessed piers are solid.
 box(g,'templeStone',bedi.x,.72,bedi.z,7.8,1.44,7.0);box(g,'templeCornice',bedi.x,1.44,bedi.z,8.12,.17,7.3)
 for(const side of [-1,1]){
  box(g,'templeRib',bedi.x+side*3.8,1.93,bedi.z,.36,.9,7)
  box(g,'templeRib',bedi.x,1.93,bedi.z+side*3.4,7.8,.9,.36)
  for(const k of [-1,0,1]){box(g,'templeCornice',bedi.x+side*3.86,1.78,bedi.z+k*2.4,.48,.68,.44);box(g,'templeCornice',bedi.x+k*2.6,1.78,bedi.z+side*3.46,.44,.68,.48)}
 }
 block(g,bedi.x,bedi.z,8.12,7.3,2.38)
 // A marked bypass bends the perimeter path inward around the platform.
 const bypass=templeBypassRects(bedi)
 for(const r of unionTemplePathRects(bypass))box(g,'templeAsh',(r.x0+r.x1)/2,.079,(r.z0+r.z1)/2,r.x1-r.x0,.025,r.z1-r.z0)
 sign(g,'Snan Bedi • Ceremonial Platform',bedi.x,2.2,bedi.z+3.66,7.3,.48)
 // Four attached structures: shrine, assembly hall, dance hall and offering hall.
 // All building heights reference the common plinth's top (not terrain).
 // Enlarge only the connected central shrine and halls; the sacred
 // precinct, four gates, small shrines, and avatar scale stay intact.
 // The same group transform is used by mesh batches and collision surfaces.
 g.scale.set(TEMPLE_HALL_SCALE_X,1,TEMPLE_HALL_SCALE_Z);g.updateMatrix()
 const base=TEMPLE_PLATFORM_HEIGHT,main=TEMPLE_MAIN_HEIGHT
 const plinthW=18.4,plinthD=37.5,plinthFront=17.25
 box(g,'templeStone',0,base/2,-1.5,plinthW,base,plinthD);surface(g,0,-1.5,plinthW,plinthD,base)
 box(g,'templeCornice',0,.17,-1.5,plinthW+.3,.24,plinthD+.25)
 box(g,'templeCornice',0,base-.13,-1.5,plinthW+.3,.19,plinthD+.3)
 box(g,'templeHallFloor',0,base+.018,-1.5,plinthW-.1,.036,plinthD-.1)
 // Baisi Pahacha-inspired 22 shallow dressed-stone treads, continuous
 // collision surfaces. The main axis stays uninterrupted.
 const stairRun=8.8,stairW=9.5
 for(let i=1;i<=22;i++){
  const y=base*i/22,z=plinthFront+stairRun-(i-.5)*stairRun/22
  box(g,'templeStone',0,y/2,z,stairW,y,stairRun/22+.012)
  box(g,'templeCornice',0,y-.025,z+stairRun/44-.021,stairW+.04,.05,.055);box(g,'templeMortar',0,y-.064,z+stairRun/44+.008,stairW,.013,.015)
  surface(g,0,z,stairW,stairRun/22+.018,y)
 }
 for(const side of [-1,1]){
  // Continuous plinth edging and carved pilasters, low ornamental barriers
  // prevent the avatar stepping off the elevated sides.
  box(g,'templeRib',side*(plinthW/2-.16),base+.25,-1.5,.32,.50,plinthD)
  block(g,side*(plinthW/2-.16),-1.5,.32,plinthD)
  for(let z=-18;z<17;z+=2.8){
   box(g,'templeRib',side*(plinthW/2+.03),base*.47,z,.25,base*.78,.36)
   box(g,'templeCarved',side*(plinthW/2+.12),base*.81,z,.41,.14,.52)
   box(g,'templeAsh',side*(plinthW/2+.12),base*.15,z,.41,.14,.52)
  }
  box(g,'templeRib',side*(stairW/2+.12),base+.20,plinthFront+.12,.24,.40,.35)
  for(let i=0;i<=5;i++){
   const z=plinthFront+i*stairRun/5,y=base*(1-i/5)
   pillar(g,'bronze',side*(stairW/2+.12),y+.45,z,.055,.90)
  }
  add(g,unitBox,'bronze',side*(stairW/2+.12),base/2+.9,plinthFront+stairRun/2,.075,.085,Math.hypot(stairRun,base),Math.atan2(base,stairRun))
 }
 // Low rear parapet, with no opening to the restricted sanctum.
 box(g,'templeRib',0,base+.25,-20.13,plinthW,.5,.30);block(g,0,-20.13,plinthW,.30)
 const halls=[{z:-12.5,w:8.1,d:10.4,wall:6.65,peak:main},{z:-3.2,w:10.5,d:8.5,wall:6.1,peak:20.0},{z:4.1,w:11.4,d:6.4,wall:5.1,peak:15.0},{z:10.6,w:12.2,d:6.8,wall:4.7,peak:11.8}]
 // Proper connected public hall interiors; the sacred vimana is visible
 // from the prescribed darshan threshold but never physically enterable.
 function decoratedHall({z,w,d,wall,peak},front=false,sanctum=false){
  const a=base,doorW=sanctum?4.0:Math.min(3.7,w-.9),doorH=Math.min(front?3.10:3.35,wall-.35),face=z+d/2
  const sideW=(w-doorW)/2,openMandapa=front||z>0
  // Thick sandstone side walls, connected doors at each end and stone lintels.
  for(const side of [-1,1]){
   const sx=side*(w/2-.34)
   if(!openMandapa){box(g,'templeStone',sx,a+wall/2,z,.68,wall,d);block(g,sx,z,.68,d)}
   else for(const kz of [-.39,0,.39]){
    const pz=z+kz*d
    column(sx,a,pz,1.0,wall)
    carved(sx,a+wall*.50,pz,.68,wall*.18,.68);box(g,'templeCornice',sx,a+wall*.41,pz,.73,.08,.73);box(g,'templeCornice',sx,a+wall*.59,pz,.73,.08,.73)
    block(g,sx,pz,.91,.91)
   }
   for(const end of [-1,1]){
    const zz=z+end*(d/2-.27),xx=side*(doorW/2+sideW/2)
    if(!openMandapa){box(g,'templeStone',xx,a+wall/2,zz,sideW,wall,.54);block(g,xx,zz,sideW,.54)}
    else{column(xx,a,zz,.90,wall);block(g,xx,zz,.82,.82);carved(xx,a+wall*.53,zz,.66,wall*.23,.66)}
    column(side*(doorW/2+.16),a,zz,.35,doorH,.80);carved(side*(doorW/2+.19),a+doorH*.54,zz,.18,doorH*.63,.67)
    box(g,'templeCornice',side*(doorW/2+.12),a+doorH+.08,zz,.42,.18,.74)
   }
  }
  for(const end of [-1,1]){box(g,'templeStone',0,a+(wall+doorH)/2,z+end*(d/2-.27),doorW,wall-doorH,.54);box(g,'templeCornice',0,a+doorH+.10,z+end*(d/2+.035),doorW+.30,.24,.25);carved(0,a+doorH+.36,z+end*(d/2+.045),doorW+.56,.24,.30)}
  box(g,'templeRoof',0,a+wall-.06,z,w,.18,d)
  // Building footprint remains a single altitude obstacle for aircraft,
  // separate from pedestrian wall segments and the open central aisle.
  districtFootprints.push({...rect(g,0,z,w+.42,d+.42),h:g.position.y+a+peak})
  box(g,'templeHallFloor',0,a+.023,z,w-.7,.046,d-.5);surface(g,0,z,w-.7,d-.5,a+.046)
  // Interior sandstone moulding and wall-side columns give the public halls
  // actual architectural depth while retaining a wide unobstructed aisle.
  if(!openMandapa)for(const side of [-1,1]){
   const ix=side*(w/2-.4)
   box(g,'templeCornice',ix,a+.23,z,.16,.20,d-.08)
   box(g,'templeRib',ix,a+wall-.39,z,.22,.20,d-.08)
   for(const k of [-1,1]){
    const pz=z+k*d*.26;box(g,'templeShadow',ix-side*.035,a+wall*.46,pz,.09,wall*.38,d*.19)
    for(const j of [-1,1]){const p=pz+j*d*.105;box(g,'templeRib',ix-side*.12,a+wall*.5,p,.25,wall*.82,.34);box(g,'templeCornice',ix-side*.16,a+wall*.89,p,.46,.22,.58);box(g,'templeCornice',ix-side*.16,a+.16,p,.43,.22,.55)}
    box(g,'templeCornice',ix-side*.16,a+wall*.70,pz,.20,.20,d*.23)
   }
  }
  for(let u=z-d/2+.55;u<z+d/2;u+=1.1)box(g,'templeMortar',0,a+.041,u,w-1,.009,.022)
  // Ceiling lamps cast a warm visual point without adding costly lights.
  if(!sanctum){
   for(const k of [-1,1]){
    box(g,'templeRib',0,a+wall-.22,z+k*d*.27,w-.50,.32,.32)
   }
   box(g,'bronze',0,a+wall-.22,z,.27,.24,.27);round(g,'amber',0,a+wall-.39,z,.18,.13,.18)
  }
  if(sanctum){
   box(g,'templeShadow',0,a+wall/2,z-d/2+.25,w,wall,.5);block(g,0,z-d/2+.25,w,.5)
   // A low bronze barrier across the full entry prevents all sanctum
   // movement without obscuring the three sacred forms from the public hall.
   const stop=face-.56;box(g,'templeRib',0,a+.24,stop,doorW,.48,.24)
   for(let i=-4;i<=4;i++)pillar(g,'bronze',i*doorW/8,a+.72,stop,.035,.92)
   box(g,'bronze',0,a+1.18,stop,doorW+.10,.075,.08);block(g,0,stop,doorW+.12,.45)
   // Original stylized devotional forms on a raised stage: Balabhadra,
   // Subhadra and Jagannath. Eyes and garments are modeled, not images.
   const zz=z-2.25;box(g,'templeCornice',0,a+.38,zz,5.85,.76,1.95)
   box(g,'templeShadow',0,a+1.85,zz-1.05,5.8,2.8,.24)
   for(const side of [-1,1]){
    box(g,'templeRib',side*2.92,a+2.05,zz-.88,.34,3.18,.44)
    for(const y of [.55,.8,3.15,3.37])box(g,'templeCornice',side*2.92,a+y,zz-.87,.52,.16,.60)
   }
   box(g,'templeRib',0,a+3.34,zz-.87,6.24,.25,.45)
   box(g,'templeCornice',0,a+3.55,zz-.84,6.42,.17,.53)
   for(let j=-5;j<=5;j++)box(g,'templeAsh',j*.51,a+3.38,zz-.57,.22,.18,.08)
   palette.deityBlack=0x191814;palette.deityWhite=0xf6edda;palette.deityYellow=0xe9b63d;palette.deityRed=0xb33028;palette.deityGold=0xc9a451;palette.deityCloth=0x8f2426;palette.deityGreen=0x2f7850
   function icon(x,faceColor,h){
    const py=a+.76
    // Simple wood-like body, shoulders, face, red/white eyes and cloth.
    pillar(g,'deityRed',x,py+.43,zz,.60,.86)
    box(g,'deityGold',x,py+.15,zz,1.17,.27,1.02)
    // Flat-front wooden mask form, painted eyes and ornate stacked crown.
    round(g,faceColor,x,py+1.22,zz,.70,h*.57,.35)
    box(g,'deityCloth',x,py+.48,zz+.45,1.06,.58,.055)
    for(let i=-3;i<=3;i++){box(g,'deityGold',x+i*.14,py+.47,zz+.49,.045,.43,.035);box(g,'deityGold',x+i*.14,py+.18,zz+.49,.075,.075,.04)}
    for(const sx of [-1,1]){
     round(g,'deityRed',x+sx*.30,py+1.36,zz+.33,.27,.265,.065)
     round(g,'deityWhite',x+sx*.30,py+1.36,zz+.385,.198,.198,.065)
     round(g,'deityBlack',x+sx*.30,py+1.36,zz+.441,.093,.093,.035)
     if(faceColor!=='deityYellow')round(g,faceColor,x+sx*.75,py+.82,zz,.24,.17,.28)
    }
    box(g,'deityRed',x,py+1.02,zz+.345,.37,.070,.065)
    // A floral garland built from compact instances, with gilded crown bands.
    for(let i=0;i<9;i++){const a=Math.PI*i/8;add(g,lionGeo,i%2?'deityGold':'deityWhite',x+Math.cos(a)*.54,py+.80-Math.sin(a)*.32,zz+.46,.085,.085,.045)}
    for(let i=0;i<5;i++){const off=(i-2)*.13;box(g,'deityGold',x+off,py+1.22+h*.57+.01,zz+.26,.10,.15,.08)}
    lathe(g,[[0,0],[.41,0],[.44,.13],[.30,.25],[0,.34]],'deityGold',x,py+1.22+h*.57,zz,18)
   }
   icon(-1.80,'deityWhite',.88);icon(0,'deityYellow',.76);icon(1.80,'deityBlack',.96)
   for(const x of [-2.5,2.5]){pillar(g,'bronze',x,a+.96,zz+1.1,.09,1.23);round(g,'amber',x,a+1.63,zz+1.1,.17,.17,.17)}
  }
  // Four sides of the body have horizontal moulded stone banding.
  for(const [h,thickness,m] of [[.18,.26,'templeRoof'],[.43,.12,'templeCornice'],[.63,.17,'templeCarved'],[wall-.82,.13,'templeCarved'],[wall-.58,.19,'templeCornice'],[wall-.30,.15,'templeRoof']]){
   // Perimeter mouldings only: never fill the interior or cut across doors.
   for(const side of [-1,1]){
    if(!openMandapa||h>wall-.9)box(g,m,side*(w/2-.04),a+h,z,.47,thickness,d+.36)
    for(const end of [-1,1]){
     const len=h>doorH?w+.36:(w+.36-doorW)/2
     if(h>doorH){if(side===1)box(g,m,0,a+h,z+end*d/2,len,thickness,.39)}
     else if(!openMandapa)box(g,m,side*(doorW/2+len/2),a+h,z+end*d/2,len,thickness,.39)
    }
   }
  }
  // Carved wall panels and shallow miniature pediment reliefs on the sides.
  if(!openMandapa)for(const side of [-1,1]){
   for(let i=-2;i<=2;i++){const zz=z+i*d/5;box(g,'cut',side*(w/2+.08),a+wall*.53,zz,.22,wall*.70,.35);box(g,'templeCornice',side*(w/2+.19),a+wall-.90,zz,.36,.27,.52);box(g,'templeRib',side*(w/2+.16),a+.91,zz,.32,.29,.47)}
   // Miniature shrine-like reliefs in each pilaster bay, stepped capitals
   // and recessed shadow panels read as hand-carved Kalinga stonework.
   for(const k of [-1,0,1]){
    const zz=z+k*d*.26,xx=side*(w/2+.19),yy=a+wall*.38
    box(g,'templeRib',xx,yy,zz,.15,wall*.28,d*.12);carved(xx+side*.09,yy,zz,.09,wall*.25,d*.105)
    for(let j=0;j<3;j++)box(g,'templeRib',xx+side*.03,yy+wall*.15+j*.13,zz,.24,.12,d*.17*(1-j*.19))
    for(const off of [-1,1])box(g,'templeCornice',xx+side*.06,yy,zz+off*d*.071,.13,wall*.30,.11)
   }
   for(let i=-4;i<=4;i++){const zz=z+i*d/10;add(g,unitBox,'templeCornice',side*(w/2+.19),a+wall-.60,zz,.10,.15,.15,Math.PI/4);box(g,'templeRoof',side*(w/2+.1),a+1.3,zz,.12,.11,.45)}
   for(let i=1;i<=3;i++){const xx=side*(doorW/2+(w-doorW)*i/8);box(g,'cut',xx,a+wall*.50,face+.10,.23,wall*.70,.22);box(g,'templeCornice',xx,a+wall-.96,face+.23,.37,.21,.32)}
  }
 }
 halls.forEach((h,i)=>decoratedHall(h,i===halls.length-1,i===0))
 // Dark stepped pyramidal pidha roofs: different tier groups and heights
 // produce the middle assembly and smaller entrance hall silhouettes.
 function pidha(h,n){const roofH=h.peak-h.wall-.48;for(let i=0;i<n;i++){
  const t=(i+.2)/n,step=roofH/n,yy=base+h.wall+(i+.5)*step,w=h.w*(1.06-t*.81),d=h.d*(1.08-t*.80)
  box(g,'templeRoof',0,yy,h.z,w,step*.96,d);box(g,i%3===0?'templeCarved':'templeRib',0,yy+step*.37,h.z,w+.09,step*.17,d+.09);if(i%3===0)box(g,'templeCornice',0,yy-step*.36,h.z,w+.11,.055,d+.11)
  // Vertical corner ribbing follows each individual stepped roof moulding.
  for(const side of [-1,1]){box(g,'templeRib',side*w*.49,yy,h.z,.10,step*.8,d*.45);box(g,'templeRib',0,yy,h.z+side*d*.49,w*.45,step*.8,.10)}
 }
 const top=base+h.peak-.48;lathe(g,[[0,0],[.48,0],[.55,.11],[.43,.23],[.17,.34],[0,.34]],'templeCornice',0,top,h.z,20);round(g,'templeRoof',0,top+.39,h.z,.16,.09,.16)
 }
 pidha(halls[1],22);pidha(halls[2],16);pidha(halls[3],12)
 // The rear rekha deul is not a simple pyramid. Its lower profile stays
 // broad and vertical, then curves towards the crown, with deeply offset
 // central and flanking rib channels running through 40 tightly spaced stone courses.
 const shrine=halls[0],roofY=base+shrine.wall,bodyTop=base+main-5.4
 const tower=rekhaStoneGeometry(shrine.w,shrine.d,bodyTop-roofY);geometries.push(tower)
 palette.templeRekha=palette.templeRoof;const rekha=mat('templeRekha');rekha.map=ashlar.map;rekha.bumpMap=ashlar.bump;rekha.bumpScale=.035;rekha.roughness=.94;add(g,tower,'templeRekha',0,roofY,shrine.z,1,1,1)
 // Grounded, projecting carved cornices at the tower's lower transition.
 for(const [y,h,extra] of [[roofY+.10,.18,.85],[roofY+.35,.14,.55],[roofY+.62,.29,.45]])carved(0,y,shrine.z,shrine.w+extra,h,shrine.d+extra)
 // Taller pale ribbed amalaka, terracotta kalasha and the weathered
 // Nilachakra follow the supplied Puri reference. The flag mast is exactly
 // 120 feet (36.576 m) above the unchanged common plinth.
 const crownScale=1.5,crownProfile=p=>p.map(([r,h])=>[r,h*crownScale])
 lathe(g,crownProfile([[0,0],[1.55,0],[1.84,.15],[2.03,.29],[2.10,.47],[2.02,.68],[1.80,.83],[1.32,.94],[0,1.0]]),'templeCrown',0,bodyTop,shrine.z,36)
 for(let i=0;i<40;i++){
  const a=i*Math.PI/20
  add(g,unitBox,'templeCrown',Math.cos(a)*2.04,bodyTop+.49*crownScale,shrine.z+Math.sin(a)*2.04,.13,.56*crownScale,.20,0,-a)
 }
 lathe(g,crownProfile([[0,0],[.54,0],[.65,.16],[.55,.39],[.31,.60],[.31,.72],[0,.82]]),'templeKalasha',0,bodyTop+crownScale,shrine.z,24)
 const peak=base+main,chakraY=bodyTop+2.38*crownScale
 pillar(g,'templeChakra',0,(peak+bodyTop+1.82*crownScale)/2,shrine.z,.040,peak-bodyTop-1.82*crownScale)
 const chakra=new THREE.TorusGeometry(.39,.045,8,24);geometries.push(chakra);add(g,chakra,'templeChakra',0,chakraY,shrine.z,1.35,1.35,1)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  add(g,unitBox,'templeChakra',Math.sin(a)*.19*1.35,chakraY+Math.cos(a)*.19*1.35,shrine.z,.04,.38*1.35,.04,0,0,-a)
  add(g,lionGeo,'templeChakra',Math.sin(a)*.44*1.35,chakraY+Math.cos(a)*.44*1.35,shrine.z,.09,.125,.05)
 }
 const flag=new THREE.BufferGeometry()
 flag.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.45,-.10,.04,.30,-.28,.04, .30,-.28,.04,.88,-.35,-.07,.72,-.53,-.06, .72,-.53,-.06,1.15,-.63,.08,1.0,-.66,.04, 0,0,0,.30,-.28,.04,0,-.39,0, 0,-.39,0,.30,-.28,.04,.72,-.53,-.06],3))
 flag.computeVertexNormals();geometries.push(flag);mat('templeFlag').side=THREE.DoubleSide
 add(g,flag,'templeFlag',0,peak-.02,shrine.z,1.25,1.35,1.25)
 // Darshan sign follows the scaled hall, while the main gate is unchanged.
 sign(g,'Darshan Area • Sanctum Closed',0,base+3.2,-6.9,3.7,.37)
 g.scale.set(1,1,1);g.updateMatrix()
 sign(g,'Singhadwara • Jagannath Temple',0,6.58,D+2.24,7.4,.7)

 }

 function mosque(g){plaza(g,108,124);plazaFurniture(g,108,124)
 // Original Pearl Mosque precinct: a large white marble sahan (courtyard),
 // repeated open colonnades, an axial prayer hall and a family of domes.
 // Inspired by the Sheikh Zayed Grand Mosque, with original proportions and
 // floral pattern instead of copying that site's commissioned mosaic artworks.
 const p=.65;box(g,'marble',0,p/2,-4,90,p,104);surface(g,0,-4,90,104,p);stairs(g,0,50,24,p,4)
 const hallW=68,hallD=68,hallZ=-15.5,hallH=15.2,front=hallZ+hallD/2
 // Separate walls, floor and ceiling: the former solid box made the hall
 // inaccessible. Use matching pedestrian collision strips, not a full footprint.
 const back=hallZ-hallD/2,wall=.65
 const white=mat('mosqueWhite');white.roughness=.24;white.metalness=.06
 const trim=mat('mosqueTrim');trim.roughness=.31
 const gold=mat('mosqueGold');gold.roughness=.28;gold.metalness=.52
 const crystal=mat('mosqueCrystal');crystal.roughness=.22;crystal.emissive.setHex(0xffd7a0);crystal.emissiveIntensity=.25
 const wallBox=(x,z,w,d)=>{box(g,'mosqueWhite',x,p+hallH/2,z,w,hallH,d);block(g,x,z,w,d)}
 wallBox(0,back,hallW,wall)
 for(const side of [-1,1])wallBox(side*(hallW/2-wall/2),hallZ,wall,hallD)
 // All nine facade arches are genuine passages. Build solid piers and
 // a continuous upper spandrel with shaped openings, not inset glass.
 const openings=Array.from({length:9},(_,i)=>({x:(i-4)*7,w:i===4?6.5:5.25,h:i===4?12.3:9.8}))
 let edge=-hallW/2
 for(const {x,w,h} of openings){
  const l=x-w/2,r=x+w/2,span=l-edge
  if(span>0)wallBox(edge+span/2,front,span,wall)
  const shoulder=h*.58,shape=new THREE.Shape()
  shape.moveTo(-w/2,shoulder);shape.quadraticCurveTo(-w/2,h*.84,0,h);shape.quadraticCurveTo(w/2,h*.84,w/2,shoulder);shape.lineTo(w/2,hallH);shape.lineTo(-w/2,hallH);shape.closePath()
  const geo=new THREE.ExtrudeGeometry(shape,{depth:wall,bevelEnabled:false,curveSegments:12});geometries.push(geo);add(g,geo,'mosqueWhite',x,p,front-wall/2,1,1,1)
  edge=r
 }
 wallBox((edge+hallW/2)/2,front,hallW/2-edge,wall)
 districtFootprints.push({...rect(g,0,hallZ,hallW,hallD),h:g.position.y+p+hallH})
 // Authored blue carpet, large central floral medallion with small repeats.
 // Single texture on the walkable floor, no imported pattern or tile images.
 const carpet=mat('mosqueCarpet');carpet.roughness=.98
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=2048;c.height=2048
  const ctx=c.getContext('2d')
  if(ctx?.fillRect){
   ctx.scale(1,2048/896);ctx.fillStyle='#348aad';ctx.fillRect(0,0,2048,896)
   function flower(x,y,r,petals,fill,stroke){
    ctx.save();ctx.translate(x,y);ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=2
    for(let i=0;i<petals;i++){ctx.rotate(Math.PI*2/petals);ctx.beginPath();ctx.ellipse(0,r*.55,r*.23,r*.48,0,0,Math.PI*2);ctx.fill();ctx.stroke()}
    ctx.beginPath();ctx.arc(0,0,r*.23,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()
   }
   for(let y=60;y<896;y+=96)for(let x=50;x<2048;x+=96){const xx=x+(Math.floor(y/96)%2)*48;flower(xx,y,35,6,'#58a4bc','#367c9c')}
   for(const [pad,col,width] of [[13,'#e1d1b8',13],[30,'#a8c6ca',6],[45,'#e8d7c1',3]]){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.strokeRect(pad,pad,2048-2*pad,896-2*pad)}
   for(let x=90;x<=1958;x+=84)for(const y of [25,871])flower(x,y,12,6,'#895d4b','#f1dfc8')
   for(const x of [460,1588])for(const y of [170,448,726]){ctx.beginPath();ctx.arc(x,y,48,0,Math.PI*2);ctx.fillStyle='#e0c8a8';ctx.fill();flower(x,y,40,8,'#b98d77','#77574e')}
   ctx.save();ctx.translate(1024,448)
   for(const [r,color] of [[200,'#e5d5bc'],[185,'#a87e70'],[170,'#ebdbc4'],[151,'#ba9b84'],[136,'#d7bfa4']]){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()}
   flower(0,0,132,12,'#af9481','#6d655d');flower(0,0,62,8,'#ded2bd','#77685d');ctx.restore()
   const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;textures.push(tex);carpet.color.setHex(0xffffff);carpet.map=tex
  }
 }
 const floorGeo=new THREE.PlaneGeometry(1,1);geometries.push(floorGeo)
 add(g,floorGeo,'mosqueCarpet',0,p+.045,hallZ,hallW-1.4,hallD-1.4,1,-Math.PI/2)
 surface(g,0,hallZ,hallW-1.4,hallD-1.4,p+.045)
 // Marble column bases, glossy white tapered shafts and delicate gold collars.
 const colGeo=new THREE.CylinderGeometry(.85,1,1,12);geometries.push(colGeo)
 for(const dz of [-25.5,-8.5,8.5,25.5])for(const x of [-25.5,-8.5,8.5,25.5]){const z=hallZ+dz;
  box(g,'mosqueWhite',x,p+.16,z,1.75,.32,1.75)
  pillar(g,'mosqueTrim',x,p+.42,z,.82,.32)
  add(g,colGeo,'mosqueWhite',x,p+7.55,z,.68,14.0,.68)
  for(const y of [p+1.1,p+3.5,p+14.45])pillar(g,'mosqueGold',x,y,z,.71,.10)
  box(g,'mosqueWhite',x,p+14.92,z,1.25,.56,1.25)
  for(let i=0;i<4;i++){const a=i*Math.PI/2;add(g,unitBox,'mosqueTrim',x+Math.sin(a)*.64,p+1.65,z+Math.cos(a)*.64,.34,.52,.06,0,a)}
  block(g,x,z,1.75,1.75)
 }
 // A gold-framed central mihrab and compact stepped minbar, leaving the
 // public prayer area open. No sacred text is invented or stamped on the wall.
 box(g,'mosqueGold',0,p+5.5,back+.47,9.5,11,.16)
 box(g,'mosqueTrim',0,p+3.8,back+.60,3.5,7.6,.13)
 arch(g,0,p+.05,back+.70,3.65,7.6,.22,'mosqueWhite')
 for(let i=0;i<6;i++){const h=.22*(i+1);box(g,'mosqueWood',6.5,p+h/2,back+2.9-i*.35,1.45,h,.39)}
 box(g,'mosqueWood',6.5,p+1.35,back+.95,1.6,2.7,.4)
 block(g,6.5,back+1.9,1.7,2.8)
 // A suspended golden bowl chandelier, curved crystal strands and warm lights.
 const ring=new THREE.TorusGeometry(1,.045,4,28);geometries.push(ring)
 for(const [r,y] of [[4.3,11.1],[4.05,10.85],[3.65,10.45],[2.95,9.95],[2.0,9.5],[.95,9.15]]){
  add(g,ring,'mosqueGold',0,p+y,hallZ,r,r,.9,Math.PI/2)
 }
 // Radial metal ribs connect the crystal tiers into one suspended bowl.
 const tiers=[[4.3,11.1],[4.05,10.85],[3.65,10.45],[2.95,9.95],[2.0,9.5],[.95,9.15]]
 const up=new THREE.Vector3(0,1,0)
 for(let i=0;i<12;i++){const a=i*Math.PI/6
  for(let j=1;j<tiers.length;j++){
   const [r0,y0]=tiers[j-1],[r1,y1]=tiers[j]
   const start=new THREE.Vector3(Math.cos(a)*r0,p+y0,hallZ+Math.sin(a)*r0),end=new THREE.Vector3(Math.cos(a)*r1,p+y1,hallZ+Math.sin(a)*r1),delta=end.clone().sub(start),mid=start.clone().add(end).multiplyScalar(.5)
   const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up,delta.clone().normalize()))
   add(g,unitBox,'mosqueGold',mid.x,mid.y,mid.z,.035,delta.length(),.035,rot.x,rot.y,rot.z)
  }
 }
 const gem=new THREE.OctahedronGeometry(1,0);geometries.push(gem)
 for(let i=0;i<24;i++){const a=i*Math.PI/12
  for(const [r,y] of [[4.2,10.8],[3.65,10.4],[2.95,9.95],[2.0,9.5],[.95,9.15]]){
   add(g,gem,'mosqueCrystal',Math.cos(a)*r,p+y,hallZ+Math.sin(a)*r,.105,.24,.105)
  }
  const x=Math.cos(a)*4.1,z=hallZ+Math.sin(a)*4.1
  add(g,gem,'mosqueCrystal',x,p+11.3,z,.12,.28,.12)
 }
 for(let i=0;i<6;i++){const a=i*Math.PI/3;pillar(g,'mosqueGold',Math.cos(a)*3.4,p+13.0,hallZ+Math.sin(a)*3.4,.025,3.7);add(g,unitBox,'mosqueGold',Math.cos(a)*1.7,p+14.85,hallZ+Math.sin(a)*1.7,.05,.05,3.4,0,Math.PI/2-a)}
 // Bright ceiling panels and framed wall bands retain white marble contrast.
 for(const z of [hallZ-30,hallZ+30])for(const x of [-16,0,16])box(g,'mosqueCrystal',x,p+14.85,z,3.1,.13,.45)
 for(const side of [-1,1]){box(g,'mosqueGold',side*(hallW/2-.76),p+5.2,hallZ,.055,.09,hallD-1);box(g,'mosqueGold',side*(hallW/2-.76),p+11.8,hallZ,.055,.09,hallD-1)}

 for(const side of [-1,1]){box(g,'ivory',side*(hallW/2-.4),p+hallH*.92,hallZ,1.25,.75,hallD+.55);for(let i=0;i<5;i++){const z=hallZ-27.2+i*13.6;box(g,'ivory',side*(hallW/2+.05),p+7,z,.18,11,.66);box(g,'mosqueBlue',side*(hallW/2+.1),p+9.1,z,.15,3.9,1.7)}}
 const profile=[[.86,0],[.94,.10],[1.05,.24],[1.09,.41],[1.01,.58],[.80,.79],[.49,.99],[.20,1.17],[.07,1.25],[0,1.30]]
 const domeGeos=new Map(),crescentGeo=new THREE.TorusGeometry(.38,.075,5,12,Math.PI*1.58);geometries.push(crescentGeo)
 // Hollow dome/drum shells have no disk on the bottom. The white inner
 // surface is lit and visible from the prayer hall through the roof aperture.
 const drumGeo=new THREE.CylinderGeometry(1,1,1,32,1,true);geometries.push(drumGeo)
 const corniceGeo=new THREE.TorusGeometry(1,.025,6,32);geometries.push(corniceGeo)
 white.side=THREE.DoubleSide
 const domes=[{x:0,z:hallZ,r:12.4,h:3},...[-1,1].flatMap(sx=>[-1,1].map(sz=>({x:sx*19,z:hallZ+sz*19,r:8.3,h:2.35})))]
 function dome(x,z,r,level,drumH=1.75){const radius=r*.86
  add(g,drumGeo,'mosqueWhite',x,level+drumH/2,z,radius,drumH,radius)
  for(const yy of [level+.06,level+drumH-.07])add(g,corniceGeo,'mosqueTrim',x,yy,z,radius,radius,1,Math.PI/2)
  for(let i=0;i<12;i++){const t=i*Math.PI/6;add(g,unitBox,'mosqueBlue',x+Math.cos(t)*(radius+.026),level+drumH*.54,z+Math.sin(t)*(radius+.026),.055,drumH*.49,r*.105,0,-t)}
  if(!domeGeos.has(r)){const geo=new THREE.LatheGeometry(profile.map(([a,b])=>new THREE.Vector2(a*r,b*r)),r>6?40:16);geometries.push(geo);domeGeos.set(r,geo)}
  add(g,domeGeos.get(r),'mosqueWhite',x,level+drumH,z,1,1,1)
  const crown=level+drumH+r*1.30;pillar(g,'bronze',x,crown+.28,z,.075,.56);round(g,'bronze',x,crown+.35,z,.18,.20,.18);add(g,crescentGeo,'bronze',x,crown+.86,z,r>6?1.25:.70,r>6?1.25:.70,r>6?1.25:.70,0,0,-Math.PI*.76)
 }
 // Cut the real circular openings into one continuous roof deck.
 const roofShape=new THREE.Shape(),hw=hallW/2+.4,hd=hallD/2+.4
 roofShape.moveTo(-hw,-hd);roofShape.lineTo(hw,-hd);roofShape.lineTo(hw,hd);roofShape.lineTo(-hw,hd);roofShape.closePath()
 for(const d of domes){const hole=new THREE.Path();hole.absarc(d.x,-(d.z-hallZ),d.r*.86-.12,0,Math.PI*2,true);roofShape.holes.push(hole)}
 const roofGeo=new THREE.ExtrudeGeometry(roofShape,{depth:.40,bevelEnabled:false,curveSegments:32});roofGeo.name='Prayer hall roof with five open dome apertures';geometries.push(roofGeo)
 add(g,roofGeo,'mosqueWhite',0,p+hallH-.40,hallZ,1,1,1,-Math.PI/2)
 for(const d of domes)dome(d.x,d.z,d.r,p+hallH,d.h)
 // Connect the existing chandelier to the dome crown with real suspension.
 pillar(g,'mosqueGold',0,p+(hallH+3+12.4*1.30+14.85)/2,hallZ,.065,hallH+3+12.4*1.30-14.85)
 for(const {x,w,h} of openings){arch(g,x,p,front+.32,w,h,.36,'mosqueWhite');for(const side of [-1,1])box(g,'mosqueGold',x+side*w*.49,p+h*.40,front+.70,.09,h*.79,.08)}
 box(g,'marble',0,p+13.9,front+.5,hallW+.8,.56,1.35);box(g,'bronze',0,p+13.47,front+1.14,hallW*.93,.09,.08);box(g,'ivory',0,p+12.38,front+.52,7.2,.52,.95)
 // Each side gallery is accessible. A line of colonnades looks into the
 // courtyard, with no full solid collision wall blocking the entrance.
 const arcadeStart=20,arcadeEnd=41,bays=4,bay=(arcadeEnd-arcadeStart)/bays
 for(const side of [-1,1]){
  const x=side*36.2,innerX=x-side*3.7,outerX=x+side*3.7,heading=side*Math.PI/2
  box(g,'marble',x,p+6.4,(arcadeStart+arcadeEnd)/2,8.1,.54,arcadeEnd-arcadeStart+.8);box(g,'ivory',x,p+6.78,(arcadeStart+arcadeEnd)/2,8.4,.24,arcadeEnd-arcadeStart+1.1)
  for(let i=0;i<=bays;i++){const z=arcadeStart+i*bay;for(const xx of [innerX,outerX]){box(g,'ivory',xx,p+.19,z,.74,.38,.74);pillar(g,'marble',xx,p+1.85,z,.28,3.4);pillar(g,'bronze',xx,p+3.53,z,.39,.24);block(g,xx,z,.73,.73,6.5)}}
  for(let i=0;i<bays;i++){const z=arcadeStart+(i+.5)*bay;for(const [xx,a] of [[innerX,-heading],[outerX,heading]]){arch(g,xx,p+.12,z,bay,5.96,.23,'marble',a);box(g,'bronze',xx,p+5.88,z,.15,.08,bay*.68)}if(i%2===0)dome(x,z,2.35,p+6.86,.65)}
 }
 // Four distinct tall minarets with square plinth, octagonal lower base,
 // circular upper shaft, layered balcony rings and crown/gold crescent.
 const oct=new THREE.CylinderGeometry(1,1,1,8);geometries.push(oct)
 for(const x of [-43,43])for(const z of [-47,43]){const h=46.8;block(g,x,z,3.7,3.7,p+h);box(g,'ivory',x,p+.40,z,3.7,.80,3.7);box(g,'marble',x,p+2.25,z,2.9,3,2.9);add(g,oct,'marble',x,p+10,z,1.52,12.5,1.52);pillar(g,'marble',x,p+25,z,1.11,19.5);pillar(g,'marble',x,p+38,z,.83,8.2)
  for(const [y,r] of [[15.8,1.95],[30.9,1.55],[41.75,1.28]]){pillar(g,'ivory',x,p+y,z,r,.50);pillar(g,'marble',x,p+y+.51,z,r-.13,.46);pillar(g,'bronze',x,p+y+.78,z,r-.10,.08);for(let i=0;i<12;i++){const a=i*Math.PI/6;pillar(g,'ivory',x+Math.cos(a)*(r-.13),p+y+.33,z+Math.sin(a)*(r-.13),.045,.61)}}
  pillar(g,'ivory',x,p+43.9,z,.91,2.5);lathe(g,profile.map(([r,y])=>[r*.92,y*.85]),'marble',x,p+45.15,z,24);pillar(g,'bronze',x,p+46.5,z,.05,.52);add(g,crescentGeo,'bronze',x,p+46.81,z,.72,.72,.72,0,0,-Math.PI*.76)
 }
 // Marble inlay designed specifically for this fictional mosque: slender
 // winding vines at the courtyard edges and geometric floral rosettes.
 // All art is original procedural geometry, flat enough for walking.
 const petal=new THREE.CircleGeometry(1,12);geometries.push(petal)
 function ellipse(x,z,rx,rz,color,yaw=0){add(g,petal,color,x,p+.024,z,rx,rz,1,-Math.PI/2,0,yaw)}
 for(let i=0;i<7;i++)for(const side of [-1,1]){const z=21+i*3.1,x=side*(21.3+2.1*Math.sin(i*.88)),c='mosqueInlay';for(let k=0;k<8;k++){const a=k*Math.PI/4;ellipse(x+Math.cos(a)*.64,z+Math.sin(a)*.64,.35,.71,k%2?'mosquePetal':'mosqueBlue',a)}ellipse(x,z,.25,.25,'bronze');for(let k=0;k<7;k++){const t=k/7,xx=side*(21.3+2.1*Math.sin((i+t)*.88)),zz=z+(t*3.1);ellipse(xx,zz,.095,.73,c,side*.14*Math.cos(i));if(k%2===0)ellipse(xx+side*.49,zz,.24,.54,c,side*.66)}}
 // Pale fine-pattern stone joints across the open court stay nearly flush.
 for(let x=-29;x<=29;x+=4.2)box(g,'ivory',x,p+.009,32,.035,.015,26)
 for(let z=20;z<=46;z+=4.2)box(g,'ivory',0,p+.009,z,58.5,.015,.035)
 for(const side of [-1,1]){garden(g,side*50,10,4.3,68);bench(g,side*27,44)}
 // Architectural precinct entry: two grounded marble piers with a
 // continuous overhead lintel. The name board is fixed above the opening,
 // not a freestanding object on the pedestrian route.
 const gateZ=55.4
 for(const side of [-1,1]){
  box(g,'mosqueWhite',side*7.15,3.25,gateZ,1.9,6.5,1.6)
  box(g,'mosqueTrim',side*7.15,.20,gateZ,2.20,.4,2.05)
  box(g,'mosqueGold',side*7.15,5.95,gateZ,2.05,.10,1.76)
  box(g,'mosqueWhite',side*7.15,6.30,gateZ,2.15,.50,1.84)
  block(g,side*7.15,gateZ,2.20,2.05,6.5)
 }
 arch(g,0,.03,gateZ-.30,13.4,7.65,.60,'mosqueWhite')
 box(g,'mosqueWhite',0,7.68,gateZ,16.4,.82,1.55)
 box(g,'mosqueGold',0,8.12,gateZ,16.65,.15,1.72)
 sign(g,'Pearl Mosque',0,7.65,gateZ+.82,8.9,.66)
 }

 function tower(g,x,z,w,d,h,i){box(g,'ivory',x,h/2,z,w,h,d);block(g,x,z,w,d,h);const n=Math.floor(h/3.6);for(let j=0;j<n;j++){const y=2+j*3.6;for(const side of [-1,1]){box(g,'glass',x,y,z+side*(d/2+.05),w*.92,2.9,.09);box(g,'blue',x+side*(w/2+.05),y,z,.09,2.9,d*.92)}}for(let k=-2;k<=2;k++){box(g,'ivory',x+k*w/5,h/2,z+d/2+.14,.21,h,.28);box(g,'ivory',x+k*w/5,h/2,z-d/2-.14,.21,h,.28)}box(g,'black',x,h+.45,z,w+.45,.9,d+.45);box(g,'green',x,h+.95,z,w*.67,.14,d*.62);box(g,'ivory',x,h+2.3,z,w*.35,2.7,d*.32);if(i%2===0)box(g,'bronze',x,h+4.1,z,.15,3.5,.15)}
 function commercial(g,x,z,w,d,h,title){box(g,'cream',x,h/2,z,w,h,d);block(g,x,z,w,d,h);box(g,'glass',x,h*.43,z+d/2+.08,w-.75,h*.69,.15);for(let i=0;i<Math.floor(w/3);i++)box(g,'bronze',x-w/2+1.5+i*3,h*.45,z+d/2+.21,.12,h*.76,.25);box(g,'black',x,h-.45,z+d/2+.21,w+.45,1,.5);box(g,'ivory',x,h+.3,z,w+.55,.6,d+.55);sign(g,title,x,h-.43,z+d/2+.5,Math.min(w*.8,24),.8)}
 function innovation(g){plaza(g,144,145);plazaFurniture(g,144,145)
 // Matching corporate twin towers anchor the complex; adjacent buildings
 // vary in floor count. The main pedestrian axis remains unobstructed.
 tower(g,-40,-27,30,31,90,0);tower(g,40,-27,30,31,90,0);tower(g,-35,22,24,25,48,2);tower(g,36,22,23,25,58,3);commercial(g,0,-52,32,22,12,'Innovation Exchange');commercial(g,0,-25,23,16,9,'The Galleria');garden(g,-55,44,12,30);garden(g,55,44,12,30);box(g,'ivory',0,.20,15,13,.4,13);box(g,'water',0,.42,15,11,.05,11);block(g,0,15,13,13);pillar(g,'water',0,2.0,15,.22,3.2)
 // Original Infocity-inspired red sandstone entrance: two intersecting
 // elliptical swept beams share a sculptural crown and clearly frame the
 // broad entrance. Concrete bases collide; there is no invisible gate wall.
 function sweptArch(x0,z0,x1,z1,rise,thick,beamWidth){const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,nx=-uz,nz=ux,positions=[],indices=[],N=44
  for(let i=0;i<=N;i++){const t=i*Math.PI/N,cx=(x0+x1)/2-ux*l*.5*Math.cos(t),cz=(z0+z1)/2-uz*l*.5*Math.cos(t),cy=.75+rise*Math.sin(t),du=l*.5*Math.sin(t),dy=rise*Math.cos(t),norm=Math.hypot(du,dy),sx=-dy/norm*ux,sz=-dy/norm*uz,sy=du/norm
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])positions.push(cx+a*thick/2*sx+b*beamWidth/2*nx,cy+a*thick/2*sy,cz+a*thick/2*sz+b*beamWidth/2*nz)
  }
  for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=(i+1)*4+(k+1)%4,d=(i+1)*4+k;indices.push(a,b,c,a,c,d)}indices.push(0,3,2,0,2,1,N*4,N*4+1,N*4+2,N*4,N*4+2,N*4+3);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();geometries.push(geo);add(g,geo,'infocityRose',0,0,0,1,1,1)
  for(const [x,z] of [[x0,z0],[x1,z1]]){box(g,'infocityEdge',x,.38,z,2.7,.76,2.7);block(g,x,z,2.7,2.7,1.2)}
 }
 sweptArch(-18.5,53.5,18.5,66,12.8,1.05,1.75);sweptArch(-18.5,66,18.5,53.5,13.65,1.05,1.75)
 // Sign plate fixed to the shared crown by slender short hanging supports.
 for(const side of [-1,1])box(g,'bronze',side*1.5,12.4,59.78,.09,1.65,.09)
 sign(g,'INFOCITY · Innovation City',0,11.5,60.15,17.7,1.3)
 const palmLeaf=new THREE.SphereGeometry(1,8,4);geometries.push(palmLeaf)
 function palm(g,x,z,i){const p=new THREE.Vector3(x,0,z).applyMatrix4(g.matrix);if(vegetation?.add)vegetation.add(root,'palm',p.x,g.position.y,p.z,7.5,i*.7,true);else{pillar(g,'copper',x,3.0,z,.22,6);for(let j=0;j<8;j++){const a=j*Math.PI/4;add(g,palmLeaf,'green',x+1.30*Math.sin(a),6.0,z+1.30*Math.cos(a),.34,.12,1.55,-.24,a,0)}}block(g,x,z,.65,.65)}
 for(const side of [-1,1]){garden(g,side*30,62,9,12);for(let i=0;i<2;i++)palm(g,side*(26+i*8),63,i)}
 // Low masonry / bronze-rail boundary, real colliders on each solid run;
 // 40m front entrance and 24m rear opening stay open to city access.
 function fence(x,z,w,d){box(g,'ivory',x,.32,z,w,.64,d);box(g,'bronze',x,1.25,z,w,.10,d);const span=Math.max(w,d),n=Math.max(2,Math.round(span/2.4)),horizontal=w>d;for(let i=0;i<=n;i++){const t=i/n-.5;box(g,'bronze',x+(horizontal?t*w:0),.95,z+(horizontal?0:t*d),.13,.67,.13)}block(g,x,z,w,d,1.35)}
 for(const side of [-1,1]){fence(side*70.8,0,.50,141);fence(side*45.4,70.8,50.8,.50);fence(side*41.4,-70.8,58.8,.50)}
 }

 function royal(g){plaza(g,126,122);plazaFurniture(g,126,122);makeGrandRoyalMall(g,{box,pillar,round,arch,sign,block,surface,add,unitBox,mat,geometries,textures});commercial(g,34,-18,37,24,19,'ROYAL • THEATRE');tower(g,0,-36,28,26,57,1);sign(g,'Royal Hotel',0,6,-22.65,18,1.6)
 // Art-deco fins, stepped gold cornice and rounded theatre marquee create
 // a separate entertainment architectural language, not a betting interface.
 for(const [x,h] of [[34,19]]){for(let i=-3;i<=3;i++){box(g,'bronze',x+i*4.7,h*.49,-5.77,.30,h*.91,.37);box(g,'cream',x+i*4.7,h*.49,-5.95,.15,h*.87,.10)}for(let k=0;k<3;k++)box(g,k%2?'bronze':'cream',x,h+.65+k*.42,-5.55,36-k*2,.34,1.05)}
 box(g,'black',34,5.3,-3.95,24,.6,5.1);box(g,'bronze',34,5.66,-1.44,24,.6,.24);sign(g,'GRAND THEATRE',34,5.68,-1.29,20,.65);for(let i=-6;i<=6;i++)round(g,'amber',34+i*1.65,5.05,-1.38,.13,.13,.13)
 for(const side of [-1,1]){pillar(g,'bronze',34+side*10,2.5,-2,.23,5);block(g,34+side*10,-2,.48,.48);commercial(g,side*33,20,30,15,8,side<0?'The Terrace Bar':'Grand Café');garden(g,side*49,36,9,24);for(let i=0;i<4;i++){const x=side*(23+i*7),z=34;pillar(g,'bronze',x,.65,z,.11,1.3);pillar(g,'cream',x,1.3,z,.83,.09);for(const d of [-1,1]){bench(g,x,z+d*1.6)}block(g,x,z,1.7,1.7)}}
 box(g,'black',0,1.6,2,24,3.2,1.2);block(g,0,2,24,1.2);sign(g,'Royal Entertainment',0,1.8,2.61,22,2.0);for(let i=0;i<9;i++)round(g,'amber',-10+i*2.5,3.4,2,.22,.22,.22)}
 function central(g){plaza(g,124,88)
 // Original heritage railway terminal. The ground-level entrance building
 // is distinct from the elevated metro platform and its street lift.
 // Procedural masonry tile is generated here, never copied from a photo.
 const brickMat=new THREE.MeshStandardMaterial({color:0xa45642,roughness:.96}),brickSmall=brickMat.clone(),mortar=new THREE.MeshStandardMaterial({color:0xd8b695,roughness:.93})
 materials.railBrick=brickMat;materials.railBrickSmall=brickSmall;materials.railStone=mortar;materials.railSlate=new THREE.MeshStandardMaterial({color:0x414c59,roughness:.71,metalness:.12});materials.railSlateRim=new THREE.MeshStandardMaterial({color:0x68737a,roughness:.73});materials.railClock=new THREE.MeshStandardMaterial({color:0xf2e6d0,roughness:.64});materials.railGlass=new THREE.MeshStandardMaterial({color:0x263d48,roughness:.26,metalness:.30});materials.railDark=new THREE.MeshStandardMaterial({color:0x252b2d,roughness:.60,metalness:.40});materials.railIvory=new THREE.MeshStandardMaterial({color:0xeee8da,roughness:.66});materials.railGreen=new THREE.MeshStandardMaterial({color:0x315b50,roughness:.76});materials.railGold=new THREE.MeshStandardMaterial({color:0xb79857,roughness:.55,metalness:.30});materials.railLuminaire=new THREE.MeshStandardMaterial({color:0xfff4dc,emissive:0xffe3a8,emissiveIntensity:.85,roughness:.65})
 for(const side of [-1,1])for(const z of [-30,-10,10,30]){pillar(g,'railDark',side*58,2.2,z,.095,4.4);box(g,'amber',side*58,4.5,z,.29,.34,.29);block(g,side*58,z,.4,.4)}
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#a99a87';ctx.fillRect(0,0,256,256);for(let row=-1;row<16;row++)for(let col=-1;col<8;col++){
   const x=col*36+(row%2?18:0),y=row*16,variation=((Math.imul(row+41,19)^Math.imul(col+17,29))>>>0)%19;ctx.fillStyle=`rgb(${151+variation},${74+variation*.56},${55+variation*.44})`;ctx.fillRect(x+1,y+1,34,14);ctx.fillStyle='rgba(255,225,188,.11)';ctx.fillRect(x+2,y+1,33,1)
  }const tile=new THREE.CanvasTexture(c);tile.colorSpace=THREE.SRGBColorSpace;tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(20,7);tile.anisotropy=4;brickMat.map=tile;brickMat.color.set(0xffffff);textures.push(tile);const small=tile.clone();small.repeat.set(6,8);small.needsUpdate=true;brickSmall.map=small;brickSmall.color.set(0xffffff);textures.push(small)
 }
 const p=.24,w=59,d=28,zc=-18,front=zc+d/2,back=zc-d/2,h=14.2
 box(g,'railStone',0,(p-.06)/2,zc,w,p-.06,d);surface(g,0,zc,w,d,p);stairs(g,0,front+1.15,19,p,3)
 // Walkable public concourse: the doorway cuts are genuine gaps in the
 // front ground wall; only actual walls and furniture obstruct movement.
 // The old solid rear wall becomes three real passages to Platform 1.
 for(const [a,b] of [[-w/2,-9.45],[-3.13,-3.0],[3.0,3.13],[9.45,w/2]]){box(g,'railBrick',(a+b)/2,p+h/2,back,b-a,h,.75);block(g,(a+b)/2,back,b-a,.75,h+p)}
 box(g,'railBrick',0,p+(4.3+h)/2,back,18.9,h-4.3,.75)
 for(const side of [-1,1]){box(g,'railBrick',side*w/2,p+h/2,zc,.75,h,d);block(g,side*w/2,zc,.75,d,h+p);box(g,'railBrick',side*19.45,p+2.15,front,20.1,4.3,.82);block(g,side*19.45,front,20.1,.82,4.3+p)}
 box(g,'railBrick',0,p+(4.3+h)/2,front,w,h-4.3,.82);box(g,'railSlate',0,p+h+.20,zc,w+.7,.4,d+.6);districtFootprints.push({...rect(g,0,zc,w,d),h:g.position.y+p+h+.4})
 // Sandstone horizontal courses and cornices, stone pilasters and jambs.
 for(const [y,t] of [[.55,.18],[4.28,.34],[8.42,.20],[13.45,.34],[14.0,.39]]){if(y<1){for(const side of [-1,1])box(g,'railStone',side*19.45,p+y,front+.47,20.1,t,.22)}else box(g,'railStone',0,p+y,front+.47,w+.3,t,.22);for(const side of [-1,1])box(g,'railStone',side*(w/2+.48),p+y,zc,.20,t,d+.2)}
 // Three full-height open entrance doorways. Jambs stand on real pedestals.
 for(const x of [-9.45,-3.13,3.13,9.45]){box(g,'railStone',x,p+2.23,front+.52,.74,4.46,.73);box(g,'railStone',x,p+.26,front+.55,.96,.52,.96);block(g,x,front+.37,.92,.92,4.8+p)}
 const ringCache=new Map()
 function roundArch(x,y,z,width,height,depth,fill=false){const key=[width,height,depth,fill].join('/');if(!ringCache.has(key)){const r=width/2,s=height-r,shape=new THREE.Shape();shape.moveTo(-r,0);shape.lineTo(r,0);shape.lineTo(r,s);shape.absarc(0,s,r,0,Math.PI,false);shape.lineTo(-r,0);shape.closePath();if(!fill){const hole=new THREE.Path(),th=.24,rr=r-th;hole.moveTo(-rr,.02);hole.lineTo(-rr,s);hole.absarc(0,s,rr,Math.PI,0,true);hole.lineTo(rr,.02);hole.closePath();shape.holes.push(hole)}const geo=fill?new THREE.ShapeGeometry(shape,8):new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:6});geometries.push(geo);ringCache.set(key,geo)}add(g,ringCache.get(key),fill?'railGlass':'railStone',x,y,z,1,1,1)}
 for(const x of [-6.25,0,6.25]){roundArch(x,p,front+.45,5.75,4.27,.16,false);box(g,'railDark',x,p+4.12,front+.81,5.22,.13,.18)}
 for(const x of [-6.25,0,6.25]){roundArch(x,p,back-.65,5.75,4.27,.16,false);sign(g,'PLATFORMS',x,p+4.5,back+.42,4.8,.48)}
 // Corner towers are symmetrical, with slate-grey hipped/pyramidal roofs.
 const roofGeo=new THREE.ConeGeometry(1,1,4);roofGeo.rotateY(Math.PI/4);geometries.push(roofGeo)
 for(const side of [-1,1]){const x=side*36.25,z=-16.2,tw=14.1,td=22.0,th=21.6
  box(g,'railBrickSmall',x,p+th/2,z,tw,th,td);block(g,x,z,tw,td,p+th+6.2);box(g,'railStone',x,p+.35,z,tw+.35,.70,td+.35)
  for(const y of [4.4,8.45,13.45,17.1,20.6,21.55])box(g,'railStone',x,p+y,z,tw+.48,.24,td+.48)
  for(const xx of [-1,1]){box(g,'railStone',x+xx*(tw/2-.36),p+th*.50,z+td/2+.10,.57,th,.28);for(let i=0;i<12;i++)box(g,'railBrickSmall',x+xx*(tw/2-.35),p+.9+i*1.65,z+td/2+.23,.88,.72,.32)}
  for(let i=0;i<3;i++)for(const xx of [-1,1]){const px=x+xx*3.0,y=p+2.1+i*5.75,f=z+td/2+.045;roundArch(px,y,f,3.2,4.25,.07,true);roundArch(px,y,f+.14,3.82,4.58,.20,false);box(g,'railDark',px,y+1.78,f+.19,.09,3.52,.12);box(g,'railDark',px,y+1.95,f+.19,2.9,.10,.12)}
  box(g,'railSlateRim',x,p+th+.13,z,tw+.82,.25,td+.82);add(g,roofGeo,'railSlate',x,p+th+3.0,z,(tw+.52)/Math.SQRT2,6.0,(td+.52)/Math.SQRT2);pillar(g,'railDark',x,p+th+6.08,z,.095,.38)
 }
 // Tall arched fanlight over the main entrance, with an original curved
 // brick pediment and prominent central round analogue clock.
 const ped=new THREE.Shape();ped.moveTo(-13.6,0);ped.lineTo(13.6,0);ped.lineTo(13.6,2.4);ped.lineTo(10.3,2.4);ped.lineTo(10.3,3.2);ped.lineTo(7.2,3.2);ped.quadraticCurveTo(5.5,8.0,0,8.0);ped.quadraticCurveTo(-5.5,8.0,-7.2,3.2);ped.lineTo(-10.3,3.2);ped.lineTo(-10.3,2.4);ped.lineTo(-13.6,2.4);ped.closePath();const pedGeo=new THREE.ExtrudeGeometry(ped,{depth:1.4,bevelEnabled:false,curveSegments:12});geometries.push(pedGeo);add(g,pedGeo,'railBrickSmall',0,p+h-.25,front-.40,1,1,1);add(g,pedGeo,'railStone',0,p+h-0.12,front+1.04,1.015,1.025,.08)
 // Thin brick inset over the broad sandstone pediment rim.
 add(g,pedGeo,'railBrickSmall',0,p+h+.11,front+1.18,.96,.94,.10)
 roundArch(0,p+5.0,front+.49,13.0,9.12,.16,true);roundArch(0,p+4.77,front+.69,13.8,9.62,.22,false)
 for(const x of [-4.3,-2.15,0,2.15,4.3]){const yy=5+2.0+Math.sqrt(Math.max(0,6.35**2-x*x))*.48;box(g,'railDark',x,p+(5+yy)/2,front+.88,.13,yy-5,.12)}for(const y of [p+7.3,p+9.5,p+11.5])box(g,'railDark',0,y,front+.88,12.1,.13,.14)
 for(const side of [-1,1])for(let i=0;i<3;i++){const x=side*(12.2+i*5.6),y=p+5.3;roundArch(x,y,front+.50,3.85,6.35,.08,true);roundArch(x,y-.1,front+.62,4.33,6.62,.20,false);box(g,'railDark',x,y+2.8,front+.85,.12,5.4,.12);box(g,'railDark',x,y+2.4,front+.85,3.6,.12,.12)}
 const clockY=p+h+4.6,clockZ=front+1.46;add(g,cyl,'railDark',0,clockY,clockZ,2.56,.26,2.56,Math.PI/2);add(g,cyl,'railClock',0,clockY,clockZ+.16,2.34,.14,2.34,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;add(g,unitBox,'railDark',Math.sin(a)*1.90,clockY+Math.cos(a)*1.90,clockZ+.25,.13,i%3===0?.35:.22,.08,0,0,-a)}
 for(const [a,length,width] of [[-Math.PI/3,1.2,.16],[Math.PI/3,1.65,.11]])add(g,unitBox,'railDark',Math.sin(a)*length/2,clockY+Math.cos(a)*length/2,clockZ+.27,width,length,.09,0,0,-a);add(g,cyl,'railDark',0,clockY,clockZ+.30,.16,.09,.16,Math.PI/2)
 // Cantilevered dark steel curved canopy over all three open entrances.
 // There are no freestanding posts across the pedestrian route.
 const half=10.9,z0=front+.8,z1=front+10.2,sections=26,cy=x=>5.0+1.25*Math.sqrt(Math.max(0,1-(x/half)**2)),verts=[],idx=[];for(let i=0;i<=sections;i++){const x=-half+2*half*i/sections,y=p+cy(x);verts.push(x,y,z0,x,y,z1,x,y-.12,z0,x,y-.12,z1)}for(let i=0;i<sections;i++){const j=i*4,k=j+4;idx.push(j,k,j+1,j+1,k,k+1,j+2,j+3,k+2,j+3,k+3,k+2,j,j+2,k,j+2,k+2,k,j+1,k+1,j+3,j+3,k+1,k+3)}const canopyGeo=new THREE.BufferGeometry();canopyGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));canopyGeo.setIndex(idx);canopyGeo.computeVertexNormals();geometries.push(canopyGeo);add(g,canopyGeo,'railSlate',0,0,0,1,1,1)
 for(let i=0;i<=10;i++){const x=-half+i*2*half/10;box(g,'railDark',x,p+cy(x)-.08,(z0+z1)/2,.16,.22,z1-z0+.05)}for(const z of [z0,z1])for(let i=0;i<26;i++){const a=-half+2*half*i/26,b=a+2*half/26,ya=cy(a),yb=cy(b);add(g,unitBox,'railDark',(a+b)/2,p+(ya+yb)/2,z,Math.hypot(b-a,yb-ya)+.03,.20,.16,0,0,Math.atan2(yb-ya,b-a))}
 // Cantilever tie rods and boxed wall shoes keep the entrance canopy
 // structurally continuous without adding columns in the public doors.
 for(const x of [-10.45,-3.5,3.5,10.45]){
  const a=new THREE.Vector3(x,p+8.15,front+.55),b=new THREE.Vector3(x,p+cy(x)-.06,z1-.1),v=b.clone().sub(a),o=a.clone().addScaledVector(v,.5)
  // Orient the rectangular section exactly to the two connected endpoints.
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q)
  add(g,unitBox,'railDark',o.x,o.y,o.z,.14,.15,v.length()+.08,e.x,e.y,e.z)
  box(g,'railStone',x,a.y,front+.45,.49,.50,.42);box(g,'railDark',x,a.y,front+.73,.28,.32,.17)
  box(g,'railDark',x,b.y,z1-.1,.32,.30,.28)
 }
 box(g,'railDark',0,p+5.02,z1,21.85,.24,.17)
 sign(g,'GRAND CENTRAL RAILWAY',0,p+5.60,z1+.12,17.5,1.0)
 for(const x of [-10.8,-3.6,3.6,10.8]){box(g,'railDark',x,p+3.75,front+.7,.18,1.1,1.3);box(g,'amber',x,p+3.34,front+1.26,.40,.62,.38);box(g,'railDark',x,p+3.74,front+1.26,.48,.12,.48)}
 // A well-lit concourse inside, with ticket desks set against the rear
 // and unobstructed approach aisle from the main doors.
 box(g,'railIvory',0,p-.03,zc,w,.06,d);for(let x=-28;x<29;x+=2)box(g,'railStone',x,p+.001,zc,.013,.002,d-.15);for(let z=back+1;z<front;z+=2)box(g,'railStone',0,p+.001,z,w-.15,.002,.013);
 // Premium heritage concourse: clear central walking lanes, distinct green
 // inlay, coffered plaster ceiling and warm suspended luminaires. Furniture
 // is confined to side bays and its collision bounds match the seat layout.
 for(const x of [-10.7,10.7]){box(g,'railGreen',x,p+.004,zc,.17,.007,d-.35);box(g,'railGold',x+.18,p+.005,zc,.045,.006,d-.35)}
 for(const side of [-1,1])for(let z=back+3;z<front-1;z+=5){box(g,'railIvory',side*(w/2-.40),p+2.3,z,.08,4.0,4.76);box(g,'railGold',side*(w/2-.32),p+.45,z,.08,.16,4.8);box(g,'railGreen',side*(w/2-.31),p+4.25,z,.095,.16,4.8)}
 for(let z=back+3;z<front;z+=5.5){box(g,'railIvory',0,p+11.68,z,w-1.1,.18,5.42);box(g,'railDark',0,p+11.49,z-2.7,w-1,.18,.15);for(const x of [-21,-7,7,21]){box(g,'railGold',x,p+11.39,z,8.1,.09,.25);box(g,'railLuminaire',x,p+11.31,z,7.7,.08,.15)}}
 for(const x of [-17,0,17]){pillar(g,'railGold',x,p+9.1,zc,.08,4.5);box(g,'railDark',x,p+6.85,zc,2.6,.13,1.1);box(g,'railLuminaire',x,p+6.76,zc,2.45,.11,.95)}
 for(const o of INTERCITY_HALL_SEATS){box(g,'railGreen',o.x,p+SEAT.top-.08,o.z+SEAT.behind,o.w,.16,o.d);box(g,'railGreen',o.x,p+.78,o.z+SEAT.backrest,o.w,.52,SEAT.backDepth);addRailBenchSupport({box:(n,...v)=>box(g,n,...v.slice(0,6))},o.x,o.z,p,o.w,SEAT,{metal:'railDark',trim:'railGold'});block(g,o.x,o.z+SEAT.behind,o.w,o.d+.12,1.1)}
 addRailTicketKiosks({box:(n,...v)=>box(g,n,...v.slice(0,6)),sign:(text,x,y,z,w,h)=>sign(g,text,x,y,z,w,h),palette:{base:'railStone',body:'railSlateRim',trim:'railGold',dark:'railDark',screen:'railLuminaire'},floorY:p})
 for(const k of INTERCITY_TICKET_KIOSKS)block(g,k.x,k.z,k.w,k.d,k.height)
 sign(g,'DEPARTURES · PLATFORMS 1–4',0,p+5.95,zc-4,11,.72);sign(g,'EXIT · CITY FORECOURT',0,p+4.95,front-.60,8.7,.62);
 for(const x of [-18,18]){box(g,'railBrickSmall',x,p+.55,back+3,14,1.1,1.4);box(g,'railStone',x,p+1.13,back+3,14.4,.16,1.7);block(g,x,back+3,14.4,1.7,1.2);sign(g,x<0?'Tickets & Information':'Travel Lounge',x,p+3.1,back+.60,12,1.2)}for(let i=-3;i<=3;i++)box(g,'amber',i*7,p+h-.1,zc,3.1,.15,1.7);// Two independent, walkable railway annexes flank the public forecourt.
 // Doorways are real openings and all walls have matching obstruction bounds.
 for(const side of [-1,1]){
  const ax=side*47,az=13,aw=22,ad=17,ah=7.6,af=az+ad/2,ab=az-ad/2
  box(g,'railStone',ax,.09,az,aw,.18,ad);surface(g,ax,az,aw,ad,.18)
  for(const dx of [-aw/2,aw/2]){box(g,'railBrickSmall',ax+dx,ah/2+.18,az,.55,ah,ad);block(g,ax+dx,az,.55,ad,ah)}
  box(g,'railBrickSmall',ax,ah/2+.18,ab,aw,ah,.56);block(g,ax,ab,aw,.56,ah)
  for(const dx of [-6.9,6.9]){box(g,'railBrickSmall',ax+dx,2.05+.18,af,8.25,4.10,.55);block(g,ax+dx,af,8.25,.55,4.10);box(g,'railStone',ax+dx,.42,af+.30,8.25,.56,.17)}
  box(g,'railBrickSmall',ax,5.97+.18,af,aw,3.34,.55)
  box(g,'railSlate',ax,ah+.35,az,aw+.7,.28,ad+.7);box(g,'railStone',ax,ah+.12,af+.32,aw+.45,.25,.29)
  box(g,'railSlate',ax,4.60,af+1.85,7.7,.22,3.45)
  for(const dx of [-3.65,3.65]){pillar(g,'railDark',ax+dx,2.38,af+3.05,.14,4.58);block(g,ax+dx,af+3.05,.38,.38,4.8)}
  sign(g,side<0?'RAILWAY WAITING HALL':'RAILWAY CAFÉ & PARCEL OFFICE',ax,5.23,af+.52,19,1.03)
  // A continuous gently beveled threshold, not a step into the annex.
  box(g,'railStone',ax,.09,af+.66,5.6,.18,1.3);surface(g,ax,af+.66,5.6,1.3,.18)
  for(const dx of [-6,6]){
   box(g,'railGlass',ax+dx,2.68,af+.29,4.05,2.10,.08)
   box(g,'railStone',ax+dx,3.83,af+.41,4.28,.16,.18)
  }
  if(side<0){for(const dz of [-4,0,4]){bench(g,ax-6,az+dz);bench(g,ax+6,az+dz);block(g,ax-6,az+dz,2,.8);block(g,ax+6,az+dz,2,.8)}}
  else{box(g,'wood',ax,1.1,ab+1.5,15.2,1.7,1.45);block(g,ax,ab+1.5,15.2,1.45,1.95);for(const dx of [-7,7])for(const dz of [-1,3]){box(g,'railStone',ax+dx,.72,az+dz,1.4,.10,1.4);pillar(g,'railDark',ax+dx,.34,az+dz,.12,.68);block(g,ax+dx,az+dz,1.4,1.4)}}
  for(const dx of [-6,0,6])box(g,'amber',ax+dx,ah-.03,az,2.2,.12,1.1)
  districtFootprints.push({...rect(g,ax,az,aw,ad),h:g.position.y+ah+.48})
  garden(g,side*53,32,8,10);bench(g,side*20,22);bench(g,side*20,28)
 }
 // Actual ticket and lounge service desks face the public, with three
 // dedicated employees on the existing solid concourse floor behind them.
 const staff=makeCounterStaff(districtRoot,PURI_RAIL_COUNTER_STAFF,{uniform:'rail',name:'Grand Central Railway · ticket and lounge staff'})
 staff.root.position.copy(g.position);staff.root.rotation.copy(g.rotation);staff.root.userData.districtId='central';staff.mesh.userData.districtId='central';staffGroups.push(staff)
 // Reusable four-platform intercity yard, behind the heritage terminal.
 let yardBottom=g.position.y-.5;for(let x=-60;x<=60;x+=6)for(let z=INTERCITY_YARD.back;z<=INTERCITY_YARD.front;z+=5){const q=new THREE.Vector3(x,0,z).applyMatrix4(g.matrix);yardBottom=Math.min(yardBottom,heightAt(q.x,q.z)-.2)}const yardDepth=g.position.y-yardBottom;box(g,'railStone',0,-(yardDepth+.12)/2,INTERCITY_YARD.center,120,Math.max(.03,yardDepth-.12),50)
 const yard=makeIntercityRailYard({name:'Grand Central Railway',height:g.position.y,deferStock:progressive})
 yard.root.position.x=g.position.x;yard.root.position.z=g.position.z;yard.root.rotation.y=g.rotation.y;yard.root.userData.districtId='central';districtRoot.add(yard.root);intercityYards.push(yard)
 for(const o of civicFootprints(GRAND_CENTRAL_CIVIC))block(g,o.x,o.z,o.w,o.d)
 for(const p of INTERCITY_PLATFORMS)surface(g,0,p.z,p.halfLength*2,p.width,p.height)
 surface(g,0,INTERCITY_YARD.center,INTERCITY_YARD.halfLength*2,INTERCITY_YARD.front-INTERCITY_YARD.back,0)

 }

 function coastal(g){plaza(g,54,21);for(const side of [-1,1]){commercial(g,side*16,-4,15,8,4.6,side<0?'Seaside Café':'Beach Rentals');garden(g,side*25,2,3.4,13);bench(g,side*13,5)}sign(g,'Puri Golden Beach • Promenade',0,2.1,6.4,19,1.8);plazaFurniture(g,54,21)}
 const builders={coastal,temple,mosque,innovation,royal,central}
 for(const def of definitions){const stationId={temple:'heritage',royal:'entertainment',central:'railway'}[def.id]??def.id;const s=stations.find(s=>s.id===stationId);if(!s)continue
 const exit=Number.isFinite(s.heading)?metroStreetPoint(s):s;const ex=Number.isFinite(coord(s,'exitX'))?coord(s,'exitX'):Number(s.exit?.x??exit.x),ez=Number.isFinite(coord(s,'exitZ'))?coord(s,'exitZ'):Number(s.exit?.z??exit.z);if(!Number.isFinite(ex)||!Number.isFinite(ez))continue
 // Default faces the station along the outward station-to-exit vector.
 let dx=ex-s.x,dz=ez-s.z;if(!Math.hypot(dx,dz)){dx=0;dz=-1}const outward=Math.atan2(dx,dz),placement=DISTRICT_PLACEMENTS[def.id],yaw=Number.isFinite(s.districtYaw)?s.districtYaw:placement?.[2]??outward+Math.PI
 const [w,d]=def.span,offset=d/2+10,x=Number.isFinite(s.districtX)?s.districtX:placement?.[0]??ex-Math.sin(yaw)*offset,z=Number.isFinite(s.districtZ)?s.districtZ:placement?.[1]??ez-Math.cos(yaw)*offset
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.updateMatrix();const bounds=rect(g,0,0,w,d);let y=heightAt(x,z)+.25;for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)y=Math.max(y,heightAt(bounds.x+(i/8-.5)*bounds.w,bounds.z+(j/8-.5)*bounds.d)+.18);g.position.y=y;g.updateMatrix();districtId=def.id;builders[def.id](g)
 const front=new THREE.Vector3(0,0,d/2-4).applyMatrix4(g.matrix);districts.push({id:def.id,title:def.title,station:s.id??s.name,x,z,y,w:bounds.w,d:bounds.d,entrance:{x:front.x,z:front.z,y},yaw})
 // A grounded, broad connector crosses the station/precinct gap.
 const edge=new THREE.Vector3(0,0,d/2).applyMatrix4(g.matrix);const vx=edge.x-ex,vz=edge.z-ez,len=Math.hypot(vx,vz);if(def.id!=='temple'&&len>0.1&&len<200){const connector=new THREE.Group();const segments=Math.ceil(len/3);for(let i=0;i<segments;i++){const t=(i+.5)/segments,xx=ex+vx*t,zz=ez+vz*t,top=Math.max(heightAt(xx,zz)+.14,THREE.MathUtils.lerp(heightAt(ex,ez)+.16,y,t));if(roadReserved(xx,zz,3.2))continue;connector.position.set(xx,top,zz);connector.rotation.y=Math.atan2(vx,vz);connector.updateMatrix();const thickness=Math.max(.20,top-heightAt(xx,zz)+.12);box(connector,'ivory',0,-thickness/2,0,6,thickness,len/segments+.18);surface(connector,0,0,6,len/segments+.18,0)}}
 }
 for(const {geo,mat,items,districtId} of batches.values()){const mesh=new THREE.InstancedMesh(geo,mat,items.length);items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.userData.districtId=districtId;districtRoot.add(mesh)}
 return {districtRoot,coastalObstacles,coastalSurfaces,districtFootprints,districts,intercityYards,staffGroups,release(){for(const staff of staffGroups)staff.release();for(const y of intercityYards)y.release();districtRoot.removeFromParent();for(const m of Object.values(materials))m.dispose();for(const g of geometries)g.dispose();for(const t of textures)t.dispose();districtRoot.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.material.dispose()})}}
}
