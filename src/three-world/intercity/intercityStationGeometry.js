import {makeBbsStoneFloor} from './bbsStoneFloor.js'
import {addBbsPlatformFinish} from './bbsPlatformFinish.js'
import {makeBbsRailLiftGeometry} from './bbsRailLiftGeometry.js'
import {addBbsBridgeFinish} from './bbsBridgeFinish.js'
import {addBbsWaitingHall} from './bbsWaitingHall.js'
import {addBbsTicketHall} from './bbsTicketHall.js'
import {makeBbsStationExterior,isBbsStationExterior} from './bbsStationExterior.js'
import {makeCounterStaff} from '../counterStaff.js'
import {TERMINAL_RAIL_COUNTER_STAFF} from './intercityStationStaffLayout.js'
import {addRailSet,makeSleeperGeometry,makeRailFastenerGeometry,RAIL_SLEEPER_SPACING,RAIL_SLEEPER_Y} from './railTrackProfile.js'
import {addPlatformCanopy,addFootbridgeStructure,addRailTicketKiosks,addRailBenchSupport,INTERCITY_CANOPY_COLUMNS} from './railStationStructure.js'
import {STATION_SEAT as SEAT} from '../stationSeatPose.js'
import {makeBallastTexture} from './ballastTexture.js'
import {RAIL_GATE_Z,RAIL_GATE_LANES,RAIL_GATE_HALF} from './intercityFareAccess.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {INTERCITY_CAR_OFFSETS,PRIVATE_CAB_CAR,PRIVATE_CAB_DOOR_Z,passengerCoachCount} from './intercityTrainLayout.js'
import {makeRailwayCivicLandmark} from './railwayCivicLandmark.js'
import {GRAND_CENTRAL_CIVIC,TERMINAL_CIVIC} from './railwayCivicLayout.js'
import * as THREE from 'three'
import {INTERCITY_YARD,INTERCITY_PLATFORMS,INTERCITY_TRACKS,INTERCITY_BRIDGE,INTERCITY_PLATFORM_HEIGHT,INTERCITY_CONCOURSE_PLATFORM_EDGE,INTERCITY_HALL_SEATS,INTERCITY_TERMINAL_FORECOURT,intercityYardHeight} from './intercityStationLayout.js'
const boxGeo=new THREE.BoxGeometry(),cylGeo=new THREE.CylinderGeometry(1,1,1,12),detailCylGeo=new THREE.CylinderGeometry(1,1,1,8),plantGeo=new THREE.IcosahedronGeometry(1,0)
const colors={bbsTactile:0xd6ab56,platformStone:0xbfc2bf,platformJoint:0x858b8b,platformBase:0x727b7e,bridgeDeck:0xb0b9bc,loungeSeat:0x263e50,loungeStitch:0x71828a,loungeInlay:0x6e7779,hallTile:0xe3ded3,hallJoint:0xb7b5ae,ballast:0x8c8173,tie:0xa7a7a0,steel:0x66747b,lightSteel:0xbac8d1,stone:0xd9d3c6,tactile:0xd6ab56,roof:0x435360,roofTrim:0xb1b6b7,brick:0xa45642,wood:0x815a3e,signal:0x263b32,lamp:0xffe6ba,white:0xfcfcf5,joint:0xaaa69a,edge:0xb5b0a5,soil:0x6b5744,leaf:0x527e49,flower:0xe6a344,flowerWhite:0xf3eee4,ceiling:0xf1ede3,accent:0x315b50,brass:0xb79857,seat:0x31594d,granite:0xc7bda9,glass:0x9cb4ba}
const material=(name)=>new THREE.MeshStandardMaterial({color:colors[name],roughness:name==='platformStone'?.48:name==='hallTile'?.38:name==='loungeSeat'?.63:name==='steel'?.31:name==='lightSteel'?.24:name==='roofTrim'?.40:name==='brass'?.39:.78,metalness:name.toLowerCase().includes('steel')?.74:name==='brass'||name==='roofTrim'?.52:.06,emissive:name==='lamp'?0xffd7a0:0,emissiveIntensity:name==='lamp'?.6:0})
export function makeIntercityRailYard({name='Grand Central Railway',height=0,parked=true,deferStock=false,terminal=false,gated=parked||terminal,platformLabels=null,runningRails=true}={}){
 const root=new THREE.Group();root.name=name+' · four intercity platforms'
 const bbsExterior=terminal&&isBbsStationExterior(name);let exterior=null;const bbsFloor=bbsExterior?makeBbsStoneFloor(INTERCITY_PLATFORMS):null
 if(bbsFloor)root.add(bbsFloor.platform,bbsFloor.hall)
 let released=false;const mats=new Map(),batches=new Map(),textures=[],geos=[],signs=[],fareGates=[],gateLights=[],coachBoards=new Map()
 const mat=n=>{if(!mats.has(n)){const m=material(n);if(n==='bbsTactile'){const size=32,pixels=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.min(Math.hypot(x-15.5,y-7.5),Math.hypot(x-15.5,y-23.5)),v=Math.round(55+190*Math.max(0,1-r/5));const i=(y*size+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255}const t=new THREE.DataTexture(pixels,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(560,1);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;m.bumpMap=t;m.bumpScale=.004;textures.push(t)}if(n==='ballast'){const t=makeBallastTexture({repeatX:48,repeatY:4});if(t){m.map=t;m.color.set(0xffffff);textures.push(t)}}mats.set(n,m)}return mats.get(n)}
 function add(geo,n,x,y,z,w,h,d,rx=0,ry=0,rz=0,part=''){
  const key=geo.uuid+n+part;if(!batches.has(key))batches.set(key,{geo,n,part,mat:mat(n),items:[]})
  const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();batches.get(key).items.push(o.matrix.clone())
 }
 const box=(n,x,y,z,w,h,d,part='')=>add(boxGeo,n,x,y,z,w,h,d,0,0,0,part)
 const pole=(n,x,y,z,r,h,part='')=>add(cylGeo,n,x,y,z,r,h,r,0,0,0,part)
 const detailPole=(n,x,y,z,r,h,part='')=>add(detailCylGeo,n,x,y,z,r,h,r,0,0,0,part)
 const rotBox=(n,x,y,z,w,h,d,rx=0,ry=0,rz=0,part='')=>add(boxGeo,n,x,y,z,w,h,d,rx,ry,rz,part)
 function beam(n,a,b,w,h,part=''){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av),o=new THREE.Object3D();o.position.copy(av.addScaledVector(d,.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize());o.scale.set(w,h,d.length());o.updateMatrix();const key=boxGeo.uuid+n+part;if(!batches.has(key))batches.set(key,{geo:boxGeo,n,part,mat:mat(n),items:[]});batches.get(key).items.push(o.matrix.clone())}
 function sign(text,x,y,z,w=3.2,hh=.58,yaw=0,depth=.09,doubleFace=false){const g=new THREE.Group();g.name=text;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);signs.push(g)
  const backing=new THREE.Mesh(boxGeo,mat('signal'));backing.scale.set(w+.12,hh+.1,depth);g.add(backing)
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=doubleFace?(text.length<=4?192:384):512;c.height=96;const ctx=c.getContext('2d');if(!ctx)return g;ctx.fillStyle='#143c35';ctx.fillRect(0,0,c.width,96);ctx.fillStyle='#f8e7c9';ctx.font=doubleFace?(text.length<=4?'bold 72px Arial':'bold 53px Arial'):'bold 35px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,48,c.width-26);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const geo=new THREE.PlaneGeometry(w,hh);geos.push(geo);const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:t}));m.position.z=depth/2+.007;g.add(m);if(doubleFace){const other=new THREE.Mesh(geo,m.material);other.position.z=-depth/2-.007;other.rotation.y=Math.PI;g.add(other)}}
  return g
 }
 // Grounded ballast beds, standard broad-gauge rail, polished rail head and
 // concrete sleepers. Three genuine full-length parallel track pairs.
 box('ballast',0,-.25,INTERCITY_YARD.center,120,.5,50)
 if(runningRails){
  const sleeper=makeSleeperGeometry(),fastener=makeRailFastenerGeometry();geos.push(sleeper,fastener)
  const pose=(x,track)=>({x,z:INTERCITY_TRACKS[track].z,nx:0,nz:1,heading:Math.PI/2})
  addRailSet(root,pose,[0,1,2],-60,60,{x:0,z:0},mat('steel'),mat('lightSteel'));geos.push(root.children.at(-1).geometry)
  for(const tr of INTERCITY_TRACKS){
   box('ballast',0,.105,tr.z,120,.19,3.58)
   for(let x=Math.ceil(-60/RAIL_SLEEPER_SPACING)*RAIL_SLEEPER_SPACING;x<60;x+=RAIL_SLEEPER_SPACING){add(sleeper,'tie',x,RAIL_SLEEPER_Y,tr.z,1,1,1,0,Math.PI/2);add(fastener,'steel',x,0,tr.z,1,1,1,0,Math.PI/2)}
   // Station contact wire uses the same pantograph datum as the main line.
   beam('steel',[-60,5.55,tr.z],[60,5.55,tr.z],.035,.035)
   for(let x=-60;x<60;x+=10){const b=Math.min(60,x+10),s=v=>6.18+.82*Math.pow(2*((v+60)%48)/48-1,2);beam('steel',[x,s(x),tr.z],[b,s(b),tr.z],.025,.025);box('steel',x,(5.55+s(x))/2,tr.z,.025,s(x)-5.55,.025)}
  }
  // The portal supports stand outside all passenger platforms and the
  // protected hall entrances; no new obstacle is placed on a walking lane.
  for(const x of [-54,54]){
   for(const z of [-84,-30]){pole('steel',x,3.8,z,.14,7.6);box('stone',x,.16,z,.58,.32,.58)}
   beam('steel',[x,7.04,-84],[x,7.04,-30],.14,.18)
  }
 }
 // Each platform is independent, numbered, barrier protected and has
 // repeated covered seating, lighting and a visible yellow warning strip.
 for(const p of INTERCITY_PLATFORMS){
  // Base and finished slab have no overlapping coplanar faces. All four
  // walking surfaces are at the same actual height as the train floor.
  const slab=.18
  box(bbsExterior?'platformBase':'brick',0,(p.height-slab)/2,p.z,112,p.height-slab,p.width)
  if(!bbsExterior)box('stone',0,p.height-slab/2,p.z,112,slab,p.width)
  for(const side of [-1,1])box('granite',0,p.height+.001,p.z+side*1.05,111.8,.002,.07)
  if(!bbsExterior){for(let x=-54;x<=54;x+=2)box('joint',x,p.height+.001,p.z,.018,.002,p.width-.12)
  for(let zz=-p.width/2+1.2;zz<p.width/2-.7;zz+=1.2)box('joint',0,p.height+.001,p.z+zz,111.8,.002,.018)}
  for(const side of [-1,1])box('edge',0,p.height-.15,p.z+side*(p.width/2-.025),112,.30,.05)
  // End guards match the existing physical platform bounds; trains keep
  // their separate rail openings and the bridge is the only track crossing.
  for(const x of [-55.96,55.96]){
   for(const y of [.56,1.12])box('steel',x,p.height+y,p.z,.10,.09,p.width)
   for(let z=p.z-p.width/2+.15;z<p.z+p.width/2;z+=1.4)pole('steel',x,p.height+.59,z,.065,1.18)
  }

  for(const side of [-1,1]){
   const z=p.z+side*(p.width/2-(bbsExterior ? .20 : .28))
   if(bbsExterior){
    box('bbsTactile',0,p.height+.002,z,111.8,.004,.24,'BBS platform · flush tactile warning strip')
    for(let n=0;n<=169;n++)box('roofTrim',-55+n*.65,p.height+.006,z+(n%2?.06:-.06),.055,.006,.055,'BBS platform · low-profile raised tactile studs')
   }else{box('tactile',0,p.height+.012,z,111.8,.024,.30)
    for(let x=-55;x<=55;x+=.65)box('roofTrim',x,p.height+.02,z,.10,.017,.12)}

  }
  addPlatformCanopy(p,{box,beam,rotBox,pole});if(bbsExterior)addBbsPlatformFinish(p,{box,pole:detailPole})
  for(const x of INTERCITY_CANOPY_COLUMNS){
   if(x%24===0){box('edge',x,p.height+.20,p.z,.80,.40,.80);box('soil',x,p.height+.407,p.z,.69,.025,.69);for(let k=0;k<8;k++){const a=k*Math.PI/4,dx=Math.cos(a)*.28,dz=Math.sin(a)*.28;add(plantGeo,'leaf',x+dx,p.height+.51,p.z+dz,.13,.16,.13);add(plantGeo,k%3?'flower':'flowerWhite',x+dx,p.height+.65,p.z+dz,.064,.065,.064)}}
   box('wood',x+3,p.height+SEAT.top-.12,p.z+.38+SEAT.behind,2.65,.15,SEAT.depth,'Waiting seat · solid seat base')
   box(bbsExterior?'loungeSeat':'seat',x+3,p.height+SEAT.top-.045,p.z+.38+SEAT.behind,2.64,.09,SEAT.depth,'Waiting seat · upholstered sitting plane')
   box('wood',x+3,p.height+.78,p.z+.38+SEAT.backrest+.04,2.65,.56,.12,'Waiting seat · solid backrest')
   box(bbsExterior?'loungeSeat':'seat',x+3,p.height+.78,p.z+.38+SEAT.backrest-.02,2.58,.52,.06)
   addRailBenchSupport({box,pole},x+3,p.z+.38,p.height,2.65,SEAT)
  }
  for(const x of [-33,12]){sign('PLATFORM '+p.number,x,p.height+2.8,p.z+.05,3.2,.62);sign('PLATFORM '+p.number,x,p.height+2.8,p.z-.05,3.2,.62,Math.PI);if(bbsExterior)for(const s of [-1,1])box('steel',x+s*1.1,p.height+3.27,p.z,.08,.30,.09,'BBS platform · anchored platform number hangers')}
  if(!bbsExterior&&p.number<=3)sign(platformLabels?.[p.number-1]??(p.number===1?'12321 • PURI–BBS EXPRESS':p.number===2?'12323 • VANDE BHARAT':'PRIVATE BLUE SLEEPER · DRIVE'),-8,p.height+2.9,p.z+.06,5.4,.62)
 }
 // Continuous rear concourse connection to first platform. Raised stone
 // slope from terminal floor, not a wall or rail crossing.
 beam('stone',[0,.24-.055,-32],[0,.92-.055,INTERCITY_CONCOURSE_PLATFORM_EDGE],109,.11);box('stone',0,.105,-31.9,109,.21,.2)
 // Three real ticket scanner lanes across the paid-area boundary.
 // The fence connects to both perimeter edges; glass leaves slide into
 // the grounded steel housings. The collision model uses this same row.
 if(gated){
  const y=intercityYardHeight(0,RAIL_GATE_Z)??.55
  let edge=-60
  for(const lane of RAIL_GATE_LANES){
   const left=lane-RAIL_GATE_HALF,right=lane+RAIL_GATE_HALF
   if(left>edge){box('steel',(edge+left)/2,y+.63,RAIL_GATE_Z,left-edge,.065,.11);box('steel',(edge+left)/2,y+1.29,RAIL_GATE_Z,left-edge,.085,.11);for(let x=edge+.4;x<left;x+=1.5)box('steel',x,y+.67,RAIL_GATE_Z,.09,1.34,.11)}
   for(const side of [-1,1]){
    const x=lane+side*(RAIL_GATE_HALF+.18)
    box('steel',x,y+.66,RAIL_GATE_Z,.34,1.32,.72)
    box('signal',x,y+1.36,RAIL_GATE_Z+.12,.34,.11,.56)
    box('roofTrim',x,y+.09,RAIL_GATE_Z,.44,.18,.82)
    const matl=new THREE.MeshStandardMaterial({color:0xe24539,emissive:0x67120b,roughness:.35})
    const led=new THREE.Mesh(boxGeo,matl);led.position.set(x,y+1.43,RAIL_GATE_Z+.12);led.scale.set(.22,.055,.20);root.add(led);gateLights.push(matl)
    const leaf=new THREE.Group();leaf.name='Sliding ticket barrier · lane '+lane;leaf.position.set(lane+side*(RAIL_GATE_HALF/2),y+.72,RAIL_GATE_Z);root.add(leaf)
    const panel=new THREE.Mesh(boxGeo,mat('roofTrim'));panel.scale.set(RAIL_GATE_HALF-.035,.95,.07);leaf.add(panel)
    const top=new THREE.Mesh(boxGeo,mat('steel'));top.position.y=.48;top.scale.set(RAIL_GATE_HALF-.025,.065,.10);leaf.add(top)
    fareGates.push({lane,side,leaf,led})
   }
   sign('SCAN TICKET',lane,y+2.34,RAIL_GATE_Z+.05,2.56,.42)
   for(const side of [-1,1])box('steel',lane+side*1.62,y+1.76,RAIL_GATE_Z,.09,1.24,.10)
   edge=right
  }
  for(const h of [.63,1.29])box('steel',(edge+60)/2,y+h,RAIL_GATE_Z,60-edge,.08,.11)
  for(let x=edge+.4;x<60;x+=1.5)box('steel',x,y+.67,RAIL_GATE_Z,.09,1.34,.11)
  // Continuous header supported by the two outside scanner columns.
  for(const x of [-7.89,7.89]){box('steel',x,y+2.25,RAIL_GATE_Z,.14,1.78,.16,'Fare line · anchored sign support');box('lightSteel',x,y+3.12,RAIL_GATE_Z,.25,.14,.25,'Fare line · welded sign connection')}
  box('steel',0,y+3.12,RAIL_GATE_Z,15.9,.22,.18,'Fare line · connected overhead header')
  sign('VALID TRAIN OR PLATFORM TICKET REQUIRED',0,y+3.28,RAIL_GATE_Z+.11,12,.67)
 }
 function setFareGate(lane=null,amount=0){
  for(const f of fareGates){
   const opening=f.lane===lane?Math.max(0,Math.min(1,amount)):0
   f.leaf.position.x=f.lane+f.side*(RAIL_GATE_HALF/2+opening*(RAIL_GATE_HALF+.035))
   f.led.material.color.setHex(opening>=.999?0x20db83:opening>.001?0xe8a943:0xe24539)
   f.led.material.emissive.setHex(opening>=.999?0x0a773c:opening>.001?0x825b1e:0x67120b)
  }
 }
 // Coach-position displays are derived from the actual passenger coach
 // offsets and running direction. Only the assigned service is labelled.
 function clearCoachService(track){
  const old=coachBoards.get(track);if(!old)return
  for(const g of [...old.groups,...(old.service?[old.service]:[])]){g.removeFromParent();const si=signs.indexOf(g);if(si>=0)signs.splice(si,1);const seenGeo=new Set(),seenMat=new Set();g.traverse(o=>{if(o.isInstancedMesh){o.dispose();return}if(o.isMesh&&o.geometry!==boxGeo){if(!seenGeo.has(o.geometry)){seenGeo.add(o.geometry);const gi=geos.indexOf(o.geometry);if(gi>=0)geos.splice(gi,1);o.geometry.dispose()}if(!seenMat.has(o.material)){seenMat.add(o.material);const ti=textures.indexOf(o.material.map);if(ti>=0)textures.splice(ti,1);o.material.map?.dispose();o.material.dispose()}}})}
  coachBoards.delete(track)
 }
 // BBS signs follow the accessible doorway side of the actual service.
 // The return rake uses track 1 on platform 2, not the opposite island.
 function bbsCoachBoard(label,x,p,edge,track,direction,w=1.38,hh=.42){
  const z=p.z+edge*2.55,y=p.height+2.86,blade=w<3,yaw=blade?Math.PI/2:edge>0?Math.PI:0
  const g=sign(label,x,y,z,w,hh,yaw,.07,blade)
  const mounts=[],partNames=[],dummy=new THREE.Object3D(),inverse=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-yaw),worldSpin=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1)
  const piece=(name,wx,wy,wz,a,b,c,rz=0)=>{dummy.position.set(wx-x,wy-y,wz-z).applyQuaternion(inverse);dummy.scale.set(a,b,c);dummy.quaternion.copy(inverse).multiply(worldSpin.setFromAxisAngle(axis,rz));dummy.updateMatrix();mounts.push(dummy.matrix.clone());partNames.push(name)}
  const topY=p.height+3.52,signTop=y+(hh+.10)/2,hang=Math.min(w*.35,.75)
  for(const s of [-1,1])piece('BBS coach board · anchored hanger',x+(blade?0:s*hang),(topY+signTop)/2,z+(blade?s*hang:0),.065,topY-signTop+.10,.085)
  const attachZ=p.z+edge*(x>30?3.35:3.65),innerZ=blade?z-edge*hang:z
  piece('BBS coach board · connected transverse bracket',x,topY,(innerZ+attachZ)/2,blade ? .23 : Math.max(.22,Math.min(w,1.56)),.11,Math.abs(innerZ-attachZ)+.20)
  if(x>30){
   const pierX=x>46?47.59:44.41,d=pierX-x
   piece('BBS coach board · bridge pier mounted cantilever',(x+pierX)/2,topY,attachZ,Math.abs(d)+.31,.16,.18)
   const lift=.60,run=Math.min(Math.abs(d),3.7),end=pierX-Math.sign(d)*run
   if(run>.45)piece('BBS coach board · braced structural cantilever',(pierX+end)/2,topY-lift/2,attachZ,Math.hypot(run,lift),.10,.11,Math.atan2(lift,end-pierX))
  }
  const mount=new THREE.InstancedMesh(boxGeo,mat('steel'),mounts.length);mount.name='BBS coach board · connected mounting assembly';mount.userData.parts=partNames;mounts.forEach((matrix,i)=>mount.setMatrixAt(i,matrix));mount.computeBoundingSphere();g.add(mount)
  g.userData={track,direction,platform:p.number,platformSide:-edge,coachOffset:x,blade}
  return g
 }
 function setBbsCoachService(track,type,direction){
  const platformSide=type==='private'?1:direction<0?-1:1,p=INTERCITY_PLATFORMS[platformSide>0?track-1:track],edge=-platformSide
  const key=type+':'+direction+':'+platformSide;if(coachBoards.get(track)?.key===key)return true
  clearCoachService(track)
  const groups=[],base=type==='private'?'blue':type
  for(let i=0;i<passengerCoachCount(base);i++){
   const x=direction*INTERCITY_CAR_OFFSETS[i],label=(base==='blue'?'S':'C')+(i+1)
   const g=bbsCoachBoard(label,x,p,edge,track,direction);g.name='Coach '+label+' · Platform '+p.number;Object.assign(g.userData,{coach:label,coachIndex:i,privateService:type==='private'});groups.push(g)
  }
  if(type==='private'){
   const x=direction*(INTERCITY_CAR_OFFSETS[PRIVATE_CAB_CAR]+PRIVATE_CAB_DOOR_Z),g=bbsCoachBoard('DRIVER CAB',x,p,edge,track,direction,2.1,.42)
   g.name='Driver cab · Platform '+p.number;Object.assign(g.userData,{coach:'CAB',coachIndex:PRIVATE_CAB_CAR,privateService:true});groups.push(g)
  }
  const service=bbsCoachBoard((type==='private'?'PRIVATE TRAIN · DRIVER ACCESS':(type==='blue'?'BLUE SLEEPER':'VANDE BHARAT')+(direction<0?' · PURI':' · BBS ARRIVAL')),-8,p,edge,track,direction,5.7,.51)
  service.name='BBS active service · Platform '+p.number
  coachBoards.set(track,{key,groups,service});return true
 }
 function setCoachService(track,type,direction=1){
  if(released)return false
  if(![1,2,3].includes(track))return false
  if(bbsExterior&&['blue','vande','private'].includes(type))return setBbsCoachService(track,type,direction<0?-1:1)
  if(!['blue','vande'].includes(type)){clearCoachService(track);return false}
  const key=type+':'+direction;if(coachBoards.get(track)?.key===key)return true
  clearCoachService(track)
  const p=INTERCITY_PLATFORMS[track-1],groups=[]
  for(let i=0;i<passengerCoachCount(type);i++){
   const x=(direction<0?-1:1)*INTERCITY_CAR_OFFSETS[i],z=p.z-2.55,y=p.height+2.98,label=(type==='blue'?'S':'C')+(i+1)
   const g=sign(label,x,y,z,1.38,.42);g.userData={coach:label,coachIndex:i,track,direction,coachOffset:x};g.name='Coach '+label+' · Platform '+track
   // At the bridge end, a short bracket connects to its real pier;
   // otherwise hang from the continuous canopy eave via two straps.
   for(const side of [-1,1]){
    const m=new THREE.Mesh(boxGeo,mat('steel'));m.name='Coach board · attached suspension';m.scale.set(.065,Math.abs(x)>40&&x>0?.49:.48,.085);m.position.set(side*.49,.42,-.04);g.add(m)
   }
   const top=new THREE.Mesh(boxGeo,mat('steel'));top.name='Coach board · continuous mounting bracket';top.scale.set(1.19,.10,Math.abs(x)>40&&x>0?.22:1.22);top.position.set(0,.65,Math.abs(x)>40&&x>0?0:-.50);g.add(top)
   if(x>40){const arm=new THREE.Mesh(boxGeo,mat('steel'));arm.name='Coach board · pier connection';arm.scale.set(.56,.14,.15);arm.position.set(.24,.65,0);g.add(arm)}
   groups.push(g)
  }
  coachBoards.set(track,{key,groups});return true
 }
 // Perimeter fencing between the public scan line and track yard.
 // The track-end openings are for rolling stock; walking surfaces end
 // at the guarded platform caps, so avatars cannot bypass a scanner.
 for(const z of [INTERCITY_YARD.back+.05]){for(const y of [.55,1.45])box('steel',0,y,z,120,.095,.10);for(let x=-59;x<=59;x+=2)pole('steel',x,.78,z,.075,1.56)}
 for(const side of [-1,1]){
  const x=side*59.94
  for(const z of [-36.8,-48.7,-60.7,-73.3,-80.5]){for(const y of [.55,1.45])box('steel',x,y,z,.09,.095,2.6);pole('steel',x,.78,z,.075,1.56)}
 }
 // Three-track overhead electric catenary gantries. Rails, masts and wire
 // appear in the actual 3D scene, with room for trains in both directions.
 for(let x=-58;x<=58;x+=29){
  for(const z of [-34.0,-80]){
   box('roofTrim',x,.18,z,.72,.36,.72,'Catenary portal · grounded concrete footing')
   box('steel',x,3.94,z,.30,7.52,.30,'Catenary portal · solid steel mast')
   box('lightSteel',x,7.55,z,.44,.22,.44,'Catenary portal · bolted beam bearing')
   const s=z===-34?-1:1
   beam('steel',[x,6.52,z],[x,7.53,z+s*1.45],.17,.18,'Catenary portal · connected knee brace')
  }
  beam('steel',[x,7.55,-34],[x,7.55,-80],.28,.30,'Catenary portal · continuous crossbeam')
  for(const tr of INTERCITY_TRACKS){
   beam('steel',[x,7.55,tr.z],[x,5.55,tr.z],.045,.045,'Catenary portal · attached wire hanger')
   box('white',x,6.55,tr.z,.13,.22,.13,'Catenary portal · insulator collar')
   box('lightSteel',x,5.55,tr.z,5.8,.025,.025)
  }
 }
 for(const tr of INTERCITY_TRACKS)box('steel',0,5.55,tr.z,120,.025,.028)
 if(terminal){
  const facade='brick',h=10.5
  const f=INTERCITY_TERMINAL_FORECOURT
  if(!bbsExterior)box('stone',0,.12,-18,60,.24,28)
  box('granite',0,f.height/2,(f.front+f.back)/2,60,f.height,f.front-f.back)
  if(!bbsExterior){for(let x=-28;x<30;x+=3)box('joint',x,.241,-18,.018,.002,27.7)
  for(let z=-30;z<-4;z+=3)box('joint',0,.241,z,59.7,.002,.018)}
  for(const x of [-10.5,10.5])box('accent',x,.243,-18,.11,.005,27.6)
  for(const side of [-1,1])box('accent',side*28.6,.243,-18,.5,.005,27.6)
  // Light stone dado, polished bronze trim and layered acoustic ceiling.
  for(const side of [-1,1])for(let z=-28;z<=-8;z+=5){box('ceiling',side*29.01,2.2,z,.08,3.8,4.82);box('brass',side*28.94,.62,z,.065,.10,4.83);box('accent',side*28.94,3.95,z,.07,.15,4.83)}
  // Real ceiling structure: complete perimeter girders and transverse
  // grid below the sealed plaster panels, not disconnected strips.
  for(const side of [-1,1])box('steel',side*28.95,9.28,-18,.25,.26,28,'Terminal hall · continuous supported perimeter girder')
  if(!bbsExterior){
  for(let z=-29;z<-4;z+=6){box('ceiling',0,9.45,z,57.8,.20,6.04,'Terminal hall · integrated ceiling panels');box('steel',0,9.23,z-3,58,.18,.22,'Terminal hall · supported transverse coffer beam');box('roofTrim',0,9.13,z-3,58,.06,.19,'Terminal hall · capped coffer trim');for(const x of [-18,0,18])box('lamp',x,9.18,z,6.5,.12,.23,'Terminal hall · integrated luminaire')}
  for(const x of [-19,0,19])box('roofTrim',x,9.28,-18,.14,.16,28,'Terminal hall · longitudinal ceiling seam')
  }else{
   // Retain the two lower occupied wings but open their central ceiling
   // to the new genuine tall glass atrium roof rather than a false facade.
   for(const side of [-1,1]){
    for(let z=-29;z<-4;z+=6){box('ceiling',side*19.6,9.45,z,18.5,.20,6.04,'Terminal hall · integrated wing ceiling');box('steel',side*19.6,9.23,z-3,18.5,.18,.22,'Terminal hall · supported transverse wing coffer beam');box('roofTrim',side*19.6,9.13,z-3,18.5,.06,.19,'Terminal hall · capped wing coffer trim');box('lamp',side*19.6,9.18,z,6.5,.12,.23,'Terminal hall · integrated luminaire')}
    box('steel',side*10.25,9.23,-18,.25,.26,28,'Terminal hall · central opening edge girder')
   }
  }
  if(bbsExterior)addBbsWaitingHall({add,box,sign,geos});else for(const o of INTERCITY_HALL_SEATS){box('seat',o.x,.24+SEAT.top-.07,o.z+SEAT.behind,o.w,.14,o.d,'Waiting seat · upholstered sitting plane');box('seat',o.x,.24+.78,o.z+SEAT.backrest,o.w,.55,SEAT.backDepth);addRailBenchSupport({box,pole},o.x,o.z,.24,o.w,SEAT)}
  if(bbsExterior)addBbsTicketHall({box,sign});else addRailTicketKiosks({box,sign,palette:{base:'roofTrim',body:'lightSteel',trim:'brass',dark:'signal',screen:'lamp'}})
  if(!bbsExterior)for(const x of [-19,19])sign('WAITING LOUNGE',x,3.2,-11,7,.56,Math.PI)
  sign('INFORMATION · DEPARTURES',0,5.7,-19,10,.65)
  sign('EXIT · CITY FORECOURT',0,4.75,-4.5,8.5,.65,Math.PI)
  if(!bbsExterior){
  for(const side of [-1,1]){
   box(facade,side*29.4,h/2,-18,.7,h,28)
   box(facade,side*19.7,h/2,-4,20.0,h,.8)
   box(facade,side*19.7,h/2,-32,20.0,h,.8)
   box('roofTrim',side*29.4,h+.06,-18,.9,.2,28.6)
   for(let i=0;i<4;i++){
    const x=side*(12.8+i*4.3)
    box('glass',x,6.9,-3.52,3.45,4.82,.10,'Terminal facade · regular glazed bays')
    for(const xx of [-1,1])box('lightSteel',x+xx*1.76,6.9,-3.43,.12,4.97,.12,'Terminal facade · connected window mullions')
    for(const yy of [4.45,9.35])box('roofTrim',x,yy,-3.43,3.62,.12,.13,'Terminal facade · sealed window sills')
   }
  }
  box(facade,0,8.2,-4,19.4,4.6,.8);box(facade,0,8.2,-32,19.4,4.6,.8)
  box('roof',0,h+.24,-18,60.9,.40,28.7)
  for(const x of [-9.45,-3.15,3.15,9.45]){box('roofTrim',x,2.8,-4,.52,5.6,.65);box('roofTrim',x,2.8,-32,.52,5.6,.65)}
  sign(name,0,7.1,-3.52,18,.86)
  }else{
   // The original rear paid-platform boundary and entrance jambs remain
   // at their collision-aligned coordinates; only the front envelope grows.
   for(const side of [-1,1])box(facade,side*19.7,h/2,-32,20,h,.8)
   box(facade,0,8.2,-32,19.4,4.6,.8)
   for(const x of [-9.45,-3.15,3.15,9.45]){box('roofTrim',x,2.8,-4,.52,5.6,.65);box('roofTrim',x,2.8,-32,.52,5.6,.65)}
   exterior=makeBbsStationExterior();root.add(exterior.root)
  }
  if(!bbsExterior)for(const x of [-17,17]){box('wood',x,.75,-26,8,1.5,1.05);sign(x<0?'TICKETS':'WAITING HALL',x,3.0,-27.2,5.8,.7)}
  for(let x=-21;x<=21;x+=7)box('lamp',x,h-.08,-18,.12,.06,20)
  sign('PLATFORMS 1–4',0,4.7,-31.5,9,.68,Math.PI)
 }
 // Grade-separated footbridge over all three running tracks. The stair
 // treads and rail posts are separate solid pieces, not painted steps.
 const b=INTERCITY_BRIDGE
 box(bbsExterior?'bridgeDeck':'stone',b.x,b.height-.16,(b.front+b.back)/2,b.halfWidth*2,.32,b.front-b.back)
 // Tall, continuous safety barriers close the ends. West-side gaps align
 // only with stairs; the roof clears every guard and landing entrance.
 for(const z of [b.back,b.front])for(const y of [.52,1.08])box('steel',b.x,b.height+y,z,b.halfWidth*2,.09,.09)
 for(const z of [b.back,b.front])for(const x of [b.x-b.halfWidth,b.x,b.x+b.halfWidth])pole('steel',x,b.height+.54,z,.065,1.08)
 addFootbridgeStructure({box,beam,rotBox,pole})
 for(const side of [-1,1]){const x=b.x+side*b.halfWidth;const spans=side>0&&!bbsExterior?[[b.back,b.front]]:[...INTERCITY_PLATFORMS.slice().reverse().flatMap((p,i,all)=>i===0?[[b.back,p.z-1.32],[p.z+1.32,all[i+1].z-1.32]]:i===all.length-1?[[p.z+1.32,b.front]]:[[p.z+1.32,all[i+1].z-1.32]])];for(const [z0,z1] of spans){if(z1-z0<.05)continue;for(const y of [.52,1.08])box('steel',x,b.height+y,(z0+z1)/2,.09,.08,z1-z0);for(let z=z0;z<=z1;z+=2.3)pole('steel',x,b.height+.48,z,.07,.96)}}
 for(const p of INTERCITY_PLATFORMS){
  const n=34,dx=(b.stairEnd-b.stairStart)/n,dy=(b.height-p.height)/n
  for(let i=0;i<n;i++){const h=p.height+(i+1)*dy,x=b.stairStart+(i+.5)*dx;box(bbsExterior?'bridgeDeck':'stone',x,h-.10,p.z,dx+.014,.2,2.64,'Footbridge · solid contiguous stair treads');box('roofTrim',x-dx/2+.038,h+.002,p.z,.075,.004,2.59,'Footbridge · flush non-slip stair nosings')}
  for(const side of [-1,1]){const z=p.z+side*1.32;for(const y of [.50,1.08])beam('steel',[b.stairStart,p.height+y,z],[b.stairEnd,b.height+y,z],.07,.07);for(let i=0;i<=8;i++){const f=i/8;pole('steel',b.stairStart+(b.stairEnd-b.stairStart)*f,p.height+(b.height-p.height)*f+.51,z,.045,1.02)}}
 }
 if(bbsExterior)addBbsBridgeFinish({box,beam,pole:detailPole,sign})
 sign('FOOTBRIDGE · PLATFORMS 1–4',b.x,b.height+1.8,b.front-.25,5.7,.66)
 for(const {geo,mat,items,n,part} of batches.values()){const m=new THREE.InstancedMesh(geo,mat,items.length);m.name=part||(n==='steel'?'Steel rail / grounded structure':n);items.forEach((v,i)=>m.setMatrixAt(i,v));m.computeBoundingSphere();root.add(m)}
 const railLifts=bbsExterior?makeBbsRailLiftGeometry({sign}):null;if(railLifts)root.add(railLifts.root)
 const counterStaff=terminal?makeCounterStaff(root,TERMINAL_RAIL_COUNTER_STAFF,{uniform:'rail',name:'Concourse ticket and waiting hall staff'}):null
 const trains=[]
 if(parked)for(const [type,track] of [['blue',0],['vande',1],['private',2]]){
  const z=INTERCITY_TRACKS[track].z
  let model
  const stock={type,track,z,get loaded(){return !!model},get model(){
   if(!model){
    model=makeIntercityTrain(type==='private'?'blue':type,{driverCab:type==='private'})
    if(type==='private')model.root.name='Private Blue Sleeper · Platform 3'
    model.root.position.set(0,0,z)
    model.root.rotation.y=Math.PI/2
    model.setDoors(deferStock||type==='private'?0:1,-1)
    if(deferStock)model.setCabDoors?.(0,-1)
    root.add(model.root)
   }
   return model
  }}
  if(!deferStock)void stock.model
  trains.push(stock)
 }
 if(parked)for(const [type,track] of [['blue',1],['vande',2],[bbsExterior?'private':'blue',3]])setCoachService(track,type,1)
 const civic=makeRailwayCivicLandmark(terminal?TERMINAL_CIVIC:GRAND_CENTRAL_CIVIC);if(terminal)civic.root.position.y=INTERCITY_TERMINAL_FORECOURT.height;root.add(civic.root)
 root.position.y=height
 return {root,trains,civic,counterStaff,exterior,railLifts,platforms:INTERCITY_PLATFORMS,tracks:INTERCITY_TRACKS,signs,fareGates,setFareGate,setCoachService,clearCoachService,coachBoards,release(){if(released)return;released=true;bbsFloor?.release();railLifts?.release();exterior?.release();counterStaff?.release();for(const track of [...coachBoards.keys()])clearCoachService(track);for(const t of trains)if(t.loaded)t.model.release();civic.release();root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});for(const m of mats.values())m.dispose();for(const m of gateLights)m.dispose();for(const t of textures)t.dispose();for(const g of geos)g.dispose();for(const o of root.children)if(o.isGroup)o.traverse(m=>{if(m.isMesh&&m.material.map)m.material.dispose()})}}
}
