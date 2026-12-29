import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Fictional entertainment mall architecture only; no bets, purchases,
// gambling simulation or game mechanics are implemented.
export const GRAND_ROYAL_MALL={x:-36,z:-18,width:37,depth:24,front:-6,entranceZ:-3.3,carpetEnd:7.5}
export function makeGrandRoyalMall(g,helpers){
 const {box,sign,block,surface,add,unitBox,mat,geometries,textures=[]}=helpers
 const cx=GRAND_ROYAL_MALL.x,back=-29.9,half=18.35,front=t=>-6.25+3.0*(1-t*t)
 const names={gold:'royalGold',goldDark:'royalGoldDark',stone:'royalTravertine',cream:'royalIvory',dark:'royalObsidian',red:'royalRedVelvet',glow:'royalWarmLight',glass:'royalPanoramicGlass',felt:'royalFelt',marquee:'royalMarquee'}
 function material(name,color,params){const m=mat(name);m.name=name;m.color.setHex(color);Object.assign(m,params);return m}
 material(names.gold,0xd2aa57,{metalness:.77,roughness:.28})
 material(names.goldDark,0x86623d,{metalness:.64,roughness:.38})
 material(names.stone,0xb9a18a,{roughness:.72,metalness:.04})
 material(names.cream,0xf3e7d2,{roughness:.50,metalness:.04})
 material(names.dark,0x1b2023,{roughness:.30,metalness:.24})
 material(names.red,0x68111d,{roughness:.79,metalness:0})
 material(names.glow,0xffe1a1,{emissive:new THREE.Color(0xffbd58),emissiveIntensity:1.0,roughness:.38,metalness:.03})
 material(names.glass,0x577583,{transparent:true,opacity:.53,depthWrite:false,roughness:.17,metalness:.12,side:THREE.DoubleSide})
 material(names.felt,0x1b5446,{roughness:.86,metalness:0})
 const titleMat=material(names.marquee,0xffffff,{metalness:.13,roughness:.39,emissive:new THREE.Color(0xffffff),emissiveIntensity:.55,side:THREE.DoubleSide})
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=256
  const ctx=canvas.getContext('2d')
  const dark=ctx?.createLinearGradient?.(0,0,0,256)
  if(ctx&&dark?.addColorStop){
   dark.addColorStop(0,'#34251a');dark.addColorStop(.46,'#17151b');dark.addColorStop(1,'#302218')
   ctx.fillStyle=dark;ctx.fillRect(0,0,2048,256)
   ctx.strokeStyle='#c88d3c';ctx.lineWidth=8;ctx.strokeRect(11,11,2026,234)
   ctx.strokeStyle='#f0c97b';ctx.lineWidth=3;ctx.strokeRect(22,22,2004,212)
   ctx.textAlign='center';ctx.textBaseline='middle'
   const gold=ctx.createLinearGradient(0,35,0,204);gold.addColorStop(0,'#fff6c7');gold.addColorStop(.5,'#f4ca76');gold.addColorStop(1,'#faffdd')
   ctx.font='bold 130px Georgia';ctx.shadowColor='#f6b85b';ctx.shadowBlur=15;ctx.fillStyle=gold;ctx.fillText('GRAND ROYAL CASINO',1024,112,1935)
   ctx.shadowBlur=4;ctx.font='500 30px Arial';ctx.fillStyle='#ffdc8e';ctx.fillText('ROYAL ENTERTAINMENT  ·  GRAND LOUNGE',1024,210,1900)
   const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;titleMat.map=tex;titleMat.emissiveMap=tex;titleMat.needsUpdate=true;textures.push(tex)
  }
 }
 const S=names
 const b=(m,x,y,z,w,h,d)=>box(g,m,cx+x,y,z,w,h,d)
 const cylinderGeo=new THREE.CylinderGeometry(1,1,1,10),beadGeo=new THREE.IcosahedronGeometry(1,0)
 const c=(m,x,y,z,r,h)=>{if(!geometries.includes(cylinderGeo))geometries.push(cylinderGeo);add(g,cylinderGeo,m,cx+x,y,z,r,h,r)}
 const bead=(m,x,y,z,w,h,d)=>{if(!geometries.includes(beadGeo))geometries.push(beadGeo);add(g,beadGeo,m,cx+x,y,z,w,h,d)}
 const obstacle=(x,z,w,d,h=0)=>block(g,cx+x,z,w,d,h)
 const floor=(x,z,w,d,y)=>surface(g,cx+x,z,w,d,y)
 const piece=(m,x,y,z,w,h,d,yaw=0,rx=0,rz=0)=>add(g,unitBox,m,cx+x,y,z,w,h,d,rx,yaw,rz)
 const mesh=(geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{if(!geometries.includes(geo))geometries.push(geo);add(g,geo,m,cx+x,y,z,sx,sy,sz,rx,ry,rz)}
 const bandBatches=new Map()
 function stageBand(m,pos,idx){
  if(!bandBatches.has(m))bandBatches.set(m,{pos:[],idx:[]})
  const dst=bandBatches.get(m),n=dst.pos.length/3;dst.pos.push(...pos);for(const i of idx)dst.idx.push(n+i)
 }
 // Continuous closed curved strip, the exact convex facade rather than a
 // succession of rectangles with seams. A separate mapped ribbon follows
 // the same curve to create the grand neon marquee.
 function curvedBand(w,edge,bulge,y,h,depth,m){
  const pos=[],idx=[],n=36
  for(let i=0;i<=n;i++){const t=-1+2*i/n,x=w*t,z=edge+bulge*(1-t*t);pos.push(x,y,z,x,y+h,z,x,y+h,z-depth,x,y,z-depth)}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;idx.push(a,c,b,b,c,d)}
  idx.push(0,1,2,0,2,3,n*4,n*4+2,n*4+1,n*4,n*4+3,n*4+2)
  stageBand(m,pos,idx)
 }
 function canopy(w,edge,bulge,y,depth,m){
  const pos=[],idx=[],n=34,zBack=-7.0
  for(let i=0;i<=n;i++){const t=-1+2*i/n,x=w*t,z=edge+bulge*(1-t*t);pos.push(x,y,z,x,y,zBack,x,y+depth,zBack,x,y+depth,z)}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;idx.push(a,b,c,b,d,c)}
  idx.push(0,3,1,1,3,2,n*4,n*4+1,n*4+3,n*4+1,n*4+2,n*4+3)
  stageBand(m,pos,idx)
 }
 function titleRibbon(){
  const pos=[],uv=[],idx=[],n=60,w=14.5
  for(let i=0;i<=n;i++){const t=-1+2*i/n,x=w*t,z=-3.45+3.62*(1-(x/14.7)**2)+.028;pos.push(x,5.82,z,x,7.64,z);uv.push(i/n,0,i/n,1)}
  for(let i=0;i<n;i++)idx.push(i*2,i*2+2,i*2+1,i*2+2,i*2+3,i*2+1)
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,S.marquee)
 }
 function flutedShaft(){
  const pos=[],idx=[],n=64
  for(const y of [0,1])for(let i=0;i<n;i++){const a=i*Math.PI*2/n,r=1-.11*(.5+.5*Math.cos(16*a));pos.push(Math.cos(a)*r,y-.5,Math.sin(a)*r)}
  for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(i,j,i+n,j,j+n,i+n)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return geo
 }
 const fluted=flutedShaft(),upperCap=new THREE.LatheGeometry([[.76,0],[1,.16],[.88,.35],[.65,.48],[0,.55]].map(([r,y])=>new THREE.Vector2(r,y)),16),capitalGeo=new THREE.LatheGeometry([[.84,0],[1,.10],[.94,.22],[.70,.42],[.77,.67],[1,.88],[1,.98]].map(([r,y])=>new THREE.Vector2(r,y)),24)
 function column(x,z,h=6.2,r=.46,collision=true){
  b(S.stone,x,.16,z,r*2.9,.32,r*2.9);b(S.goldDark,x,.38,z,r*2.63,.13,r*2.63)
  c(S.cream,x,.58,z,r*1.15,.27);c(S.gold,x,.77,z,r*1.22,.12)
  mesh(fluted,S.gold,x,(h-.73)/2+.79,z,r,h-.73,r)
  c(S.goldDark,x,h-.03,z,r*1.18,.17);mesh(capitalGeo,S.gold,x,h,z,r*1.38,.66,r*1.38)
  b(S.cream,x,h+.74,z,r*2.9,.17,r*2.9);b(S.gold,x,h+.86,z,r*2.96,.10,r*2.96)
  if(collision)obstacle(x,z,r*2.9+.07,r*2.9+.07,h+.91)
 }
 // Dark polished lobby floor and actual wall strips leave a wide central
 // entrance, instead of a solid collision block over the entire building.
 b(S.dark,0,-.065,-17.4,36.8,.13,25.15);floor(0,-17.4,36.6,25.0,.005)
 b(S.cream,0,.022,-17.4,36.3,.044,24.85);floor(0,-17.4,36.3,24.85,.044)
 for(const side of [-1,1]){
  b(S.stone,side*18.17,7.75,-18.0,.36,15.5,24.2);obstacle(side*18.17,-18,.40,24.2,15.5)
  // Wall relief and tall arched ornamental windows on the side elevations.
  for(let z=-27.2;z<=-8;z+=5.2){
   piece(S.glass,side*18.40,9.6,z,.09,4.95,3.80,0);piece(S.gold,side*18.47,7.1,z,.10,.12,4.15)
   column(side*18.52,z-2.2,5.9,.25,false)
  }
 }
 b(S.stone,0,7.75,back,36.55,15.5,.40);obstacle(0,back,36.6,.46,15.5)
 // Upper floor and roof are real horizontal slabs; no phantom solid blob
 // extends down into the lobby.
 b(S.cream,0,6.37,-18,36.35,.32,24.4)
 canopy(half,-6.25,3.0,6.22,.32,S.cream)
 b(S.stone,0,15.3,-17.8,36.8,.43,24.85)
 canopy(half,-6.25,3.0,15.08,.45,S.stone)
 b(S.goldDark,0,15.61,-17.8,37.2,.20,25.20)
 b(S.cream,0,15.83,-17.8,37.4,.27,25.4)
 // Front facade upper curved shell and architectural entablature.
 curvedBand(half,-6.25,3.0,6.54,8.45,.33,S.stone)
 for(const [yy,h,dep,m] of [[6.44,.24,.51,S.cream],[6.70,.12,.55,S.gold],[7.03,.16,.50,S.goldDark],[12.83,.17,.55,S.gold],[13.18,.41,.68,S.cream],[13.69,.15,.80,S.gold],[14.18,.42,.90,S.stone],[14.65,.13,1.07,S.gold],[15.03,.40,1.17,S.cream],[15.53,.18,1.25,S.goldDark]])curvedBand(half+.07,-6.25+.06,3.09,yy,h,dep,m)
 // Low-level open colonnade and real curved arch openings. Central arch
 // and two neighboring arches remain unblocked all the way to the lobby.
 const bays=7,w=half*2/bays
 const archCache=new Map()
 function archPath(path,w,h,base=0,crown=null){
  const rx=w/2,ry=crown===null?Math.min(w/2,h*.48):crown,shoulder=h-ry
  path.moveTo(-rx,base);path.lineTo(-rx,shoulder)
  path.absellipse(0,shoulder,rx,ry,Math.PI,0,true)
  path.lineTo(rx,base);path.closePath();return path
 }
 function royalArch(x,y,z,w,h,depth,m,yaw=0){
  const key=[w,h,depth].join(':')
  if(!archCache.has(key)){
   const thickness=.25,ry=Math.min(w/2,h*.48),shape=archPath(new THREE.Shape(),w,h)
   const hole=archPath(new THREE.Path(),w-2*thickness,h-thickness,.022,ry-thickness);shape.holes.push(hole)
   const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12});archCache.set(key,geo)
  }
  mesh(archCache.get(key),m,x,y,z,1,1,1,0,yaw)
 }
 const archWindowShape=archPath(new THREE.Shape(),w-.62,5.18)
 const archWindowGeo=new THREE.ShapeGeometry(archWindowShape,14)
 for(let i=0;i<=bays;i++){
  const x=-half+i*w,t=x/half,z=front(t)
  column(x,z+.08,5.74,.43)
  // Tall gilded pilaster on the upper stories, aligned with the arch pier.
  mesh(fluted,S.gold,x,9.94,z+.04,.27,5.83,.27);mesh(upperCap,S.gold,x,12.82,z+.05,.38,.65,.38)
  b(S.cream,x,7.13,z+.12,.73,.21,.65);b(S.gold,x,7.31,z+.12,.80,.10,.70);b(S.goldDark,x,13.28,z+.08,.84,.12,.74)
 }
 for(let i=0;i<bays;i++){
  const x=-half+(i+.5)*w,t=x/half,z=front(t),yaw=Math.atan2(6*t/half,1)
  royalArch(x,.15,z+.10,w-.30,5.48,.30,S.cream,yaw)
  royalArch(x,.15,z+.45,w-.64,5.28,.11,S.gold,yaw)
  // Three central arches form the real entry; four flanking bays are
  // recessed tinted windows with collision only where glass/walls exist.
  if(i<2||i>4){
   mesh(archWindowGeo,S.glass,x,.33,z-.11,.92,.98,1,0,yaw)
   piece(S.dark,x,.27,z-.16,w-.53,.53,.35,yaw)
   obstacle(x,z-.12,w-.42,1.18,5.4)
  }
  const upperW=w-.78
  royalArch(x,7.55,z+.25,upperW,4.81,.23,S.cream,yaw)
  mesh(archWindowGeo,S.dark,x,7.66,z+.225,.84,.89,1,0,yaw)
  mesh(archWindowGeo,S.glass,x,7.68,z+.248,.83,.88,1,0,yaw)
  piece(S.goldDark,x,9.69,z+.32,.085,3.98,.055,yaw)
  royalArch(x,7.60,z+.48,upperW-.35,4.52,.09,S.gold,yaw)
  // Warm accent light integrated into the arch crown.
  bead(S.glow,x,5.42,z+.62,.16,.13,.14)
  bead(S.glow,x,12.14,z+.54,.13,.13,.13)
 }
 // Grand convex entrance awning and a double gold crown. Front band
 // follows the marquee curve precisely; title is actual emissive texture.
 canopy(14.7,-3.5,3.62,5.48,.34,S.dark)
 curvedBand(14.7,-3.45,3.62,5.75,2.05,.46,S.dark)
 titleRibbon()
 for(const [y,h,m] of [[5.67,.15,S.gold],[5.90,.07,S.glow],[7.64,.12,S.glow],[7.80,.18,S.gold],[8.01,.20,S.cream]])curvedBand(14.82,-3.45,3.67,y,h,.53,m)
 // Individual incandescent bulbs batched around the curved frame.
 for(let i=0;i<=54;i++){const t=-1+2*i/54,x=14.63*t,z=-3.42+3.65*(1-t*t);for(const yy of [5.64,7.96])bead(S.glow,x,yy,z+.06,.075,.075,.075)}
 for(const side of [-1,1])for(const i of [1,2]){
  const x=side*(i===1?8.65:13.65),t=x/14.70,z=-3.50+3.60*(1-t*t)-.19
  column(x,z,4.49,.40)
 }
 // Central accessible red runner from district plaza to actual lobby floor.
 // Shallow flanking steps provide a ceremonial entry while the broad
 // middle carpet remains a continuous gently graded accessible path.
 b(S.red,0,.070,2.05,6.6,.065,10.9);floor(0,2.05,6.6,10.9,.103)
 b(S.red,0,.081,-12.0,6.6,.073,17.2);floor(0,-12.0,6.6,17.2,.118)
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){const h=.10+.10*i,z=1.15-i*.48;b(S.cream,side*6.47,h/2,z,5.15,h,.50);floor(side*6.47,z,5.15,.50,h)}
  b(S.gold,side*3.42,.10,1.95,.09,.07,10.95)
  // Velvet ropes and polished stanchions outside the primary carpet lane.
  for(const z of [1.3,4.0,6.6]){c(S.goldDark,side*3.75,.055,z,.18,.09);c(S.gold,side*3.75,.49,z,.065,.89);bead(S.gold,side*3.75,.96,z,.11,.11,.11);obstacle(side*3.75,z,.37,.37)}
  for(const z of [2.65,5.3])b(S.red,side*3.75,.74,z,.065,.07,2.65)
 }
 // Walkable premium lobby: inset marble strips, decorative coffer ceiling
 // and chandeliers, lounge seating and an elegant non-interactive bar.
 for(let i=-3;i<=3;i++){b(S.goldDark,i*4.65,.049,-17.1,.055,.013,24.0);b(S.goldDark,0,.052,-17.1+i*3.1,36.15,.013,.055)}
 for(let x=-14;x<=14;x+=7)for(let z=-26;z<=-8;z+=6){
  b(S.goldDark,x,6.15,z,7.05,.10,.11);b(S.goldDark,x,6.15,z,.11,.10,6.04)
 }
 for(const z of [-7.8,-14.3,-21.0]){
  c(S.gold,0,5.92,z,.055,.43);c(S.gold,0,5.68,z,.83,.095);c(S.goldDark,0,5.44,z,.46,.11)
  for(let k=0;k<12;k++){const a=k*Math.PI/6,x=.82*Math.cos(a),zz=z+.82*Math.sin(a);c(S.gold,x,5.52,zz,.029,.34);bead(S.glow,x,5.31,zz,.14,.17,.14)}
  bead(S.glow,0,5.28,z,.22,.27,.22)
 }
 const softGeo=new RoundedBoxGeometry(1,1,1,1,.105)
 const soft=(m,x,y,z,w,h,d,yaw=0)=>mesh(softGeo,m,x,y,z,w,h,d,0,yaw)
 // Recessed framed wall panels and polished wall sconces visually carry
 // the gilded entrance style through the entire interior.
 for(const side of [-1,1]){
  b(S.goldDark,side*17.88,.29,-17.9,.10,.32,23.4)
  for(const z of [-25.5,-19.9,-14.3,-8.7]){
   b(S.dark,side*17.94,3.10,z,.08,3.76,3.90)
   b(S.stone,side*17.88,3.10,z,.07,3.46,3.57)
   for(const yy of [1.30,4.90])b(S.gold,side*17.80,yy,z,.10,.09,3.74)
   for(const zz of [z-1.85,z+1.85])b(S.gold,side*17.80,3.10,zz,.10,3.65,.09)
   c(S.gold,side*17.62,2.36,z,.105,.57);bead(S.glow,side*17.59,2.74,z,.18,.26,.18)
  }
 }
 b(S.dark,-3.8,3.30,-29.62,13.1,3.57,.18)
 for(const y of [1.56,5.05])b(S.gold,-3.8,y,-29.50,13.2,.09,.12)
 for(const x of [-10.35,2.75])b(S.gold,x,3.30,-29.50,.09,3.58,.12)
 for(const x of [-10.0,2.4]){c(S.gold,x,2.66,-29.34,.11,.58);bead(S.glow,x,3.04,-29.30,.20,.27,.21)}
 for(const side of [-1,1])b(S.gold,side*3.35,.126,-12.0,.063,.018,17.2)
 function sofa(x,z,yaw=0){
  soft(S.dark,x,.31,z,3.3,.42,.96,yaw);soft(S.red,x,.64,z,3.26,.30,.87,yaw);soft(S.red,x,.99,z-.36,3.28,.77,.24,yaw)
  for(const side of [-1,1])soft(S.goldDark,x+side*1.57,.78,z,.22,.52,.78,yaw)
  obstacle(x,z,3.35,1.16)
 }
 function table(x,z){
  c(S.goldDark,x,.38,z,.13,.72);c(S.gold,x,.12,z,.46,.15);c(S.dark,x,.80,z,.62,.13);obstacle(x,z,1.27,1.27)
 }
 for(const z of [-9.3,-17.4,-24.1]){
  for(const side of [-1,1]){
   const x=side*10.2;sofa(x,z);table(x,z+1.80)
  }
 }
 // Dedicated lounge bar with shelves, recessed light, counter and stools.
 // No gambling interface, money, chips, wagers, payments or prizes.
 b(S.dark,10.0,1.04,-27.25,10.3,2.08,1.15);b(S.gold,10.0,2.08,-27.25,10.55,.15,1.40)
 b(S.stone,10.0,3.20,-29.55,10.7,4.0,.26)
 for(let y=2.16;y<=4.44;y+=.67){b(S.goldDark,10.0,y,-29.16,10.48,.11,.60);b(S.glow,10.0,y+.095,-28.86,10.0,.038,.035);for(let i=0;i<15;i++){const x=5.1+i*.69;c(i%3===0?S.glass:i%3===1?S.felt:S.goldDark,x,y+.25,-29.03,.075+.012*(i%3),.39);c(S.gold,x,y+.475,-29.03,.045,.09)}}
 obstacle(10.0,-27.25,10.60,1.46,2.16)
 for(let i=0;i<6;i++){const x=5.85+i*1.6;c(S.gold,x,.51,-25.67,.075,.96);c(S.goldDark,x,.10,-25.67,.32,.10);c(S.red,x,1.04,-25.67,.33,.17);obstacle(x,-25.67,.70,.70)}
 // A decorative lounge table as a nod to the fictional entertainment
 // theme; no interactions, gambling equipment or payout system.
 for(const z of [-20.8,-12.6]){b(S.dark,-14.45,.47,z,2.5,.80,1.3);b(S.gold,-14.45,.90,z,2.65,.14,1.46);b(S.felt,-14.45,1.00,z,2.45,.075,1.26);obstacle(-14.45,z,2.75,1.55)}
 // Back lobby sign uses established district sign system and is visible from
 // the lobby centre. The exterior marquee remains the signature.
 sign(g,'GRAND ROYAL  /  LOUNGE',cx-3.8,4.67,-29.16,12.3,1.02)
 for(const [m,{pos,idx}] of bandBatches){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,m)}
 return {entrance:{x:cx,z:-3.3},lobby:{x:cx,z:-12},front:-3.25,back,carpetEnd:7.5}
}
