import {makeAirportRedBeacon,PURI_TOWER_LOCAL} from './regional/gameAirportTower.js'
import {makeVirtualRunwayExpansion} from './virtualRunwayGeometry.js'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {AIRPORT_CAMPUS,AIRPORT_APPROACH,airportApproachSurfaceY,AIRPORT_Y,AIRPORT_TERMINAL,AIRPORT_HANGAR,AIRPORT_STATION,RUNWAY,PURI_RUNWAYS,PURI_RUNWAY_TURNS,airportReserved,airportGroundY,canWalkAirport,taxiSurface} from './airportLayout.js'
import {makeCharterPlane,createCharterState,stepCharter,charterSurface,charterBlocks,makeAirportShuttle,createShuttleState,stepShuttle,SHUTTLE_ROUTE,PILOT_GATE} from './puriPassengerFlight.js'
import {pilotStairSurface} from './privateJetBoarding.js'
import {makeCounterStaff} from './counterStaff.js'
import {makeAirportSurfaceMaterials,airportPavedUV} from './airportSurfaceMaterials.js'
import {makeRunwayPaint} from './runwayPaint.js'
import {makeAirportCampus} from './airportCampusGeometry.js'
import {makeAirportPerimeter,PURI_PERIMETER} from './airportPerimeter.js'
import {worldGroundHeight} from './coastalLandscape.js'
import {makeAirportTerminalArchitecture,terminalCeilingHeight} from './airportTerminalArchitecture.js'
import {AIRPORT_HOME} from './jetFlight.js'
import {makeSelectableAirportJet,streamedAirportJet} from './selectableAirportJet.js'
import {makePilotAccessGeometry} from './pilotAccessGeometry.js'
export {AIRPORT_Y,AIRPORT_TERMINAL,AIRPORT_STATION,RUNWAY,airportReserved,airportGroundY,canWalkAirport,taxiSurface}

