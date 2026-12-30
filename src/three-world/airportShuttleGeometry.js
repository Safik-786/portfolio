import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {AIRPORT_Y} from './airportLayout.js'

// Compact, purpose-built apron coach: full-width panoramic glass, low-floor
// boarding doors on both sides, real wheel apertures and a finished cabin.
// Its 6.44 x 2.42m envelope intentionally preserves the existing service lane.
export function buildAirportShuttle(parent){
 const root=new THREE.Group();root.name='Active airport passenger transfer shuttle';parent.add(root)
 const cube=new THREE.BoxGeometry(),rounded=new RoundedBoxGeometry(1,1,1,1,.085),cyl=new THREE.CylinderGeometry(1,1,1,28),torus=new THREE.TorusGeometry(1,.08,7,28)
 const mat=(color,opts={})=>new THREE.MeshStandardMaterial({color,roughness:.48,...opts})
 const porcelain=mat(0xf0f2f5,{metalness:.14,roughness:.31}),silver=mat(0xbac6d1,{metalness:.66,roughness:.27}),navy=mat(0x142d48,{roughness:.43}),black=mat(0x192229,{roughness:.64}),rubber=mat(0x141719,{roughness:.94}),glass=mat(0x34586c,{transparent:true,opacity:.57,roughness:.12,metalness:.20,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}),seat=mat(0x426178,{roughness:.87}),floor=mat(0x50595f,{roughness:.91}),cream=mat(0xcbd2d8,{roughness:.73}),chrome=mat(0xc5d0d8,{metalness:.8,roughness:.26}),lamp=mat(0xe9f6ff,{emissive:0xd8ebff,emissiveIntensity:.42}),red=mat(0xc1322a,{emissive:0x891410,emissiveIntensity:.35}),amber=mat(0xcb8637)
 const tmp=new THREE.Object3D(),batches=new Map(),skinBatches=new Map()
 function box(m,x,y,z,w,h,d,name='',geo=cube,rx=0,ry=0,rz=0){
  const k=geo.id+':'+m.id;let b=batches.get(k);if(!b)batches.set(k,b={geo,m,items:[],names:new Set()})
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();b.items.push(tmp.matrix.clone());b.names.add(name)
 }
 function put(g,m,x,y,z,w,h,d,name='',geo=cube,rx=0,ry=0,rz=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.name=name;g.add(o);return o}
 const sideAt=z=>1.20-.12*Math.max(0,Math.min(1,(Math.abs(z)-2.84)/.25))**2
 const zAt=x=>3.205-.115*Math.pow(Math.abs(x)/1.20,4)
 const axle=[-2.045,2.035],archR=.49
 // Continuous planar side skin cut to the exact semicircular wheel wells.
 // The lower band is real geometry, not a wheel illustration or decal.
 function lowerAt(z){const d=Math.min(...axle.map(v=>Math.abs(v-z)));return d<archR?.405+Math.sqrt(Math.max(0,archR*archR-d*d)):.365}
 function makeStrip(name,m,spans,side,lo,hi,offset=0){
  const xyz=[],indices=[]
  for(const [a,b] of spans){const n=Math.ceil((b-a)/.045),start=xyz.length/3
   for(let i=0;i<=n;i++){const z=a+(b-a)*i/n,x=side*(sideAt(z)+offset);xyz.push(x,lo(z),z,x,hi(z),z)}
   for(let i=0;i<n;i++){const v=start+i*2;indices.push(v,v+2,v+1,v+1,v+2,v+3)}
  }
  if(side<0)for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]]
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.setIndex(indices);geo.computeVertexNormals()
  // Winding is deliberately double-sided inside the coach, so panels are
  // also complete viewed through the real glazed doors.
  m.side=THREE.DoubleSide;const o=new THREE.Mesh(geo,m);o.name=name;root.add(o);if(!m.transparent){let list=skinBatches.get(m);if(!list)skinBatches.set(m,list=[]);list.push(o)}return o
 }
 function endBand(name,m,dir,y0,y1,z0=0,z1=z0,x0=-1.08,x1=1.08){const verts=[],ix=[]
  for(let i=0;i<=22;i++){const x=x0+(x1-x0)*i/22;verts.push(x,y0,dir*(zAt(x)+z0),x,y1,dir*(zAt(x)+z1))}
  for(let i=0;i<22;i++){const v=i*2;ix.push(v,v+2,v+1,v+1,v+2,v+3)}
  if(dir<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
  m.side=THREE.DoubleSide;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.name=name;root.add(o);if(!m.transparent){let list=skinBatches.get(m);if(!list)skinBatches.set(m,list=[]);list.push(o)}return o
 }
 // Structural chassis, roof and continuous deck. Axle arches are recessed;
 // nothing passes through the tire silhouette.
 box(black,0,.35,0,1.92,.26,6.02,'Low-floor structural chassis',rounded)
 box(floor,0,.48,0,2.22,.11,6.13,'Solid slip-resistant cabin deck')
 box(cream,0,2.60,0,2.18,.07,6.01,'Interior ceiling')
 // Bevelled rounded-rectangle roof footprint keeps the coach's nose and
 // rear corners flowing into the side glazing, without an exposed box edge.
 const roofShape=new THREE.Shape(),rw=1.145,rl=3.135,r=.24
 roofShape.moveTo(-rw+r,-rl);roofShape.lineTo(rw-r,-rl);roofShape.quadraticCurveTo(rw,-rl,rw,-rl+r);roofShape.lineTo(rw,rl-r);roofShape.quadraticCurveTo(rw,rl,rw-r,rl);roofShape.lineTo(-rw+r,rl);roofShape.quadraticCurveTo(-rw,rl,-rw,rl-r);roofShape.lineTo(-rw,-rl+r);roofShape.quadraticCurveTo(-rw,-rl,-rw+r,-rl)
 const roofMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape,{depth:.126,bevelEnabled:true,bevelSize:.060,bevelThickness:.060,bevelSegments:3,curveSegments:7}),porcelain);roofMesh.name='Continuous smoothly rounded airport coach roof shell';roofMesh.rotation.x=-Math.PI/2;roofMesh.position.y=2.666;root.add(roofMesh)
 for(const side of [-1,1]){box(black,side*1.16,2.58,0,.08,.08,6.21,'Side roof glazing gasket',rounded);box(black,0,2.58,side*3.11,2.19,.08,.13,'End roof glazing gasket',rounded)}

 box(silver,0,2.88,-1.25,1.48,.16,1.65,'Low rooftop HVAC shroud',rounded)
 for(let i=0;i<9;i++)box(black,0,2.965,-1.25+.153*(i-4),1.24,.018,.058,'HVAC ventilation fins')
 const spans=[[-3.09,-.71],[.71,3.09]]
 const doors=[]
 for(const side of [-1,1]){
  makeStrip('Stamped body panels with true wheel arch openings',porcelain,spans,side,lowerAt,()=>1.49)
  makeStrip('Brushed lower skirt',silver,spans,side,lowerAt,z=>lowerAt(z)+.12,.002)
  makeStrip('Thin navy airport fleet beltline',navy,spans,side,()=>1.32,()=>1.44,.012)
  for(const z of axle){
   const a=z-archR,b=z+archR
   makeStrip('Rounded rubber wheel arch trim',black,[[a,b]],side,lowerAt,q=>lowerAt(q)+.058,.008)
   box(black,side*.955,.72,z,.35,.60,1.10,'Recessed inner wheel well',rounded)
   box(cream,side*.91,.83,z,.39,.24,1.05,'Internal wheel well housing',rounded)
  }
  // Full-height black window frames. The frontmost corner panes turn
  // smoothly into the windshield instead of a solid painted block.
  for(const [a,b] of [[-3.09,-2.02],[-2.02,-.71],[.71,2.02],[2.02,3.09]]){
   makeStrip('Tinted panoramic side glazing',glass,[[a+.055,b-.055]],side,()=>1.53,()=>2.51,-.022)
   makeStrip('Black upper and lower glass seals',black,[[a,b]],side,()=>1.49,()=>1.55)
   makeStrip('Black upper glass seal',black,[[a,b]],side,()=>2.50,()=>2.62)
   for(const z of [a,b])box(black,side*sideAt(z),2.03,z,.10,1.06,.075,'Slim black window mullion',rounded)
  }
  for(const z of [-2.82,-1.42,1.42,2.82]){
   box(black,side*1.202,1.02,z,.018,.40,.012,'Recessed maintenance panel seam')
   box(silver,side*1.208,1.22,z+.12,.018,.018,.12,'Flush recessed service handle',rounded)
  }
  box(black,side*1.20,2.57,0,.095,.14,1.44,'Passenger door head rail',rounded)
  box(silver,side*1.13,.43,0,.22,.105,1.44,'Low-floor boarding sill',rounded)
  for(const end of [-1,1])box(black,side*1.194,1.48,end*.71,.09,2.12,.06,'Passenger door jamb')
  // Openable two-leaf center apron door; both lanes use their correct
  // side. A real opening leads into the cabin while the coach is stopped.
  for(const sign of [-1,1]){
   const leaf=new THREE.Group();leaf.name='Sliding passenger door leaf';leaf.position.set(side*1.202,0,sign*.355);root.add(leaf)
   const add=(m,y,z,h,d,n)=>put(leaf,m,0,y,z,.068,h,d,n,rounded)
   add(porcelain,.88,0,.95,.69,'Silver lower door panel')
   add(glass,1.95,0,1.09,.62,'Full-height door safety glazing')
   for(const z of [-.33,.33])add(black,1.56,z,1.98,.056,'Door aluminum vertical frame')
   for(const y of [.43,1.38,2.52])add(black,y,0,.07,.71,'Door aluminum horizontal frame')
   put(leaf,chrome,side*.04,1.38,sign*-.24,.026,.07,.10,'Door grab handle',rounded)
   doors.push({leaf,side,sign})
  }
  // Brushed kick plates with warm cabin rails and individual seats.
  for(const z of [-2.40,-1.55,1.38,2.23]){
   if(z>1.8&&side===1)continue // driver area
   box(seat,side*.68,.83,z,.72,.15,.54,'Upholstered passenger cushion',rounded)
   box(seat,side*.68,1.14,z-.27,.72,.53,.14,'Passenger upholstered backrest',rounded)
   box(silver,side*.66,.63,z,.12,.22,.41,'Seat stanchion')
   box(cream,side*.39,.99,z,.045,.06,.45,'Seat armrest',rounded)
  }
  for(const z of [-1.1,1.1])box(chrome,side*.48,1.52,z,.055,2.09,.055,'Brushed metal passenger standing pole',rounded)
  box(chrome,side*.58,2.39,0,.052,.052,4.90,'Ceiling grab rail',rounded)
  for(const z of [-1.84,-.93,.93,1.84])box(navy,side*.58,2.22,z,.07,.21,.05,'Suspended passenger handle',rounded)
  box(lamp,side*.65,2.54,0,.12,.025,5.6,'Recessed interior LED strip')
 }
 // Wraparound glass and sculpted front and rear fascias. Curved end
 // sections align to the tapered side profile so the bus reads as one
 // vehicle with a real windshield and painted bumper.
 for(const dir of [-1,1]){
  endBand('Curved painted lower fascia',porcelain,dir,.43,1.47)
  endBand('Impact-resistant graphite bumper',black,dir,.38,.59,.009,.029)
  endBand('Brushed bumper apron',silver,dir,.61,.75,.015,.017)
  endBand('Panoramic wraparound windshield',glass,dir,1.47,2.53,-.012,-.094)
  endBand('Windshield upper header',black,dir,2.52,2.65,-.092,-.085)
  endBand('Windshield lower gasket',black,dir,1.47,1.53,.0,-.01)
  endBand('Navy continuous fleet belt at fascia',navy,dir,1.34,1.43,.012,.012)
  for(const x of [-1.035,1.035]){
   const m=dir===1?lamp:red
   box(black,x,.99,dir*(zAt(x)+.012),.25,.42,.095,'Recessed light pod',rounded,0,-dir*Math.sign(x)*.17)
   box(m,x,1.04,dir*(zAt(x)+.066),.18,.25,.035,dir===1?'LED headlight cluster':'Rear LED tail-light cluster',rounded,0,-dir*Math.sign(x)*.17)
   box(dir===1?amber:red,x,1.24,dir*(zAt(x)+.050),.18,.055,.034,'Turn indicator',rounded,0,-dir*Math.sign(x)*.17)
   box(black,x,2.03,dir*(zAt(x)-.05),.095,1.08,.13,'Wraparound windshield pillar',rounded,dir*.05)
  }
  box(navy,0,1.15,dir*3.213,.54,.11,.018,'Fleet badge panel',rounded)
  box(cream,0,.72,dir*3.231,.42,.115,.018,'Registration plate',rounded)
 }
 box(black,0,.93,-3.212,1.30,.16,.035,'Rear motor ventilation grille',rounded)
 for(let i=0;i<8;i++)box(silver,0,.864+i*.018,-3.24,1.18,.006,.006,'Rear horizontal ventilation fins')
 // Flush LED running lights follow the forward fascia corners.
 for(const x of [-.65,.65])box(lamp,x,1.225,zAt(x)+.018,.53,.052,.022,'Slim white LED daytime-running lamp',rounded,0,-Math.sign(x)*.055)
 box(black,0,2.407,3.137,1.42,.21,.045,'Destination display',rounded)
 for(const x of [-.51,.51])box(black,x,1.71,3.19,.045,.48,.028,'Windshield wiper',rounded,0,0,-.70)
 // No deep overhanging mirrors: the transfer path's collision envelope
 // includes low-profile camera mirrors just inside the 2.5m width.
 for(const side of [-1,1]){
  box(black,side*1.195,2.23,2.91,.088,.18,.18,'Compact camera mirror housing',rounded)
  box(silver,side*1.244,2.23,2.91,.012,.12,.12,'Mirror optical face',rounded)
 }
 // Functional modelled cockpit, wheel and passenger anchor remain inside
 // the physical deck and glazing, not buried in an exterior box.
 box(black,.66,1.11,2.60,.83,.32,.72,'Sculpted driver instrument dashboard',rounded)
 box(seat,.67,.86,1.95,.62,.16,.56,'Driver seat cushion',rounded)
 box(seat,.67,1.24,1.72,.62,.65,.15,'Driver seat backrest',rounded)
 box(black,.66,1.42,2.36,.225,.225,.045,'Steering wheel',torus,-Math.PI*.69)
 box(black,.66,1.13,2.34,.045,.46,.045,'Steering column',rounded,-.28)
 box(navy,.66,1.30,2.72,.44,.10,.14,'Driver display')
 box(seat,.40,.82,-.40,.46,.14,.48,'Actual passenger anchor seat',rounded)
 box(seat,.40,1.12,-.65,.46,.46,.11,'Actual passenger anchor backrest',rounded)
 box(silver,.40,.63,-.4,.12,.24,.40,'Passenger anchor seat support')
 const anchor=new THREE.Object3D();anchor.position.set(.4,.9,-.4);anchor.name='Unchanged passenger seat anchor';root.add(anchor)
 // Small original vector-style destination lettering. Canvas is optional
 // for headless physics tests and uses only locally generated text.
 function label(message,w,h,x,y,z,rotationY,color,bg=null){
  if(typeof document==='undefined')return
  const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');if(!ctx?.fillRect)return
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}ctx.fillStyle=color;ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(message,c.width*.5,c.height*.5)
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:!bg,depthWrite:false}));o.name='Original shuttle signage';o.position.set(x,y,z);o.rotation.y=rotationY;root.add(o)
 }
 label('AIRPORT TRANSFER',1.28,.19,0,2.407,3.165,0,'#ffc866','#17242b')
 for(const side of [-1,1])label('PURI AIRPORT',1.14,.21,side*1.216,1.15,-2.29,side*Math.PI/2,'#17334d')
 for(const {geo,m,items,names} of batches.values()){
  const batch=new THREE.InstancedMesh(geo,m,items.length);batch.name=[...names].join(' / ');items.forEach((v,i)=>batch.setMatrixAt(i,v));batch.computeBoundingSphere();root.add(batch)
 }
 // Separate, rolling tire assemblies: real tread, silver machined rims,
 // hub cap and six lug recesses. All fit within collision bounds.
 for(const [m,list] of skinBatches){if(list.length<2)continue;const merged=mergeGeometries(list.map(o=>o.geometry));if(!merged)continue;const o=new THREE.Mesh(merged,m);o.name=[...new Set(list.map(o=>o.name))].join(' / ');root.add(o);for(const child of list){child.removeFromParent();child.geometry.dispose()}}
 const wheels=[]
 for(const side of [-1,1])for(const z of axle){
  const g=new THREE.Group();g.name='Rolling airport shuttle tire';g.position.set(side*1.065,.405,z);g.rotation.order='ZXY';g.rotation.z=Math.PI/2;root.add(g);wheels.push(g)
  put(g,rubber,0,0,0,.405,.222,.405,'Round black rubber tire',cyl)
  put(g,chrome,0,-side*.119,0,.283,.022,.283,'Machined wheel rim',cyl)
  put(g,black,0,-side*.136,0,.211,.016,.211,'Recessed steel wheel bowl',cyl)
  put(g,silver,0,-side*.148,0,.104,.025,.104,'Silver central hubcap',cyl)
  const lugs=new THREE.InstancedMesh(cyl,chrome,6);lugs.name='Six machined wheel lugs';for(let i=0;i<6;i++){const a=i*Math.PI/3;tmp.position.set(.159*Math.cos(a),-side*.146,.159*Math.sin(a));tmp.rotation.set(0,0,0);tmp.scale.set(.036,.019,.036);tmp.updateMatrix();lugs.setMatrixAt(i,tmp.matrix)}lugs.computeBoundingSphere();g.add(lugs)
 }
 let previous=null,roll=0
 function update(s){
  if(previous){const d=Math.hypot(s.x-previous.x,s.z-previous.z);if(d<6)roll-=d/.405}
  previous={x:s.x,z:s.z};for(const wheel of wheels)wheel.rotation.y=roll
  // Pose is sampled only when shuttle state changes. Stop-state doors
  // must fully open on that single update, including the final arrival.
  const openness=['waiting','arrived','delivered'].includes(s.phase)?1:0
  for(const d of doors){d.leaf.position.z=d.sign*(.355+.72*openness);d.leaf.position.x=d.side*(1.202+.043*openness)}
  root.position.set(s.x,AIRPORT_Y,s.z);root.rotation.y=s.heading;root.updateMatrixWorld(true)
 }
 return {root,anchor,update,wheels,doors}
}
