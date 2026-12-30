// Fictional in-game Bhubaneswar station facade, inspired by the public
// representational station redevelopment image. This is original artwork
// at the game's existing 60 × 28 m terminal envelope, not survey data.
// The covered hall and railway/platform layout are unchanged.
import * as THREE from 'three'
import {makeBbsCanopyLighting} from './bbsStationLighting.js'

export const BBS_EXTERIOR=Object.freeze({
 halfWidth:30,front:-4,back:-32,wingHeight:13.8,atriumHalf:9.8,
 atriumHeight:17.8,canopyFront:10,forecourtHeight:.24
})
export const isBbsStationExterior=name=>/^Bhubaneswar Railway Station$/i.test(name)
const F=BBS_EXTERIOR,boxGeo=new THREE.BoxGeometry(),poleGeo=new THREE.CylinderGeometry(1,1,1,12)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// Four freestanding stone piers stand on the existing forecourt, not
// the ticket/road axis. Their maximum physical base footprint is exported
// so every visitor controller uses the same obstacle.
export const BBS_FACADE_COLUMNS=Object.freeze([-25.8,-14.5,14.5,25.8].map(x=>Object.freeze({x,z:-2.85,y:F.forecourtHeight,halfW:1.10,halfD:.97})))
// Public side walls and the connected interior dado are solid at pedestrian
// height. Values match the actual sandstone return wall and hall trim;
// the narrow gaps between adjoining dado panels are smaller than a walker.
export const BBS_TERMINAL_SIDE_WALLS=Object.freeze([
 Object.freeze({minX:29.41,maxX:29.99,minZ:-31.89,maxZ:-4.11}),
 Object.freeze({minX:28.9075,maxX:29.055,minZ:-30.415,maxZ:-5.585})
])
export const bbsStationExteriorBlocks=(x,z,r=.25)=>BBS_FACADE_COLUMNS.some(p=>Math.abs(x-p.x)<p.halfW+r&&Math.abs(z-p.z)<p.halfD+r)||BBS_TERMINAL_SIDE_WALLS.some(w=>Math.abs(x)>w.minX-r&&Math.abs(x)<w.maxX+r&&z>w.minZ-r&&z<w.maxZ+r)
const palette={
 sandstone:{color:0xc18d5e,roughness:.88},pale:{color:0xe2ba85,roughness:.83},ochre:{color:0xa56f40,roughness:.8},
 inset:{color:0x855435,roughness:.91},heritage:{color:0xcf9a62,roughness:.88},terracotta:{color:0xad6b42,roughness:.88},carvingLight:{color:0xf2d0a1,roughness:.78},dark:{color:0x45555a,roughness:.43,metalness:.35},steel:{color:0xd9e0e0,roughness:.37,metalness:.67},
 shadow:{color:0x75878e,roughness:.48,metalness:.4},bronze:{color:0xc49c62,roughness:.43,metalness:.5},roof:{color:0xeae9de,roughness:.55,metalness:.32},
 glass:{color:0x749fae,roughness:.15,metalness:.2,transparent:true,opacity:.54,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}
}
// The flowing canopy geometry is an art surface with a continuous eave,
// elevated middle arch, and a curving plan silhouette. Supports and mesh
// lattice are derived from exactly the same point function.
export function bbsCanopyPoint(u,v,dy=0){
 const x=u*30.2
 const easing=Math.cos(Math.PI*u/2)**1.5
 const front=5.9+4.2*easing
 const z=-8+(front+8)*v
 const y=12.55+3.3*easing+1.75*Math.sin(Math.PI*v/2)-.52*v*(u*u)+dy
 return [x,y,z]
}
function patchGeometry(point,nx,nz){
 const verts=[],ind=[]
 for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++)verts.push(...point(-1+2*ix/nx,iz/nz))
 for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const a=iz*(nx+1)+ix,b=a+nx+1;ind.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(ind);g.computeVertexNormals();return g
}
export function makeBbsStationExterior(){
 const root=new THREE.Group();root.name='Bhubaneswar · redevelopment-inspired glass atrium and sandstone civic frontage'
 const materials=new Map(),bins=new Map(),geos=[],textures=[],dummy=new THREE.Object3D()
 const mat=n=>{let m=materials.get(n);if(!m){m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...palette[n]});materials.set(n,m)}return m}
 function inst(geo,n,part,position,scale,rotation=null){
  const key=geo.uuid+n+part;let b=bins.get(key);if(!b){b={geo,n,part,mat:mat(n),items:[]};bins.set(key,b)}
  dummy.position.set(...position);dummy.scale.set(...scale);dummy.quaternion.copy(rotation??new THREE.Quaternion());dummy.updateMatrix();b.items.push(dummy.matrix.clone())
 }
 const box=(n,part,x,y,z,w,h,d)=>inst(boxGeo,n,part,[x,y,z],[w,h,d])
 function beam(n,part,a,b,w,h=w,round=false){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A),q=new THREE.Quaternion().setFromUnitVectors(round?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1),delta.clone().normalize())
  inst(round?poleGeo:boxGeo,n,part,A.addScaledVector(delta,.5).toArray(),round?[w,delta.length()+.02,h]:[w,h,delta.length()+.025],q)
 }
 const addMesh=(g,n,part)=>{geos.push(g);const o=new THREE.Mesh(g,mat(n));o.name=part;root.add(o);return o}
 // Original stylised Odisha architectural motifs: one curving tower
 // silhouette and one tiered shrine pavilion. They are raised carved
 // artwork embedded into the sandstone facade, not photographs or copies.
 function templeReliefGeometry(terraced=false){
  const right=terraced?[[1.12,0],[1.12,2.10],[.99,2.10],[.99,3.20],[.84,3.20],[.84,4.15],[.69,4.15],[.69,5.00],[.55,5.00],[.55,5.76],[.43,5.76],[.43,6.48],[.32,6.48],[.32,7.12],[.22,7.12],[.22,7.60]]:[[1.12,0],[1.12,2.1],[1.02,2.75],[.96,3.55],[.86,4.30],[.76,5.10],[.64,5.9],[.51,6.61],[.35,7.17],[.25,7.6]]
  const profile=new THREE.Shape([new THREE.Vector2(-right[0][0],0),...right.map(([x,y])=>new THREE.Vector2(x,y)),new THREE.Vector2(0,7.72),...right.slice().reverse().map(([x,y])=>new THREE.Vector2(-x,y))])
  const g=new THREE.ExtrudeGeometry(profile,{depth:.16,bevelEnabled:true,bevelSize:.038,bevelThickness:.035,bevelSegments:1,steps:1,curveSegments:3});g.computeVertexNormals();geos.push(g);return g
 }
 const temple=templeReliefGeometry(),pavilion=templeReliefGeometry(true)
 const nicheShape=new THREE.Shape();nicheShape.moveTo(-.30,0);nicheShape.lineTo(.30,0);nicheShape.lineTo(.30,.86);nicheShape.quadraticCurveTo(.30,1.35,0,1.49);nicheShape.quadraticCurveTo(-.30,1.35,-.30,.86);nicheShape.closePath()
 const nicheGeo=new THREE.ExtrudeGeometry(nicheShape,{depth:.04,bevelEnabled:false,curveSegments:5,steps:1});geos.push(nicheGeo)

 // Permanent stone entrance walls rise above the existing concourse.
 // Deep three-dimensional reveals produce a warm stone colonnade rather
 // than wall stickers. The original three pedestrian openings are intact.
 for(const side of [-1,1]){
  const x=side*(F.atriumHalf+(F.halfWidth-F.atriumHalf)/2),w=F.halfWidth-F.atriumHalf
  box('sandstone','Sandstone wing masonry',x,6.88,F.front-.08,w,13.28,.66)
  box('sandstone','Sandstone return wall',side*29.7,6.88,-18,.58,13.28,27.78)
  box('sandstone','Upper rear spandrel ties to existing wall',x,12.07,-32,w,3.2,.70)
  box('ochre','Deep plinth',x,.53,F.front+.30,w,.76,.14)
  box('pale','Projecting cornice',x,13.55,F.front+.14,w+.04,.40,1.1)
  box('pale','Side parapet cap',side*29.7,13.56,-18,.92,.40,27.8)
  // Tall vertically framed heritage reliefs connect the full warm stone
  // elevation. Large temple profiles are carved as actual raised meshes,
  // alternating a curvilinear tower with a stepped shrine profile. Layers
  // of molded ribs, plinths, doorway niches and finials cast genuine relief
  // shadows and survive game-scale viewing distances.
  for(const y of [1.15,12.43]){
   box('ochre','Continuous recessed stone shadow line',x,y,F.front+.28,w,.14,.13)
   box('pale','Continuous moulded horizontal string course',x,y+.16,F.front+.34,w,.15,.34)
  }
  for(let i=0;i<5;i++){
   const cx=side*(11.7+i*3.95),z=F.front+.50,base=2.0,terraced=i%2===1
   box('pale','Sandstone pier and recessed relief bay',cx+side*1.78,6.94,F.front+.34,.32,12.60,.40)
   box('inset','Tall recessed heritage relief panel',cx,6.82,F.front+.31,3.32,10.9,.12)
   box('terracotta','Tall warm terracotta heritage panel inset',cx,6.82,F.front+.39,3.08,10.64,.12)
   for(const a of [-1,1]){
    box('ochre','Tall relief panel deep frame',cx+a*1.53,6.82,F.front+.47,.12,10.79,.18)
    box('pale','Tall relief panel carved frame border',cx+a*1.44,6.82,F.front+.55,.075,10.42,.12)
   }
   for(const y of [1.51,12.13])box('pale','Tall relief panel projecting stone lintel',cx,y,F.front+.60,3.20,.20,.25)
   // Monolithic raised silhouette itself, not an image/textured quad.
   inst(terraced?pavilion:temple,'heritage',terraced?'Large tiered temple-shaped heritage relief':'Large curved temple-shaped heritage relief',[cx,base,z+.035],[1,1.23,1])
   for(let k=0;k<4;k++)box(k%2?'carvingLight':'ochre','Temple relief stepped stone pedestal',cx,base+.10+k*.14,z+.21,2.52-k*.13,.115,.26)
   // Carved stone support columns and a recessed arched entrance motif.
   for(const a of [-1,1]){
    const xx=cx+a*.67
    box('ochre','Temple relief pilaster shadow',xx,base+1.20,z+.212,.18,1.55,.105)
    box('carvingLight','Temple relief rounded pilaster ridge',xx,base+1.20,z+.28,.095,1.55,.085)
    for(const y of [base+.44,base+2.0])box('pale','Temple relief pilaster capital/base',xx,y,z+.27,.24,.13,.13)
   }
   inst(nicheGeo,'inset','Temple relief deep arched doorway niche',[cx,base+.49,z+.255],[1,1.09,1])
   for(const a of [-1,1])box('carvingLight','Temple relief door surround carved frame',cx+a*.37,base+1.17,z+.31,.10,1.43,.085)
   beam('pale','Temple relief carved entrance pediment',[cx-.45,base+1.95,z+.31],[cx,base+2.35,z+.31],.105,.09)
   beam('pale','Temple relief carved entrance pediment',[cx,base+2.35,z+.31],[cx+.45,base+1.95,z+.31],.105,.09)
   for(let j=0;j<10;j++){
    const f=j/10,h=2.38+f*7.06,w=2.15*(1-f*.74)
    box(j%2?'pale':'ochre','Temple tower relief horizontal sculpted bands',cx,base+h,z+.255,w,.09+j*.003,.12)
    if(j<8)for(const a of [-1,1]){
     const off=a*.31*(1-f*.68),next=a*.31*(1-(f+.10)*.68)
     beam('carvingLight','Temple tower relief tapered carved central ribs',[cx+off,base+h,z+.31],[cx+next,base+h+.62,z+.31],.105,.10)
    }
   }
   // Crown stone and finial are prominent as the vertical motif's cap.
   box('pale','Temple relief crown molding',cx,base+9.46,z+.26,.66,.19,.22)
   inst(poleGeo,'carvingLight','Sculpted rounded temple crown',[cx,base+9.65,z+.23],[.32,.19,.16])
   box('ochre','Temple relief crown finial',cx,base+9.92,z+.27,.12,.35,.11)
  }
  // Tall strip windows at the outward ends give the upper wings depth.
  for(const y of [5.55,9.32,12.04]){
   const xx=side*29.92
   for(const z of [-29.8,-24.9,-20.0,-15.1,-10.2,-5.3])box('dark','Deep-set side glazed bay',xx,y,z,.12,2.5,3.55)
   for(const z of [-29.8,-24.9,-20.0,-15.1,-10.2,-5.3])box('glass','Side wing glazing',xx+side*.078,y,z,.055,2.30,3.35)
   for(const z of [-31.55,-27.95,-25.1,-23.1,-20.2,-18.2,-15.2,-13.3,-10.4,-8.4,-5.5])box('bronze','Side window reveal frame',xx+side*.12,y,z,.11,2.55,.12)
  }
  // Two real roof slabs are tied to the masonry piers.
  box('roof','Solid station wing roof',side*20.0,F.wingHeight-.22,-18,20.2,.44,28.05)
  box('dark','Wing fascia plate',side*20,F.wingHeight-.02,-4,20,.20,1.08)
 }
 // Main central glass volume: broad tall curtain wall up to the vaulted
 // roof, with the physical lower openings left entirely clear. Existing
 // jambs and overhead entrance transom remain at the same coordinates.
 for(const side of [-1,1]){
  box('sandstone','Atrium stone anchor pier',side*9.64,8.9,-4,.67,17.3,.84)
  box('sandstone','Atrium rear piers',side*9.64,8.9,-32,.67,17.3,.84)
  box('dark','Atrium longitudinal rim beam',side*9.72,16.52,-18,.25,.31,28.1)
 }
 // Upper curtain wall follows the curving roof silhouette in multiple
 // glazed horizontal bands and continuous silver steel mullions.
 const xs=Array.from({length:11},(_,i)=>-9.35+i*1.87)
 const crown=x=>17.1+1.08*Math.cos(x/9.8*Math.PI/2)
 const front=-3.36
 for(let i=0;i<xs.length-1;i++){const x=(xs[i]+xs[i+1])/2,h=crown(x)-.18;box('glass','Rear clerestory glazing',x,(10.55+h)/2,-31.92,1.75,h-10.55,.09);box('steel','Rear clerestory supporting mullion',xs[i],(10.55+h)/2,-31.88,.12,h-10.55,.15)}
 for(let i=0;i<xs.length-1;i++){
  const a=xs[i],b=xs[i+1],x=(a+b)/2,h=crown(x)
  for(const [lo,hi] of [[5.93,9.28],[9.40,12.67],[12.79,15.65],[15.77,h-.14]]){
   box('glass','Blue glass curtain wall panel',x,(lo+hi)/2,front,b-a-.11,hi-lo,.065)
   box('dark','Glazing support gasket',x,lo,front+.075,b-a,.09,.11)
  }
 }
 for(const x of xs)box('steel','Continuous vertical curtain mullion',x,(5.93+crown(x))/2,front+.09,.13,crown(x)-5.93,.19)
 for(const y of [5.93,9.33,12.73,15.71])box('steel','Continuous horizontal curtain transom',0,y,front+.09,19.2,.17,.18)
 for(let i=0;i<xs.length-1;i++)beam('steel','Curved crown mullion',[xs[i],crown(xs[i]),front+.09],[xs[i+1],crown(xs[i+1]),front+.09],.22,.19)
 // Curved solid roof central span, protecting the real tall atrium space.
 const central=(u,v)=>[u*9.82,16.90+1.28*(1-u*u),-32+27.95*v]
 addMesh(patchGeometry(central,22,8),'roof','Continuous central curved atrium roof')
 for(let z=-31.8;z<=-4;z+=4.0){
  const v=(z+32)/27.95
  for(let i=0;i<12;i++)beam('dark','Central atrium connected structural rib',central(-1+i/6,v),central(-1+(i+1)/6,v),.15,.20)
 }
 // The reference-inspired public canopy sweeps outward in a smooth curved
 // silver shell. The 100% continuous upper skin visually shelters the plaza,
 // with distinct architectural lattice and a thin capped rounded eave.
 addMesh(patchGeometry((u,v)=>bbsCanopyPoint(u,v,.14),48,16),'roof','Flowing projecting canopy skin')
 const under=addMesh(patchGeometry((u,v)=>bbsCanopyPoint(u,v,-.09),48,16),'roof','Continuous sheltered canopy soffit');under.material=mat('pale')
 const lipPositions=[],lipIdx=[]
 for(let i=0;i<=64;i++){const u=-1+i/32;lipPositions.push(...bbsCanopyPoint(u,1,.14),...bbsCanopyPoint(u,1,-.13));if(i){const a=2*(i-1);lipIdx.push(a,a+2,a+1,a+1,a+2,a+3)}}
 const lip=new THREE.BufferGeometry();lip.setAttribute('position',new THREE.Float32BufferAttribute(lipPositions,3));lip.setIndex(lipIdx);lip.computeVertexNormals();addMesh(lip,'steel','Capped curved canopy front eave')
 const C=(u,v,h=-.30)=>bbsCanopyPoint(u,v,h)
 for(let i=0;i<=24;i++){const u=-1+i/12;for(let j=0;j<10;j++)beam('steel','Canopy continuous longitudinal lattice',[...C(u,j/10)],[...C(u,(j+1)/10)],.13,.17)}
 for(let j=0;j<=10;j++){const v=j/10;for(let i=0;i<24;i++)beam('steel','Canopy continuous transverse lattice',C(-1+i/12,v),C(-1+(i+1)/12,v),.12,.17)}
 for(let i=0;i<24;i++)for(let j=0;j<10;j++)if((i+j)%2===0)beam('shadow','Canopy diagonal truss lattice',C(-1+i/12,j/10,-.36),C(-1+(i+1)/12,(j+1)/10,-.36),.085,.09)
 for(let i=0;i<48;i++)beam('steel','Continuous rounded eave trim',C(-1+i/24,1,-.08),C(-1+(i+1)/24,1,-.08),.21,.21,true)
 // Four prominent square sandstone-clad columns anchor the branching
 // silver tree supports. Rooted bases, layered mouldings, deep corner
 // reveals and cap bearings keep the structure visibly substantial.
 for(const col of BBS_FACADE_COLUMNS){
  const {x,z,y,halfW,halfD}=col
  const w=halfW*2,d=halfD*2
  box('ochre','Grounded sandstone column square plinth',x,y+.14,z,w,.28,d)
  box('pale','Beveled sandstone plinth cap',x,y+.34,z,w-.10,.15,d-.10)
  box('sandstone','Massive sandstone-clad canopy column pier',x,y+2.70,z,w-.42,4.60,d-.40)
  for(const side of [-1,1]){
   box('ochre','Recessed column side strip',x+side*.73,y+2.72,z+d*.39,.11,4.32,.055)
   box('pale','Projecting column corner moulding',x+side*.84,y+2.72,z+d*.40,.115,4.36,.10)
  }
  for(const k of [1.7,2.95,4.2])box('ochre','Sandstone column horizontal masonry joint',x,y+k,z+d*.40,w-.43,.055,.055)
  box('ochre','Deep sandstone pier upper band',x,y+5.05,z,w-.18,.30,d-.18)
  box('pale','Substantial square sandstone pier capital',x,y+5.35,z,w,.26,d)
  box('dark','Visible steel column bearing on stone capital',x,y+5.54,z,.86,.14,.86)
  const stem=[[x,y+5.61,z],[x,7.15,z+.1],[x,8.55,z+.55]]
  for(let i=1;i<stem.length;i++)beam('steel','Branching structural column · connected main stem',stem[i-1],stem[i],.36,.36,true)
  for(const [dx,v] of [[-3.65,.82],[3.65,.82],[-1.9,.36],[1.9,.36]]){
   const u=clamp((x+dx)/30.2,-.99,.99),end=C(u,v,-.46)
   const middle=[x+dx*.31,10.18,z+(end[2]-z)*.32]
   const upper=[x+dx*.73,end[1]-1.48,end[2]-.88]
   const p=[stem.at(-1),middle,upper,end]
   for(let i=1;i<p.length;i++)beam('steel','Branching structural column · continuous steel branch',p[i-1],p[i],.19,.19,true)
   box('dark','Branch to lattice mechanical bearing',end[0],end[1]+.06,end[2],.51,.18,.51)
  }
 }
 // A large public-facing bilingual name fascia, independent of the old
 // navigation markers inside the concourse. A small real canvas sign is
 // efficient on mobile; fallback keeps headless geometry tests usable.
 box('dark','Station sign solid architectural fascia',0,10.96,front+.27,18.8,2.30,.37)
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=2048;c.height=256;const ctx=c.getContext('2d')
  if(ctx){ctx.fillStyle='#263941';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fff6de';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 106px sans-serif';ctx.fillText('ଭୁବନେଶ୍ୱର ରେଳ ଷ୍ଟେସନ',1024,70,1950);ctx.font='bold 92px sans-serif';ctx.fillText('BHUBANESWAR RAILWAY STATION',1024,186,1980)
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const g=new THREE.PlaneGeometry(18.55,2.13);geos.push(g);const m=new THREE.MeshBasicMaterial({map:t});materials.set('identity-sign',m);const o=new THREE.Mesh(g,m);o.name='Bhubaneswar Railway Station · bilingual departure facade';o.position.set(0,10.96,front+.47);root.add(o)}
 }
 // Thin side terrace face bands flank the preserved .24 m raised
 // forecourt. Central access (including the attached road) is unchanged.
 // Detailed landscaping, ramps, lights and circulation belong to phase 2.
 for(const side of [-1,1])for(let i=0;i<2;i++){
  const h=(i+1)*.12,front=18.0-(i+1)*.49
  box('sandstone','Side forecourt terraced base face',side*19.45,h/2,front,20.6,h,.49)
  box('pale','Flush side terrace stone nosing',side*19.45,h+.001,front+.20,20.6,.018,.07)
 }
 for(const {geo,part,mat,items} of bins.values()){const mesh=new THREE.InstancedMesh(geo,mat,items.length);mesh.name=part;items.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh)}
 const exteriorLighting=makeBbsCanopyLighting(root,bbsCanopyPoint)
 return {root,exteriorLighting,setNight:on=>exteriorLighting.setNight(on),release(){exteriorLighting.release();root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const g of geos)g.dispose();for(const m of materials.values())m.dispose();for(const t of textures)t.dispose()}}
}
