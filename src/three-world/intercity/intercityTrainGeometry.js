import {makeVandeNoseGeometry} from './vandeNoseGeometry.js'
import {buildModernLocomotiveFace} from './locomotiveExterior.js'
import {RAIL_CROWN_Y} from './railTrackProfile.js'
import * as THREE from 'three'
import {makePrivateRailCockpit} from './privateRailCockpit.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {TRAIN_TYPES,INTERCITY_BODY_HALF,INTERCITY_FLOOR,INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,INTERCITY_CAR_HALF,INTERCITY_CAR_LENGTH,INTERCITY_BAY_CENTERS,PRIVATE_CAB_DOOR_Z,PRIVATE_CAB_DOOR_HALF,sleeperBerths,trainFurniture} from './intercityTrainLayout.js'
const cube=new THREE.BoxGeometry(),rounded=new RoundedBoxGeometry(1,1,1,3,.11),furnitureRound=new RoundedBoxGeometry(1,1,1,2,.11),detailRound=new RoundedBoxGeometry(1,1,1,1,.11),wheel=new THREE.CylinderGeometry(1,1,1,16),carriageSignGeo=new THREE.PlaneGeometry(.64,.20)
const metallic=(color,metalness=.45,roughness=.36)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
export function makeIntercityTrain(type='blue',{driverCab=false}={}){
 const spec=TRAIN_TYPES[type];if(!spec)throw new Error('unknown train')
 const classic=type==='blue',privateCab=classic&&driverCab,root=new THREE.Group();root.name=spec.name
 const m={body:metallic(spec.color,.32,.28),accent:metallic(spec.accent,.38,.31),roof:metallic(classic?0xa4aaa7:0xf1f1ef,.46,.28),black:metallic(0x22292d,.6,.36),steel:metallic(0xb8c5c9,.75,.27),floor:metallic(0x5c605e,.08,.82),wall:metallic(classic?0xe5e1d3:0xf0eee7,.08,.53),seat:metallic(classic?0x356087:0xd8c8b1,.08,.65),bunk:metallic(0x2e5278,.04,.74),lamp:new THREE.MeshBasicMaterial({color:0xfff0ce}),tail:new THREE.MeshBasicMaterial({color:0xc3232b}),rubber:metallic(0x383d40,.15,.83),darkGlass:new THREE.MeshPhysicalMaterial({color:0x203942,metalness:.16,roughness:.21,clearcoat:.55}),glass:new THREE.MeshPhysicalMaterial({color:0x7997a7,transparent:true,opacity:.24,roughness:.16,side:THREE.DoubleSide,depthWrite:false})}
 let cockpit=null
 const labelTextures=[],labelMaterials=[]
 const allDoors=[],cabDoors=[],cars=[],furniture=trainFurniture(type),berths=classic?sleeperBerths():[],H=INTERCITY_CAR_HALF,W=INTERCITY_BODY_HALF*2
 const box=(g,mat,x,y,z,w,h,d,round=false,name='')=>{const geo=round?(Math.max(w,h,d)>5?rounded:/upholstered seat|seat back|mattress|pillow|headrest/i.test(name)?furnitureRound:detailRound):cube;const o=new THREE.Mesh(geo,m[mat]);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 function batch(g){const groups=new Map();for(const o of g.children.slice()){if(!o.isMesh)continue;const k=o.geometry.uuid+o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}for(const a of groups.values()){if(a.length<3)continue;const p=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);p.name=a[0].name;for(let i=0;i<a.length;i++){a[i].updateMatrix();p.setMatrixAt(i,a[i].matrix);a[i].removeFromParent()}p.computeBoundingSphere();g.add(p)}}
 // Keep logical leaf pivots and their independent door API, but render
 // repeating components in coach-local instance batches. Each physical
 // skin, glass pane, gasket and handle retains its original geometry and
 // material; updating one door modifies only its own instance matrices.
 const doorMatrix=new THREE.Matrix4()
 function batchPassengerDoors(body){
  const buckets=new Map(),leaves=allDoors.filter(d=>d.panel.parent===body)
  for(const d of leaves){
   d.panel.updateMatrix();d.instances=[]
   for(const part of d.panel.children.slice()){
    if(!part.isMesh)continue
    part.updateMatrix()
    const key=part.geometry.uuid+part.material.uuid
    if(!buckets.has(key))buckets.set(key,{geometry:part.geometry,material:part.material,name:part.name,items:[]})
    buckets.get(key).items.push({door:d,local:part.matrix.clone()});part.removeFromParent()
   }
  }
  for(const {geometry,material,name,items} of buckets.values()){
   const batchMesh=new THREE.InstancedMesh(geometry,material,items.length);batchMesh.name='Sliding passenger doors · '+(name||Object.keys(m).find(k=>m[k]===material))
   batchMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
   items.forEach(({door:d,local},index)=>{
    d.instances.push({mesh:batchMesh,index,local})
    batchMesh.setMatrixAt(index,doorMatrix.multiplyMatrices(d.panel.matrix,local))
   })
   // Conservative motion bound: every instance retains identical size and
   // can slide at most 0.98 m longitudinally inside its coach.
   batchMesh.computeBoundingSphere();batchMesh.boundingSphere.radius+=1
   batchMesh.computeBoundingBox();batchMesh.boundingBox.min.z-=1;batchMesh.boundingBox.max.z+=1
   body.add(batchMesh)
  }
 }
 // Wheel tread contacts the shared running rail crown; the thin inner
 // flange extends below it without penetrating the passenger floor.
 function wheelset(g,side,z){
  const axleY=RAIL_CROWN_Y+.21
  function part(mat,x,r,width,name){const o=new THREE.Mesh(wheel,m[mat]);o.rotation.z=Math.PI/2;o.scale.set(r,width,r);o.position.set(x,axleY,z);o.name=name;g.add(o)}
  part('black',side*.838,.21,.19,'Rail-contact steel wheel tread')
  part('steel',side*.744,.232,.048,'Inboard guide flange')
  part('steel',side*.944,.154,.065,'Polished wheel rim')
  part('black',side*.982,.071,.055,'Wheel journal hub')
  return axleY
 }
 function bogie(g,z,locomotive=false){
  const k=locomotive?[-.80,0,.80]:[-.72,.72],y=RAIL_CROWN_Y+.21
  box(g,'black',0,.61,z,1.32,.22,locomotive?2.72:2.16,true,'Cast bogie cross-member')
  for(const side of [-1,1]){
   box(g,'black',side*1.08,.70,z,.26,.16,locomotive?2.66:2.08,true,'Bogie sideframe')
   box(g,'steel',side*1.14,.78,z,.13,.065,.44,true,'Bogie bolster plate')
   for(const off of k){
    const zz=z+off;wheelset(g,side,zz)
    box(g,'black',side*1.10,y,zz,.18,.15,.20,true,'Axlebox bearing')
    for(let i=0;i<3;i++)box(g,'steel',side*1.14,y+.075+i*.035,zz,.22,.019,.195,true,'Leaf spring pack')
    box(g,'black',side*1.03,y+.10,zz+.24,.09,.16,.11,true,'Brake cylinder')
    box(g,'steel',side*1.05,y+.026,zz+.18,.045,.04,.30,false,'Brake pull rod')
    if(side===-1)box(g,'steel',0,y,zz,1.76,.085,.085,true,'Solid wheel axle')
   }
  }
 }
 function carriageSigns(body,car){
  const code=(classic?'S':'C')+(car+1);body.userData.carriageLabel=code
  let material=m.black
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=256;c.height=96;const ctx=c.getContext('2d')
   if(ctx){ctx.fillStyle=classic?'#143e66':'#eee9dd';ctx.fillRect(0,0,256,96);ctx.strokeStyle=classic?'#c8dded':'#21313a';ctx.lineWidth=5;ctx.strokeRect(4,4,248,88);ctx.fillStyle=classic?'#f2f5fb':'#172b34';ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(code,128,50);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;labelTextures.push(tex);material=new THREE.MeshBasicMaterial({map:tex,side:THREE.FrontSide});labelMaterials.push(material)}
  }
  for(const side of [-1,1])for(const doorZ of INTERCITY_DOORS){
   const zz=doorZ-Math.sign(doorZ)*1.38;box(body,'black',side*(INTERCITY_BODY_HALF+.078),1.55,zz,.045,.245,.70,false,'Fixed carriage identification plaque')
   const sign=new THREE.Mesh(carriageSignGeo,material);sign.position.set(side*(INTERCITY_BODY_HALF+.105),1.55,zz);sign.rotation.y=side*Math.PI/2;sign.name='Carriage '+code+' · passenger door sign';body.add(sign)
  }
 }
 function bayWall(g,side,z0,z1){
  if(z1<=z0)return;const z=(z0+z1)/2,len=z1-z0,x=side*INTERCITY_BODY_HALF
  box(g,'body',x,1.33,z,.105,.82,len);box(g,'accent',x,1.76,z,.112,.10,len);box(g,'body',x,3.25,z,.13,.62,len)
  const central=z0<0&&z1>0,n=classic&&central?INTERCITY_BAY_CENTERS.length*2:Math.max(1,Math.round(len/1.30))
  if(classic&&central){g.userData.compartmentWindowPanes??={};g.userData.compartmentWindowPanes[side]=n}
  for(let i=0;i<n;i++){const w=len/n,zz=z0+(i+.5)*w
   for(const yy of [1.79,3.11])box(g,'black',x,yy,zz,.112,.065,w-.11);for(const q of [-1,1])box(g,'black',x,2.45,zz+q*(w/2-.07),.112,1.37,.07)
   box(g,'glass',x+side*.061,2.45,zz,.048,1.28,w-.22,false,'Flush tinted double glazing');for(const yy of [1.82,3.08])box(g,'steel',x+side*.069,yy,zz,.022,.023,w-.17,false,'Polished window sash edge')
   box(g,'body',x,2.44,zz-w/2,.13,1.48,.11)
   if(classic)for(const yy of [2.12,2.38,2.64])box(g,'steel',x+side*.092,yy,zz,.035,.033,w-.20)
   else box(g,'accent',x+side*.08,3.05,zz,.04,.075,w-.1)
  }
 }
 function door(g,side,z){
  const x=side*INTERCITY_BODY_HALF
  for(const off of [-1,1])box(g,'steel',x,2.05,z+off,.13,2.26,.11,true,'Sliding door frame')
  box(g,'steel',x,3.19,z,.13,.13,2.14,true,'Door lintel')
  box(g,'body',x,3.40,z,.13,.34,2.04,false,'Solid header panel connected to roof')
  for(const q of [-1,1])box(g,'black',x,2.03,z+q*.924,.13,2.23,.045,false,'Sealed door jamb')
  for(const dir of [-1,1]){const panel=new THREE.Group(),base=z+dir*.48;panel.position.set(x,0,base);panel.name='Sliding passenger door';g.add(panel);box(panel,'body',0,1.44,0,.105,1.04,.94);box(panel,'body',0,2.98,0,.105,.26,.94);for(const edge of [-1,1])box(panel,'body',0,2.45,edge*.43,.105,1.0,.084);box(panel,'glass',0,2.45,0,.045,.78,.77);box(panel,'accent',side*.066,1.40,0,.024,.13,.93);box(panel,'rubber',side*.064,2.04,dir*.461,.018,2.05,.027,false,'Door weather seal');box(panel,'steel',side*.083,1.88,dir*.34,.055,.20,.037,true,'Recessed door handle');allDoors.push({panel,side,base,dir,trainLocalZ:g.position.z+z,amount:0})}
  box(g,'steel',x,INTERCITY_FLOOR-.025,z,.38,.07,2.04,false,'Flush doorway threshold')
 }
 // Number plaques are real geometry, batched with the existing coach
 // materials (no per-seat texture or new material/draw call).
 function numberPlaque(g,n,x,y,z,face){
  g.userData.numberedPlacards??=[];g.userData.numberedPlacards.push(n)
  const digits=String(n),w=.07*digits.length+.065
  const axes=face!=='z'?{wx:.035,wz:w}:{wx:w,wz:.035}
  box(g,'black',x,y,z,axes.wx,.115,axes.wz,false,'Number plaque')
  const segs=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abfgcd']
  const parts={a:[0,.035,.043,.009],b:[.022,.017,.009,.035],c:[.022,-.017,.009,.035],d:[0,-.035,.043,.009],e:[-.022,-.017,.009,.035],f:[-.022,.017,.009,.035],g:[0,0,.043,.009]}
  for(let i=0;i<digits.length;i++)for(const part of segs[Number(digits[i])]){
   const [u,v,ww,hh]=parts[part],offset=(i-(digits.length-1)/2)*.061+u
   box(g,'lamp',x+(face==='x'?.024:face==='-x'?-.024:offset),y+v,z+(face==='x'||face==='-x'?offset:.024),face!=='z'?.012:ww,hh,face!=='z'?ww:.012,false,'Berth number '+n)
  }
 }
 // Fixed lower berth supports are inside the existing furniture footprint.
 // Both the floor shoe and the frame intersect the visible steel post.
 function lowerBerthSupports(body,car){
  const supports=new THREE.Group();supports.name='Grounded lower berth supports';body.add(supports)
  for(const f of berths.filter(v=>v.car===car&&v.tier===0)){
   const z=f.z-INTERCITY_CAR_OFFSETS[car]
   const points=f.side==='main'?[[f.x-.64,z],[f.x+.64,z]]:[[f.x,z-.68],[f.x,z+.68]]
   for(const [x,zz] of points){
    box(supports,'black',x,INTERCITY_FLOOR+.019,zz,.23,.044,.26,false,'Seated berth floor shoe')
    box(supports,'steel',x,INTERCITY_FLOOR+.195,zz,.125,.34,.18,false,'Solid lower berth pedestal')
   }
  }
  batch(supports)
 }
 function seats(g,car){
  if(classic){
   for(const f of berths.filter(v=>v.car===car)){
    const z=f.z-INTERCITY_CAR_OFFSETS[car],x=f.x,y=INTERCITY_FLOOR+f.level,main=f.side==='main',w=main?1.71:.71,d=main?.64:2.15
    box(g,'steel',x,y-.075,z,w+.04,.11,d+.03,false,'Sleeper berth frame')
    box(g,'bunk',x,y,z,w,.135,d,true,'Blue sleeper mattress')
    box(g,'wall',main?x-.62:x,y+.08,main?z:z-.80,main?.32:.62,.15,main?.54:.37,true,'White sleeper pillow')
    if(f.tier>0){
     if(main)box(g,'steel',x,y+.14,z+(z>INTERCITY_BAY_CENTERS[f.bay]?-.28:.28),w-.23,.048,.04,true,'Upper berth safety rail')
     else box(g,'steel',x-.31,y+.15,z,.045,.25,d-.25,true,'Side upper safety rail')
    }
    numberPlaque(g,f.number,main?x+w/2+.018:x-.37,y-.065,z,main?'x':'-x')
   }
   for(const bay of INTERCITY_BAY_CENTERS){
    // Partition and berth ladders are recessed into the compartment,
    // outside the entire continuous passenger corridor.
    for(const dz of [-1.25,1.25]){
     box(g,'wall',-1.46,2.35,bay+dz,.74,2.71,.065,false,'Sleeper compartment divider')
     for(const xx of [-.57,-.32])box(g,'steel',xx,2.21,bay+dz,.042,2.45,.055,true,'Recessed main berth ladder')
     for(let k=0;k<6;k++)box(g,'steel',-.445,1.12+k*.32,bay+dz,.24,.045,.06,true,'Main ladder step')
    }
    for(const zz of [bay-.97,bay-1.16])box(g,'steel',1.25,2.19,zz,.042,2.44,.04,true,'Side berth ladder')
    for(let k=0;k<6;k++)box(g,'steel',1.25,1.13+k*.32,bay-1.065,.04,.043,.20,true,'Side ladder step')
    box(g,'steel',-1.7,2.97,bay,.18,.07,1.02,true,'Sleeper luggage shelf')
   }
  }else{
   for(const seat of furniture.filter(v=>v.car===car&&v.kind==='seat')){
    const z=seat.z-INTERCITY_CAR_OFFSETS[car],x=seat.x
    box(g,'black',x,INTERCITY_FLOOR+.21,z,.48,.41,.61,true,'Executive seat base')
    box(g,'seat',x,INTERCITY_FLOOR+.48,z,.56,.155,.74,true,'Champagne upholstered seat')
    box(g,'seat',x,INTERCITY_FLOOR+.91,z-.33,.56,.84,.17,true,'High reclining seat back')
    box(g,'wall',x,INTERCITY_FLOOR+1.31,z-.34,.48,.24,.19,true,'White headrest')
    for(const xx of [-.28,.28])box(g,'steel',x+xx,INTERCITY_FLOOR+.72,z,.045,.08,.57,true,'Seat armrest')
    numberPlaque(g,seat.number,x,INTERCITY_FLOOR+1.39,z-.23,'z')
   }
  }
 }
 // The executive cabin has usable overhead storage above each row. Keep
 // the inside edge beyond the aisle and existing ceiling light strips.
 // All dimensions are in final coach coordinates, after shell elevation.
 function overheadLuggageRacks(body){
  const rack=new THREE.Group();rack.name='Executive overhead luggage racks';body.add(rack)
  for(const side of [-1,1]){
   box(rack,'wall',side*1.52,3.35,0,.68,.07,15.2,false,'Continuous luggage tray')
   box(rack,'steel',side*1.18,3.40,0,.065,.13,15.2,true,'Rounded luggage retention lip').geometry=detailRound
   box(rack,'wall',side*1.85,3.43,0,.055,.21,15.2,false,'Back luggage shelf rail')
   for(const z of [-7.35,-4.90,-2.45,0,2.45,4.90,7.35]){
    // Wall and ceiling supports overlap the actual tray and upper liner.
    box(rack,'black',side*1.86,3.52,z,.075,.35,.12,false,'Seated wall bracket')
    box(rack,'steel',side*1.21,3.61,z,.055,.43,.065,false,'Ceiling luggage hanger')
    box(rack,'steel',side*1.21,3.84,z,.16,.09,.14,false,'Ceiling luggage anchor')
   }
   for(const z of [-7.57,7.57])box(rack,'steel',side*1.52,3.43,z,.68,.16,.065,true,'Rounded luggage rack end')
  }
  batch(rack)
 }
 function raiseShell(g){const map=y=>y<=1.5?y:1.5+(y-1.5)*1.22;const walk=(o)=>{if(o.isMesh){if([cube,rounded,furnitureRound,detailRound,wheel,carriageSignGeo].includes(o.geometry)){if(o.position.y<=1.5&&o.position.y+o.scale.y/2<=1.5)return;const a=o.position.y-o.scale.y/2,b=o.position.y+o.scale.y/2;o.position.y=(map(a)+map(b))/2;o.scale.y=map(b)-map(a)}else{const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,map(p.getY(i)));p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()}}else for(const c of o.children)walk(c)};walk(g)}
 function pantograph(g,z=0){
  box(g,'black',0,4.35,z,1.70,.15,2.88,true,'Electric roof equipment enclosure')
  for(const side of [-1,1]){const x=side*.42;for(const [zz,yy,rot] of [[z-.44,4.70,-.60],[z+.44,4.70,.60]]){const rod=box(g,'steel',x,yy,zz,.055,.94,.06,false,'Pantograph lower linkage');rod.rotation.x=rot}
   for(const [zz,yy,rot] of [[z-.33,5.07,.58],[z+.33,5.07,-.58]]){const rod=box(g,'steel',x,yy,zz,.055,.95,.06,false,'Pantograph upper linkage');rod.rotation.x=rot}}
  box(g,'steel',0,5.53,z,1.45,.06,.19,false,'Overhead contact strip')
 }
 for(let i=0;i<5;i++){
  const body=new THREE.Group();body.name=spec.name+' · '+(classic?'S':'C')+(i+1);body.position.z=INTERCITY_CAR_OFFSETS[i];root.add(body);cars.push(body)
  if(classic&&i===4){
   body.name='Blue electric locomotive'
   if(!privateCab)box(body,'body',0,2.08,0,W-.02,2.87,INTERCITY_CAR_LENGTH-.2,true,'Electric locomotive body')
   else{
    // Only the dedicated driving copy opens the foremost cab envelope; the
    // standard passenger locomotive and all four numbered coaches are intact.
    box(body,'body',0,2.08,-2.02,W-.02,2.87,17.75,true,'Electric locomotive engine housing')
    box(body,'floor',0,INTERCITY_FLOOR-.075,8.91,W-.11,.15,4.06,false,'Private cab floor')
    box(body,'wall',0,2.22,6.96,W-.12,2.56,.12,false,'Cab engine bulkhead')
    for(const side of [-1,1]){
     const x=side*(INTERCITY_BODY_HALF-.04)
     // Split the actual shell around the driver access doorway. The leaf
     // slides rearward outside the body and its boarding tread extends
     // toward the adjacent platform only while the doorway is open.
     const low=PRIVATE_CAB_DOOR_Z-PRIVATE_CAB_DOOR_HALF,high=PRIVATE_CAB_DOOR_Z+PRIVATE_CAB_DOOR_HALF
     for(const [a,b] of [[6.90,low],[high,H-.43]])box(body,'body',x,1.34,(a+b)/2,.12,.84,b-a,false,'Cab side sill')
     for(const z of [low,high])box(body,'steel',x,2.06,z,.13,2.20,.055,false,'Driver door jamb')
     const panel=new THREE.Group();panel.position.set(side*(INTERCITY_BODY_HALF+.015),0,PRIVATE_CAB_DOOR_Z);panel.name='Working engine cab access door';body.add(panel)
     box(panel,'body',0,1.35,0,.10,.84,PRIVATE_CAB_DOOR_HALF*2-.045,false,'Cab access door lower panel')
     box(panel,'body',0,3.19,0,.10,.24,PRIVATE_CAB_DOOR_HALF*2-.045,false,'Cab access door upper frame')
     for(const q of [-1,1])box(panel,'body',0,2.38,q*.48,.10,1.26,.105,false,'Cab door vertical frame')
     box(panel,'glass',0,2.40,0,.048,1.23,.90,false,'Driver door tinted glazing')
     box(panel,'accent',side*.061,1.75,0,.025,.10,1.03,false,'Door livery band')
     box(panel,'steel',side*.08,1.92,.36,.05,.22,.075,true,'Driver door latch')
     const step=box(body,'steel',side*(INTERCITY_BODY_HALF-.02),INTERCITY_FLOOR-.025,PRIVATE_CAB_DOOR_Z,.10,.05,.94,false,'Retractable engine boarding tread')
     cabDoors.push({panel,step,side,base:PRIVATE_CAB_DOOR_Z,amount:0})

     box(body,'body',x,3.38,(6.90+H-.43)/2,.12,.38,H-.43-6.90,false,'Cab side header')
     for(const z of [7.04,8.7])box(body,'body',x,2.55,z,.14,1.58,.18,false,'Cab structural window pillar')
     for(const z of [9.76])box(body,'glass',x,2.55,z,.055,1.38,1.51,false,'Cab side window')
    }
    box(body,'glass',0,2.52,H-.065,2.66,1.48,.045,false,'Clear forward windscreen')
    // Single panoramic forward pane. The new charcoal cockpit trim and
    // 3D controls are added after shell elevation in final cab coordinates.
    for(const x of [0,-1.13]){
     box(body,'black',x,1.12,8.37,.48,.39,.56,true,'Cab swivel pedestal')
     box(body,'seat',x,1.38,8.37,.66,.15,.65,true,'Driver seat cushion')
     box(body,'seat',x,1.73,8.06,.66,.73,.22,true,'Driver seat back')
    }
   }
   if(!privateCab)box(body,'accent',0,2.03,0,W+.04,.32,INTERCITY_CAR_LENGTH-.15,true,'Ivory locomotive waist stripe')
   else{
    box(body,'accent',0,2.03,-2.02,W+.04,.32,17.75,true,'Ivory locomotive waist stripe')
    for(const side of [-1,1])box(body,'accent',side*INTERCITY_BODY_HALF,2.03,8.92,.04,.12,4.02,false,'Cab ivory waist stripe')
   }
   box(body,'black',0,.65,0,1.20,.41,INTERCITY_CAR_LENGTH-.6,true,'Locomotive steel frame')
   for(const side of [-1,1]){
    for(const z of [-4.1,0,4.1]){
     box(body,'black',side*(INTERCITY_BODY_HALF+.008),2.71,z,.036,.89,3.35,false,'Recessed radiator grille housing')
     for(let row=0;row<7;row++)box(body,'rubber',side*(INTERCITY_BODY_HALF+.034),2.36+row*.114,z,.035,.066,3.18,false,'Ventilation horizontal louvre')
     for(const q of [-1,1])box(body,'steel',side*(INTERCITY_BODY_HALF+.055),2.71,z+q*1.68,.025,.88,.04,false,'Radiator grille surround')
     for(const dz of [-.78,.78])box(body,'black',side*(INTERCITY_BODY_HALF+.057),2.71,z+dz,.036,.83,.04,false,'Grille separator')
    }
    for(const z of privateCab?[-7.5]:[-7.5,7.5])box(body,'glass',side*(INTERCITY_BODY_HALF+.02),2.67,z,.07,1.0,1.3,true,'Driver side window')
    for(const z of [-5.5,0,5.5])box(body,'steel',side*(INTERCITY_BODY_HALF+.015),1.42,z,.035,.88,.035,false,'Flush engine maintenance seam');for(const z of [-7.6,6.5])box(body,'black',side*(INTERCITY_BODY_HALF+.045),1.18,z,.065,.30,.26,true,'Maintenance step recess')
   }
   for(const zz of [-7.3,7.3])bogie(body,zz,true)
   raiseShell(body);pantograph(body,0);buildModernLocomotiveFace(body,{privateCab,materials:m,halfLength:H,halfWidth:INTERCITY_BODY_HALF});batch(body);if(privateCab)cockpit=makePrivateRailCockpit(body);continue
  }
  box(body,'floor',0,INTERCITY_FLOOR-.075,0,W-.12,.15,INTERCITY_CAR_LENGTH-.08,false,'Solid accessible floor')
  box(body,'black',0,.64,0,1.23,.36,INTERCITY_CAR_LENGTH-.5,true,'Rail underframe')
  for(const side of [-1,1])box(body,'accent',side*(INTERCITY_BODY_HALF-.055),.93,0,.11,.18,INTERCITY_CAR_LENGTH-.15,true,'Coach lower skirt')
  box(body,'roof',0,3.67,0,W,.27,INTERCITY_CAR_LENGTH-.14,true,'Rounded coach roof')
  box(body,'wall',0,3.47,0,W-.22,.08,INTERCITY_CAR_LENGTH-.46,true,'Interior ceiling')
  for(const side of [-1,1]){box(body,'lamp',side*.88,3.40,0,.11,.045,INTERCITY_CAR_LENGTH-1,true,'Warm continuous interior lighting')
   let edge=-H+.06;for(const z of INTERCITY_DOORS){bayWall(body,side,edge,z-1.02);door(body,side,z);edge=z+1.02}bayWall(body,side,edge,H-.06)
  }
  for(const zz of [-7,7])bogie(body,zz)
  // Flush lower equipment boxes and visible coach undercarriage piping
  // remain below the solid passenger flooring and outside the walk area.
  for(const z of [-3.6,3.6])box(body,'black',0,.62,z,2.45,.27,2.1,true,'Underfloor equipment enclosure')
  for(const side of [-1,1])box(body,'steel',side*1.27,.64,0,.075,.06,11.8,false,'Underframe continuous brake pipe')

  for(const side of [-1,1]){
   const end=side*(H-.08)
   const expressTip=!classic&&((i===0&&side<0)||(i===4&&side>0))
   // An end nose extends past the coach bulkhead; carry the exposed
   // coupler head beneath it, within the original nose envelope.
   box(body,'black',0,.61,end+side*(expressTip?.55:0),1.05,.22,expressTip?1.30:.38,true,'Connected coach coupler')
   box(body,'steel',0,.64,end+side*(expressTip?1.20:0),.60,.17,.49,true,'Coupler steel head')
   if(i===0&&side<0||i===4&&side>0||classic&&i===3&&side>0){
    // Distinct front/rear express nose or blue conventional end face with
    // open cab glazing, not an opaque box placed across the passenger aisle.
    box(body,classic?'body':'accent',0,2.06,end,W-.06,2.4,.12,true,'Train end bulkhead')
    if(classic)box(body,'black',0,2.59,end+side*.07,2.24,1.04,.12,true,'Dark front windscreen')
    for(const x of [-.98,.98])box(body,side<0?'tail':'lamp',x,1.47,end+side*.13,.32,.28,.08,true,side<0?'Tail marker':'Headlamp')
    if(!classic){
     const nose=makeVandeNoseGeometry(end,side)
     for(const [key,mat,name] of [['body','body','Aerodynamic Vande Bharat tapered nose'],['seal','black','Conformal Vande windscreen gasket'],['glass','darkGlass','Conformal Vande panoramic windscreen']]){
      const mesh=new THREE.Mesh(nose[key],m[mat]);mesh.name=name;body.add(mesh)
     }
     box(body,'accent',0,1.19,end+side*1.12,2.12,.29,.15,true,'Orange nose accent')
     for(const xx of [-.55,.55])box(body,side<0?'tail':'lamp',xx,1.42,end+side*1.43,.42,.16,.075,true,side<0?'Express red tail marker':'Express headlamp')
    }
   }else{
    for(const x of [-1.52,1.52])box(body,'wall',x,2.10,end,.76,2.35,.21,true,'Inter-coach gangway surround')
    box(body,'black',0,3.31,end,W-.07,.24,.21,true,'Gangway ceiling')
    // The articulated bridge is positioned between actual coach poses below.
   }
  }
  raiseShell(body);if(!classic&&i===2)pantograph(body,0);seats(body,i);if(classic)lowerBerthSupports(body,i);else overheadLuggageRacks(body);carriageSigns(body,i);batch(body);batchPassengerDoors(body)
 }
 // Each door-to-door vestibule has one moving connector, rather than
 // two overlapping independently rotating plates. Its floor stays flush
 // with both coaches even where their rail poses differ on a bend.
 const couplings=[];for(let i=0;i<4;i++){const g=new THREE.Group();g.name='Articulated train coupling '+(i+1);root.add(g);const bar=box(g,'steel',0,.70,0,.31,.145,1,true,'Continuous automatic coupler shank');const hose=box(g,'rubber',-.24,.61,0,.075,.075,1,true,'Brake line coupling');couplings.push({g,bar,hose})}
 const gangways=[],a=new THREE.Vector3(),b=new THREE.Vector3(),delta=new THREE.Vector3()
 for(let i=0;i<(classic?3:4);i++){
  const g=new THREE.Group();g.name='Articulated enclosed gangway '+(i+1);root.add(g)
  const floor=box(g,'steel',0,INTERCITY_FLOOR-.035,0,2.16,.06,1,false,'Continuous gangway floor')
  const roof=box(g,'black',0,3.86,0,2.31,.12,1,false,'Gangway roof')
  const walls=[-1,1].map(side=>box(g,'black',side*1.13,2.35,0,.13,2.88,1,false,'Enclosed rubber gangway side'))
  gangways.push({g,floor,roof,walls})
 }
 function updateGangways(){
  for(let i=0;i<couplings.length;i++){const {g,bar,hose}=couplings[i],one=cars[i],two=cars[i+1];a.set(0,0,H-.25).applyQuaternion(one.quaternion).add(one.position);b.set(0,0,-H+.25).applyQuaternion(two.quaternion).add(two.position);delta.subVectors(b,a);g.position.copy(a).addScaledVector(delta,.5);g.rotation.y=Math.atan2(delta.x,delta.z);bar.scale.z=Math.max(.48,delta.length()+.12);hose.scale.z=bar.scale.z}
  for(let i=0;i<gangways.length;i++){
   const {g,floor,roof,walls}=gangways[i],one=cars[i],two=cars[i+1]
   a.set(0,0,H-.30).applyQuaternion(one.quaternion).add(one.position)
   b.set(0,0,-H+.30).applyQuaternion(two.quaternion).add(two.position)
   delta.subVectors(b,a);g.position.copy(a).addScaledVector(delta,.5);g.rotation.y=Math.atan2(delta.x,delta.z)
   const length=Math.max(.60,delta.length()+.12);floor.scale.z=length;roof.scale.z=length;for(const wall of walls)wall.scale.z=length
  }
 }
 updateGangways()
 function setCabDoors(amount,side=-1){
  amount=Math.max(0,Math.min(1,Number.isFinite(amount)?amount:0))
  for(const d of cabDoors){const f=d.side===side?amount:0;d.amount=f;d.panel.position.z=d.base-1.04*f;d.step.scale.x=.10+f*.28;d.step.position.x=d.side*(INTERCITY_BODY_HALF-.02+f*.13)}
 }
 function setDoorLeaf(d,amount){
  const next=Math.max(0,Math.min(1,Number.isFinite(amount)?amount:0))
  if(next===d.amount)return
  d.amount=next;d.panel.position.z=d.base+d.dir*.98*d.amount;d.panel.updateMatrix()
  for(const {mesh,index,local} of d.instances??[]){mesh.setMatrixAt(index,doorMatrix.multiplyMatrices(d.panel.matrix,local));mesh.instanceMatrix.needsUpdate=true}
 }
 function setDoors(amount,side=1){for(const d of allDoors)setDoorLeaf(d,d.side===side?amount:0)}
 function doorAt(side,trainLocalZ){const matches=allDoors.filter(d=>d.side===side&&Math.abs(d.trainLocalZ-trainLocalZ)<.15);return matches}
 function setPassengerDoor(amount,side,trainLocalZ){const leaves=doorAt(side,trainLocalZ);for(const d of leaves)setDoorLeaf(d,amount);return leaves.length===2}
 function passengerDoorAmount(side,trainLocalZ){const leaves=doorAt(side,trainLocalZ);return leaves.length===2?Math.min(...leaves.map(d=>d.amount)):0}
 setDoors(0);setCabDoors(0)
 return {root,cars,driverCab:privateCab?{car:4,x:0,y:2.86,z:8.65}:null,cockpit,furniture,gangways,couplings,updateGangways,doors:allDoors,cabDoors,setDoors,setCabDoors,setPassengerDoor,passengerDoorAmount,release(){cockpit?.release();root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh&&![cube,rounded,furnitureRound,detailRound,wheel,carriageSignGeo].includes(o.geometry))o.geometry.dispose()});for(const mat of Object.values(m))mat.dispose();for(const t of labelTextures)t.dispose();for(const mat of labelMaterials)mat.dispose()}}
}
