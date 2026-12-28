import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {createCarBadges,placeBadge,plateMaterial} from './carBadges.js'
import {sampledCoastalHeight} from './coastalLandscape.js'
import {ROAD_LENGTH,ROAD_HALF,BEACH_ROAD_Z,CROSS_X,PARK,CAR_HOMES,CITY_STREETS,STREET_HALF,SIDEWALK,ROAD_JUNCTIONS,JUNCTION_CORNERS,JUNCTION_RADIUS,cornerPoint,roadPoint,newCar} from './roadLayout.js'
export const roadHeight=(x,z)=>sampledCoastalHeight(x,z)+.085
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
  const mesh=new THREE.Mesh(geo,material);mesh.name=name;group.add(mesh);return mesh
 }
 // Sidewalks share the grade and are deliberately drivable. The thin
 // curb stripe is visual only, not a raised collision barrier.
 for(const side of [-1,1])ribbons('Continuous paved footpath',pavement,[[0,ROAD_LENGTH]],Array.from({length:5},(_,i)=>side*(ROAD_HALF-.035+i*(SIDEWALK+.035)/4)),-.012)
 const nearJunction=(x,z,margin=0)=>ROAD_JUNCTIONS.some(j=>Math.hypot(x-j.x,z-j.z)<Math.max(j.horizontalHalf,j.verticalHalf)+JUNCTION_RADIUS+margin)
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
  const horizontal=r.z0===r.z1
  const x0=Math.min(r.x0,r.x1),x1=Math.max(r.x0,r.x1),z0=Math.min(r.z0,r.z1),z1=Math.max(r.z0,r.z1)
  patch('City avenue sidewalks',pavement,x0-(horizontal?0:STREET_HALF+SIDEWALK),x1+(horizontal?0:STREET_HALF+SIDEWALK),z0-(horizontal?STREET_HALF+SIDEWALK:0),z1+(horizontal?STREET_HALF+SIDEWALK:0),-.010,2)
  patch('City avenue',asphalt,x0-(horizontal?0:STREET_HALF),x1+(horizontal?0:STREET_HALF),z0-(horizontal?STREET_HALF:0),z1+(horizontal?STREET_HALF:0),.008,2)
  const length=horizontal?x1-x0:z1-z0
  // Terminate straight lane and curb markings at the curved intersection.
  const intervals=[];let a=null
  for(let d=0;d<=length;d+=1){const xx=horizontal?x0+d:x0,zz=horizontal?z0:z0+d,clear=!nearJunction(xx,zz,1)
   if(clear&&a===null)a=d
   if(!clear&&a!==null){if(d-a>1)intervals.push([a,d-1]);a=null}
  }
  if(a!==null&&length>a)intervals.push([a,length])
  for(const sign of [-1,1])for(const [a,b] of intervals){
   const edge=sign*(STREET_HALF-.15),outer=sign*(STREET_HALF+SIDEWALK-.12),joint=sign*(STREET_HALF+SIDEWALK*.52)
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
   if(cross||nearJunction(xx,zz))continue
   const coords=horizontal?[[xx,zz-.075],[xx+3.6,zz-.075],[xx,zz+.075],[xx+3.6,zz+.075]]:[[xx-.075,zz],[xx+.075,zz],[xx-.075,zz+3.6],[xx+.075,zz+3.6]],i=pos.length/3
   for(const [x,z] of coords)pos.push(x,roadHeight(x,z)+.035,z);idx.push(i,i+2,i+1,i+1,i+2,i+3)
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();const lane=new THREE.Mesh(geo,yellow);lane.name='City road center paint';group.add(lane)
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
 for(let i=0;i<Math.floor((ROAD_HALF+SIDEWALK)*2/.76);i++){const z=BEACH_ROAD_Z-ROAD_HALF-SIDEWALK+.14+i*.76;patch('Pedestrian crossing',ivory,CROSS_X-1.17,CROSS_X+1.17,z,z+.36,.035,.45)}
 for(const car of CAR_HOMES){for(const s of [-1,1])patch('Parking bay line',ivory,car.x+s*2.55-.04,car.x+s*2.55+.04,45,52.2,.037,.7);patch('Parking bay line',ivory,car.x-2.55,car.x+2.55,44.92,45.02,.037,.7)}
 // Low, original sculpted supercars with functional suspension, steering
 // wheels, rolling tires, brake lights, transparent cabin and cockpit.
 const tireMat=mat(0x181c20,{roughness:.91}),rubber=mat(0x30343a),carbon=mat(0x222a2d,{roughness:.42,metalness:.25}),rimMat=mat(0xbcc3c8,{metalness:.8,roughness:.24}),headlight=new THREE.MeshBasicMaterial({color:0xe4f3ff}),rearOff=mat(0x6f0c13,{roughness:.5})
 const glass=new THREE.MeshPhysicalMaterial({color:0x66828f,metalness:.06,roughness:.14,transparent:true,opacity:.43,depthWrite:false,side:THREE.DoubleSide})
 function loft(g,m,rings){
  const pos=[],idx=[],profile=[[-1,.36],[-.86,1],[-.42,1],[.42,1],[.86,1],[1,.36],[.82,0],[-.82,0]]
  for(const [z,w,bottom,top] of rings)for(const [x,y] of profile)pos.push(x*w,bottom+(top-bottom)*y,z)
  const n=profile.length
  for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){const a=r*n+j,b=r*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  for(let j=1;j<n-1;j++){idx.push(0,j+1,j);const k=(rings.length-1)*n;idx.push(k,k+j,k+j+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new THREE.Mesh(geo,m);mesh.material.side=THREE.DoubleSide;g.add(mesh);return mesh
 }
 // Smooth longitudinal shell with wheel wells carved out of the side
 // surfaces, crowned bonnet and more finely sampled body contours.
 function sculptBody(g,m,rings,radius,suv,phantom){
  const pos=[],idx=[],count=88,n=14
  const section=z=>{let i=Math.max(0,rings.findIndex(r=>r[0]>=z)-1);if(z>=rings.at(-1)[0])i=rings.length-2
   const a=rings[i],b=rings[i+1],t=THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1),u=t*t*(3-2*t)
   return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u]
  }
  for(let i=0;i<=count;i++){
   const z=rings[0][0]+(rings.at(-1)[0]-rings[0][0])*i/count
   let [w,bot,top]=section(z)
   const d=Math.min(Math.abs(z-1.42),Math.abs(z+1.42)),archR=radius+.065
   const arch=d<archR?radius+Math.sqrt(archR*archR-d*d):bot
   const flank=Math.max(bot,arch),shoulder=Math.max(top-(suv?.045:.07),flank+.035)
   w+=Math.exp(-((d/.53)**2))*(suv?.025:.035)
   const rear=(suv||phantom)?-1.45:-1.02,front=.68,cut=THREE.MathUtils.smoothstep(z,rear,rear+.22)*(1-THREE.MathUtils.smoothstep(z,front-.22,front)),floor=bot+.045
   const inner=THREE.MathUtils.lerp(top+.026,floor,cut),edge=THREE.MathUtils.lerp(top+.018,bot+.13,cut*.92)
   const profile=[[-.80,bot],[-.98,flank],[-1,Math.max(flank,shoulder-.09)],[-.91,shoulder],[-.69,edge],[-.35,inner],[0,inner],[.35,inner],[.69,edge],[.91,shoulder],[1,Math.max(flank,shoulder-.09)],[.98,flank],[.80,bot],[0,bot]]
   for(const [x,y] of profile)pos.push(w*x,y,z)
  }
  for(let i=0;i<count;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  for(let i=1;i<n-1;i++){idx.push(0,i+1,i);const k=count*n;idx.push(k,k+i,k+i+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();m.side=THREE.DoubleSide
  const mesh=new THREE.Mesh(geo,m);mesh.name='Sculpted body with wheel arches';g.add(mesh);return mesh
 }
 // Distinct editable car bodies and cockpit details.
 const designs=[
  {label:'BMW 4 Series Convertible',brand:'bmw',color:0x245d91,type:'open',wheel:.37,seat:.38,anchor:.045,steerY:.89},
  {label:'Lamborghini Huracan EVO',brand:'lamborghini',color:0xe9bc29,type:'wedge',wheel:.36,seat:.33,anchor:.005,steerY:.84},
  {label:'Mercedes G-Wagon',brand:'mercedes',color:0x343c39,type:'suv',wheel:.43,seat:.67,anchor:.29,steerY:1.15},
  {label:'Audi R8 V10',brand:'audi',color:0x145f9c,type:'coupe',wheel:.37,seat:.39,anchor:.055,steerY:.90},
  {label:'Rolls-Royce Phantom',brand:'rollsroyce',color:0x627c81,type:'phantom',wheel:.40,seat:.51,anchor:.19,steerY:1.04}
 ]
 const badges=createCarBadges()
 const leatherColors=[0x8b5a3a,0x222427,0x9c795f,0x24272d,0xe9d8bd]
 const cabinLining=mat(0x181b1d,{roughness:.94}),stitched=mat(0xd7c1a3),walnut=mat(0x63503e,{roughness:.25,metalness:.08})
 const flameOrange=new THREE.MeshBasicMaterial({color:0xff6708,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}),flameYellow=new THREE.MeshBasicMaterial({color:0xffff97,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}),flameBlue=new THREE.MeshBasicMaterial({color:0x38b7ff,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending})
 const chrome=mat(0xe0e5e7,{metalness:.85,roughness:.25}),black=mat(0x14191b,{roughness:.48})
 const disk=(g,m,r,h,x,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);g.add(o);return o}
 const cars=CAR_HOMES.map((home,index)=>{
  const design=designs[index],{type,wheel:wheelRadius,seat:seatY,anchor:anchorY,steerY}=design,suv=type==='suv',open=type==='open',wedge=type==='wedge',phantom=type==='phantom'
  const car=newCar(home),rig=new THREE.Group();rig.name='Rideable '+design.label;group.add(rig)
  const body=new THREE.Group();rig.add(body);const paint=new THREE.MeshPhysicalMaterial({color:design.color,metalness:.58,roughness:.29,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.3})
  const rings=suv?[[-2.16,.92,.36,.96],[-1.96,1,.31,1.11],[-1.15,.96,.33,1.12],[.64,.96,.33,1.12],[1.73,.97,.34,1.02],[2.16,.92,.36,.96]]:
   wedge?[[-2.17,.88,.20,.67],[-1.78,1,.18,.79],[-.94,.98,.18,.66],[-.1,.86,.18,.55],[.88,.98,.16,.52],[1.83,1,.18,.32],[2.19,.80,.20,.27]]:
   open?[[-2.17,.84,.25,.59],[-1.77,.99,.22,.71],[-.89,.92,.21,.66],[-.10,.90,.22,.62],[.99,.97,.22,.67],[1.83,.99,.24,.58],[2.19,.83,.25,.50]]:
   phantom?[[-2.17,.86,.26,.73],[-1.90,.95,.24,.79],[-1.30,.99,.23,.83],[-.55,.97,.23,.83],[.40,.96,.23,.85],[1.12,.98,.23,.92],[1.78,.99,.26,.93],[2.17,.92,.30,.89]]:
   [[-2.17,.82,.24,.55],[-1.83,.99,.20,.78],[-1.04,1,.21,.69],[-.18,.91,.20,.62],[.88,.96,.19,.60],[1.72,.97,.20,.50],[2.19,.80,.24,.37]]
  const shell=sculptBody(body,paint,rings,wheelRadius,suv,phantom)
  box(body,carbon,0,suv?.46:.20,-1.84,1.70,.18,.57,true);box(body,carbon,0,suv?.46:.20,1.91,1.76,.13,.45,true)
  if(suv){
   box(body,glass,0,1.42,-.35,1.73,.65,2.62)
   box(body,paint,0,1.78,-.35,1.80,.13,2.68,true)
   for(const side of [-1,1]){for(const z of [-1.61,-.70,.22,.96])box(body,paint,side*.87,1.43,z,.085,.69,.086,true);box(body,black,side*.89,1.14,-.34,.08,.065,2.62,true)}
   disk(body,black,.34,.15,0,1.12,-2.085);disk(body,paint,.26,.16,0,1.12,-2.12)
  }else if(phantom){
   // Stately, long-wheelbase two-tone Phantom with a tall, flowing cabin.
   const upper=new THREE.MeshPhysicalMaterial({color:0x1a2226,metalness:.55,roughness:.26,clearcoat:1})
   loft(body,glass,[[-1.70,.70,.80,.81],[-1.22,.75,.83,1.35],[-.65,.76,.83,1.53],[.24,.75,.85,1.54],[.81,.70,.89,1.22],[1.01,.71,.89,.92]])
   loft(body,upper,[[-1.74,.65,.79,.83],[-1.31,.67,1.23,1.30],[-.73,.73,1.48,1.55],[.23,.72,1.50,1.57],[.46,.66,1.44,1.47]])
   // Black bonnet and trunk with bright coachline, silver window trim.
   loft(body,upper,[[.79,.74,.90,.915],[1.22,.83,.92,.955],[1.77,.85,.94,.965],[2.14,.76,.895,.925]])
   loft(body,upper,[[-2.16,.78,.73,.757],[-1.81,.87,.78,.82],[-1.37,.85,.82,.855]])
   for(const side of [-1,1]){
    for(const [zz,y,h] of [[-1.32,1.11,.45],[-.54,1.20,.68],[.35,1.17,.57],[.89,.99,.20]])box(body,upper,side*.73,y,zz,.065,h,.085,true)
    box(body,chrome,side*.95,.86,-.50,.025,.023,2.60,true)
    box(body,chrome,side*.95,.77,-.25,.016,.043,.22,true);box(body,chrome,side*.95,.77,-.71,.016,.043,.22,true)
    box(body,black,side*.95,.55,-.47,.014,.49,.012)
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
   const screen=new THREE.Group();screen.position.set(0,.93,.65);screen.rotation.x=-.47;body.add(screen)
   box(screen,glass,0,0,0,1.48,.60,.035)
   for(const side of [-1,1])box(screen,paint,side*.75,0,0,.045,.67,.05,true)
   box(screen,paint,0,.30,0,1.56,.045,.06,true)
   for(const side of [-1,1]){const hoop=new THREE.Mesh(new THREE.TorusGeometry(.17,.036,8,24,Math.PI),carbon);hoop.position.set(side*.37,.83,-.78);body.add(hoop)}
  }else{
   loft(body,glass,wedge?[[-1.16,.71,.60,.68],[-.43,.62,.63,1.14],[.15,.56,.61,1.16],[.90,.68,.51,.64]]:[[-1.05,.69,.65,.75],[-.44,.63,.70,1.25],[.21,.61,.69,1.27],[.88,.72,.58,.72]])
   box(body,paint,0,wedge?1.15:1.26,-.10,1.10,.075,.65,true)
  }
  for(const side of [-1,1]){
   box(body,carbon,side*.94,suv?.42:.30,-.29,.12,.16,2.50,true)
   box(body,paint,side*(suv?.91:.82),suv?1.31:.84,.54,.30,.10,.17,true)
   if(suv){
    disk(body,chrome,.19,.055,side*.65,.88,2.14);disk(body,headlight,.145,.062,side*.65,.88,2.16)
    for(const z of [-1.42,1.42])box(body,black,side*.97,.73,z,.10,.22,.91,true)
    box(body,chrome,side*.96,1.05,-.22,.045,.055,.23,true)
   }else if(phantom){
    box(body,chrome,side*.69,.82,2.17,.40,.22,.08,true);box(body,black,side*.69,.82,2.225,.35,.17,.035,true);box(body,headlight,side*.69,.84,2.249,.31,.095,.024,true);box(body,black,side*.68,.40,2.18,.44,.13,.07,true);
   }else{
    const light=box(body,headlight,side*.58,wedge?.33:.52,1.85,wedge?.58:.50,.069,.23,true);light.rotation.y=-side*(wedge?.35:.17)
    box(body,carbon,side*.48,.29,2.15,.55,.13,.08,true)
    if(wedge){box(body,carbon,side*.96,.45,-.66,.075,.29,.68,true);box(body,carbon,side*.83,.73,-1.74,.12,.19,.17,true)}
    if(type==='coupe')box(body,carbon,side*.96,.48,-.57,.071,.34,.74,true)
   }
   const tail=box(body,rearOff,side*(phantom?.76:.59),suv?.77:phantom?.64:.56,-2.10,suv?.23:phantom?.19:.53,suv||phantom?.21:.078,.09,true);tail.name='Brake lamp '+side
   box(body,carbon,side*.64,suv?.47:.38,-2.13,.22,.13,.07,true)
  }
  if(phantom){box(body,chrome,0,.73,-2.18,.86,.047,.035,true);box(body,carbon,0,.31,-2.155,1.68,.13,.10,true)}
  if(open){
   for(const side of [-1,1]){box(body,chrome,side*.21,.50,2.156,.35,.31,.06,true);box(body,black,side*.21,.50,2.197,.29,.25,.028,true);for(let n=0;n<4;n++)box(body,chrome,side*.21-.105+n*.07,.50,2.215,.015,.21,.016)}
  }else if(suv){box(body,black,0,.87,2.17,.85,.36,.07,true);for(let n=0;n<3;n++)box(body,chrome,0,.76+n*.11,2.216,.75,.026,.035)}
  else if(type==='coupe'){box(body,black,0,.38,2.15,.92,.29,.10,true);for(let n=0;n<4;n++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.045,.009,8,16),chrome);ring.position.set(-.14+n*.093,.56,2.09);body.add(ring)}}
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
  const rearPlate=plateMaterial(suv?'G-WAGON':open?'BMW 430i':wedge?'HURACAN EVO':phantom?'PHANTOM':'AUDI R8 V10',wedge)
  placeBadge(body,rearPlate,'Model rear plate',0,suv?.69:phantom?.49:.40,-2.234,.59,.147,0,Math.PI)
  const frontPlate=plateMaterial('SAFIK 3D')
  placeBadge(body,frontPlate,'Front license plate',0,suv?.54:phantom?.35:open?.38:.25,2.235,.51,.127)
  const flames=[]
  for(const side of [-1,1]){
   // Round exhaust tips, inset lenses and slim body seams.
   disk(body,chrome,.085,.075,side*.67,suv?.46:.29,-2.17);disk(body,black,.058,.081,side*.67,suv?.46:.29,-2.214)
   const flame=new THREE.Group();flame.name='Exhaust backfire flame';flame.position.set(side*.67,suv?.46:.29,-2.26);flame.visible=false;body.add(flame);flames.push(flame)
   for(const [material,radius,length,offset] of [[flameOrange,.10,.69,.33],[flameYellow,.067,.48,.23],[flameBlue,.043,.23,.10]]){const plume=new THREE.Mesh(new THREE.ConeGeometry(radius,length,11,1,true),material);plume.rotation.x=-Math.PI/2;plume.position.z=-offset;flame.add(plume)}
   const spark=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),flameYellow);spark.position.z=-.54;flame.add(spark)
   const door=box(body,black,side*.94,suv?1.05:phantom?.77:.55,-.32,.015,.036,.20,true)
   door.name='Door handle'
   if(suv)for(const zz of [-.72,.22])box(body,black,side*.98,.77,zz,.014,.65,.017)
   else box(body,black,side*.98,.45,.06,.014,.37,.014)
  }
  // Individually styled interiors: recessed floor, high-quality stitched
  // leather bucket seats, door panels, dashboard instruments and console.
  const leather=mat(leatherColors[index],{roughness:.68}),inlay=phantom?walnut:wedge?carbon:chrome
  const dashY=steerY+.015,floorY=suv?.40:phantom?.31:.22
  box(body,cabinLining,0,floorY,-.26,1.39,.075,1.72,true)
  for(const side of [-1,1]){
   const seatX=side*.36
   box(body,black,seatX,seatY-.095,-.37,.48,.12,.61,true)
   box(body,leather,seatX,seatY,-.36,.48,.17,.57,true)
   for(const dx of [-1,1])box(body,leather,seatX+dx*.211,seatY+.055,-.34,.09,.14,.50,true)
   const back=box(body,leather,seatX,seatY+.31,-.68,.49,.62,.17,true);back.rotation.x=-.13
   const center=box(body,cabinLining,seatX,seatY+.33,-.581,.32,.43,.026,true);center.rotation.x=-.13
   for(let i=0;i<4;i++)box(body,leather,seatX,seatY+.17+i*.102,-.562,.29,.062,.025,true)
   box(body,leather,seatX,seatY+.71,-.71,.29,.19,.16,true)
   for(const dx of [-1,1])box(body,stitched,seatX+dx*.203,seatY+.10,-.344,.011,.013,.48,true)
   box(body,cabinLining,side*.83,seatY+.26,-.18,.09,.34,1.50,true)
   box(body,inlay,side*.79,seatY+.37,-.16,.035,.052,1.30,true)
   box(body,leather,side*.75,seatY+.19,-.25,.13,.09,.63,true)
  }
  if(suv||phantom||open){
   const backY=seatY+.03
   box(body,leather,0,backY,-1.11,1.38,.18,.46,true)
   box(body,leather,0,backY+.28,-1.36,1.38,.54,.16,true)
   for(const side of [-1,1])box(body,leather,side*.43,backY+.60,-1.39,.29,.17,.15,true)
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
  const steering=new THREE.Group();steering.position.set(-.35,steerY,.16);steering.rotation.x=-.26;body.add(steering)
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.19,.026,10,32),carbon);steering.add(wheel);box(steering,rimMat,0,0,0,.34,.035,.035,true)
  placeBadge(steering,badge,design.brand+' steering emblem',0,0,-.022,.105,.105,0,Math.PI)
  const grips=[],feet=[]
  for(const side of [1,-1]){
   const hand=new THREE.Object3D();hand.position.set(side*.19,0,0);steering.add(hand);grips.push(hand)
   const foot=new THREE.Object3D();foot.position.set(-.35+side*.11,suv?.45:.20,.12);body.add(foot);feet.push(foot)
  }
  const riderAnchor=new THREE.Object3D();riderAnchor.position.set(-.35,anchorY,-.23);body.add(riderAnchor)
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
  if(phantom){ // Extend the sedan without stretching its wheels.
   body.scale.z=1.23
   for(const w of wheels)w.pivot.scale.z=1/1.23
   steering.scale.z=1/1.23
  }
  const lamps=body.children.filter(o=>o.name.startsWith('Brake lamp'));for(const lamp of lamps)lamp.material=rearOff.clone()
  return Object.assign(car,{rig,body,steering,grips,feet,riderAnchor,wheels,lamps,flames,index,label:design.label, wheelRadius,halfWidth:1.10,halfLength:phantom?2.80:2.28})
 })
 function update(){
  for(const car of cars){car.rig.position.set(car.x,roadHeight(car.x,car.z),car.z);car.rig.rotation.y=car.heading;car.steering.rotation.z=-car.steer*.43
   const front=roadHeight(car.x+Math.sin(car.heading)*1.35,car.z+Math.cos(car.heading)*1.35),back=roadHeight(car.x-Math.sin(car.heading)*1.35,car.z-Math.cos(car.heading)*1.35)
   car.body.rotation.x=-Math.atan2(front-back,2.7);car.body.rotation.z=car.steer*Math.min(.028,Math.abs(car.speed)*.002)
   for(const w of car.wheels){w.spin.rotation.x=car.wheelSpin*.36/car.wheelRadius;if(w.front)w.pivot.rotation.y=-car.steer*.26}
   for(const [i,flame] of car.flames.entries()){
    flame.visible=car.flame>.001
    if(flame.visible){const t=car.flame/.24,pulse=.7+.3*Math.sin(car.burstId*7+i+car.flame*79);flame.scale.set(.78+pulse*.30,.78+pulse*.28,Math.max(.22,t)*(1.07+pulse*.60))}
   }
   for(const lamp of car.lamps){lamp.material.emissive.setHex(car.braking?0xff2134:0x450008);lamp.material.emissiveIntensity=car.braking?1.8:.30}
  }
 }
 update()
 return {group,cars,update}
}
