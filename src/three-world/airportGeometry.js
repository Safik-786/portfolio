import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {AIRPORT_CAMPUS,AIRPORT_Y,AIRPORT_TERMINAL,AIRPORT_HANGAR,AIRPORT_STATION,RUNWAY,airportReserved,airportGroundY,canWalkAirport,taxiSurface} from './airportLayout.js'
import {makeCharterPlane,createCharterState,stepCharter,charterSurface,charterBlocks,makeAirportShuttle,createShuttleState,stepShuttle,SHUTTLE_ROUTE,PILOT_GATE} from './puriPassengerFlight.js'
import {attachPrivateJetBoarding,pilotStairSurface} from './privateJetBoarding.js'
import {makeCounterStaff} from './counterStaff.js'
import {makeAirportCampus} from './airportCampusGeometry.js'
import {makePrivateJet} from './jetGeometry.js'
export {AIRPORT_Y,AIRPORT_TERMINAL,AIRPORT_STATION,RUNWAY,airportReserved,airportGroundY,canWalkAirport,taxiSurface}

export function makeAirport(parent,options={}){
 const vegetation=options?.vegetation??(typeof options?.add==='function'?options:null)
 const root=new THREE.Group();root.name='Castack Executive Airport';parent.add(root)
 const obstacles=[],surfaces=[]
 const mat=(color,props={})=>new THREE.MeshStandardMaterial({color,roughness:.78,...props})
 const asphalt=mat(0x323a3b,{roughness:.94}),apron=mat(0x76817b,{roughness:.89}),slate=mat(0x344844),porcelain=mat(0xe8e5d7,{roughness:.57}),bronze=mat(0xb48e60,{roughness:.29,metalness:.72}),ink=mat(0x12392f,{roughness:.52}),steel=mat(0xb5c4c3,{roughness:.33,metalness:.72})
 const roof=mat(0x283633,{metalness:.29,roughness:.46}),white=new THREE.MeshBasicMaterial({color:0xf8f1d9}),yellow=new THREE.MeshBasicMaterial({color:0xe5b959}),blue=new THREE.MeshBasicMaterial({color:0x5b9dff}),green=new THREE.MeshBasicMaterial({color:0x5fe5a0}),red=new THREE.MeshBasicMaterial({color:0xf04236})
  // Mobile depth resolution is low when viewing the long runway from the
 // metro/air. Order paved overlays explicitly to avoid shimmering surfaces.
 const offset=(m,f,u=f)=>{m.polygonOffset=true;m.polygonOffsetFactor=f;m.polygonOffsetUnits=u}
 offset(slate,-1);offset(apron,-2);offset(asphalt,-3);offset(porcelain,-3);offset(white,-6);offset(yellow,-6)
 const glass=new THREE.MeshPhysicalMaterial({color:0x79acc3,metalness:.10,transparent:true,opacity:.35,depthWrite:false,roughness:.10,clearcoat:.85,side:THREE.DoubleSide})
 const atriumGlass=new THREE.MeshPhysicalMaterial({color:0x6fadc4,metalness:.10,transparent:true,opacity:.36,depthWrite:false,roughness:.12,clearcoat:.9,side:THREE.DoubleSide})
 const towerGlass=mat(0x427f95,{metalness:.28,roughness:.21}),towerWhite=mat(0xe1e7e5,{roughness:.62})
 const vehicleGlass=mat(0x456575,{roughness:.27,metalness:.25}),vehicleWhite=mat(0xdfe6e2,{roughness:.48,metalness:.17}),rubber=mat(0x171d1d,{roughness:.95})
 const wood=mat(0x997451,{roughness:.7}),cream=mat(0xe3d9bf,{roughness:.79}),leather=mat(0x36574d,{roughness:.78}),dark=mat(0x252d29)
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.1)
 const box=(g,m,x,y,z,w,h,d,name='',rounded=false)=>{const o=new THREE.Mesh(rounded?round:cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.name=name;g.add(o);return o}
 const surface=(x,z,w,d,y=AIRPORT_Y)=>surfaces.push({x,z,w,d,y})
 const obstacle=(x,z,w,d)=>obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2])
 const slab=(name,m,x,z,w,d,y=AIRPORT_Y)=>{
  const o=box(root,m,x,y-.045,z,w,.09,d,name);surface(x,z,w,d,y);return o
 }
 const mark=(m,x,z,w,d,y=AIRPORT_Y+.024)=>box(root,m,x,y,z,w,.012,d)
 function sign(g,text,w,h,x,y,z,rotation=0,bg='#12392f',fg='#f4d6a9'){
  if(typeof document==='undefined')return box(g,ink,x,y,z,w,h,.07,text)
  const cv=document.createElement('canvas');cv.width=1024;cv.height=160;const ctx=cv.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,160)
  ctx.strokeStyle='#b48e60';ctx.lineWidth=4;ctx.strokeRect(10,10,1004,140)
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 45px sans-serif';ctx.fillText(text,512,80,970)
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.name=text;mesh.position.set(x,y,z);mesh.rotation.y=rotation;g.add(mesh);return mesh
 }
 // Ground is provided by the streamed campus; the actual runway is
 // uninterrupted, exactly aligned with the existing southern taxi/stands.
 const runwayGroup=new THREE.Group();runwayGroup.name='Extended northbound 2030m runway';root.add(runwayGroup)
 for(const p of AIRPORT_CAMPUS)surface((p.minX+p.maxX)/2,(p.minZ+p.maxZ)/2,p.maxX-p.minX,p.maxZ-p.minZ,AIRPORT_Y-.012)
 runwayGroup.add(slab('Long uninterrupted airstrip shoulders',slate,RUNWAY.x,(RUNWAY.minZ+RUNWAY.maxZ)/2,RUNWAY.width+6,RUNWAY.length+12,AIRPORT_Y+.003))
 runwayGroup.add(slab('Executive runway • 2030m virtual strip',asphalt,RUNWAY.x,(RUNWAY.minZ+RUNWAY.maxZ)/2,RUNWAY.width,RUNWAY.length,AIRPORT_Y+.008))
 const runwayPaint=[]
 for(const side of [-1,1])runwayPaint.push([RUNWAY.x+side*(RUNWAY.halfWidth-.58),(RUNWAY.minZ+RUNWAY.maxZ)/2,.23,RUNWAY.length-4])
 for(let z=RUNWAY.minZ+37;z<RUNWAY.maxZ-22;z+=30)runwayPaint.push([RUNWAY.x,z,.28,15])
 for(const end of [RUNWAY.minZ+9,RUNWAY.maxZ-9])for(let j=0;j<12;j++)runwayPaint.push([RUNWAY.x+(j-5.5)*2.65,end,1.18,7.4])
 const runwayPaintBatch=new THREE.InstancedMesh(cube,white,runwayPaint.length);runwayPaintBatch.name='Continuous runway centerline, edge and threshold markings';const runwayDummy=new THREE.Object3D()
 runwayPaint.forEach(([x,z,w,d],i)=>{runwayDummy.position.set(x,AIRPORT_Y+.024,z);runwayDummy.scale.set(w,.012,d);runwayDummy.updateMatrix();runwayPaintBatch.setMatrixAt(i,runwayDummy.matrix)});runwayPaintBatch.computeBoundingSphere();runwayGroup.add(runwayPaintBatch)
 // Broad taxi/parking apron contiguous with south end, yellow taxi line.
 slab('Western executive taxi shoulder',apron,-874,-558.5,12,123,AIRPORT_Y+.011)
 slab('Eastern executive taxi apron',apron,-825.5,-558.5,13,123,AIRPORT_Y+.011)
 slab('South turnaround strip',apron,-849.5,-498.5,61,3,AIRPORT_Y+.011)
 mark(yellow,-847.4,-558.5,.23,98)
 mark(yellow,-825,-543,32,.23)
 for(const x of [-871,-827])for(let z=-607;z<=-505;z+=17)mark(white,x,z,.16,5)
 // Mark ramp stands without placing obstructions across the airstrip.
 for(const z of [-602,-585])for(const x of [-873.7,-863,-852])mark(yellow,x,z,.16,5)
 // Balanced runway edge lighting and threshold beacons, instanced for mobile.
 const count=Math.ceil(RUNWAY.length/25)*2,base=new THREE.InstancedMesh(cube,steel,count),lit=new THREE.InstancedMesh(new THREE.SphereGeometry(.18,8,5),blue,count),dummy=new THREE.Object3D()
 base.name='Airstrip low edge light bases';lit.name='Blue edge light markers'
 let i=0
 for(let k=0;k<count/2;k++)for(const s of [-1,1]){
  const z=RUNWAY.minZ+4+k*25,x=RUNWAY.x+s*(RUNWAY.halfWidth+2)
  dummy.position.set(x,AIRPORT_Y+.08,z);dummy.scale.set(.19,.16,.19);dummy.updateMatrix();base.setMatrixAt(i,dummy.matrix)
  dummy.position.y=AIRPORT_Y+.23;dummy.scale.set(1,1,1);dummy.updateMatrix();lit.setMatrixAt(i,dummy.matrix);i++
 }
 base.computeBoundingSphere();lit.computeBoundingSphere();runwayGroup.add(base,lit)
 for(const [z,m] of [[RUNWAY.minZ+2,green],[RUNWAY.maxZ-2,red]]){const threshold=new THREE.InstancedMesh(cube,m,12);threshold.name='Paved runway threshold lights';for(let k=0;k<12;k++){dummy.position.set(RUNWAY.x+(k-5.5)*2.7,AIRPORT_Y+.11,z);dummy.scale.set(.18,.15,.18);dummy.updateMatrix();threshold.setMatrixAt(k,dummy.matrix)}threshold.computeBoundingSphere();runwayGroup.add(threshold)}
 // Walkway connects the real metro elevator street exit directly to an
 // open premium terminal and onward to the boarding apron.
 slab('Metro arrival and executive forecourt',porcelain,-764.5,-532,28,40,AIRPORT_Y+.016)
 slab('Continuous accessible airport pedestrian promenade',porcelain,-799,-520,95,4.8,AIRPORT_Y+.017)
 slab('Terminal landside walkway',porcelain,-774.5,-532,9,25,AIRPORT_Y+.017)
 slab('Airside passenger walkway',porcelain,-826,-540,16,4.6,AIRPORT_Y+.018)
 for(let k=0;k<11;k++)mark(white,-835.5+k*.75,-520,.43,4.6,AIRPORT_Y+.035)
 // Terminal: clean flat bronze canopy, long glazed walls, generous
 // floor-to-ceiling glass door openings on all accessible sides.
 const t=new THREE.Group();t.name='VIP departure terminal';t.position.set(AIRPORT_TERMINAL.x,AIRPORT_Y, AIRPORT_TERMINAL.z);root.add(t)
 const tw=AIRPORT_TERMINAL.w,td=AIRPORT_TERMINAL.d,hw=tw/2,hd=td/2,H=5.4
 box(t,porcelain,0,-.04,0,tw,.08,td,'Premium terminal porcelain floor')
 surface(t.position.x,t.position.z,tw,td)
 for(let x=-hw+1;x<hw;x+=3)box(t,steel,x,.013,0,.018,.011,td-.25)
 for(let z=-hd+1;z<hd;z+=3)box(t,steel,0,.013,z,tw-.25,.011,.018)
 // Two solid terminal wings flanking a central elevated, curved atrium.
 // The barrel vault genuinely opens into the interior: no opaque roof
 // hidden immediately underneath the overhead glass.
 const atriumR=8.25,atriumRise=4.5,atriumDepth=hd+1.5,wingW=hw+1.35-atriumR
 for(const side of [-1,1]){
  const x=side*(atriumR+wingW/2)
  box(t,roof,x,H+.38,0,wingW,.76,td+2.8,'Long modern executive terminal roof wing')
  box(t,bronze,x,H+.075,0,wingW+.1,.14,td+3.0,'Continuous bronze roof edge')
  box(t,porcelain,side*(atriumR+(hw-.15-atriumR)/2),H-.09,0,hw-.15-atriumR,.17,td-.3,'Warm interior ceiling')
 }
 // Curved glazed roof and glazed end fan panels. Stainless framing hugs
 // the exact vault surface for an aviation-terminal architectural silhouette.
 const arch=(a,z)=>[Math.cos(a)*atriumR,H+.22+Math.sin(a)*atriumRise,z]
 function indexedMesh(vertices,indices,material,name){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
  const m=new THREE.Mesh(g,material);m.name=name;t.add(m);return m
 }
 const steps=42,vault=[],tri=[]
 for(let i=0;i<=steps;i++){const a=i*Math.PI/steps;vault.push(...arch(a,-atriumDepth),...arch(a,atriumDepth))}
 for(let i=0;i<steps;i++){const a=2*i;tri.push(a,a+1,a+2,a+1,a+3,a+2)}
 indexedMesh(vault,tri,atriumGlass,'Semicircular blue glass departure atrium roof')
 function beam(g,m,p,q,thickness=.12,name='Atrium mullion'){
  const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),mid=a.clone().add(b).multiplyScalar(.5)
  const o=box(g,m,mid.x,mid.y,mid.z,thickness,a.distanceTo(b),thickness,name)
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize())
 }
 for(const side of [-1,1]){
  const z=side*atriumDepth,face=[0,H+.22,z],faces=[]
  for(let i=0;i<=steps;i++)face.push(...arch(i*Math.PI/steps,z))
  for(let i=0;i<steps;i++)faces.push(0,i+1,i+2)
  indexedMesh(face,faces,atriumGlass,'Curved glass atrium end window')
  for(let x=-6.4;x<=6.4;x+=1.6){
   const top=H+.22+atriumRise*Math.sqrt(1-x*x/(atriumR*atriumR))
   beam(t,steel,[x,H+.22,z+side*.025],[x,top,z+side*.025],.085)
  }
  box(t,steel,0,H+.22,z,atriumR*2,.14,.20,'Atrium glass transom')
  for(const x of [-atriumR,atriumR]){
   box(t,bronze,x,H/2,z,.27,H,.27,'Atrium entrance canopy column')
   obstacle(t.position.x+x,t.position.z+z,.32,.32)
  }
 }
 for(const z of [-atriumDepth,-9.3,-3.1,3.1,9.3,atriumDepth]){
  for(let i=0;i<steps;i++)beam(t,steel,arch(i*Math.PI/steps,z),arch((i+1)*Math.PI/steps,z),.115,'Curved arch rib')
 }
 for(let i=1;i<12;i++){const a=i*Math.PI/12;beam(t,steel,arch(a,-atriumDepth),arch(a,atriumDepth),.095,'Lengthwise glass frame')}
 for(const side of [-1,1])box(t,bronze,side*atriumR,H+.22,0,.18,.21,atriumDepth*2,'Bronze roof valley')
 for(const sx of [-1,1])for(const sz of [-1,1]){
  box(t,ink,sx*(hw-.15),H/2,sz*(hd-.15),.55,H,.55,'Solid architectural corner pier')
  obstacle(t.position.x+sx*(hw-.15),t.position.z+sz*(hd-.15),.58,.58)
 }
 // Solid doorway jambs frame the large open glass entrances.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  box(t,bronze,sx*hw,H/2,sz*3.05,.44,H,.44,'Executive arrival gate pier')
  obstacle(t.position.x+sx*hw,t.position.z+sz*3.05,.48,.48)
 }
 for(const z of [-hd,hd]){
  for(const x of [-hw+2.75,-hw+8.25,-hw+13.75,-hw+19.25,-hw+24.75,-hw+30.25,-hw+35.75,-hw+41.25]){
   if(Math.abs(x)<4.1)continue // large doorway in both long facades
   box(t,glass,x,2.76,z,5.15,4.25,.10,'Shining terminal glazing')
   box(t,bronze,x-2.66,2.77,z,.105,4.48,.14)
   obstacle(t.position.x+x,t.position.z+z,5.18,.19)
  }
  for(const s of [-1,1])box(t,slate,s*(hw/2+2.75),.19,z,hw-5.5,.38,.25)
  // Threshold itself is visually flush at the open doorway.
  box(t,porcelain,0,.043,z,7.5,.08,.45)
  for(const x of [-3.8,3.8])box(t,bronze,x,2.9,z,.15,4.6,.17)
 }
 for(const s of [-1,1]){
  for(const z of [-hd+2.8,-hd+8.4,hd-8.4,hd-2.8]){
   box(t,glass,s*hw,2.8,z,.10,4.1,5.3);box(t,bronze,s*hw,2.8,z-2.63,.20,4.4,.12)
   obstacle(t.position.x+s*hw,t.position.z+z,.19,5.4)
  }
  box(t,porcelain,s*hw,.04,0,.45,.08,7.2)
  box(t,bronze,s*hw,4.8,0,.22,.17,7.2)
  sign(t,s>0?'EXECUTIVE AIRPORT  /  ARRIVALS':'VIP DEPARTURES  /  APRON',12,1.15,s*(hw+.14),4.6,0,s*Math.PI/2)
 }
 for(const side of [-1,1])box(t,ink,0,4.75,side*(atriumDepth+.035),17.65,1.19,.22,'Structural executive terminal entrance fascia')
 sign(t,'PURI  •  SHREE JAGANNATH AIRPORT',17.5,1.14,0,4.75,atriumDepth+.18)
 sign(t,'PURI AIR  /  DEPARTURES & ARRIVALS',17.5,1.14,0,4.75,-atriumDepth-.18,Math.PI)
 // Single-level terminal furniture: open center aisle and warm waiting
 // lounge seating, charging desks, luggage counter, visible information.
 for(const x of [-15,-5,5,15]){
  box(t,bronze,x,5.02,0,.055,.33,.055)
  box(t,white,x,4.78,0,5.6,.07,.21)
  box(t,bronze,x,5.01,-9,.055,.38,.055)
  box(t,white,x,4.76,-9,5.6,.07,.21)
 }
 box(t,wood,-8,.60,5.0,7,1.20,1.35,'Check-in and flight concierge desk',true)
 box(t,porcelain,-8,1.24,5,7.12,.12,1.45,'Reception countertop',true);obstacle(t.position.x-8,t.position.z+5,7.15,1.50)
 sign(t,'CHECK-IN  •  SCENIC CHARTER',6.8,1.02,-8,2.85,6.2)
 for(const x of [-10,-8,-6]){
  box(t,dark,x,1.50,4.85,.43,.34,.20,'Concierge monitor',true)
  box(t,steel,x,1.22,4.85,.11,.23,.15)
 }
 function sofa(x,z){
  box(t,wood,x,.23,z,3.2,.34,1.1,'Executive lounge base',true)
  box(t,leather,x,.51,z,3.12,.26,1.04,'Upholstered waiting bench',true)
  box(t,leather,x,1.0,z-.44,3.15,.76,.19,'Lounge backrest',true)
  for(const side of [-1,1])box(t,cream,x+side*1.5,.79,z,.22,.36,.96,'Lounge armrest',true)
  obstacle(t.position.x+x,t.position.z+z,3.30,1.18)
 }
 for(const x of [-14,-9,8,13])for(const z of [-8,-4])sofa(x,z)
 for(const x of [-11.5,10.5]){
  box(t,bronze,x,.45,-6.0,.14,.90,.14);box(t,porcelain,x,.87,-6,2.2,.13,.96,'Premium lounge low table',true)
  obstacle(t.position.x+x,t.position.z-6,2.25,1.0)
 }
 for(const x of [-19,19])for(const z of [-10,10]){
  box(t,bronze,x,.40,z,.85,.80,.85,'Bronze planter',true)
  vegetation?.add(t,'small',x,.81,z,1.6,x+z,true);obstacle(t.position.x+x,t.position.z+z,.92,.92)
 }
 // A separate public arrivals/departure lounge expands the terminal north
 // through its existing open central doorway. Continuous polished floor,
 // high ceiling and glazed frontage; furnishings leave wide clear aisles.
 const concourse=new THREE.Group();concourse.name='Spacious public arrivals and departure lounge';concourse.position.set(-796,AIRPORT_Y,-567);root.add(concourse)
 box(concourse,porcelain,0,-.04,0,44,.08,26,'Solid polished concourse flooring');surface(-796,-567,44,26)
 for(const side of [-1,1]){
  box(concourse,roof,side*14.7,6.1,0,16.6,.60,28,'Broad modern concourse canopy wing')
  box(concourse,bronze,side*23.05,5.93,0,.13,.18,28,'Concourse bronze canopy edge')
  const skylight=box(concourse,atriumGlass,side*3.3,6.71,0,7.1,.10,28,'Raised concourse skylight');skylight.rotation.z=-side*.28
  for(let z=-13;z<=13;z+=4.3)beam(concourse,steel,[0,7.66,z],[side*6.64,5.78,z],.10,'Skylight structural mullion')
 }
 box(concourse,steel,0,7.68,0,.15,.15,28,'Concourse glass ridge')
 for(const z of [-13.9,13.9]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-6.6,5.78,z,6.6,5.78,z,0,7.68,z],3));g.computeVertexNormals();concourse.add(new THREE.Mesh(g,atriumGlass))}
 for(const x of [-19,19])for(const z of [-10,10]){box(concourse,bronze,x,.39,z,.8,.78,.8,'Decorative indoor planter',true);vegetation?.add(concourse,'small',x,.79,z,1.5,x+z,true);obstacle(-796+x,-567+z,.86,.86)}

 for(let x=-20;x<=20;x+=4){
  box(concourse,steel,x,2.9,-13,.26,5.8,.26,'Concourse glazing mullions')
  if(x<20){box(concourse,glass,x+2,3,-13,3.78,5.45,.09,'Concourse glazed frontage');obstacle(-794+x,-580,3.98,.2)}
 }
 for(const side of [-1,1])for(let z=-12;z<=12;z+=4){box(concourse,steel,side*22,3,z,.23,6,.23);if(z<12){box(concourse,glass,side*22,2.9,z+2,.09,5.55,3.78);obstacle(-796+side*22,-565+z,.2,3.98)}}
 for(let x=-20;x<=20;x+=4)box(concourse,steel,x,.014,0,.025,.012,25.8)
 for(let z=-12;z<=12;z+=4)box(concourse,steel,0,.014,z,43.8,.012,.025)
 for(const x of [-15,-5,5,15])for(const z of [-7,5])box(concourse,white,x,5.72,z,7.6,.07,.25,'Recessed architectural ceiling light')
 sign(concourse,'ARRIVALS   •   BAGGAGE   •   DEPARTURES',18,1.15,0,4.4,-12.8)
 for(const side of [-1,1])for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const x=side*(8+col*2.25),z=-5+row*4
  box(concourse,steel,x,.23,z,1.7,.35,.72,'Lounge seating frame')
  box(concourse,leather,x,.52,z,1.58,.23,.77,'Waiting seat cushion')
  box(concourse,leather,x,.99,z-.33,1.58,.72,.16,'Waiting seatback')
  obstacle(-796+x,-567+z,1.76,.95)
 }
 // Location-specific gate podium/check-in counters, and baggage return
 // counter. Staff are compact static characters recessed behind furniture.
 const staffPlacements=[]
 function staff(g,x,z){const px=g.position.x+x,pz=g.position.z+z;staffPlacements.push({x:px,y:AIRPORT_Y,z:pz,heading:z>8?Math.PI:0,role:'airport service'});obstacle(px,pz,.64,.64)}
 for(const x of [-10,-8,-6])staff(t,x,3.95)
 box(t,wood,-18,.53,-2.6,2.4,1.06,.72,'Gate A ticket scan podium',true);box(t,porcelain,-18,1.1,-2.6,2.5,.1,.82);obstacle(-814,-542.6,2.5,.85);staff(t,-18,-3.25)
 sign(t,'GATE A  •  SCENIC FLIGHT',6.5,.82,-17.5,3.6,-2.6)
 sign(t,'PRIVATE PILOT ACCESS  •  SOUTH EXIT',14,.82,0,3.45,12.8)
 box(t,wood,9,.60,5,6.8,1.2,1.35,'Pilot ID card counter',true);box(t,porcelain,9,1.24,5,6.95,.12,1.45);obstacle(-787,-535,7,1.5);staff(t,8,3.95);staff(t,10,3.95)
 sign(t,'PILOT ID CARD  •  DRIVER ACCESS',8,.91,9,2.85,6.2)
 sign(t,'PASSENGER GATE A  •  WEST EXIT',13,.82,0,3.45,-11.5)
 box(t,wood,15,.55,9.2,7.5,1.1,1.15,'Baggage services desk',true);box(t,porcelain,15,1.15,9.2,7.7,.11,1.3);obstacle(-781,-530.8,7.7,1.35)
 sign(t,'ARRIVALS  •  BAGGAGE CLAIM',8,.82,15,3.4,10)
 staff(t,14,10.2);staff(t,16,10.2)
 // Baggage carousel is fully enclosed, with a low beveled return belt and
 // static luggage; claim interaction remains at the staffed arrivals desk.
 box(concourse,steel,0,.25,-8,8,.5,3.6,'Baggage carousel solid base',true)
 box(concourse,dark,0,.53,-8,7.8,.19,3.4,'Rubber baggage carousel belt',true)
 box(concourse,steel,0,.66,-8,5,.15,1.5,'Carousel central island',true)
 obstacle(-796,-575,8.2,3.8)
 for(const [x,z] of [[-2.7,-7],[2.2,-9],[.9,-6.9]])box(concourse,leather,x,.95,z,.68,.58,.45,'Travel baggage',true)
 // Mark passenger apron path clear of the parked private aircraft.
 slab('Marked public aircraft boarding apron path',porcelain,-867,-583,3.2,19,AIRPORT_Y+.017)

 // Large airside hangar keeps the long private-jet bay visible and the
 // taxi path clear. Hangar front is modeled open across an actual gap.
 const h=new THREE.Group();h.name='Executive jet hangar';h.position.set(AIRPORT_HANGAR.x,AIRPORT_Y,AIRPORT_HANGAR.z);root.add(h)
 const {w:ww,d:dd}=AIRPORT_HANGAR,hh=8.5,hw2=ww/2,hd2=dd/2
 box(h,asphalt,0,-.05,0,ww,.10,dd,'Hangar paved interior');surface(h.position.x,h.position.z,ww,dd)
 box(h,roof,0,hh+.33,0,ww+1.8,.66,dd+1.7,'Wide airport hangar roof')
 box(h,bronze,0,hh-.035,0,ww+2,.18,dd+1.9,'Bronze fascia')
 for(const z of [-hd2,hd2]){box(h,slate,0,hh/2,z,ww,hh,.25);obstacle(h.position.x,h.position.z+z,ww,.3)}
 box(h,slate,hw2,hh/2,0,.28,hh,dd);obstacle(h.position.x+hw2,h.position.z,.33,dd)
 for(const s of [-1,1]){
  box(h,slate,-hw2,hh/2,s*(hd2-2),.35,hh,4);obstacle(h.position.x-hw2,h.position.z+s*(hd2-2),.4,4)
  box(h,bronze,-hw2,hh/2,s*(hd2-4.1),.22,hh,.18)
 }
 box(h,slate,-hw2,hh-.43,0,.4,.85,dd-7.6)
 sign(h,'CASTACK AIR  /  EXECUTIVE HANGAR',16,1.2,-hw2-.22,hh-.45,0,-Math.PI/2)
 for(let z=-12;z<=12;z+=8){box(h,white,0,hh-.33,z,15,.065,.18)}
 // White slender operations tower with tapered shaft, two blue-glazed
 // observation levels, an articulated roof and slender antenna. The venue
 // stays entirely clear of runway/taxi circulation.
 const ctl=new THREE.Group();ctl.name='Executive airport observation and operations tower';ctl.position.set(-788,AIRPORT_Y,-655);ctl.scale.y=1.35;root.add(ctl)
 function cone(g,m,x,y,z,rt,rb,height,n=12,name=''){
  const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,height,n,1,false),m);o.position.set(x,y,z);o.name=name;g.add(o);return o
 }
 // A beveled foundation and vertical tower core visually support the cab.
 cone(ctl,slate,0,.36,0,3.35,3.6,.72,8,'Tower plinth')
 cone(ctl,towerWhite,0,7.15,0,1.9,2.78,13.3,12,'Slender white tapered control shaft')
 box(ctl,towerWhite,0,1.2,2.54,2.7,2.40,1.05,'Ground operations doorway surround',true)
 box(ctl,vehicleGlass,0,1.16,3.10,1.85,1.95,.055,'Tower access door')
 for(let i=0;i<5;i++)box(ctl,towerGlass,0,3.8+1.85*i,2.75-i*.13,.62,.36,.055,'Slim tower core vertical service window')
 cone(ctl,towerWhite,0,14.0,0,3.7,1.95,1.45,12,'Tapered observation level support')
 function glazedCab(y,height,rb,rt){
  cone(ctl,towerWhite,0,y-height/2-.18,0,rb+.22,rb+.20,.36,12,'White cab ring sill')
  cone(ctl,towerGlass,0,y,0,rt,rb,height,12,'Reflective panoramic blue control cab glazing')
  cone(ctl,slate,0,y+height/2+.12,0,rt+.20,rt+.21,.24,12,'Dark observation cab header')
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6
   beam(ctl,towerWhite,[Math.sin(a)*rb,y-height/2,Math.cos(a)*rb],[Math.sin(a)*rt,y+height/2,Math.cos(a)*rt],.105,'Blue cab structural mullion')
  }
 }
 glazedCab(15.45,1.75,3.30,3.55)
 cone(ctl,towerWhite,0,16.86,0,3.95,3.55,.84,12,'White tier separation and deck')
 glazedCab(19.0,3.35,3.72,4.63)
 cone(ctl,towerWhite,0,21.05,0,4.95,4.85,.62,12,'Overhanging observation tower crown')
 cone(ctl,slate,0,21.55,0,4.2,4.75,.43,12,'Control tower roof')
 cone(ctl,steel,0,22.62,0,.6,1.15,1.62,8,'Antenna equipment podium')
 cone(ctl,steel,0,24.16,0,.065,.085,3.15,10,'Thin roof antenna')
 for(const y of [23.1,24.01])box(ctl,steel,0,y,0,1.25,.055,.055,'Antenna crossarm')
 cone(ctl,red,0,25.78,0,.22,.22,.29,12,'Red rooftop beacon')
 for(const side of [-1,1]){box(ctl,steel,side*3.8,21.8,0,.48,.25,.48,'Navigation light fixture');box(ctl,side<0?red:green,side*3.8,21.98,0,.32,.14,.32,'High visibility direction light')}
 obstacle(ctl.position.x,ctl.position.z,7.3,7.3)

 // Parked, static ramp-support vehicles are outside taxi/runway polygons
 // and pedestrian doors. They provide realistic terminal context without
 // introducing new drivable machinery or altering flight mechanics.
 slab('Airport service staging hardstand',apron,-794,-635,43,20,AIRPORT_Y+.016)
 for(const x of [-814,-803,-790,-777])mark(yellow,x,-635,.15,14,AIRPORT_Y+.042)
 function parked(name,x,z,w,d){
  const g=new THREE.Group();g.name=name;g.position.set(x,AIRPORT_Y+.025,z);root.add(g)
  obstacle(x,z,w+.24,d+.24);return g
 }
 function serviceWheels(g,track,zs,r){
  for(const z of zs)for(const side of [-1,1]){
   const wheel=cone(g,rubber,side*track,r,z,r,r,.23,20,'Ground service vehicle tyre')
   wheel.rotation.z=Math.PI/2
   const hub=cone(g,steel,side*(track+.13),r,z,r*.58,r*.58,.035,16,'Vehicle machined wheel hub');hub.rotation.z=Math.PI/2
  }
 }
 function lightPair(g,x,y,z){
  for(const side of [-1,1]){
   box(g,white,side*x,y,z,.28,.12,.075,'Headlamp',true)
   box(g,red,side*x,y,-z,.24,.12,.075,'Rear vehicle lamp',true)
  }
 }
 const bus=parked('Airport passenger shuttle bus',-807.5,-635.0,2.68,9.7)
 box(bus,dark,0,.57,0,2.35,.46,9.05,'Shuttle chassis',true)
 box(bus,vehicleWhite,0,1.74,0,2.62,2.40,9.45,'White shuttle coachwork',true)
 box(bus,vehicleGlass,0,2.18,0,2.65,1.37,9.12,'Long dark-blue passenger window band',true)
 box(bus,vehicleWhite,0,2.85,0,2.65,.34,9.45,'Shuttle white curved roof',true)
 for(const side of [-1,1]){
  box(bus,ink,side*1.315,1.18,0,.04,.26,9.28,'Dark green airport shuttle beltline')
  for(const zz of [-3.5,-1.75,0,1.75,3.5])box(bus,vehicleWhite,side*1.333,2.18,zz,.055,1.37,.062,'Passenger side window pillar')
 }
 box(bus,vehicleWhite,0,1.18,4.754,2.50,.67,.15,'Bus front lower fascia',true)
 box(bus,dark,0,.65,4.76,2.45,.25,.22,'Passenger bus bumper',true)
 box(bus,vehicleGlass,0,2.21,4.73,2.37,1.22,.075,'Large bus bonded windscreens',true)
 for(const side of [-1,1])box(bus,dark,side*1.42,2.06,3.76,.22,.22,.35,'Bus mirror housing',true)
 lightPair(bus,.86,.97,4.78);serviceWheels(bus,1.19,[-3.05,2.95],.46)
 sign(bus,'AIRPORT SHUTTLE',3.7,.40,1.345,1.19,0,Math.PI/2,'#12392f','#e8e7dd')
 const tug=parked('Airport baggage and service tug',-792,-632.7,2.25,4.15)
 box(tug,dark,0,.45,0,1.95,.45,3.95,'Airport tug chassis',true)
 box(tug,vehicleWhite,0,.91,.54,2.03,.70,2.75,'Compact tow tug hood',true)
 box(tug,vehicleGlass,0,1.67,-.81,1.70,1.10,1.28,'Tow tug enclosed blue cabin',true)
 box(tug,vehicleWhite,0,2.27,-.80,1.88,.22,1.43,'Tug canopy',true)
 box(tug,ink,0,1.08,1.97,1.90,.25,.10,'Tug front bumper stripe')
 box(tug,yellow,0,2.47,-.81,.23,.18,.23,'Service tug warning beacon',true)
 lightPair(tug,.71,.80,2.08);serviceWheels(tug,.94,[-1.30,1.35],.37)
 const stair=parked('Parked aircraft boarding stair vehicle',-779.2,-636.4,2.65,7.12)
 box(stair,dark,0,.48,0,2.30,.43,6.95,'Boarding stair carrier chassis',true)
 box(stair,vehicleWhite,0,1.13,1.98,2.45,1.55,2.55,'Stair truck driving cab',true)
 box(stair,vehicleGlass,0,1.73,3.24,2.12,.86,.065,'Stair carrier windshield',true)
 for(const side of [-1,1])box(stair,vehicleGlass,side*1.23,1.71,1.95,.065,.89,1.45,'Stair carrier side glass',true)
 box(stair,ink,0,.73,3.31,2.41,.22,.25,'Stair truck bumper',true)
 lightPair(stair,.8,.94,3.44);serviceWheels(stair,1.15,[-2.18,2.37],.45)
 // Elevated stairs with contrasting tread edges and two safety rails.
 const stairN=9
 for(let k=0;k<stairN;k++){
  const z=-3.1+k*.46,y=.70+k*.258
  box(stair,steel,0,y,z,2.30,.19,.50,'Individual metal boarding step')
  box(stair,ink,0,y+.10,z-.18,2.29,.025,.08,'Contrast nonslip tread edge')
  for(const side of [-1,1])box(stair,vehicleWhite,side*1.15,y+.54,z,.065,1.05,.065,'Stair rail post')
 }
 for(const side of [-1,1])beam(stair,bronze,[side*1.15,1.71,-3.18],[side*1.15,3.82,.68],.075,'Continuous inclined safety handrail')
 box(stair,steel,0,2.92,1.02,2.38,.18,1.35,'Boarding stairs upper platform')
 for(const side of [-1,1]){
  box(stair,vehicleWhite,side*1.15,3.47,1.02,.065,1.10,1.35,'Upper platform edge barrier')
 }
 box(stair,yellow,0,1.87,1.83,.22,.17,.22,'Stair truck warning beacon',true)
 // Low taxiway guidance, flags and lighting establish orientation from
 // the station exit without forcing an invisible teleported interaction.
 for(const x of [-810,-778,-763]){
  box(root,steel,x,AIRPORT_Y+2.85,-516,.10,5.7,.10);box(root,bronze,x,AIRPORT_Y+5.7,-516,.72,.16,.25);box(root,white,x,AIRPORT_Y+5.60,-516,.66,.055,.2)
 }
 sign(root,'←  PRIVATE JET   |   METRO  →',6.2,.74,-763,AIRPORT_Y+2.65,-515)
 sign(root,'←  VIP PASSENGER BOARDING',6.7,.78,-833,AIRPORT_Y+2.6,-518)
 // Batch repeated static fixtures and pavement marks before creating the
 // movable jet. Keep the transparent glazed walls and key structures as
 // ordinary meshes so transparency and debugging remain straightforward.
 root.updateMatrixWorld(true)
 const inverse=root.matrixWorld.clone().invert(),batches=new Map()
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||(o.geometry!==cube&&o.geometry!==round)||o.material.transparent)return
  if(o.name&&/runway|terminal canopy|graded|hangar roof|airport observation|airfield grass|apron|promenade|forecourt/i.test(o.name))return
  const key=o.geometry.id+'-'+o.material.id;const list=batches.get(key)||[];list.push(o);batches.set(key,list)
 })
 for(const list of batches.values())if(list.length>7){
  const inst=new THREE.InstancedMesh(list[0].geometry,list[0].material,list.length)
  inst.name='Airport static fixture batch · '+list.length
  for(const [i,o] of list.entries()){inst.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld));o.removeFromParent()}
  inst.computeBoundingSphere();inst.instanceMatrix.needsUpdate=true;root.add(inst)
 }
 const pilotGate=new THREE.Group();pilotGate.name='Dedicated simulated private pilot access lane';root.add(pilotGate)
 slab('Separate pilot access lane',porcelain,-824,-514,9,3.6,AIRPORT_Y+.018)
 for(const side of [-1,1]){box(pilotGate,steel,-824,AIRPORT_Y+.52,-514+side*1.8,8.5,1.04,.10,'Pilot lane safety railing');obstacle(-824,-514+side*1.8,8.5,.10)}
 box(pilotGate,ink,-824.35,AIRPORT_Y+.65,-515.42,.48,1.3,.52,'Pilot access card reader')
 sign(pilotGate,'PRIVATE PILOT  •  ID ACCESS',5.5,.70,-824,AIRPORT_Y+2.6,-515.65)
 const gateBar=box(pilotGate,steel,-824.4,AIRPORT_Y+1,-514,.12,.12,3.0,'Physical pilot gate arm')
 const pilotAccess={card:false,verified:false}
 const employees=makeCounterStaff(root,staffPlacements,{uniform:'airport',name:'Airport check-in, boarding and arrivals staff'})
 const jet=makePrivateJet(root),pilotBoarding=attachPrivateJetBoarding(jet),charter=makeCharterPlane(root),charterState=createCharterState(),shuttle=makeAirportShuttle(root),shuttleState=createShuttleState()
 const laneMarks=[]
 for(let i=1;i<SHUTTLE_ROUTE.length;i++){const a=SHUTTLE_ROUTE[i-1],b=SHUTTLE_ROUTE[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let n=2;n<d;n+=3){const f=n/d,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;if(Math.abs(x-RUNWAY.x)>RUNWAY.halfWidth+1)laneMarks.push([x,z,Math.atan2(b[0]-a[0],b[1]-a[1])])}}
 const laneBatch=new THREE.InstancedMesh(cube,yellow,laneMarks.length);laneBatch.name='Batched airport shuttle service lane marks';for(let i=0;i<laneMarks.length;i++){const [x,z,h]=laneMarks[i],d=new THREE.Object3D();d.position.set(x,AIRPORT_Y+.04,z);d.rotation.y=h;d.scale.set(.22,.012,.65);d.updateMatrix();laneBatch.setMatrixAt(i,d.matrix)}root.add(laneBatch)
 const campus=makeAirportCampus(root,{heightAt:options?.terrainHeight});obstacles.push(...campus.obstacles);surfaces.push(...campus.surfaces)
 const detail=new THREE.Group();detail.name='Near airport terminal and staffed arrival details';root.add(detail)
 const keep=new Set([runwayGroup,campus.root,jet.rig,charter.root,shuttle.root,detail]);for(const o of [...root.children])if(!keep.has(o))detail.add(o)
 function updateCampusVisibility(camera,range=1100){campus.update(camera,Math.max(900,range+320));detail.visible=Math.hypot(camera.x-AIRPORT_TERMINAL.x,camera.z-AIRPORT_TERMINAL.z)<Math.max(820,range+120)}
 let lastCharter='',lastShuttle=''
 function update(time,dt=0,pilotOccupied=false){gateBar.visible=!pilotAccess.verified;jet.update(time);pilotBoarding.update(pilotOccupied);stepCharter(charterState,dt);stepShuttle(shuttleState,dt);const c=[charterState.phase,charterState.elapsed].join(':'),s=[shuttleState.phase,shuttleState.elapsed].join(':');if(c!==lastCharter){charter.update(charterState);lastCharter=c}if(s!==lastShuttle){shuttle.update(shuttleState);lastShuttle=s}}
 update(0)
 return {root,group:root,pilotAccess,pilotBoarding,pilotGateBlocks:(x,z,r)=>!pilotAccess.verified&&Math.abs(x+824.4)<.06+r&&Math.abs(z+514)<1.5+r,release:()=>{employees.release();campus.release()},campus,detail,updateCampusVisibility,jet,charter,charterState,shuttle,shuttleState,surfaceY:(x,z)=>(pilotAccess.verified?pilotStairSurface(jet.flight,x,z):null)??charterSurface(charterState,x,z)??AIRPORT_Y,charterBlocks:(x,z,r)=>charterBlocks(charterState,x,z,r),obstacles,surfaces,stationSpawn:AIRPORT_STATION.spawn,update,canWalk:(x,z,r=.25)=>canWalkAirport(x,z,obstacles,r)}
}
