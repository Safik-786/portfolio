import {addRailSet,makeSleeperGeometry,makeRailFastenerGeometry,RAIL_SLEEPER_SPACING,RAIL_SLEEPER_Y} from './railTrackProfile.js'
import {STATION_SEAT as SEAT} from '../stationSeatPose.js'
import {makeBallastTexture} from './ballastTexture.js'
import {RAIL_GATE_Z,RAIL_GATE_LANES,RAIL_GATE_HALF} from './intercityFareAccess.js'
import {makeIntercityTrain} from './intercityTrainGeometry.js'
import {makeRailwayCivicLandmark} from './railwayCivicLandmark.js'
import {GRAND_CENTRAL_CIVIC,TERMINAL_CIVIC} from './railwayCivicLayout.js'
import * as THREE from 'three'
import {INTERCITY_YARD,INTERCITY_PLATFORMS,INTERCITY_TRACKS,INTERCITY_BRIDGE,INTERCITY_PLATFORM_HEIGHT,INTERCITY_CONCOURSE_PLATFORM_EDGE,INTERCITY_HALL_SEATS,INTERCITY_TERMINAL_FORECOURT,intercityYardHeight} from './intercityStationLayout.js'
const boxGeo=new THREE.BoxGeometry(),cylGeo=new THREE.CylinderGeometry(1,1,1,12),plantGeo=new THREE.IcosahedronGeometry(1,0)
const colors={ballast:0x8c8173,tie:0xa7a7a0,steel:0x66747b,lightSteel:0xbac8d1,stone:0xd9d3c6,tactile:0xd6ab56,roof:0x435360,roofTrim:0xb1b6b7,brick:0xa45642,wood:0x815a3e,signal:0x263b32,lamp:0xffe6ba,white:0xfcfcf5,joint:0xaaa69a,edge:0xb5b0a5,soil:0x6b5744,leaf:0x527e49,flower:0xe6a344,flowerWhite:0xf3eee4,ceiling:0xf1ede3,accent:0x315b50,brass:0xb79857,seat:0x31594d,granite:0xc7bda9,glass:0x9cb4ba}
const material=(name)=>new THREE.MeshStandardMaterial({color:colors[name],roughness:name==='lightSteel'?.27:name==='steel'?.37:name==='brass'?.44:.8,metalness:name.toLowerCase().includes('steel')||name==='brass'?.65:.06,emissive:name==='lamp'?0xffd7a0:0,emissiveIntensity:name==='lamp'?.6:0})
export function makeIntercityRailYard({name='Grand Central Railway',height=0,parked=true,terminal=false,gated=parked||terminal,platformLabels=null,runningRails=true}={}){
 const root=new THREE.Group();root.name=name+' · four intercity platforms'
 const mats=new Map(),batches=new Map(),textures=[],geos=[],signs=[],fareGates=[],gateLights=[]
 const mat=n=>{if(!mats.has(n)){const m=material(n);if(n==='ballast'){const t=makeBallastTexture({repeatX:48,repeatY:4});if(t){m.map=t;m.color.set(0xffffff);textures.push(t)}}mats.set(n,m)}return mats.get(n)}
 function add(geo,n,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=geo.uuid+n;if(!batches.has(key))batches.set(key,{geo,n,mat:mat(n),items:[]})
  const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(w,h,d);o.updateMatrix();batches.get(key).items.push(o.matrix.clone())
 }
 const box=(n,x,y,z,w,h,d)=>add(boxGeo,n,x,y,z,w,h,d)
 const pole=(n,x,y,z,r,h)=>add(cylGeo,n,x,y,z,r,h,r)
 function beam(n,a,b,w,h){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av),o=new THREE.Object3D();o.position.copy(av.addScaledVector(d,.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.clone().normalize());o.scale.set(w,h,d.length());o.updateMatrix();const key=boxGeo.uuid+n;if(!batches.has(key))batches.set(key,{geo:boxGeo,n,mat:mat(n),items:[]});batches.get(key).items.push(o.matrix.clone())}
 function sign(text,x,y,z,w=3.2,hh=.58,yaw=0){const g=new THREE.Group();g.name=text;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);signs.push(g)
  const backing=new THREE.Mesh(boxGeo,mat('signal'));backing.scale.set(w+.12,hh+.1,.09);g.add(backing)
  if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');if(!ctx)return;ctx.fillStyle='#143c35';ctx.fillRect(0,0,512,96);ctx.fillStyle='#f8e7c9';ctx.font='bold 35px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,48,486);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);const geo=new THREE.PlaneGeometry(w,hh);geos.push(geo);const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:t}));m.position.z=.052;g.add(m)}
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
  box('brick',0,(p.height-slab)/2,p.z,112,p.height-slab,p.width)
  box('stone',0,p.height-slab/2,p.z,112,slab,p.width)
  for(const side of [-1,1])box('granite',0,p.height+.001,p.z+side*1.05,111.8,.002,.07)
  for(let x=-54;x<=54;x+=2)box('joint',x,p.height+.001,p.z,.018,.002,p.width-.12)
  for(let zz=-p.width/2+1.2;zz<p.width/2-.7;zz+=1.2)box('joint',0,p.height+.001,p.z+zz,111.8,.002,.018)
  for(const side of [-1,1])box('edge',0,p.height-.15,p.z+side*(p.width/2-.025),112,.30,.05)
  // End guards match the existing physical platform bounds; trains keep
  // their separate rail openings and the bridge is the only track crossing.
  for(const x of [-55.96,55.96]){
   for(const y of [.56,1.12])box('steel',x,p.height+y,p.z,.10,.09,p.width)
   for(let z=p.z-p.width/2+.15;z<p.z+p.width/2;z+=1.4)pole('steel',x,p.height+.59,z,.065,1.18)
  }

  for(const side of [-1,1]){
   const z=p.z+side*(p.width/2-.28)
   box('tactile',0,p.height+.012,z,111.8,.024,.30)
   for(let x=-55;x<=55;x+=.65)box('roofTrim',x,p.height+.02,z,.10,.017,.12)
  }
  for(let x=-48;x<=26;x+=12){
   pole('steel',x,p.height+1.9,p.z,.13,3.8);box('roofTrim',x,p.height+.12,p.z,.46,.24,.46)
   if(x%24===0){box('edge',x,p.height+.20,p.z,.80,.40,.80);box('soil',x,p.height+.407,p.z,.69,.025,.69);for(let k=0;k<8;k++){const a=k*Math.PI/4,dx=Math.cos(a)*.28,dz=Math.sin(a)*.28;add(plantGeo,'leaf',x+dx,p.height+.51,p.z+dz,.13,.16,.13);add(plantGeo,k%3?'flower':'flowerWhite',x+dx,p.height+.65,p.z+dz,.064,.065,.064)}}
   box('roof',x,p.height+3.78,p.z,12.04,.16,p.width-.24)
   box('ceiling',x,p.height+3.65,p.z,11.92,.09,p.width-.3)
   box('roofTrim',x,p.height+3.55,p.z,.16,.11,p.width-.32)
   for(const side of [-1,1]){
    box('accent',x,p.height+3.67,p.z+side*(p.width/2-.24),12.01,.28,.15)
    box('lamp',x,p.height+3.55,p.z+side*2.12,10.45,.075,.12)
   }
   box('lamp',x,p.height+3.5,p.z,.10,.08,3.2)
   box('wood',x+3,p.height+SEAT.top-.12,p.z+.38+SEAT.behind,2.65,.15,SEAT.depth)
   box('seat',x+3,p.height+SEAT.top-.045,p.z+.38+SEAT.behind,2.64,.09,SEAT.depth);box('wood',x+3,p.height+.78,p.z+.38+SEAT.backrest+.04,2.65,.56,.12);box('seat',x+3,p.height+.78,p.z+.38+SEAT.backrest-.02,2.58,.52,.06)
   for(const xx of [-.93,.93])box('steel',x+3+xx,p.height+.22,p.z+.38,.11,.44,.56)
  }
  for(const x of [-33,12]){sign('PLATFORM '+p.number,x,p.height+2.8,p.z+.05,3.2,.62);sign('PLATFORM '+p.number,x,p.height+2.8,p.z-.05,3.2,.62,Math.PI)}
  if(p.number<=3)sign(platformLabels?.[p.number-1]??(p.number===1?'12321 • PURI–BBS EXPRESS':p.number===2?'12323 • VANDE BHARAT':'PRIVATE BLUE SLEEPER · DRIVE'),-8,p.height+2.9,p.z+.06,5.4,.62)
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
  sign('VALID TRAIN OR PLATFORM TICKET REQUIRED',0,y+3.28,RAIL_GATE_Z+.06,12,.67)
 }
 function setFareGate(lane=null,amount=0){
  for(const f of fareGates){
   const opening=f.lane===lane?Math.max(0,Math.min(1,amount)):0
   f.leaf.position.x=f.lane+f.side*(RAIL_GATE_HALF/2+opening*(RAIL_GATE_HALF+.035))
   f.led.material.color.setHex(opening>=.999?0x20db83:opening>.001?0xe8a943:0xe24539)
   f.led.material.emissive.setHex(opening>=.999?0x0a773c:opening>.001?0x825b1e:0x67120b)
  }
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
  for(const z of [-34.0,-80]){pole('steel',x,4.1,z,.16,8.2);box('roofTrim',x,.18,z,.65,.36,.65)}
  beam('steel',[x,7.55,-34],[x,7.55,-80],.15,.16)
  for(const tr of INTERCITY_TRACKS){beam('steel',[x,7.55,tr.z],[x,5.55,tr.z],.035,.035);box('lightSteel',x,5.55,tr.z,5.8,.025,.025)}
 }
 for(const tr of INTERCITY_TRACKS)box('steel',0,5.55,tr.z,120,.025,.028)
 if(terminal){
  const facade='brick',h=10.5
  const f=INTERCITY_TERMINAL_FORECOURT
  box('stone',0,.12,-18,60,.24,28)
  box('granite',0,f.height/2,(f.front+f.back)/2,60,f.height,f.front-f.back)
  for(let x=-28;x<30;x+=3)box('joint',x,.241,-18,.018,.002,27.7)
  for(let z=-30;z<-4;z+=3)box('joint',0,.241,z,59.7,.002,.018)
  for(const x of [-10.5,10.5])box('accent',x,.243,-18,.11,.005,27.6)
  for(const side of [-1,1])box('accent',side*28.6,.243,-18,.5,.005,27.6)
  // Light stone dado, polished bronze trim and layered acoustic ceiling.
  for(const side of [-1,1])for(let z=-28;z<=-8;z+=5){box('ceiling',side*29.01,2.2,z,.08,3.8,4.82);box('brass',side*28.94,.62,z,.065,.10,4.83);box('accent',side*28.94,3.95,z,.07,.15,4.83)}
  for(let z=-29;z<-4;z+=6){box('ceiling',0,9.45,z,57.8,.20,5.92);box('roofTrim',0,9.29,z-3,.18,.18,5.85);box('accent',0,9.31,z,58,.14,.15);for(const x of [-18,0,18])box('lamp',x,9.18,z,6.5,.12,.23)}
  for(const o of INTERCITY_HALL_SEATS){box('seat',o.x,.24+SEAT.top-.07,o.z+SEAT.behind,o.w,.14,o.d);box('seat',o.x,.24+.78,o.z+SEAT.backrest,o.w,.55,SEAT.backDepth);for(const dx of [-1.85,0,1.85]){pole('steel',o.x+dx,.46,o.z,.075,.45);box('lightSteel',o.x+dx,.32,o.z,.20,.12,.50)}}
  for(const x of [-19,19])sign('WAITING LOUNGE',x,3.2,-11,7,.56,Math.PI)
  sign('INFORMATION · DEPARTURES',0,5.7,-19,10,.65)
  sign('EXIT · CITY FORECOURT',0,4.75,-4.5,8.5,.65,Math.PI)
  for(const side of [-1,1]){
   box(facade,side*29.4,h/2,-18,.7,h,28)
   box(facade,side*19.7,h/2,-4,20.0,h,.8)
   box(facade,side*19.7,h/2,-32,20.0,h,.8)
   box('roofTrim',side*29.4,h+.06,-18,.9,.2,28.6)
   for(let i=0;i<4;i++)box('steel',side*(12.8+i*4.3),6.9,-3.52,3.5,4.9,.14)
  }
  box(facade,0,8.2,-4,19.4,4.6,.8);box(facade,0,8.2,-32,19.4,4.6,.8)
  box('roof',0,h+.24,-18,60.9,.40,28.7)
  for(const x of [-9.45,-3.15,3.15,9.45]){box('roofTrim',x,2.8,-4,.52,5.6,.65);box('roofTrim',x,2.8,-32,.52,5.6,.65)}
  sign(name,0,7.1,-3.52,18,.86)
  for(const x of [-17,17]){box('wood',x,.75,-26,8,1.5,1.05);sign(x<0?'TICKETS':'WAITING HALL',x,3.0,-27.2,5.8,.7)}
  for(let x=-21;x<=21;x+=7)box('lamp',x,h-.08,-18,.12,.06,20)
  sign('PLATFORMS 1–4',0,4.7,-31.5,9,.68,Math.PI)
 }
 // Grade-separated footbridge over all three running tracks. The stair
 // treads and rail posts are separate solid pieces, not painted steps.
 const b=INTERCITY_BRIDGE
 box('stone',b.x,b.height-.16,(b.front+b.back)/2,b.halfWidth*2,.32,b.front-b.back)
 // Tall, continuous safety barriers close the ends. West-side gaps align
 // only with stairs; the roof clears every guard and landing entrance.
 for(const z of [b.back,b.front])for(const y of [.52,1.08])box('steel',b.x,b.height+y,z,b.halfWidth*2,.09,.09)
 for(const z of [b.back,b.front])for(const x of [b.x-b.halfWidth,b.x,b.x+b.halfWidth])pole('steel',x,b.height+.54,z,.065,1.08)
 box('roof',b.x,b.height+3.26,(b.back+b.front)/2,3.12,.16,b.front-b.back+.35)
 box('ceiling',b.x,b.height+3.11,(b.back+b.front)/2,3.04,.10,b.front-b.back+.15)
 for(let z=b.back+3;z<b.front;z+=5){box('lamp',b.x,b.height+3.02,z,.16,.10,3.6);pole('steel',b.x+b.halfWidth,b.height+1.6,z,.07,3.2)}
 for(const side of [-1,1]){const x=b.x+side*b.halfWidth;const spans=side>0?[[b.back,b.front]]:[...INTERCITY_PLATFORMS.slice().reverse().flatMap((p,i,all)=>i===0?[[b.back,p.z-1.32],[p.z+1.32,all[i+1].z-1.32]]:i===all.length-1?[[p.z+1.32,b.front]]:[[p.z+1.32,all[i+1].z-1.32]])];for(const [z0,z1] of spans){if(z1-z0<.05)continue;for(const y of [.52,1.08])box('steel',x,b.height+y,(z0+z1)/2,.09,.08,z1-z0);for(let z=z0;z<=z1;z+=2.3)pole('steel',x,b.height+.48,z,.07,.96)}}
 for(const p of INTERCITY_PLATFORMS){
  const n=34,dx=(b.stairEnd-b.stairStart)/n,dy=(b.height-p.height)/n
  for(let i=0;i<n;i++){const h=p.height+(i+1)*dy;box('stone',b.stairStart+(i+.5)*dx,h-.10,p.z,dx+.014,.2,2.64)}
  for(const side of [-1,1]){const z=p.z+side*1.32;for(const y of [.50,1.08])beam('steel',[b.stairStart,p.height+y,z],[b.stairEnd,b.height+y,z],.07,.07);for(let i=0;i<=8;i++){const f=i/8;pole('steel',b.stairStart+(b.stairEnd-b.stairStart)*f,p.height+(b.height-p.height)*f+.51,z,.045,1.02)}}
 }
 sign('FOOTBRIDGE · PLATFORMS 1–4',b.x,b.height+1.8,b.front-.25,5.7,.66)
 for(const {geo,mat,items,n} of batches.values()){const m=new THREE.InstancedMesh(geo,mat,items.length);m.name=n==='steel'?'Steel rail / grounded structure':n;items.forEach((v,i)=>m.setMatrixAt(i,v));m.computeBoundingSphere();root.add(m)}
 const trains=[];if(parked){for(const [type,track] of [['blue',0],['vande',1],['private',2]]){const model=makeIntercityTrain(type==='private'?'blue':type,{driverCab:type==='private'});if(type==='private')model.root.name='Private Blue Sleeper · Platform 3';model.root.position.set(0,0,INTERCITY_TRACKS[track].z);model.root.rotation.y=Math.PI/2;model.setDoors(type==='private'?0:1,-1);root.add(model.root);trains.push({type,track,model})}}
 const civic=makeRailwayCivicLandmark(terminal?TERMINAL_CIVIC:GRAND_CENTRAL_CIVIC);if(terminal)civic.root.position.y=INTERCITY_TERMINAL_FORECOURT.height;root.add(civic.root)
 root.position.y=height
 return {root,trains,civic,platforms:INTERCITY_PLATFORMS,tracks:INTERCITY_TRACKS,signs,fareGates,setFareGate,release(){for(const t of trains)t.model.release();civic.release();root.removeFromParent();for(const m of mats.values())m.dispose();for(const m of gateLights)m.dispose();for(const t of textures)t.dispose();for(const g of geos)g.dispose();for(const o of root.children)if(o.isGroup)o.traverse(m=>{if(m.isMesh&&m.material.map)m.material.dispose()})}}
}
