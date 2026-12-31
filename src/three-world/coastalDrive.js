import {makeHighwayJunction} from './highwayJunctionGeometry.js'
import {junctionMarkingClear,NH_APPROACH_HALF} from './highwayJunctionLayout.js'
import {PURI_HIGHWAY_GATE,PURI_HIGHWAY_JUNCTION} from './regional/regionalGateway.js'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {createCarBadges,placeBadge,plateMaterial} from './carBadges.js'
import {buildCarShell,buildCarCanopy,sweepTrim,rodBetween,headlampPatch} from './vehicleSurfaces.js'
import {makeCarContactFx} from './carContactFx.js'
import {makeGuardrails} from './guardrails.js'
import {measureVehicleRoadFootprint} from './vehicleRoadFootprint.js'
import {FUEL_STOP} from './fuelStationLayout.js'
import {TOURISM_PARKING,sitePoint} from './tourismLayout.js'
import {finishGWagon} from './gwagonExterior.js'
import {finishAventador} from './aventadorModel.js'
import {finishAudi} from './audiExterior.js'
import {finishPhantom} from './phantomExterior.js'
import {makeMotorcycles,updateMotorcyclePose} from './motorcycleGeometry.js'
import {finishBMW} from './bmwExterior.js'
import {worldGroundHeight} from './coastalLandscape.js'
import {ROAD_LENGTH,ROAD_HALF,BEACH_ROAD_Z,CROSS_X,PARK,CAR_HOMES,MOTORCYCLE_HOMES,CITY_STREETS,STREET_HALF,SIDEWALK,ROAD_JUNCTIONS,JUNCTION_CORNERS,JUNCTION_RADIUS,cornerPoint,roadPoint,newCar} from './roadLayout.js'
export const roadHeight=(x,z)=>worldGroundHeight(x,z)+.085
export function makeCoastalDrive(root){
 const group=new THREE.Group();group.name='Coastal driving boulevard';root.add(group)
 const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.75,...extra})
 const asphalt=mat(0x4f585a,{roughness:.98}),ivory=mat(0xf1ede2,{roughness:.93}),yellow=mat(0xe9c97b),kerb=mat(0xb6b2a6),pavement=mat(0xb6b9b8,{roughness:.96}),pavingJoint=mat(0x929795,{roughness:1})
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.13)
 const box=(g,m,x,y,z,w,h,d,r=false)=>{const o=new THREE.Mesh(r?round:cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o}
 // Ground-following continuous indexed ribbon geometry. Each side has
 // enough transverse samples to match the rendered terrain exactly.
 function ribbons(name,material,segments,offsets,lift=.0){
  const pos=[],indices=[]
  for(const [from,to] of segments){
   const count=Math.max(1,Math.ceil((to-from)/1.25)),start=pos.length/3
   for(let i=0;i<=count;i++)for(const lateral of offsets){const p=roadPoint(from+(to-from)*i/count,lateral);pos.push(p.x,roadHeight(p.x,p.z)+lift,p.z)}
   const stride=offsets.length
   for(let i=0;i<count;i++)for(let j=0;j<stride-1;j++){const a=start+i*stride+j,b=a+stride;indices.push(a,a+1,b,b,a+1,b+1)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals()
  // Normalize winding without relying on the traversal direction.
  material.side=THREE.DoubleSide
  const mesh=new THREE.Mesh(geo,material);mesh.name=name;mesh.userData.sectionedGround=indices.length>15000;group.add(mesh);return mesh
 }
 // Sidewalks share the grade and are deliberately drivable. The thin
 // curb stripe is visual only, not a raised collision barrier.
 for(const side of [-1,1])ribbons('Continuous paved footpath',pavement,[[0,ROAD_LENGTH]],Array.from({length:5},(_,i)=>side*(ROAD_HALF-.035+i*(SIDEWALK+.035)/4)),-.012)
 const nearJunction=(x,z,margin=0)=>junctionMarkingClear(x,z)||ROAD_JUNCTIONS.some(j=>Math.hypot(x-j.x,z-j.z)<Math.max(j.horizontalHalf,j.verticalHalf)+JUNCTION_RADIUS+margin)
 const loopEdges=[];let from=null
 for(let d=0;d<=ROAD_LENGTH;d+=1){const p=roadPoint(d),clear=!nearJunction(p.x,p.z,1)
  if(clear&&from===null)from=d
  if(!clear&&from!==null){if(d-from>1)loopEdges.push([from,d-1]);from=null}
 }
 if(from!==null)loopEdges.push([from,ROAD_LENGTH])
 ribbons('Continuous two-lane coastal road',asphalt,[[0,ROAD_LENGTH]],Array.from({length:9},(_,i)=>-ROAD_HALF+i*ROAD_HALF/4))
 for(const side of [-1,1]){
  ribbons('Coastal road edge marking',ivory,loopEdges,[side*(ROAD_HALF-.20)-.055,side*(ROAD_HALF-.20)+.055],.022)
  ribbons('Outer sidewalk border',kerb,loopEdges,[side*(ROAD_HALF+SIDEWALK-.12)-.09,side*(ROAD_HALF+SIDEWALK-.12)+.09],.005)
  ribbons('Sidewalk paver seam',pavingJoint,loopEdges,[side*(ROAD_HALF+SIDEWALK*.52)-.022,side*(ROAD_HALF+SIDEWALK*.52)+.022],.001)
 }
 const dashes=[];for(let d=0;d<ROAD_LENGTH;d+=5.8){const p=roadPoint(d+1.2);if(!nearJunction(p.x,p.z,0))dashes.push([d,Math.min(ROAD_LENGTH,d+2.45)])}
 ribbons('Dashed center lane markings',yellow,dashes,[-.065,.065],.025)
 // Terrain-following parking slab and zebra crossings, with no detached
 // boards over the road. Each marked bay leads directly onto the boulevard.
 function patch(name,m,x0,x1,z0,z1,lift=.015,step=1.0){
  const nx=Math.max(1,Math.ceil((x1-x0)/step)),nz=Math.max(1,Math.ceil((z1-z0)/step)),pos=[],idx=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;pos.push(x,roadHeight(x,z)+lift,z)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let a=j*(nx+1)+i,b=a+nx+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,m);mesh.name=name;group.add(mesh);return mesh
 }
 // Connected, drivable city grid. Every junction shares the same physical
 // road reservation and collision checks as the original perimeter loop.
 for(const r of CITY_STREETS){
  const horizontal=r.z0===r.z1,half=r.half??STREET_HALF
  const x0=Math.min(r.x0,r.x1),x1=Math.max(r.x0,r.x1),z0=Math.min(r.z0,r.z1),z1=Math.max(r.z0,r.z1)
  patch('City avenue sidewalks',pavement,x0-(horizontal?0:half+SIDEWALK),x1+(horizontal?0:half+SIDEWALK),z0-(horizontal?half+SIDEWALK:0),z1+(horizontal?half+SIDEWALK:0),-.010,2)
  patch('City avenue',asphalt,x0-(horizontal?0:half),x1+(horizontal?0:half),z0-(horizontal?half:0),z1+(horizontal?half:0),.008,2)
  const length=horizontal?x1-x0:z1-z0
  if(r.dropoff){
   // Terrain-following rounded drop-off head matches the collision envelope.
   for(const [m,radius,lift] of [[pavement,half+SIDEWALK,-.007],[asphalt,half,.010]]){
    const cx=r.x1,cz=r.z1,heading=Math.atan2(r.x1-r.x0,r.z1-r.z0),pos=[cx,roadHeight(cx,cz)+lift,cz],idx=[]
    for(let i=0;i<=32;i++){const a=heading-Math.PI/2+Math.PI*i/32,x=cx+Math.sin(a)*radius,z=cz+Math.cos(a)*radius;pos.push(x,roadHeight(x,z)+lift,z);if(i>0)idx.push(0,i,i+1)}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const cap=new THREE.Mesh(geo,m);cap.name='Rounded '+r.access+' landmark drop-off approach';group.add(cap)
   }
  }
  // Terminate straight lane and curb markings at the curved intersection.
  const intervals=[];let a=null
  for(let d=0;d<=length;d+=1){const xx=horizontal?x0+d:x0,zz=horizontal?z0:z0+d,clear=!nearJunction(xx,zz,1)
   if(clear&&a===null)a=d
   if(!clear&&a!==null){if(d-a>1)intervals.push([a,d-1]);a=null}
  }
  if(a!==null&&length>a)intervals.push([a,length])
  for(const sign of [-1,1])for(const [a,b] of intervals){
   const edge=sign*(half-.15),outer=sign*(half+SIDEWALK-.12),joint=sign*(half+SIDEWALK*.52)
   for(const [m,v,width,lift] of [[ivory,edge,.11,.028],[kerb,outer,.18,.004],[pavingJoint,joint,.045,.001]]){
    if(horizontal)patch('Avenue border marking',m,x0+a,x0+b,z0+v-width/2,z0+v+width/2,lift,2)
    else patch('Avenue border marking',m,x0+v-width/2,x0+v+width/2,z0+a,z0+b,lift,2)
   }
  }
  // Combine dashed lane paint into a single geometry per street to keep
  // mobile draw calls low.
  const pos=[],idx=[]
  for(let d=2;d<length-2;d+=8){const xx=horizontal?x0+d:x0,zz=horizontal?z0:z0+d
   const cross=CITY_STREETS.some(q=>q!==r&&(horizontal?q.x0===q.x1&&Math.abs(xx-q.x0)<STREET_HALF+3&&zz>=Math.min(q.z0,q.z1)&&zz<=Math.max(q.z0,q.z1):q.z0===q.z1&&Math.abs(zz-q.z0)<STREET_HALF+3&&xx>=Math.min(q.x0,q.x1)&&xx<=Math.max(q.x0,q.x1)))
   if(r.access==='regional'||cross||nearJunction(xx,zz))continue
   const coords=horizontal?[[xx,zz-.075],[xx+3.6,zz-.075],[xx,zz+.075],[xx+3.6,zz+.075]]:[[xx-.075,zz],[xx+.075,zz],[xx-.075,zz+3.6],[xx+.075,zz+3.6]],i=pos.length/3
   for(const [x,z] of coords)pos.push(x,roadHeight(x,z)+.035,z);idx.push(i,i+2,i+1,i+1,i+2,i+3)
  }
  if(r.access==='regional'){
   const lanePos=[],laneIdx=[]
   const paint=(x,z0,z1)=>{const k=lanePos.length/3;for(const [xx,zz] of [[x-.07,z0],[x+.07,z0],[x-.07,z1],[x+.07,z1]])lanePos.push(xx,roadHeight(xx,zz)+.044,zz);laneIdx.push(k,k+2,k+1,k+1,k+2,k+3)}
   for(const side of [-1,1]){
    for(let zz=z0+8;zz<z1-10;zz+=10)if(!junctionMarkingClear(r.x0,zz))paint(r.x0+side*4.7,zz,zz+4)
    for(const [lo,hi] of intervals)for(let d=lo;d<hi;d+=5)paint(r.x0+side*.19,z0+d,z0+Math.min(hi,d+5))
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lanePos,3));g.setIndex(laneIdx);g.computeVertexNormals();const marking=new THREE.Mesh(g,ivory);marking.name='NH316 four-lane road markings';group.add(marking)
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const lane=new THREE.Mesh(geo,yellow);lane.name='City road center paint';group.add(lane)
 }
 makeHighwayJunction(group,roadHeight,{asphalt,pavement,ivory,yellow})
 // Northbound highway gateway. Frame and name sign are overhead and
 // outside the car/footpath footprint, not a floating board on the road.
 for(const side of [-1,1]){
  const x=PURI_HIGHWAY_GATE.x+side*14.5,z=PURI_HIGHWAY_JUNCTION.z-165,h=roadHeight(x,z)
  box(group,kerb,x,h+.15,z,1.0,.30,1.0,true)
  box(group,mat(0x788377,{metalness:.45}),x,h+3.0,z,.28,6,.28,true)
 }
 const signX=PURI_HIGHWAY_GATE.x,signZ=PURI_HIGHWAY_JUNCTION.z-165,gantryY=Math.max(roadHeight(signX-14.5,signZ),roadHeight(signX+14.5,signZ))+6.0
 box(group,mat(0x777e79,{metalness:.45}),signX,gantryY,signZ,29.4,.26,.36,true)
 box(group,mat(0x123e36),signX,gantryY-.48,signZ,10.6,1.03,.2)
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d')
  ctx.fillStyle='#123e36';ctx.fillRect(0,0,1024,128);ctx.strokeStyle='#f8e7c9';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,104);ctx.fillStyle='#fff4de';ctx.font='600 47px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('NH316  •  BHUBANESWAR  ↑',512,64)
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace
  const face=new THREE.Mesh(new THREE.PlaneGeometry(10.4,.93),new THREE.MeshBasicMaterial({map:tex}));face.name='NH316 Bhubaneswar gateway sign';face.position.set(signX,gantryY-.48,signZ+.11);group.add(face)
 }
 // Sweep concave quarter-circle fillets into each real intersection
 // quadrant. Asphalt and sidewalk use the same coordinates as collision.
 function fillet(extra,material,lift,name){
  const pos=[],idx=[]
  for(const c of JUNCTION_CORNERS){
   const i=pos.length/3,x=c.x+c.sx*(c.verticalHalf+extra),z=c.z+c.sz*(c.horizontalHalf+extra)
   pos.push(x,roadHeight(x,z)+lift,z)
   for(let n=0;n<=24;n++){const p=cornerPoint(c,n/24,extra);pos.push(p.x,roadHeight(p.x,p.z)+lift,p.z);if(n>0)idx.push(i,i+n,i+n+1)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();material.side=THREE.DoubleSide
  const mesh=new THREE.Mesh(geo,material);mesh.name=name;group.add(mesh)
 }
 function curvedBorder(extra,material,lift,width,name){
  const pos=[],idx=[]
  for(const c of JUNCTION_CORNERS){
   const i=pos.length/3
   for(let n=0;n<=24;n++){
    for(const w of [-width/2,width/2]){const p=cornerPoint(c,n/24,extra+w);pos.push(p.x,roadHeight(p.x,p.z)+lift,p.z)}
    if(n>0){const a=i+(n-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
   }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();material.side=THREE.DoubleSide
  const mesh=new THREE.Mesh(geo,material);mesh.name=name;group.add(mesh)
 }
 fillet(SIDEWALK,pavement,-.009,'Rounded sidewalk intersection corners')
 fillet(0,asphalt,.013,'Rounded asphalt turning corners')
 curvedBorder(-.035,ivory,.039,.10,'Rounded lane edge paint')
 curvedBorder(SIDEWALK-.12,kerb,.008,.18,'Rounded outside footpath border')
 patch('Coastal supercar hire parking',asphalt,PARK.minX,PARK.maxX,PARK.minZ,PARK.maxZ,.012)
 for(const p of TOURISM_PARKING){
  const r=p.rect,s=p.site
  patch(s.name+' visitor parking layby',asphalt,r.minX,r.maxX,r.minZ,r.maxZ,.013)
  for(let i=0;i<=5;i++){
   const a=s.park+(i-2.5)*3.05,q=sitePoint(s,a,17.3),t=sitePoint(s,a,23.4)
   patch('Visitor parking bay divider',ivory,Math.min(q.x,t.x)-.035,Math.max(q.x,t.x)+.035,Math.min(q.z,t.z)-.035,Math.max(q.z,t.z)+.035,.038,.55)
  }
  const q=sitePoint(s,s.park-7.625,23.4),t=sitePoint(s,s.park+7.625,23.4)
  patch('Visitor parking bay end line',ivory,Math.min(q.x,t.x)-.04,Math.max(q.x,t.x)+.04,Math.min(q.z,t.z)-.04,Math.max(q.z,t.z)+.04,.037,.55)
 }
 const fuel=FUEL_STOP.apron
 patch('Continuous drive-through fuel forecourt',asphalt,fuel.minX,fuel.maxX,fuel.minZ,fuel.maxZ,.013)
 for(const x of [30.8,39,55,63.8])patch('Fuel lane markings',ivory,x-.045,x+.045,-258,-237,.035,.8)

 for(let i=0;i<Math.floor((ROAD_HALF+SIDEWALK)*2/.76);i++){const z=BEACH_ROAD_Z-ROAD_HALF-SIDEWALK+.14+i*.76;patch('Pedestrian crossing',ivory,CROSS_X-1.17,CROSS_X+1.17,z,z+.36,.035,.45)}
 for(const car of CAR_HOMES){for(const s of [-1,1])patch('Parking bay line',ivory,car.x+s*2.55-.04,car.x+s*2.55+.04,45,52.2,.037,.7);patch('Parking bay line',ivory,car.x-2.55,car.x+2.55,44.92,45.02,.037,.7)}
 for(const h of MOTORCYCLE_HOMES){for(const s of [-1,1])patch('Motorcycle parking strip',ivory,h.x+s*.70-.025,h.x+s*.70+.025,42.2,44.9,.037,.7);patch('Motorcycle bay end line',ivory,h.x-.70,h.x+.70,42.20,42.26,.037,.7)}
 // Low, original sculpted supercars with functional suspension, steering
 // wheels, rolling tires, brake lights, transparent cabin and cockpit.
 const tireMat=mat(0x181c20,{roughness:.91}),rubber=mat(0x30343a),carbon=mat(0x222a2d,{roughness:.42,metalness:.25}),rimMat=mat(0xbcc3c8,{metalness:.8,roughness:.24}),headlight=new THREE.MeshBasicMaterial({color:0xe4f3ff}),rearOff=mat(0x6f0c13,{roughness:.5})
 const glass=new THREE.MeshPhysicalMaterial({color:0x66828f,metalness:.06,roughness:.14,transparent:true,opacity:.43,depthWrite:false,side:THREE.DoubleSide})
 // Distinct editable car bodies and cockpit details.
 const designs=[
  {label:'BMW 4 Series Convertible',brand:'bmw',color:0x245d91,type:'open',wheel:.37,seat:.38,steerY:.89,scaleX:1.065,scaleZ:1.07,
   body:[[-2.17,.88,.25,.65],[-1.77,1.02,.215,.79],[-1.23,1.01,.21,.84],[-.30,.98,.21,.85],[.70,1.0,.21,.83],[1.28,1.03,.22,.72],[1.83,1.015,.24,.64],[2.19,.86,.25,.57]],
   rear:-1.51,front:.83,
   canopy:[[.36,.79,.81,1.36],[.48,.81,.80,1.30],[.68,.84,.78,1.13],[.90,.88,.74,.86],[1.03,.87,.72,.75]]},
  {label:'Lamborghini Aventador',brand:'lamborghini',color:0x28ac42,type:'wedge',wheel:.36,seat:.33,steerY:.84,scaleX:1.065,scaleZ:1.055,
   body:[[-2.17,.88,.20,.70],[-1.77,1.04,.18,.83],[-.96,1.02,.18,.82],[-.10,.96,.18,.79],[.65,1.01,.17,.75],[1.18,1.04,.16,.70],[1.60,1.035,.17,.64],[1.84,1.02,.18,.54],[2.19,.81,.20,.39]],
   rear:-1.06,front:.87,
   canopy:[[-1.48,.77,.79,.83],[-1.21,.80,.78,1.02],[-.81,.83,.78,1.37],[-.34,.85,.77,1.43],[.10,.86,.75,1.42],[.48,.88,.72,1.26],[.87,.86,.67,.91],[1.08,.80,.64,.66]],
   roof:[-.85,.13],pillars:[{z:-.68,width:.084},{z:.14,width:.075}],exponent:3.45},
  {label:'Mercedes G-Wagon',brand:'mercedes',color:0x343c39,type:'suv',wheel:.43,seat:.67,steerY:1.15,scaleX:1.07,scaleZ:1.075,
   body:[[-2.16,.95,.34,1.05],[-1.96,1.04,.31,1.16],[-1.15,1.04,.33,1.19],[.64,1.03,.33,1.19],[1.23,1.04,.34,1.12],[1.85,1.03,.34,1.05],[2.16,.94,.36,1.00]],
   rear:-1.64,front:1.08,
   canopy:[[-1.86,.88,1.15,1.21],[-1.76,.95,1.15,1.91],[-1.69,.97,1.15,2.12],[-1.17,.97,1.15,2.15],[.33,.97,1.15,2.15],[.77,.96,1.14,2.09],[1.13,.95,1.11,1.32],[1.27,.89,1.08,1.12]],
   roof:[-1.74,.75],pillars:[{z:-1.65,width:.13},{z:-.75,width:.105},{z:.24,width:.105},{z:.77,width:.10}],exponent:5.0},
  {label:'Audi R8 V10',brand:'audi',color:0x145f9c,type:'coupe',wheel:.37,seat:.39,steerY:.90,scaleX:1.06,scaleZ:1.065,
   body:[[-2.17,.85,.24,.63],[-1.83,1.02,.20,.83],[-1.04,1.03,.21,.86],[-.18,.97,.20,.84],[.68,1.01,.19,.79],[1.32,1.03,.19,.72],[1.82,1.02,.20,.61],[2.19,.82,.24,.47]],
   rear:-1.11,front:.90,
   canopy:[[-1.48,.79,.82,.86],[-1.13,.83,.82,1.13],[-.66,.85,.81,1.48],[-.20,.88,.79,1.51],[.20,.86,.77,1.49],[.60,.87,.73,1.29],[.92,.85,.67,.91],[1.10,.81,.65,.67]],
   roof:[-.72,.19],pillars:[{z:-.72,width:.085},{z:.20,width:.085}],exponent:3.3},
  {label:'Rolls-Royce Phantom',brand:'rollsroyce',color:0x627c81,type:'phantom',wheel:.40,seat:.51,steerY:1.04,scaleX:1.065,scaleZ:1.24,
   body:[[-2.17,.89,.26,.83],[-1.90,.99,.24,.94],[-1.30,1.04,.23,.98],[-.55,1.03,.23,1.01],[.40,1.03,.23,1.01],[1.12,1.035,.23,1.02],[1.78,1.03,.26,1.015],[2.17,.94,.30,.96]],
   rear:-1.66,front:.89,
   canopy:[[-1.71,.82,.94,.97],[-1.49,.88,.94,1.24],[-1.18,.91,.96,1.69],[-.74,.93,.96,1.80],[.03,.94,.97,1.83],[.44,.93,.96,1.79],[.77,.91,.96,1.52],[1.02,.89,.98,1.03]],
   roof:[-1.22,.45],pillars:[{z:-1.19,width:.10},{z:-.47,width:.12},{z:.45,width:.09}],exponent:4.6}
 ]
 const badges=createCarBadges()
 const leatherColors=[0x8b5a3a,0x222427,0x9c795f,0x24272d,0xe9d8bd]
 const cabinLining=mat(0x181b1d,{roughness:.94}),stitched=mat(0xd7c1a3),walnut=mat(0x63503e,{roughness:.25,metalness:.08})
 const flameOrange=new THREE.MeshBasicMaterial({color:0xff6708,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}),flameYellow=new THREE.MeshBasicMaterial({color:0xffff97,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}),flameBlue=new THREE.MeshBasicMaterial({color:0x38b7ff,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending})
 const chrome=mat(0xe0e5e7,{metalness:.85,roughness:.25}),black=mat(0x14191b,{roughness:.48})
 const disk=(g,m,r,h,x,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);g.add(o);return o}
 const cars=CAR_HOMES.map((home,index)=>{
  const design=designs[index],{type,wheel:wheelRadius,seat:seatY,steerY}=design,suv=type==='suv',open=type==='open',wedge=type==='wedge',phantom=type==='phantom'
  const car=newCar(home),rig=new THREE.Group();rig.name='Rideable '+design.label;group.add(rig)
  const body=new THREE.Group();rig.add(body);const paint=new THREE.MeshPhysicalMaterial({color:design.color,metalness:.58,roughness:.29,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.3})
  const rings=design.body,coachwork=buildCarShell(body,paint,rings,{wheelRadius,cabinRear:design.rear,cabinFront:design.front,sideInset:.76,archLip:suv?.02:.024,name:design.label+' continuous sculpted coachwork'})
  const shell=coachwork.mesh, sills=carbon
  // Winged rocker and under-bumper sections meet the actual fascia instead of
  // hanging below/in front of it. The polished body remains one continuous mesh.
  box(body,carbon,0,suv?.47:.26,-2.01,1.64,.13,.32,true)
  box(body,carbon,0,suv?.46:.24,2.02,1.65,.13,.34,true)
  const upper=phantom?new THREE.MeshPhysicalMaterial({color:0x1a2226,metalness:.57,roughness:.24,clearcoat:1,clearcoatRoughness:.10}):paint
  const cabinGlass=glass.clone();cabinGlass.opacity=open?.34:phantom?.47:.42;cabinGlass.color.setHex(open?0x6e8d99:0x456674)
  const canopy=buildCarCanopy(body,{paint:upper,glass:cabinGlass,trim:phantom?chrome:black,sections:design.canopy,roofRange:design.roof??[0,0],pillars:design.pillars??[],exponent:design.exponent??2.65,convertible:open,name:design.label+' joined '+(open?'panoramic windshield':'roof and glazing')})
  // Channel that follows the actual shell/sill curve on each side. The lower
  // glazing line is continuous from the A-pillar through the quarter panel.
  for(const side of [-1,1]){
   const points=Array.from({length:25},(_,i)=>coachwork.sillPoint(THREE.MathUtils.lerp(design.rear+.12,design.front-.06,i/24),side))
   sweepTrim(body,points,suv||phantom?chrome:sills,.017,'Coachwork sill and glass gasket')
  }
  if(suv){
   // Genuine roof rails tied into the square G-Wagon canopy, and its spare
   // wheel is still mounted at the rear rather than floating off the body.
   for(const side of [-1,1]){
    const x=side*.70
    sweepTrim(body,[[x,2.115,-1.46],[x,2.19,-1.22],[x,2.22,-.72],[x,2.22,.38],[x,2.14,.67]],black,.027,'Integrated roof rail')
   }
   disk(body,black,.34,.15,0,1.12,-2.085);disk(body,paint,.26,.16,0,1.12,-2.12)
  }else if(phantom){
   // Stately two-tone hood and rear deck, sculpted against the EXACT top
   // profile instead of a second solid box or a detached roof plate.
   const panel=(z0,z1,name)=>{
    const verts=[],faces=[],steps=24,across=12
    for(let i=0;i<=steps;i++){
     const z=THREE.MathUtils.lerp(z0,z1,i/steps),{w,top}=coachwork.section(z)
     for(let k=0;k<=across;k++){const n=-1+2*k/across;verts.push(n*w*.70,top+.013,z)}
    }
    for(let i=0;i<steps;i++)for(let k=0;k<across;k++){const a=i*(across+1)+k,b=a+across+1;faces.push(a,b,a+1,b,b+1,a+1)}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geometry.setIndex(faces);geometry.computeVertexNormals()
    const mesh=new THREE.Mesh(geometry,upper);mesh.name=name;body.add(mesh)
   }
   panel(.98,2.14,'Continuous two-tone bonnet');panel(-2.14,-1.69,'Continuous two-tone rear deck')
   for(const side of [-1,1]){
    sweepTrim(body,Array.from({length:32},(_,i)=>coachwork.sidePoint(THREE.MathUtils.lerp(-1.84,1.86,i/31),.94,side)),chrome,.012,'Silver Phantom coachline')
   }
   const grille=box(body,chrome,0,.63,2.165,.82,.65,.075,true);grille.name='Polished Pantheon grille'
   box(body,black,0,.63,2.214,.72,.55,.025,true)
   for(let j=0;j<15;j++)box(body,chrome,-.324+j*.0463,.63,2.233,.019,.54,.025,true)
   box(body,chrome,0,.982,2.12,.18,.035,.15,true)
   // Delicate sculpted chrome bonnet mascot with raised sweeping wings.
   const mascot=new THREE.Group();mascot.name='Spirit of Ecstasy bonnet ornament';mascot.position.set(0,.985,2.12);body.add(mascot)
   const torso=box(mascot,chrome,0,.078,0,.043,.15,.048,true);torso.rotation.x=-.35
   const head=new THREE.Mesh(new THREE.SphereGeometry(.029,12,8),chrome);head.position.set(0,.169,.028);mascot.add(head)
   for(const side of [-1,1]){const wing=box(mascot,chrome,side*.052,.104,-.045,.13,.024,.055,true);wing.rotation.z=side*.62;wing.rotation.y=side*.38}
  }else if(open){
   // Roll-over protection belongs immediately behind the two front headrests.
   for(const side of [-1,1]){
    sweepTrim(body,[[side*.56,.87,-.87],[side*.51,1.03,-.87],[side*.37,1.12,-.87],[side*.23,1.03,-.87],[side*.18,.87,-.87]],carbon,.034,'Flush roll-over protection hoop')
   }
  }
  for(const side of [-1,1]){
   sweepTrim(body,Array.from({length:20},(_,i)=>coachwork.sidePoint(THREE.MathUtils.lerp(-.88,.87,i/19),.12,side)),carbon,.030,'Joined lower rocker trim')
   const mountZ=suv?.76:phantom?.67:.56,[mountX,mountY]=coachwork.sidePoint(mountZ,.93,side)
   const mirrorY=mountY+(suv?.17:.115),mirrorX=mountX+side*.112
   rodBetween(body,carbon,[mountX,mountY,mountZ],[mirrorX,mirrorY,mountZ],.024,'Anchored exterior mirror stalk')
   const mirror=box(body,paint,mirrorX+side*.055,mirrorY,mountZ,.23,.137,.17,true);mirror.name='Finished exterior mirror housing'
   box(body,chrome,mirrorX+side*.055,mirrorY,mountZ-.082,.185,.096,.017,true)

   if(suv){
    disk(body,chrome,.19,.055,side*.65,.88,2.183);disk(body,headlight,.145,.062,side*.65,.88,2.205)
    for(const z of [-1.42,1.42])box(body,black,side*.97,.73,z,.10,.22,.91,true)
    box(body,chrome,side*.96,1.05,-.22,.045,.055,.23,true)
   }else if(phantom){
    box(body,chrome,side*.69,.82,2.17,.40,.22,.08,true);box(body,black,side*.69,.82,2.225,.35,.17,.035,true);box(body,headlight,side*.69,.84,2.249,.31,.095,.024,true);box(body,black,side*.68,.40,2.18,.44,.13,.07,true);
   }else{
    const lens=wedge?[[1.59,.70,.025],[1.78,.66,.23],[2.05,.59,.30],[2.14,.58,.025]]:type==='coupe'?[[1.71,.60,.025],[1.91,.59,.33],[2.13,.63,.40],[2.17,.64,.018]]:[[1.77,.68,.025],[1.94,.65,.32],[2.12,.62,.42],[2.17,.60,.028]]
    headlampPatch(body,coachwork,black,lens,side,.017,'Integrated dark headlamp bezel')
    const luminous=lens.map(([z,x,w],i)=>[z+(i===0?.042:i===lens.length-1?-.023:0),x,w*.73])
    headlampPatch(body,coachwork,headlight,luminous,side,.028,'Sculpted flush LED headlamp')
    box(body,carbon,side*.48,.32,2.195,.54,.145,.065,true)
    if(wedge){box(body,carbon,side*.96,.45,-.66,.075,.29,.68,true);box(body,carbon,side*.83,.73,-1.74,.12,.19,.17,true)}
    if(type==='coupe')box(body,carbon,side*.96,.48,-.57,.071,.34,.74,true)
   }
   const tail=box(body,rearOff,side*(phantom?.76:.59),suv?.87:phantom?.75:wedge?.65:.67,-2.153,suv?.23:phantom?.19:.53,suv||phantom?.21:.078,.09,true);tail.name='Brake lamp '+side
   box(body,carbon,side*.64,suv?.47:.38,-2.13,.22,.13,.07,true)
  }
  if(phantom){box(body,chrome,0,.73,-2.18,.86,.047,.035,true);box(body,carbon,0,.31,-2.155,1.68,.13,.10,true)}
  if(open){
   for(const side of [-1,1]){box(body,chrome,side*.21,.50,2.194,.35,.31,.06,true);box(body,black,side*.21,.50,2.232,.29,.25,.028,true);for(let n=0;n<4;n++)box(body,chrome,side*.21-.105+n*.07,.50,2.250,.015,.21,.016)}
  }else if(suv){box(body,black,0,.87,2.189,.85,.36,.07,true);for(let n=0;n<3;n++)box(body,chrome,0,.76+n*.11,2.235,.75,.026,.035)}
  else if(type==='coupe'){box(body,black,0,.39,2.205,.98,.35,.065,true);for(let n=0;n<4;n++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.045,.009,8,16),chrome);ring.position.set(-.14+n*.093,.56,2.243);body.add(ring)}}
  if(wedge){box(body,carbon,0,.91,-1.88,1.73,.075,.36,true);for(const side of [-1,1])box(body,paint,side*.61,.78,-1.84,.10,.23,.16,true)}
  else if(type==='coupe')box(body,paint,0,.81,-1.85,1.64,.085,.31,true)
  // Badges are real recognizable manufacturer artwork from the existing
  // icon library, mounted on the grille/hood, rear and wheel centres.
  const badge=badges[design.brand],faceY=phantom?.94:suv?.88:open?.62:wedge?.43:.53
  const frontZ=phantom?2.258:suv?2.245:1.62
  const faceSize=phantom?.14:suv?.28:type==='coupe'?.28:.18
  shell.updateMatrixWorld(true);const hit=new THREE.Raycaster(new THREE.Vector3(0,3,frontZ),new THREE.Vector3(0,-1,0)).intersectObject(shell)[0]
  const frontY=suv||phantom?faceY:(hit?.point.y??faceY)+.027
  placeBadge(body,badge,design.brand+' front emblem',0,frontY,frontZ,faceSize,faceSize,suv||phantom?0:-Math.PI/2+.14)
  placeBadge(body,badge,design.brand+' rear emblem',0,suv?1.12:(rings[0][3]-.075),suv?-2.215:-2.205,type==='coupe'?.29:.18,type==='coupe'?.29:.18,0,Math.PI)
  const rearPlate=plateMaterial(suv?'G-WAGON':open?'BMW 430i':wedge?'AVENTADOR':phantom?'PHANTOM':'AUDI R8 V10',wedge)
  placeBadge(body,rearPlate,'Model rear plate',0,suv?.69:phantom?.49:.40,-2.234,.59,.147,0,Math.PI)
  const frontPlate=plateMaterial('SAFIK 3D')
  placeBadge(body,frontPlate,'Front license plate',0,suv?.54:phantom?.35:open?.38:.25,2.267,.51,.127)
  const flames=[]
  for(const side of [-1,1]){
   // Round exhaust tips, inset lenses and slim body seams.
   disk(body,chrome,.085,.075,side*.67,suv?.46:.29,-2.17);disk(body,black,.058,.081,side*.67,suv?.46:.29,-2.214)
   const flame=new THREE.Group();flame.name='Exhaust backfire flame';flame.position.set(side*.67,suv?.46:.29,-2.26);flame.visible=false;body.add(flame);flames.push(flame)
   for(const [material,radius,length,offset] of [[flameOrange,.10,.69,.33],[flameYellow,.067,.48,.23],[flameBlue,.043,.23,.10]]){const plume=new THREE.Mesh(new THREE.ConeGeometry(radius,length,11,1,true),material);plume.rotation.x=-Math.PI/2;plume.position.z=-offset;flame.add(plume)}
   const spark=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),flameYellow);spark.position.z=-.54;flame.add(spark)
   const handleZ=phantom?-.24:suv?-.19:-.27
   const [hx,hy,hz]=coachwork.sidePoint(handleZ,.92,side)
   const door=box(body,phantom?chrome:black,hx,hy,hz,.035,.046,.21,true);door.name='Flush door handle'
   // Curved, subtle shut lines stay attached to the body even beside an arch.
   for(const zz of suv||phantom?[-.74,.26]:[-.80,.70]){
    const points=Array.from({length:12},(_,i)=>coachwork.sidePoint(zz,.12+.87*i/11,side))
    sweepTrim(body,points,carbon,.009,'Flush panel shut line')
   }

  }
  // Preserve the simulation hull and build cabin/driver separately from the visible, licensed exterior.
  const exteriorChildren=body.children.slice()
  // Individually styled interiors: recessed floor, high-quality stitched
  // leather bucket seats, door panels, dashboard instruments and console.
  const leather=mat(leatherColors[index],{roughness:.68}),inlay=phantom?walnut:wedge?carbon:chrome
  const dashY=steerY+.015,floorY=suv?.40:phantom?.31:.22
  const cabinFloor=box(body,cabinLining,0,floorY,-.26,1.49,.075,1.94,true);cabinFloor.name='Driver footwell floor'
  for(const side of [-1,1]){
   const seatX=side*.36
   box(body,black,seatX,seatY-.095,-.37,.48,.12,.61,true)
   const cushion=box(body,leather,seatX,seatY,-.36,.48,.17,.57,true);cushion.name=side<0?'Driver seat cushion':'Passenger seat cushion'
   for(const dx of [-1,1])box(body,leather,seatX+dx*.211,seatY+.055,-.34,.09,.14,.50,true)
   const back=box(body,leather,seatX,seatY+.31,-.68,.49,.62,.17,true);back.rotation.x=-.13
   const center=box(body,cabinLining,seatX,seatY+.33,-.581,.32,.43,.026,true);center.rotation.x=-.13
   for(let i=0;i<4;i++)box(body,leather,seatX,seatY+.17+i*.102,-.562,.29,.062,.025,true)
   box(body,leather,seatX,seatY+.71,-.71,.29,.19,.16,true)
   for(const dx of [-1,1])box(body,stitched,seatX+dx*.203,seatY+.10,-.344,.011,.013,.48,true)
   box(body,cabinLining,side*.77,seatY+.255,-.18,.075,.39,1.64,true)
   box(body,inlay,side*.736,seatY+.37,-.16,.030,.042,1.30,true)
   box(body,leather,side*.727,seatY+.19,-.25,.095,.09,.63,true)
  }
  if(suv||phantom||open){
   const backY=open?seatY-.045:seatY+.03
   box(body,leather,0,backY,-1.11,1.38,.18,.46,true)
   box(body,leather,0,backY+(open?.21:.28),-1.36,1.38,open?.42:.54,.16,true)
   for(const side of [-1,1])box(body,leather,side*.43,backY+(open?.49:.60),-1.39,.29,.17,.15,true)
   if(phantom){box(body,walnut,0,backY+.20,-1.02,.28,.09,.35,true);box(body,chrome,0,backY+.26,-1.03,.17,.03,.19,true)}
  }
  const dashboard=box(body,cabinLining,0,dashY,.48,1.56,.17,.33,true);dashboard.name='Leather-trimmed dashboard'
  box(body,inlay,0,dashY-.055,.302,1.39,.07,.035,true)
  box(body,black,-.35,dashY+.085,.345,.50,.17,.09,true)
  const instruments=plateMaterial('●  120  ●',true)
  placeBadge(body,instruments,'Driver instrument display',-.35,dashY+.085,.285,.39,.097,0,Math.PI)
  const infotainment=plateMaterial(phantom?'PHANTOM':'DRIVE  •  NAV',true)
  box(body,black,.22,dashY+.11,.36,.40,.19,.05,true);placeBadge(body,infotainment,'Infotainment display',.22,dashY+.11,.328,.35,.10,0,Math.PI)
  for(const side of [-1,1]){box(body,black,side*.67,dashY-.035,.29,.17,.084,.036,true);for(let k=0;k<4;k++)box(body,chrome,side*.67,dashY-.061+k*.017,.267,.135,.006,.012)}
  box(body,cabinLining,0,seatY+.15,-.18,.23,.29,.81,true)
  box(body,inlay,0,seatY+.303,-.18,.20,.028,.70,true)
  box(body,chrome,0,seatY+.345,.09,.04,.09,.04,true)
  box(body,black,0,seatY+.41,.09,.079,.06,.073,true)
  box(body,leather,0,seatY+.35,-.45,.21,.09,.34,true)
  for(const z of [-.04,-.18]){const cup=new THREE.Mesh(new THREE.TorusGeometry(.042,.009,6,20),chrome);cup.rotation.x=-Math.PI/2;cup.position.set(0,seatY+.327,z);body.add(cup)}
  const steering=new THREE.Group();steering.position.set(-.35,steerY,phantom?.025:.08);steering.rotation.x=-.26;body.add(steering)
  rodBetween(body,carbon,[-.35,steerY,.33],[-.35,steerY,phantom?.025:.08],.039,'Dashboard-mounted steering column')
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.19,.026,10,32),carbon);steering.add(wheel);box(steering,rimMat,0,0,0,.34,.035,.035,true)
  placeBadge(steering,badge,design.brand+' steering emblem',0,0,-.022,.105,.105,0,Math.PI)
  const grips=[],feet=[]
  for(const side of [1,-1]){
   const hand=new THREE.Object3D();hand.position.set(side*.19,0,0);steering.add(hand);grips.push(hand)
   const foot=new THREE.Object3D();foot.position.set(-.35+side*.11,floorY+(suv?.15:.14),.20);body.add(foot);feet.push(foot)
  }
  const riderAnchor=new THREE.Object3D();// The seated GLB places its pelvis about .55 m up and .69 m rearward from the root.
  // Put that pelvis on the cushion rather than behind the seat back.
  riderAnchor.position.set(-.325,seatY+.17-.552,-.42+.69/design.scaleZ);body.add(riderAnchor)
  const wheels=[]
  for(const side of [-1,1])for(const front of [-1,1]){
   const pivot=new THREE.Group();pivot.position.set(side*.94,wheelRadius,front*1.42);body.add(pivot)
   const spin=new THREE.Group();pivot.add(spin);wheels.push({pivot,spin,front:front===1})
   const tire=new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius,wheelRadius,.25,28),tireMat);tire.rotation.z=Math.PI/2;spin.add(tire)
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(suv?.29:.265,suv?.29:.265,.265,24),rubber);rim.rotation.z=Math.PI/2;spin.add(rim)
   for(let k=0;k<5;k++){const a=k*2*Math.PI/5,spoke=box(spin,rimMat,side*.139,Math.sin(a)*.135,Math.cos(a)*.135,.035,.047,.23,true);spoke.rotation.x=-a}
   const tread=new THREE.Mesh(new THREE.TorusGeometry(wheelRadius-.028,.023,7,32),tireMat);tread.rotation.y=Math.PI/2;tread.position.x=side*.111;spin.add(tread)
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.28,16),rimMat);hub.rotation.z=Math.PI/2;spin.add(hub);placeBadge(spin,badge,design.brand+' wheel emblem',side*.145,0,0,.11,.11,0,side*Math.PI/2)
  }
  // Slightly enlarged road-legal proportions; the body, cockpit and rider
  // targets scale together. Wheel/rim diameter and steering hoop stay round.
  body.scale.set(design.scaleX,1,design.scaleZ)
  for(const w of wheels)w.pivot.scale.set(1/design.scaleX,1,1/design.scaleZ)
  steering.scale.set(1/design.scaleX,1,1/design.scaleZ)
  // Conservative footprint matches the larger body and mirror tips; exclude
  // animated exhaust flames, whose length is visual and not a collision shape.
  const halfWidth=1.30*design.scaleX,halfLength=2.28*design.scaleZ
  const lamps=body.children.filter(o=>o.name.startsWith('Brake lamp'));for(const lamp of lamps)lamp.material=rearOff.clone()
  Object.assign(car,{rig,body,steering,grips,feet,riderAnchor,wheels,lamps,flames,index,label:design.label, wheelRadius,halfWidth,halfLength,coachwork,canopy})
  if(open)return finishBMW(car)
  if(suv)return finishGWagon(car,exteriorChildren)
  if(wedge)return finishAventador(car,exteriorChildren)
  if(type==='coupe')return finishAudi(car,exteriorChildren)
  if(phantom)return finishPhantom(car,exteriorChildren)
  return car
 })
 for(const car of cars)car.roadFootprint=measureVehicleRoadFootprint(car)
 const motorcycles=makeMotorcycles(group,MOTORCYCLE_HOMES),vehicles=[...cars,...motorcycles]
 const guardrails=makeGuardrails(group,roadHeight)
 const contactFx=makeCarContactFx(group,vehicles,roadHeight,(x,z)=>guardrails.contains(x,z,.40))
 const lastPose=new WeakMap()
 function update(time,dt=1/60){
  for(const car of vehicles){
   let last=lastPose.get(car);if(!last){last={};lastPose.set(car,last)}
   // Most parked cars are completely unchanged. Preserve every moving or
   // braking pose, but avoid recomputing the same terrain/lamps/wheels.
   if(last.x===car.x&&last.z===car.z&&last.heading===car.heading&&last.steer===car.steer&&last.speed===car.speed&&last.wheelSpin===car.wheelSpin&&last.flame===car.flame&&last.burstId===car.burstId&&last.braking===car.braking&&last.occupied===car.occupied&&last.reverseBlend===car.reverseBlend&&last.reversePhase===car.reversePhase&&car.rig.position.x===car.x&&car.rig.position.z===car.z&&car.rig.rotation.y===car.heading)continue
   Object.assign(last,{x:car.x,z:car.z,heading:car.heading,steer:car.steer,speed:car.speed,wheelSpin:car.wheelSpin,flame:car.flame,burstId:car.burstId,braking:car.braking,occupied:car.occupied,reverseBlend:car.reverseBlend,reversePhase:car.reversePhase});
   if(car.kind==='motorcycle'){const front=roadHeight(car.x+Math.sin(car.heading)*.7325,car.z+Math.cos(car.heading)*.7325),back=roadHeight(car.x-Math.sin(car.heading)*.7325,car.z-Math.cos(car.heading)*.7325);updateMotorcyclePose(car,roadHeight(car.x,car.z),front,back,dt);continue}
   car.rig.position.set(car.x,roadHeight(car.x,car.z),car.z);car.rig.rotation.y=car.heading;car.steering.rotation.z=-car.steer*.43
   const front=roadHeight(car.x+Math.sin(car.heading)*1.35,car.z+Math.cos(car.heading)*1.35),back=roadHeight(car.x-Math.sin(car.heading)*1.35,car.z-Math.cos(car.heading)*1.35)
   car.body.rotation.x=-Math.atan2(front-back,2.7);car.body.rotation.z=car.steer*Math.min(.028,Math.abs(car.speed)*.002)
   for(const w of car.wheels){w.spin.rotation.x=car.wheelSpin*.36/car.wheelRadius;if(w.front)w.pivot.rotation.y=-car.steer*.26}
   for(const [i,flame] of car.flames.entries()){
    flame.visible=car.flame>.001
    if(flame.visible){const t=car.flame/.24,pulse=.7+.3*Math.sin(car.burstId*7+i+car.flame*79);flame.scale.set(.78+pulse*.30,.78+pulse*.28,Math.max(.22,t)*(1.07+pulse*.60))}
   }
   for(const lamp of car.lamps){lamp.material.emissive.setHex(car.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=car.braking?1.8:.30}
  }
  // The FX layer deduplicates contact event IDs; actual elapsed seconds also
  // prevent double emission when the renderer revisits the pose in one frame.
  contactFx.update(time)
 }
 update()
 // High-detail vehicle meshes are unnecessary when several city blocks
 // away. Keep every nearby/occupied car fully detailed and use hysteresis
 // so a moving camera never flickers at the edge of the visibility range.
 function updateVisibility(camera,active=null,quality='auto'){
  const far=quality==='low'?110:170,near=far-15
  for(const car of vehicles){
   const dx=car.x-camera.x,dz=car.z-camera.z,dy=car.rig.position.y-camera.y
   const distance=dx*dx+dy*dy+dz*dz
   car.rig.visible=car===active||distance<(car.rig.visible?far*far:near*near)
  }
 }
 return {group,cars,motorcycles,vehicles,update,guardrails,updateVisibility}
}
