import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildEsplanadeCanopy,esplanadeCanopyPostTop} from './esplanadeCanopy.js'

// Forum brochure & VMZINC project references: broad cubic building,
 // fluid zinc canopy, ovoid atrium, high-gloss floor and layered balconies.
 // This is an original playable interpretation, not the real floorplan.
export const MALL_LEVEL_HEIGHT=5.6
export const MALL_PUBLIC_FLOORS=4
export function mallLayout({center,heading=0,width=110,depth=82}){
 const cos=Math.cos(heading),sin=Math.sin(heading),toWorld=(x,z)=>({x:center.x+cos*x+sin*z,z:center.z-sin*x+cos*z}),toLocal=(x,z)=>({x:(x-center.x)*cos-(z-center.z)*sin,z:(x-center.x)*sin+(z-center.z)*cos})
 const hw=width/2,hd=depth/2,atrium={rx:Math.min(18,width*.19),rz:Math.min(14,depth*.20)},lift={x:hw-12,z:0},doorHalf=6.5
 const terrace={minX:-hw+2,maxX:hw-2,minZ:hd,maxZ:hd+17}
 const bounds=(p,a,b,c,d,r)=>p.x>=a+r&&p.x<=b-r&&p.z>=c+r&&p.z<=d-r
 function walkable(x,z,r=.25,level=0){
  const p=toLocal(x,z),{rx,rz}=atrium
  if(level===0&&bounds(p,terrace.minX,terrace.maxX,terrace.minZ-r,terrace.maxZ,r)){for(const side of [-1,1])if(Math.abs(p.x-side*(hw-7))<2.5+r&&Math.abs(p.z-(hd+7))<3.5+r)return false;for(let x=-hw+6;x<hw-3;x+=11)if(Math.hypot(p.x-x,p.z-(hd+4))<.35+r)return false;return true}
  if(!bounds(p,-hw+1.0,hw-1.0,-hd+1,hd+1.0,r))return false
  if(p.z>hd-1.2&&Math.abs(p.x)>doorHalf-r)return false
  if(Math.abs(p.x-lift.x)<2.1+r&&Math.abs(p.z-lift.z)<2.1+r&&(p.x>lift.x+1.85-r||Math.abs(p.z-lift.z)>1.85-r))return false
  if(level===2){
   if([-28,-16,16,28].some(x=>Math.abs(p.x-x)<2+r&&Math.abs(p.z+1.95)<.35+r))return false
   // Fictional island station, with tracks on both sides. Only the
   // middle public platform and connecting end walkways are traversable.
   if(Math.abs(p.z)>=3.5-r&&Math.abs(p.z)<=6.9+r&&Math.abs(p.x)<hw-1)return false
   if(Math.abs(p.z)<3.5-r&&Math.abs(p.x)<hw-9)return true
  }
  if(level>0&&p.x*p.x/((rx+r)**2)+p.z*p.z/((rz+r)**2)<1)return false
  // End shops are recessed behind glazing; visible public walking loop.
  if(Math.abs(p.x)>hw-8.7-r||p.z<-hd+8.7+r)return false
  if(p.z>hd-8.7+r&&Math.abs(p.x)>doorHalf+1.3)return false
  // Lift shell, open from the public side.
  if(Math.abs(p.x-lift.x)<2.1+r&&Math.abs(p.z-lift.z)<2.1+r&&(p.x>lift.x+1.85-r||Math.abs(p.z-lift.z)>1.85-r))return false
  return true
 }
 return {center,heading,width,depth,hw,hd,atrium,lift,doorHalf,terrace,toWorld,toLocal,walkable,height:(level=0)=>level*MALL_LEVEL_HEIGHT+.08,
  nearLift(x,z){const p=toLocal(x,z);return Math.abs(p.x-lift.x)<1.75&&Math.abs(p.z-lift.z)<1.75},entrance:toWorld(0,hd+4)}
}
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.76,...opts})
export function buildEsplanadeArchitecture(parent,layout,origin){
 const root=new THREE.Group();root.name='Nexus Esplanade One · playable luxury shopping mall';root.position.set(layout.center.x-origin.x,0,layout.center.z-origin.z);root.rotation.y=layout.heading;parent.add(root)
 const {hw,hd,atrium,lift,doorHalf}=layout,W=hw*2,D=hd*2,F=MALL_LEVEL_HEIGHT,H=MALL_PUBLIC_FLOORS*F
 root.userData.referenceSiteAcres=5.06;root.userData.gameBuildingFootprintSquareMeters=W*D;root.userData.playableRetailFloors=MALL_PUBLIC_FLOORS
 const ms={porcelain:mat(0xf0eee8,{roughness:.28}),champagne:mat(0xe2d4bc,{roughness:.27}),dark:mat(0x292c2e,{roughness:.43}),glass:mat(0x91abae,{metalness:.2,roughness:.18,transparent:true,opacity:.26}),glazing:mat(0x658691,{metalness:.3,roughness:.24}),zinc:mat(0xb2b6b7,{metalness:.73,roughness:.28}),bronze:mat(0xac8862,{metalness:.58,roughness:.30}),white:mat(0xe1e2e0),canopy:mat(0xffffff,{metalness:.44,roughness:.35,vertexColors:true,side:THREE.DoubleSide}),panel:mat(0xd0d2d2,{metalness:.44,roughness:.46}),blueglass:mat(0x426a8c,{metalness:.45,roughness:.20}),wood:mat(0x9b7959),green:mat(0x76985b),floor:mat(0xdfd7cb,{roughness:.30}),accent:mat(0x1c4439),light:new THREE.MeshStandardMaterial({color:0xfff4d7,emissive:0xffe3a7,emissiveIntensity:.65}),shop1:mat(0x9f6447),shop2:mat(0x66817f),shop3:mat(0xb6a29c)}
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24),batches=new Map(),textures=[]
 function part(geo,m,x,y,z,w,h,d,angle=0,name='Mall architectural detail'){const g=geo.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x,y,z);const a=batches.get(m)||[];a.push(g);batches.set(m,a)}
 const box=(m,x,y,z,w,h,d,name,angle=0)=>part(cube,m,x,y,z,w,h,d,angle,name)
 const pole=(m,x,y,z,r,h,name)=>part(cyl,m,x,y,z,r,h,r,0,name)
 const sign=(text,x,y,z,w,h,angle=0)=>{if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#26342e';ctx.fillRect(0,0,768,128);ctx.fillStyle='#fff3dd';ctx.font='600 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,64,745);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));o.name=text;o.position.set(x,y,z);o.rotation.y=angle;root.add(o)}
 // Public forecourt and glass entrance. No wall blocks the central portal.
 box(ms.floor,0,-.10,hd+8.5,W-4,.2,17,'Mall drop-off tiled forecourt')
 for(let x=-hw+3;x<=hw-3;x+=3)box(ms.champagne,x,.009,hd+8.5,.055,.013,16.8,'Forecourt tile joint')
 for(let s of [-1,1]){
  box(ms.dark,s*(hw-7),.17,hd+7,5,.34,7,'Raised plaza planter curb');box(ms.green,s*(hw-7),.36,hd+7,4.6,.12,6.6,'Landscaped plaza bed')
  for(let dz of [-2,0,2]){pole(ms.wood,s*(hw-7),1.4,hd+7+dz,.11,2.2,'Planter tree trunk');part(cyl,ms.green,s*(hw-7),2.75,hd+7+dz,1.3,1.25,1.3,0,'Trimmed plaza tree crown')}
  for(let x of [-1.4,1.4])box(ms.wood,s*(hw-7)+x,.42,hd+11.5,1.7,.24,.6,'Outdoor bench')
  const w=(hw-doorHalf-1);box(ms.glazing,s*(doorHalf+w/2),2.35,hd-.05,w,4.7,.15,'Front glass shop façade')
  for(let x=doorHalf+2;x<hw-1;x+=3.2)box(ms.zinc,s*x,2.35,hd+.06,.13,4.7,.19,'Connected glass facade mullion')
 }
 for(let x of [-doorHalf-.25,doorHalf+.25])box(ms.zinc,x,2.3,hd+.04,.45,4.6,.65,'Entrance door jamb')
 box(ms.zinc,0,4.85,hd+.12,doorHalf*2+1.2,.5,.8,'Open entrance lintel')
 sign('NEXUS ESPLANADE',0,6.0,hd+.32,21,1.1)
 // Curved sculptural zinc canopy follows a smooth wave, grounded on
 // cylindrical supports, intentionally distinct from generic box façades.
 const canopyGeo=buildEsplanadeCanopy(W,hd);const canopy=new THREE.Mesh(canopyGeo,ms.canopy);canopy.name='Continuous sculptural wave canopy';root.add(canopy)
 for(let x=-hw+6;x<hw-3;x+=11){const y=esplanadeCanopyPostTop(W,x);pole(ms.dark,x,y/2,hd+4,.32,y,'Real canopy support column')}
 // Full mall height: upper commercial levels with repeating zinc panels.
 const towerH=H+18
 for(let s of [-1,1]){
  // Leave the fictional middle-floor rail portal open at both ends,
  // retaining supported slabs and solid walls above and below it.
  for(let z of [-hd/2-4,hd/2+4])box(ms.white,s*(hw-.35),towerH/2,z,.7,towerH,D/2-8,'Mall outer wall flanking railway portal')
  box(ms.white,s*(hw-.35),2*F/2,0,.7,2*F,16,'Lower supported railway portal wall')
  box(ms.white,s*(hw-.35),(3*F+towerH)/2,0,.7,towerH-3*F,16,'Upper supported railway portal wall')
  if(s===1)box(ms.white,0,towerH/2,-hd+.35,W,towerH,.7,'Rear structural wall')
 }
 box(ms.white,0,(towerH+F)/2,hd-.2,W,towerH-F,.58,'Upper façade behind zinc fins')
 // Long silver-grey modular elevation, black reveal joints and blue glass blades.
 for(let x=-hw+2.8;x<hw-1.5;x+=5.6){
  for(let y=F+2;y<towerH-1;y+=4.1)box(ms.panel,x,y,hd+.15,5.42,3.95,.30,'Silver modular facade cassette')
  box(ms.dark,x-2.75,(towerH+F)/2,hd+.34,.095,towerH-F,.07,'Black vertical panel reveal')
  if(Math.round((x+hw)/5.6)%3===1){
   box(ms.blueglass,x,(towerH+F)/2,hd+.48,2.15,towerH-F-.8,.48,'Vertical blue glass facade fin')
   box(ms.zinc,x-1.13,(towerH+F)/2,hd+.65,.16,towerH-F-.8,.35,'Silver glass fin edge')
   box(ms.zinc,x+1.13,(towerH+F)/2,hd+.65,.16,towerH-F-.8,.35,'Silver glass fin edge')
  }
 }
 for(let y=F;y<towerH;y+=4.1)box(ms.dark,0,y,hd+.34,W-.4,.095,.07,'Black horizontal panel reveal')
 sign('NEXUS ESPLANADE',-hw*.38,towerH-4,hd+.82,25,2.2)
 sign('CINEMAS',hw*.52,towerH-4,hd+.82,16,2.2)

 for(let f=4;f<7;f++)box(ms.glazing,0,f*F+.35,-hd-.03,W-3,2.0,.12,'Upper commercial floor window band')
 // Playable floors: ground is solid, 3 upper platforms each have a true
 // ovoid atrium cutout instead of a decorative surface above the void.
 for(let level=0;level<MALL_PUBLIC_FLOORS;level++){
  const y=level*F
  const makeSurface=(shape,name)=>{
   // Preserve the existing walked top and precise voids, but provide
   // real soffit and vertical slab edges rather than one-sided planes.
   const g=new THREE.ExtrudeGeometry(shape,{depth:.28,steps:1,bevelEnabled:false,curveSegments:64})
   const surface=new THREE.Mesh(g,ms.porcelain);surface.rotation.x=-Math.PI/2;surface.position.y=y+.08-.28;surface.name=name;root.add(surface)
  }
  if(level===2){
   // Real open track corridors. Cut the ovoid atrium out of each retail
   // side, leaving the separate central platform and track beds unobstructed.
   for(const side of [-1,1]){
    const vertices=[],n=140;for(let i=0;i<=n;i++){const x=-hw+1+(2*hw-2)*i/n,z=Math.max(7.0,atrium.rz*Math.sqrt(Math.max(0,1-(x/atrium.rx)**2)));vertices.push(new THREE.Vector2(x,-side*z))}
    vertices.push(new THREE.Vector2(hw-1,-side*(hd-1)),new THREE.Vector2(-hw+1,-side*(hd-1)))
    makeSurface(new THREE.Shape(vertices),'Level 2 retail balcony beside open metro corridor')
   }
  }else{
   const boundary=level===0?[[-hw+1,-hd+1],[-doorHalf,-hd+1],[-doorHalf,-hd],[doorHalf,-hd],[doorHalf,-hd+1],[hw-1,-hd+1],[hw-1,hd-1],[-hw+1,hd-1]]
    :[[-hw+1,-hd+1],[hw-1,-hd+1],[hw-1,hd-1],[-hw+1,hd-1]]
   const shape=new THREE.Shape(boundary.map(([x,z])=>new THREE.Vector2(x,z)))
   if(level>0){const hole=new THREE.Path();hole.absellipse(0,0,atrium.rx,atrium.rz,0,2*Math.PI,true);shape.holes.push(hole)}
   // The ground slab also has a real elevator shaft. The cabin's moving
   // floor, rather than a coincident static slab, supports the visitor.
   const shaft=new THREE.Path(),x=lift.x,z=-lift.z;shaft.moveTo(x-2,z-2);shaft.lineTo(x-2,z+2);shaft.lineTo(x+2,z+2);shaft.lineTo(x+2,z-2);shaft.closePath();shape.holes.push(shaft)
   makeSurface(shape,'Walkable polished public mall floor '+level)
  }
  // A warm champagne perimeter, actual balustrades and exterior shop fronts.
  for(let x=-hw+10;x<hw-8;x+=4.1){
   box(ms.champagne,x,y+.09,-hd+9,3.8,.018,1.4,'Champagne tile accent')
   if(level===0&&Math.abs(x)<8)continue
   box(ms.champagne,x,y+.09,hd-9,3.8,.018,1.4,'Champagne tile accent')
  }
  if(level>0){
   for(let i=0,n=72;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,x=atrium.rx*Math.cos(a),z=atrium.rz*Math.sin(a),xx=atrium.rx*Math.cos(b),zz=atrium.rz*Math.sin(b);if(level===2&&Math.abs((z+zz)/2)<7.15)continue;const len=Math.hypot(xx-x,zz-z),angle=Math.atan2(-(zz-z),xx-x)
    box(ms.champagne,(x+xx)/2,y-.19,(z+zz)/2,len+.03,.41,.56,'Solid atrium balcony fascia',angle)
    box(ms.glass,(x+xx)/2,y+.52,(z+zz)/2,len+.03,.92,.075,'Glass balcony railing',angle)
    box(ms.bronze,(x+xx)/2,y+1.01,(z+zz)/2,len+.03,.07,.11,'Connected bronze railing top',angle)
    if(i%3===0)pole(ms.bronze,x,y+.54,z,.04,1.08,'Anchored atrium railpost')
   }
  }
  for(let s of [-1,1])for(let z=-hd+12;z<hd-13;z+=9.5){
   const x=s*(hw-8.1),angle=s*Math.PI/2
   box(ms.dark,x,y+2.44,z,.38,4.72,8.7,'Recessed store entrance frame')
   box(ms.glass,x-s*.22,y+1.86,z,.10,3.62,7.7,'Storefront glass')
   box(ms.light,x-s*.29,y+4.58,z,.12,.075,7.7,'Storefront lighting')
   box([ms.shop1,ms.shop2,ms.shop3][Math.abs(Math.round(z+level))%3],s*(hw-4),y+1.42,z,6.6,2.8,8.0,'Shop display interior')
   if(level===0)sign(['FASHION','LIFESTYLE','HOME','CAFÉ'][Math.abs(Math.round(z))%4],x-s*.29,y+4.05,z,5.5,.65,-angle)
  }
  for(let x=-hw+13;x<hw-9;x+=10){box(ms.dark,x,y+2.42,-hd+8,.8,4.62,7.4,'Rear shop entry frame',Math.PI/2);box(ms.glass,x,y+1.8,-hd+8.45,8.1,3.45,.10,'Rear storefront glazing');box(ms.light,x,y+4.65,-hd+8.5,8,.05,.10,'Retail lighting')}
  // Continuous metal-capped column grid and overhead lights.
  for(let s of [-1,1])for(let z of [-hd+13,hd-13]){pole(ms.white,s*(hw-13),y+F/2,z,.42,F,'Grounded floor-to-floor columns');pole(ms.zinc,s*(hw-13),y+.21,z,.53,.42,'Column stone and metallic plinth')}
  for(let z of [-hd+11,hd-11])box(ms.light,0,y+F-.27,z,W-20,.055,.13,'Continuous ceiling lighting')
  // Modern bronze and glass lift frontage, open to the public path.
  const lx=lift.x,lz=lift.z
  for(let s of [-1,1])box(ms.bronze,lx,y+2.5,lz+s*2.0,4.05,5,.12,'Bronze lift side frame')
  box(ms.glass,lx+2.0,y+2.5,lz,.12,5,4.0,'Lift glass rear')
  for(const side of [-1,1])box(ms.bronze,lx+side*2.05,y+5.0,lz,.14,.18,4.1,'Lift shaft frame')
  // A seated thin metal sill: 3mm above the landing, with just 5mm
  // intentional running clearance from the 3.96m moving cabin floor.
  box(ms.zinc,lx-2.06,y+.071,lz,.15,.024,3.8,'Flush brushed elevator landing sill')
  sign('LIFT · FLOOR '+level,lx-2.12,y+3.9,lz,3.1,.55,-Math.PI/2)
 }
 // Continuous bronze/glass cabin with independent sliding doors. The
 // active car moves inside the shaft and carries the visitor smoothly.
 const cabin=new THREE.Group();cabin.name='Operable bronze-framed glass elevator';cabin.position.set(lift.x,0,lift.z);root.add(cabin)
 const cm=(m,x,y,z,w,h,d,name)=>{const o=new THREE.Mesh(cube,m);o.name=name;o.position.set(x,y,z);o.scale.set(w,h,d);cabin.add(o);return o}
 cm(ms.champagne,0,.01,0,3.96,.14,3.96,'Cabin floor');cm(ms.white,0,3.1,0,3.86,.16,3.86,'Cabin ceiling')
 for(const s of [-1,1]){cm(ms.glass,0,1.55,s*1.87,3.75,2.9,.09,'Transparent cabin side');for(const x of [-1.85,1.85])cm(ms.bronze,x,1.55,s*1.87,.09,3.1,.09,'Cabin bronze corner post')}
 cm(ms.glass,1.85,1.55,0,.09,2.9,3.76,'Glass cabin rear')
 cm(ms.light,0,2.99,0,2.8,.06,.18,'Cabin ceiling light')
 const cabinDoors=[cm(ms.glass,-1.86,1.49,-.91,.10,2.85,1.82,'Sliding left glass door'),cm(ms.glass,-1.86,1.49,.91,.10,2.85,1.82,'Sliding right glass door')]
 const doorFrames=[cm(ms.bronze,-1.86,1.49,-.04,.13,2.9,.08,'Left door bronze edge'),cm(ms.bronze,-1.86,1.49,.04,.13,2.9,.08,'Right door bronze edge')]
 function setLiftPose(height=0,open=1){cabin.position.y=height;for(let j=0;j<cabinDoors.length;j++){const side=j===0?-1:1;cabinDoors[j].position.z=side*(.91+1.85*open);doorFrames[j].position.z=side*(.04+1.85*open)}}
 setLiftPose(0,1)
 // Fictional in-mall metro station on Level 2, intentionally
 // separate from the real mall architecture. No actual service claimed.
 const level=2,y=level*F,trackHalf=W/2+20
 for(const [a,b] of [[-trackHalf,lift.x-2],[lift.x+2,trackHalf]])box(ms.champagne,(a+b)/2,y-.12,0,b-a,.40,7.0,'Continuous central island metro platform');for(const side of [-1,1])box(ms.champagne,lift.x,y-.12,side*2.75,4,.40,1.5,'Island platform elevator shaft rim')
 for(const side of [-1,1]){
  const z=side*5.05
  box(ms.dark,0,y-1.23,z,trackHalf*2,.25,3.5,'Supported fictional metro rail deck')
  for(const dz of [-.78,.78])box(ms.zinc,0,y-1.005,z+dz,trackHalf*2,.10,.075,'Parallel steel railway running rail')
  for(let x=-trackHalf+1;x<trackHalf;x+=.82)box(ms.wood,x,y-1.095,z,.24,.12,2.25,'Grounded rail sleepers')
  box(ms.champagne,0,y+.10,side*3.35,trackHalf*2,.05,.23,'Platform tactile safety edge')
  const doors=[-22,-6,10],segments=[-trackHalf,...doors.flatMap(d=>[d-1.08,d+1.08]),trackHalf]
  for(let i=0;i<segments.length-1;i+=2){const a=segments[i],b=segments[i+1];box(ms.glass,(a+b)/2,y+.67,side*3.45,b-a,1.20,.065,'Platform safety screen');box(ms.zinc,(a+b)/2,y+1.29,side*3.45,b-a,.08,.10,'Connected platform screen top');for(let x=a;x<=b;x+=3.2)pole(ms.zinc,x,y+.65,side*3.45,.06,1.28,'Platform gate support')}

 }
 for(let s of [-1,1])for(let x of [-hw-13,-hw+5,hw-5,hw+13]){
  pole(ms.zinc,x,(y-.3)/2,s*6.2,.71,y-.3,'Round structural metro support from grade')
  box(ms.zinc,x,y-.40,s*6.2,4.0,.55,2.2,'Supported track deck crosshead')
 }
 for(const x of [-28,-16,16,28]){box(ms.champagne,x,y+.46,-1.95,4,.15,.7,'Metro platform waiting bench');for(const xx of [-1.4,1.4])box(ms.zinc,x+xx,y+.24,-1.95,.16,.47,.52,'Bench pedestal')}
 sign('METRO · TRACK 1',-hw+15,y+2.7,-1.0,5.8,.7);sign('METRO · TRACK 2',hw-15,y+2.7,1.0,5.8,.7,Math.PI)
 const screenDoors=[]
 for(const side of [-1,1])for(const x of [-22,-6,10])for(const half of [-1,1]){
  const o=new THREE.Mesh(cube,ms.glass);o.name='Animated train platform screen door';o.scale.set(1.08,1.23,.09);o.position.set(x+half*.54,y+.67,side*3.45);root.add(o);screenDoors.push({o,side,x,half})
 }
 const fareGate=new THREE.Group();fareGate.name='Mall island fare gate';fareGate.position.set(38,y,0);root.add(fareGate)
 for(const z of [-3.0,-1.55,1.55,3.0]){const o=new THREE.Mesh(cube,ms.zinc);o.scale.set(.35,.95,.84);o.position.set(0,.48,z);fareGate.add(o)}
 const farePanels=[-1,1].map(side=>{const o=new THREE.Mesh(cube,ms.glass);o.name='Animated ticket scan gate';o.position.set(0,.56,side*.65);o.scale.set(.11,.86,1.3);fareGate.add(o);return {o,side}})
 for(const z of [-2.4,2.4]){box(ms.dark,41,y+.92,z,.68,1.85,.58,'Metro ticket vending machine');box(ms.glazing,40.63,y+1.36,z,.08,.48,.40,'Vending touch screen')}
 function setMetroDoors(snapshot,ticket){for(const d of screenDoors){const t=snapshot.find(q=>q.station===0&&q.track===(d.side===1?0:1));d.o.position.x=d.x+d.half*(.54+1.08*(t?.doors??0))}for(const p of farePanels)p.o.position.z=p.side*(.65+(ticket?1.3:0))}
 // Skylight over the ovoid center, connected to upper roof beams.
 for(let i=-4;i<=4;i++)box(ms.zinc,0,H+.2,i*3.4,atrium.rx*2+.9,.25,.18,'Skylight structural crossbeam')
 box(ms.white,0,towerH+.13,0,W,.26,D,'Upper commercial roof slab');
 const skylight=new THREE.Mesh(new THREE.CircleGeometry(1,80),ms.glass);skylight.rotation.x=-Math.PI/2;skylight.scale.set(atrium.rx,atrium.rz,1);skylight.position.y=H+.36;root.add(skylight)
 for(const [m,gs] of batches){const geo=mergeGeometries(gs);const mesh=new THREE.Mesh(geo,m);mesh.name='Batched Esplanade architecture';root.add(mesh);gs.forEach(g=>g.dispose())}
 return {root,layout,cabin,setLiftPose,setMetroDoors,release(){root.removeFromParent();const gs=new Set([cube,cyl]),materials=new Set(Object.values(ms));root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)materials.add(o.material)});gs.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
