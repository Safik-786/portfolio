import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Forum brochure & VMZINC project references: broad cubic building,
 // fluid zinc canopy, ovoid atrium, high-gloss floor and layered balconies.
 // This is an original playable interpretation, not the real floorplan.
export const MALL_LEVEL_HEIGHT=5.6
export const MALL_PUBLIC_FLOORS=4
export function mallLayout({center,heading=0,width=110,depth=82}){
 const cos=Math.cos(heading),sin=Math.sin(heading),toWorld=(x,z)=>({x:center.x+cos*x+sin*z,z:center.z-sin*x+cos*z}),toLocal=(x,z)=>({x:(x-center.x)*cos-(z-center.z)*sin,z:(x-center.x)*sin+(z-center.z)*cos})
 const hw=width/2,hd=depth/2,atrium={rx:Math.min(18,width*.19),rz:Math.min(14,depth*.20)},lift={x:hw-12,z:hd-13},doorHalf=6.5
 const terrace={minX:-hw+2,maxX:hw-2,minZ:hd,maxZ:hd+17}
 const bounds=(p,a,b,c,d,r)=>p.x>=a+r&&p.x<=b-r&&p.z>=c+r&&p.z<=d-r
 function walkable(x,z,r=.25,level=0){
  const p=toLocal(x,z),{rx,rz}=atrium
  if(level===0&&bounds(p,terrace.minX,terrace.maxX,terrace.minZ-r,terrace.maxZ,r))return true
  if(!bounds(p,-hw+1.0,hw-1.0,-hd+1,hd+1.0,r))return false
  if(p.z>hd-1.2&&Math.abs(p.x)>doorHalf-r)return false
  if(level===2){
   // Fictional island station, with tracks on both sides. Only the
   // middle public platform and connecting end walkways are traversable.
   if(Math.abs(p.z)>=3.1-r&&Math.abs(p.z)<=6.9+r&&Math.abs(p.x)<hw-1)return false
   if(Math.abs(p.z)<3.1-r&&Math.abs(p.x)<hw-9)return true
  }
  if(level>0&&p.x*p.x/((rx+r)**2)+p.z*p.z/((rz+r)**2)<1)return false
  // End shops are recessed behind glazing; visible public walking loop.
  if(Math.abs(p.x)>hw-8.7-r||p.z<-hd+8.7+r)return false
  if(p.z>hd-8.7+r&&Math.abs(p.x)>doorHalf+1.3)return false
  // Lift shell, open from the public side.
  if(Math.abs(p.x-lift.x)<2+r&&Math.abs(p.z-lift.z)<2+r&&p.x>lift.x+.5)return false
  return true
 }
 return {center,heading,width,depth,hw,hd,atrium,lift,doorHalf,terrace,toWorld,toLocal,walkable,height:(level=0)=>level*MALL_LEVEL_HEIGHT+.08,
  nearLift(x,z){const p=toLocal(x,z);return Math.hypot(p.x-lift.x,p.z-lift.z)<3.5},entrance:toWorld(0,hd+4)}
}
const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.76,...opts})
export function buildEsplanadeArchitecture(parent,layout,origin){
 const root=new THREE.Group();root.name='Nexus Esplanade One · playable luxury shopping mall';root.position.set(layout.center.x-origin.x,0,layout.center.z-origin.z);root.rotation.y=layout.heading;parent.add(root)
 const {hw,hd,atrium,lift,doorHalf}=layout,W=hw*2,D=hd*2,F=MALL_LEVEL_HEIGHT,H=MALL_PUBLIC_FLOORS*F
 const ms={porcelain:mat(0xf0eee8,{roughness:.28}),champagne:mat(0xe2d4bc,{roughness:.27}),dark:mat(0x292c2e,{roughness:.43}),glass:mat(0x91abae,{metalness:.2,roughness:.18,transparent:true,opacity:.26}),glazing:mat(0x658691,{metalness:.3,roughness:.24}),zinc:mat(0xb2b6b7,{metalness:.73,roughness:.28}),bronze:mat(0xac8862,{metalness:.58,roughness:.30}),white:mat(0xe1e2e0),wood:mat(0x9b7959),green:mat(0x76985b),floor:mat(0xdfd7cb,{roughness:.30}),accent:mat(0x1c4439),light:new THREE.MeshStandardMaterial({color:0xfff4d7,emissive:0xffe3a7,emissiveIntensity:.65}),shop1:mat(0x9f6447),shop2:mat(0x66817f),shop3:mat(0xb6a29c)}
 const cube=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,24),batches=new Map(),textures=[]
 function part(geo,m,x,y,z,w,h,d,angle=0,name='Mall architectural detail'){const g=geo.clone();g.scale(w,h,d);g.rotateY(angle);g.translate(x,y,z);const a=batches.get(m)||[];a.push(g);batches.set(m,a)}
 const box=(m,x,y,z,w,h,d,name,angle=0)=>part(cube,m,x,y,z,w,h,d,angle,name)
 const pole=(m,x,y,z,r,h,name)=>part(cyl,m,x,y,z,r,h,r,0,name)
 const sign=(text,x,y,z,w,h,angle=0)=>{if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#26342e';ctx.fillRect(0,0,768,128);ctx.fillStyle='#fff3dd';ctx.font='600 44px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,64,745);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));o.name=text;o.position.set(x,y,z);o.rotation.y=angle;root.add(o)}
 // Public forecourt and glass entrance. No wall blocks the central portal.
 box(ms.floor,0,-.10,hd+8.5,W-4,.2,17,'Mall drop-off tiled forecourt')
 for(let x=-hw+3;x<=hw-3;x+=3)box(ms.champagne,x,.009,hd+8.5,.055,.013,16.8,'Forecourt tile joint')
 for(let s of [-1,1]){
  box(ms.green,s*(hw-7),.12,hd+7,5,.24,7,'Landscaped plaza bed')
  for(let x of [-1.4,1.4])box(ms.wood,s*(hw-7)+x,.42,hd+11.5,1.7,.24,.6,'Outdoor bench')
  const w=(hw-doorHalf-1);box(ms.glazing,s*(doorHalf+w/2),2.35,hd-.05,w,4.7,.15,'Front glass shop façade')
  for(let x=doorHalf+2;x<hw-1;x+=3.2)box(ms.zinc,s*x,2.35,hd+.06,.13,4.7,.19,'Connected glass facade mullion')
 }
 for(let x of [-doorHalf-.25,doorHalf+.25])box(ms.zinc,x,2.3,hd+.04,.45,4.6,.65,'Entrance door jamb')
 box(ms.zinc,0,4.85,hd+.12,doorHalf*2+1.2,.5,.8,'Open entrance lintel')
 sign('NEXUS ESPLANADE',0,6.0,hd+.32,21,1.1)
 // Curved sculptural zinc canopy follows a smooth wave, grounded on
 // cylindrical supports, intentionally distinct from generic box façades.
 const canopyPos=[],canopyIdx=[],n=80
 for(let i=0;i<=n;i++){const x=-hw+1+(W-2)*i/n,curve=Math.cos(x/W*Math.PI*2),y=5.75+.65*curve,ext=5.4+1.6*curve;canopyPos.push(x,y,hd-.3,x,y+.16,hd+ext);if(i<n){const k=i*2;canopyIdx.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const canopyGeo=new THREE.BufferGeometry();canopyGeo.setAttribute('position',new THREE.Float32BufferAttribute(canopyPos,3));canopyGeo.setIndex(canopyIdx);canopyGeo.computeVertexNormals();const canopy=new THREE.Mesh(canopyGeo,ms.zinc);ms.zinc.side=THREE.DoubleSide;canopy.name='Continuous sculptural wave canopy';root.add(canopy)
 for(let x=-hw+6;x<hw-3;x+=11){const y=5.75+.65*Math.cos(x/W*Math.PI*2);pole(ms.zinc,x,y/2,hd+4,.32,y,'Real canopy support column')}
 // Full mall height: upper commercial levels with repeating zinc panels.
 const towerH=H+18
 for(let s of [-1,1]){
  // Leave the fictional middle-floor rail portal open at both ends,
  // retaining supported slabs and solid walls above and below it.
  for(let z of [-hd/2-4,hd/2+4])box(ms.white,s*(hw-.35),towerH/2,z,.7,towerH,D/2-8,'Mall outer wall flanking railway portal')
  box(ms.white,s*(hw-.35),2*F/2,0,.7,2*F,16,'Lower supported railway portal wall')
  box(ms.white,s*(hw-.35),(3*F+towerH)/2,0,.7,towerH-3*F,16,'Upper supported railway portal wall')
  box(ms.white,0,towerH/2,-hd+.35,W,towerH,.7,'Rear structural wall')
 }
 box(ms.white,0,(towerH+F)/2,hd-.2,W,towerH-F,.58,'Upper façade behind zinc fins')
 for(let x=-hw+1.5;x<hw-1.5;x+=2.6){const y=F+((towerH-F)/2),ext=(towerH-F)*(.90+.08*Math.sin(x*.15));box(ms.zinc,x,y,hd+.45,.78,ext,.8,'Vertical zinc façade fin');box(ms.glazing,x+1.1,y,hd+.08,.95,ext*.96,.10,'Narrow dark glazed strip')}
 for(let f=4;f<7;f++)box(ms.glazing,0,f*F+.35,-hd-.03,W-3,2.0,.12,'Upper commercial floor window band')
 // Playable floors: ground is solid, 3 upper platforms each have a true
 // ovoid atrium cutout instead of a decorative surface above the void.
 for(let level=0;level<MALL_PUBLIC_FLOORS;level++){
  const y=level*F,shape=new THREE.Shape([new THREE.Vector2(-hw+1,-hd+1),new THREE.Vector2(hw-1,-hd+1),new THREE.Vector2(hw-1,hd-1),new THREE.Vector2(-hw+1,hd-1)])
  if(level>0){const hole=new THREE.Path();hole.absellipse(0,0,atrium.rx,atrium.rz,0,2*Math.PI,true);shape.holes.push(hole)}
  const g=new THREE.ShapeGeometry(shape,64),surface=new THREE.Mesh(g,ms.porcelain);surface.rotation.x=-Math.PI/2;surface.position.y=y+.08;surface.name='Walkable polished public mall floor '+level;root.add(surface)
  // A warm champagne perimeter, actual balustrades and exterior shop fronts.
  for(let x=-hw+10;x<hw-8;x+=4.1){
   box(ms.champagne,x,y+.09,-hd+9,3.8,.018,1.4,'Champagne tile accent')
   if(level===0&&Math.abs(x)<8)continue
   box(ms.champagne,x,y+.09,hd-9,3.8,.018,1.4,'Champagne tile accent')
  }
  if(level>0){
   for(let i=0,n=72;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,x=atrium.rx*Math.cos(a),z=atrium.rz*Math.sin(a),xx=atrium.rx*Math.cos(b),zz=atrium.rz*Math.sin(b),len=Math.hypot(xx-x,zz-z),angle=Math.atan2(-(zz-z),xx-x)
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
  box(ms.bronze,lx,y+5.0,lz,4.1,.18,4.1,'Lift ceiling frame')
  box(ms.champagne,lx,y+.075,lz,4.05,.15,4.05,'Lift platform at floor threshold')
  sign('LIFT · FLOOR '+level,lx-2.12,y+3.9,lz,3.1,.55,-Math.PI/2)
 }
 // Fictional in-mall metro station on Level 2, intentionally
 // separate from the real mall architecture. No actual service claimed.
 const level=2,y=level*F,trackHalf=W/2+20
 box(ms.champagne,0,y-.17,0,trackHalf*2,.34,6.0,'Continuous central island metro platform')
 for(const side of [-1,1]){
  const z=side*5.05
  box(ms.dark,0,y-.27,z,trackHalf*2,.25,3.5,'Supported fictional metro rail deck')
  for(const dz of [-.78,.78])box(ms.zinc,0,y-.045,z+dz,trackHalf*2,.10,.075,'Parallel steel railway running rail')
  for(let x=-trackHalf+1;x<trackHalf;x+=.82)box(ms.wood,x,y-.135,z,.24,.12,2.25,'Grounded rail sleepers')
  box(ms.champagne,0,y+.10,side*2.9,trackHalf*2,.05,.23,'Platform tactile safety edge')
  for(let x=-trackHalf+2;x<trackHalf-1;x+=3.2){
   pole(ms.zinc,x,y+.65,side*3.05,.06,1.28,'Platform gate support')
   box(ms.glass,x+1.48,y+.67,side*3.05,2.76,1.20,.065,'Closed platform safety screen')
   box(ms.zinc,x+1.48,y+1.29,side*3.05,2.76,.08,.10,'Connected platform screen top')
  }
 }
 for(let s of [-1,1])for(let x of [-hw-13,-hw+5,hw-5,hw+13]){
  pole(ms.zinc,x,(y-.3)/2,s*6.2,.71,y-.3,'Round structural metro support from grade')
  box(ms.zinc,x,y-.40,s*6.2,4.0,.55,2.2,'Supported track deck crosshead')
 }
 sign('METRO · TRACK 1',-hw+15,y+2.7,-1.0,5.8,.7);sign('METRO · TRACK 2',hw-15,y+2.7,1.0,5.8,.7,Math.PI)
 // Skylight over the ovoid center, connected to upper roof beams.
 for(let i=-4;i<=4;i++)box(ms.zinc,0,H+.2,i*3.4,atrium.rx*2+.9,.25,.18,'Skylight structural crossbeam')
 const skylight=new THREE.Mesh(new THREE.CircleGeometry(1,80),ms.glass);skylight.rotation.x=-Math.PI/2;skylight.scale.set(atrium.rx,atrium.rz,1);skylight.position.y=H+.36;root.add(skylight)
 for(const [m,gs] of batches){const geo=mergeGeometries(gs);const mesh=new THREE.Mesh(geo,m);mesh.name='Batched Esplanade architecture';root.add(mesh);gs.forEach(g=>g.dispose())}
 return {root,layout,release(){root.removeFromParent();const gs=new Set([cube,cyl]),materials=new Set(Object.values(ms));root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)materials.add(o.material)});gs.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}}
}