export function makeAirport(parent,options={}){
 const vegetation=options?.vegetation??(typeof options?.add==='function'?options:null)
 const root=new THREE.Group();root.name='Castack Executive Airport';parent.add(root)
 const obstacles=[],surfaces=[]
 const mat=(color,props={})=>new THREE.MeshStandardMaterial({color,roughness:.78,...props})
 const paving=makeAirportSurfaceMaterials(),pavedGeos=[]
 const asphalt=paving.asphalt,apron=paving.concrete,slate=mat(0x344844),porcelain=mat(0xe8e5d7,{roughness:.57}),bronze=mat(0xb48e60,{roughness:.29,metalness:.72}),ink=mat(0x12392f,{roughness:.52}),steel=mat(0xb5c4c3,{roughness:.33,metalness:.72})
 const roof=mat(0x283633,{metalness:.29,roughness:.46}),white=new THREE.MeshBasicMaterial({color:0xf8f1d9}),yellow=new THREE.MeshBasicMaterial({color:0xe5b959}),blue=new THREE.MeshBasicMaterial({color:0x5b9dff}),green=new THREE.MeshBasicMaterial({color:0x5fe5a0}),red=new THREE.MeshBasicMaterial({color:0xf04236})
  // Mobile depth resolution is low when viewing the long runway from the
 // metro/air. Order paved overlays explicitly to avoid shimmering surfaces.
 const offset=(m,f,u=f)=>{m.polygonOffset=true;m.polygonOffsetFactor=f;m.polygonOffsetUnits=u}
 offset(slate,-1);offset(paving.shoulder,-1);offset(apron,-2);offset(asphalt,-3);offset(paving.walkway,-3);offset(paving.floor,-3);offset(porcelain,-3);offset(white,-6);offset(yellow,-6)
 const towerGlass=mat(0x427f95,{metalness:.28,roughness:.21}),towerWhite=mat(0xe1e7e5,{roughness:.62})
 const vehicleGlass=mat(0x456575,{roughness:.27,metalness:.25}),vehicleWhite=mat(0xdfe6e2,{roughness:.48,metalness:.17}),rubber=mat(0x171d1d,{roughness:.95})
 const wood=mat(0x997451,{roughness:.7}),cream=mat(0xe3d9bf,{roughness:.79}),leather=mat(0x36574d,{roughness:.78}),dark=mat(0x252d29)
 const cube=new THREE.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,3,.1)
 const box=(g,m,x,y,z,w,h,d,name='',rounded=false)=>{const o=new THREE.Mesh(rounded?round:cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.name=name;g.add(o);if(m.userData.airportTileMeters){o.geometry=airportPavedUV(cube.clone(),m,{x:x+g.position.x,y:y+g.position.y,z:z+g.position.z,w,h,d});pavedGeos.push(o.geometry)}return o}
 const surface=(x,z,w,d,y=AIRPORT_Y)=>surfaces.push({x,z,w,d,y})
 const obstacle=(x,z,w,d)=>obstacles.push([x-w/2,x+w/2,z-d/2,z+d/2])
 const slab=(name,m,x,z,w,d,y=AIRPORT_Y)=>{
  const o=box(root,m===porcelain?paving.walkway:m,x,y-.045,z,w,.09,d,name);surface(x,z,w,d,y);return o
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
 runwayGroup.add(slab('Long uninterrupted airstrip shoulders',paving.shoulder,RUNWAY.x,(RUNWAY.minZ+RUNWAY.maxZ)/2,RUNWAY.width+6,RUNWAY.length+12,AIRPORT_Y+.003))
 runwayGroup.add(slab('Executive runway • 2030m virtual strip',asphalt,RUNWAY.x,(RUNWAY.minZ+RUNWAY.maxZ)/2,RUNWAY.width,RUNWAY.length,AIRPORT_Y+.008))
 const runwayPaint=[]
 for(const side of [-1,1])runwayPaint.push([RUNWAY.x+side*(RUNWAY.halfWidth-.58),(RUNWAY.minZ+RUNWAY.maxZ)/2,.23,RUNWAY.length-4])
 for(let z=RUNWAY.minZ+37;z<RUNWAY.maxZ-22;z+=30)runwayPaint.push([RUNWAY.x,z,.28,15])
 for(const end of [RUNWAY.minZ+9,RUNWAY.maxZ-9])for(let j=0;j<12;j++)runwayPaint.push([RUNWAY.x+(j-5.5)*2.65,end,1.18,7.4])
 const runwayPaintSurface=makeRunwayPaint(runwayPaint,AIRPORT_Y+.030)
 runwayGroup.add(runwayPaintSurface.mesh)
 const expansion=makeVirtualRunwayExpansion(runwayGroup,{runways:PURI_RUNWAYS,turns:PURI_RUNWAY_TURNS,ground:AIRPORT_Y,asphalt,taxi:apron,shoulder:paving.shoulder,white,yellow,light:blue})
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
 // Solid graded pedestrian ramp bridges the actual public roadway to the
 // plateau. The airport surface query uses the very same end-road grade.
 const ramp= AIRPORT_APPROACH,heightAt=options?.terrainHeight??worldGroundHeight,rampVerts=[],rampIndex=[],rampN=40,rampCols=8
 const rampY=(x,z)=>airportApproachSurfaceY(x,z,heightAt)
 for(let i=0;i<=rampN;i++)for(let j=0;j<=rampCols;j++){const x=ramp.minX+(ramp.maxX-ramp.minX)*i/rampN,z=ramp.z+ramp.halfWidth*(2*j/rampCols-1);rampVerts.push(x,rampY(x,z),z)}
 for(let i=0;i<rampN;i++)for(let j=0;j<rampCols;j++){const a=i*(rampCols+1)+j,b=a+rampCols+1;rampIndex.push(a,a+1,b,b,a+1,b+1)}
 // Continuous stone side faces meet the underlying terrain to eliminate
 // the floating-slab appearance even at the raised airport boundary.
 for(const side of [-1,1]){const z=ramp.z+side*ramp.halfWidth,offset=rampVerts.length/3;for(let i=0;i<=rampN;i++){const x=ramp.minX+(ramp.maxX-ramp.minX)*i/rampN;rampVerts.push(x,rampY(x,z),z,x,heightAt(x,z)-.12,z)}for(let i=0;i<rampN;i++){const a=offset+i*2;rampIndex.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const rampGeo=new THREE.BufferGeometry();rampGeo.setAttribute('position',new THREE.Float32BufferAttribute(rampVerts,3));rampGeo.setIndex(rampIndex);rampGeo.computeVertexNormals();const rampMat=paving.walkway.clone();airportPavedUV(rampGeo,rampMat);rampMat.side=THREE.DoubleSide;rampMat.polygonOffset=true;rampMat.polygonOffsetFactor=-4;rampMat.polygonOffsetUnits=-4;const rampMesh=new THREE.Mesh(rampGeo,rampMat);rampMesh.name='Solid graded airport public road pedestrian ramp';root.add(rampMesh)
 const rampRail=new THREE.Group();rampRail.name='Physical side guardrails on airport access incline';root.add(rampRail)
 for(const side of [-1,1]){const z=ramp.z+side*ramp.halfWidth;for(let i=0;i<=8;i++){const x=ramp.minX+(ramp.railEnd-ramp.minX)*i/8,y=rampY(x,z);box(rampRail,steel,x,y+.47,z,.13,.94,.13,'Anchored airport ramp rail post');if(i<8){const x2=ramp.minX+(ramp.railEnd-ramp.minX)*(i+1)/8,y2=rampY(x2,z),v=new THREE.Vector3(x2-x,y2-y,0),o=box(rampRail,steel,(x+x2)/2,(y+y2)/2+.88,z,.105,v.length()+.025,.105,'Continuous ramp side rail');o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize())}}}
 // Walkway connects the real metro elevator street exit directly to an
 // open premium terminal and onward to the boarding apron.
 slab('Metro arrival and executive forecourt',porcelain,-764.5,-532,28,40,AIRPORT_Y+.016)
 slab('Continuous accessible airport pedestrian promenade',porcelain,-799,-520,95,4.8,AIRPORT_Y+.017)
 slab('Terminal landside walkway',porcelain,-774.5,-532,9,25,AIRPORT_Y+.017)
 slab('Airside passenger walkway',porcelain,-826,-540,16,4.6,AIRPORT_Y+.018)
 for(let k=0;k<11;k++)mark(white,-835.5+k*.75,-520,.43,4.6,AIRPORT_Y+.035)
 // The original operational south hall and concourse floors stay exactly
 // where every existing ticket/boarding action expects them. Their small
 // separate roof/wall shells are replaced by a single actual high vaulted
 // wave canopy and glazed facade enclosing all three contiguous halls.
 const t=new THREE.Group();t.name='VIP departure terminal';t.position.set(AIRPORT_TERMINAL.x,AIRPORT_Y,AIRPORT_TERMINAL.z);root.add(t)
 const tw=AIRPORT_TERMINAL.w,td=AIRPORT_TERMINAL.d,hw=tw/2,hd=td/2
 box(t,paving.floor,0,-.04,0,tw,.08,td,'Premium terminal porcelain floor');surface(t.position.x,t.position.z,tw,td)
 for(let x=-hw+1;x<hw;x+=3)box(t,steel,x,.013,0,.018,.011,td-.25)
 for(let z=-hd+1;z<hd;z+=3)box(t,steel,0,.013,z,tw-.25,.011,.018)
 function beam(g,m,p,q,thickness=.12,name='Structural beam'){
  const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),mid=a.clone().add(b).multiplyScalar(.5)
  const o=box(g,m,mid.x,mid.y,mid.z,thickness,a.distanceTo(b),thickness,name)
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize())
 }
 const architecture=makeAirportTerminalArchitecture(root,{obstacle,surface,sign,vegetation})
 function supportedSign(g,text,w,h,x,y,z){
  sign(g,text,w,h,x,y,z)
  box(g,ink,x,y,z-.075,w+.12,h+.08,.09,'Mounted wayfinding sign backing')
  for(const side of [-1,1]){const px=x+side*w*.36,top=terminalCeilingHeight(g.position.x+px,g.position.z+z),bottom=y+h/2;beam(g,steel,[px,bottom,z-.025],[px,top,z-.025],.045,'Physical suspended wayfinding support')}
 }
 // Existing single-level functional terminal furniture is retained.
 box(t,wood,-8,.60,5.0,7,1.20,1.35,'Check-in and flight concierge desk',true)
 box(t,porcelain,-8,1.24,5,7.12,.12,1.45,'Reception countertop',true);obstacle(t.position.x-8,t.position.z+5,7.15,1.50)
 supportedSign(t,'CHECK-IN  •  SCENIC CHARTER',6.8,1.02,-8,2.85,6.2)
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
 // Adjoining original public arrivals/departure lounge: no facade or
 // low ceiling at its internal boundaries. The new structural hall spans
 // through it to the fully walkable 44m northern visitor gallery.
 const concourse=new THREE.Group();concourse.name='Spacious public arrivals and departure lounge';concourse.position.set(-796,AIRPORT_Y,-567);root.add(concourse)
 box(concourse,paving.floor,0,-.04,0,44,.08,26,'Solid polished concourse flooring');surface(-796,-567,44,26)
 for(const x of [-19,19])for(const z of [-10,10]){box(concourse,bronze,x,.39,z,.8,.78,.8,'Decorative indoor planter',true);vegetation?.add(concourse,'small',x,.79,z,1.5,x+z,true);obstacle(-796+x,-567+z,.86,.86)}
 for(let x=-20;x<=20;x+=4)box(concourse,steel,x,.014,0,.025,.012,25.8)
 for(let z=-12;z<=12;z+=4)box(concourse,steel,0,.014,z,43.8,.012,.025)
 supportedSign(concourse,'ARRIVALS  ·  BAGGAGE  ·  DEPARTURES',18,1.15,0,5.45,-12.8)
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
 supportedSign(t,'GATE A  •  SCENIC FLIGHT',6.5,.82,-17.5,3.6,-2.6)
 supportedSign(t,'PRIVATE PILOT ACCESS  •  SOUTH EXIT',14,.82,0,3.45,12.8)
 box(t,wood,9,.60,5,6.8,1.2,1.35,'Pilot ID card counter',true);box(t,porcelain,9,1.24,5,6.95,.12,1.45);obstacle(-787,-535,7,1.5);staff(t,8,3.95);staff(t,10,3.95)
 supportedSign(t,'PILOT SERVICES  •  ID CARD',8,.91,9,2.85,6.2)
 const pilotNavy=mat(0x214764,{roughness:.49,metalness:.25})
 box(t,pilotNavy,9,.69,5.72,6.56,1.04,.055,'Dedicated pilot services desk face')
 box(t,bronze,9,.25,5.77,6.56,.065,.035,'Pilot desk metal trim')
 sign(t,'PILOT ID  |  CREW SERVICES',5.8,.31,9,.84,5.80,0,'#214764','#ffffff')
 for(const px of [7.9,10.1]){box(t,dark,px,1.52,5.04,.45,.34,.10,'Pilot card processing display',true);box(t,steel,px,1.31,5.05,.13,.12,.19,'Pilot card display stand')}
 box(t,steel,9,1.34,5.46,.42,.12,.26,'Pilot credential issuance tray')
 supportedSign(t,'PASSENGER GATE A  •  WEST EXIT',13,.82,0,3.45,-11.5)
 box(t,wood,15,.55,9.2,7.5,1.1,1.15,'Baggage services desk',true);box(t,porcelain,15,1.15,9.2,7.7,.11,1.3);obstacle(-781,-530.8,7.7,1.35)
 supportedSign(t,'ARRIVALS  •  BAGGAGE CLAIM',8,.82,15,3.4,10)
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
 const towerBeacon=makeAirportRedBeacon(root,PURI_TOWER_LOCAL)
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
 const parkedCoach=makeAirportShuttle(root)
 parkedCoach.root.name='Airport passenger shuttle bus'
 parkedCoach.update({x:-807.5,z:-635,heading:0,phase:'parked'})
 obstacle(-807.5,-635,2.75,6.7)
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
 const pilotWalkway=makePilotAccessGeometry(root,{obstacle,slab,sign})
 const pilotGate=new THREE.Group();pilotGate.name='Dedicated simulated private pilot access lane';root.add(pilotGate)
 box(pilotGate,ink,-824.35,AIRPORT_Y+.65,-515.42,.48,1.3,.52,'Pilot access card reader')
 sign(pilotGate,'PRIVATE PILOT  •  ID ACCESS',5.5,.70,-824,AIRPORT_Y+2.6,-515.65)
 const gateBar=box(pilotGate,steel,-824.4,AIRPORT_Y+1,-514,.12,.12,3.0,'Physical pilot gate arm')
 const readerRed=box(pilotGate,red,-824.09,AIRPORT_Y+1.29,-515.42,.035,.15,.15,'Pilot scanner locked indicator')
 const readerGreen=box(pilotGate,green,-824.09,AIRPORT_Y+1.29,-515.42,.035,.15,.15,'Pilot scanner approved indicator')
 const pilotAccess={card:false,verified:false}
 const employees=makeCounterStaff(root,staffPlacements,{uniform:'airport',name:'Airport check-in, boarding and arrivals staff'})
 const jet=options.stream?streamedAirportJet(root,options.aircraftStyle,options.stream,
  new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(AIRPORT_HOME.x,AIRPORT_Y,AIRPORT_HOME.z),new THREE.Vector3(48,30,48))
 ):makeSelectableAirportJet(root,options.aircraftStyle)
 const charter=makeCharterPlane(root),charterState=createCharterState(),shuttle=makeAirportShuttle(root),shuttleState=createShuttleState()
 const laneMarks=[]
 for(let i=1;i<SHUTTLE_ROUTE.length;i++){const a=SHUTTLE_ROUTE[i-1],b=SHUTTLE_ROUTE[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let n=2;n<d;n+=3){const f=n/d,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;if(Math.abs(x-RUNWAY.x)>RUNWAY.halfWidth+1)laneMarks.push([x,z,Math.atan2(b[0]-a[0],b[1]-a[1])])}}
 const laneBatch=new THREE.InstancedMesh(cube,yellow,laneMarks.length);laneBatch.name='Batched airport shuttle service lane marks';for(let i=0;i<laneMarks.length;i++){const [x,z,h]=laneMarks[i],d=new THREE.Object3D();d.position.set(x,AIRPORT_Y+.04,z);d.rotation.y=h;d.scale.set(.22,.012,.65);d.updateMatrix();laneBatch.setMatrixAt(i,d.matrix)}root.add(laneBatch)
 const campus=makeAirportCampus(root,{heightAt:options?.terrainHeight,paving});obstacles.push(...campus.obstacles);surfaces.push(...campus.surfaces)
 const perimeter=makeAirportPerimeter(root,PURI_PERIMETER,{name:'Puri airport'});obstacles.push(...perimeter.bounds)
 const detail=new THREE.Group();detail.name='Near airport terminal and staffed arrival details';root.add(detail)
 const keep=new Set([runwayGroup,campus.root,perimeter.root,options.stream?null:jet.rig,charter.root,shuttle.root,detail]);for(const o of [...root.children])if(!keep.has(o))detail.add(o)
 function updateCampusVisibility(camera,range=1100){parkedCoach.root.visible=Math.hypot(camera.x+807.5,camera.z+635)<190;campus.update(camera,Math.max(900,range+320));detail.visible=Math.hypot(camera.x-AIRPORT_TERMINAL.x,camera.z-AIRPORT_TERMINAL.z)<Math.max(820,range+120)}
 let lastCharter='',lastShuttle=''
 function update(time,dt=0,pilotOccupied=false){gateBar.visible=!pilotAccess.verified;readerRed.visible=!pilotAccess.verified;readerGreen.visible=pilotAccess.verified;jet.update(time,pilotOccupied);if(!options.stream)jet.boarding.update(pilotOccupied);stepCharter(charterState,dt);stepShuttle(shuttleState,dt);const c=[charterState.phase,charterState.elapsed].join(':'),s=[shuttleState.phase,shuttleState.elapsed].join(':');if(c!==lastCharter){charter.update(charterState);lastCharter=c}if(s!==lastShuttle){shuttle.update(shuttleState);lastShuttle=s}}
 update(0)
 return {root,group:root,pilotAccess,get pilotBoarding(){return jet.boarding},pilotGateBlocks:(x,z,r)=>!pilotAccess.verified&&Math.abs(x+824.4)<.06+r&&Math.abs(z+514)<1.5+r,release:()=>{towerBeacon.release();employees.release();campus.release();perimeter.release();architecture.release();pilotWalkway.release();rampGeo.dispose();rampMat.dispose();pavedGeos.forEach(g=>g.dispose());runwayPaintSurface.release();expansion.release();paving.release()},campus,perimeter,architecture,detail,updateCampusVisibility,jet,charter,charterState,shuttle,shuttleState,surfaceY:(x,z)=>(pilotAccess.verified?pilotStairSurface(jet.flight,x,z):null)??charterSurface(charterState,x,z)??AIRPORT_Y,charterBlocks:(x,z,r)=>charterBlocks(charterState,x,z,r),obstacles,surfaces,stationSpawn:AIRPORT_STATION.spawn,update,canWalk:(x,z,r=.25)=>canWalkAirport(x,z,obstacles,r)}
}
