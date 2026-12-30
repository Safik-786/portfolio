import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {TRAIN_TYPES,INTERCITY_BODY_HALF,INTERCITY_FLOOR,INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,INTERCITY_CAR_HALF,INTERCITY_CAR_LENGTH,INTERCITY_BAY_CENTERS,sleeperBerths,trainFurniture} from './intercityTrainLayout.js'
const cube=new THREE.BoxGeometry(),rounded=new RoundedBoxGeometry(1,1,1,3,.11),furnitureRound=new RoundedBoxGeometry(1,1,1,2,.11),detailRound=new RoundedBoxGeometry(1,1,1,1,.11),wheel=new THREE.CylinderGeometry(1,1,1,16)
const metallic=(color,metalness=.45,roughness=.36)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
export function makeIntercityTrain(type='blue',{driverCab=false}={}){
 const spec=TRAIN_TYPES[type];if(!spec)throw new Error('unknown train')
 const classic=type==='blue',privateCab=classic&&driverCab,root=new THREE.Group();root.name=spec.name
 const m={body:metallic(spec.color,.32,.28),accent:metallic(spec.accent,.38,.31),roof:metallic(classic?0xa4aaa7:0xf1f1ef,.46,.28),black:metallic(0x22292d,.6,.36),steel:metallic(0xb8c5c9,.75,.27),floor:metallic(0x5c605e,.08,.82),wall:metallic(classic?0xe5e1d3:0xf0eee7,.08,.53),seat:metallic(classic?0x356087:0xd8c8b1,.08,.65),bunk:metallic(0x2e5278,.04,.74),lamp:new THREE.MeshBasicMaterial({color:0xfff0ce}),glass:new THREE.MeshPhysicalMaterial({color:0x7997a7,transparent:true,opacity:.24,roughness:.16,side:THREE.DoubleSide,depthWrite:false})}
 const allDoors=[],cars=[],furniture=trainFurniture(type),berths=classic?sleeperBerths():[],H=INTERCITY_CAR_HALF,W=INTERCITY_BODY_HALF*2
 const box=(g,mat,x,y,z,w,h,d,round=false,name='')=>{const geo=round?(Math.max(w,h,d)>5?rounded:/upholstered seat|seat back|mattress|pillow|headrest/i.test(name)?furnitureRound:detailRound):cube;const o=new THREE.Mesh(geo,m[mat]);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 function batch(g){const groups=new Map();for(const o of g.children.slice()){if(!o.isMesh)continue;const k=o.geometry.uuid+o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}for(const a of groups.values()){if(a.length<3)continue;const p=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);p.name=a[0].name;for(let i=0;i<a.length;i++){a[i].updateMatrix();p.setMatrixAt(i,a[i].matrix);a[i].removeFromParent()}p.computeBoundingSphere();g.add(p)}}
 function bayWall(g,side,z0,z1){
  if(z1<=z0)return;const z=(z0+z1)/2,len=z1-z0,x=side*INTERCITY_BODY_HALF
  box(g,'body',x,1.33,z,.105,.82,len);box(g,'accent',x,1.76,z,.112,.10,len);box(g,'body',x,3.25,z,.13,.62,len)
  const central=z0<0&&z1>0,n=classic&&central?INTERCITY_BAY_CENTERS.length*2:Math.max(1,Math.round(len/1.30))
  if(classic&&central){g.userData.compartmentWindowPanes??={};g.userData.compartmentWindowPanes[side]=n}
  for(let i=0;i<n;i++){const w=len/n,zz=z0+(i+.5)*w
   for(const yy of [1.79,3.11])box(g,'black',x,yy,zz,.112,.065,w-.11);for(const q of [-1,1])box(g,'black',x,2.45,zz+q*(w/2-.07),.112,1.37,.07)
   box(g,'glass',x+side*.061,2.45,zz,.048,1.28,w-.22)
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
  for(const dir of [-1,1]){const panel=new THREE.Group(),base=z+dir*.48;panel.position.set(x,0,base);panel.name='Sliding passenger door';g.add(panel);box(panel,'body',0,1.44,0,.105,1.04,.94);box(panel,'body',0,2.98,0,.105,.26,.94);for(const edge of [-1,1])box(panel,'body',0,2.45,edge*.43,.105,1.0,.084);box(panel,'glass',0,2.45,0,.045,.78,.77);box(panel,'accent',side*.066,1.40,0,.024,.13,.93);allDoors.push({panel,side,base,dir})}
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
   box(g,'lamp',x+(face==='x'?.024:face==='-x'?-.024:offset),y+v,z+(face==='x'?offset:face==='-x'?-offset:.024),face!=='z'?.012:ww,hh,face!=='z'?ww:.012,false,'Berth number '+n)
  }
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
 function raiseShell(g){const map=y=>y<=1.5?y:1.5+(y-1.5)*1.22;const walk=(o)=>{if(o.isMesh){if([cube,rounded,furnitureRound,detailRound,wheel].includes(o.geometry)){if(o.position.y<=1.5&&o.position.y+o.scale.y/2<=1.5)return;const a=o.position.y-o.scale.y/2,b=o.position.y+o.scale.y/2;o.position.y=(map(a)+map(b))/2;o.scale.y=map(b)-map(a)}else{const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,map(p.getY(i)));p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()}}else for(const c of o.children)walk(c)};walk(g)}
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
    box(body,'body',0,1.34,H-.08,W-.02,.84,.12,false,'Cab forward sill')
    box(body,'body',0,3.38,H-.08,W-.02,.38,.12,false,'Cab forward header')
    for(const side of [-1,1]){
     const x=side*(INTERCITY_BODY_HALF-.04)
     box(body,'body',x,1.34,8.94,.12,.84,4.08,false,'Cab side sill')
     box(body,'body',x,3.38,8.94,.12,.38,4.08,false,'Cab side header')
     for(const z of [7.04,8.7,H-.08])box(body,'body',x,2.55,z,.14,1.58,.18,false,'Cab structural window pillar')
     for(const z of [7.9,9.76])box(body,'glass',x,2.55,z,.055,1.38,1.51,false,'Cab side window')
     box(body,'body',side*1.49,2.52,H-.07,.77,1.51,.14,false,'Windscreen outer frame')
    }
    box(body,'glass',0,2.52,H-.065,.0+2.24,1.48,.045,false,'Clear forward windscreen')
    box(body,'black',0,2.52,H-.04,.045,1.50,.075,false,'Windscreen centre post')
    box(body,'black',0,1.72,10.0,2.95,.21,.8,true,'Locomotive control desk')
    box(body,'steel',0,1.86,10.15,1.11,.13,.39,true,'Driver instrument panel')
    for(const x of [-.43,-.13,.17,.43])box(body,'lamp',x,1.95,10.15,.11,.035,.15,true,'Cab instrument indicator')
    for(const x of [-.92,.92]){
     box(body,'black',x,1.12,8.45,.48,.39,.56,true,'Cab swivel pedestal')
     box(body,'seat',x,1.38,8.45,.66,.15,.65,true,'Driver seat cushion')
     box(body,'seat',x,1.73,8.14,.66,.73,.22,true,'Driver seat back')
    }
    box(body,'steel',-.83,1.97,9.78,.055,.28,.055,true,'Private throttle lever')
    box(body,'accent',-.83,2.12,9.78,.17,.10,.07,true,'Private throttle handle')
    box(body,'steel',-.48,1.98,9.82,.055,.29,.055,true,'Private brake lever')
   }
   if(!privateCab)box(body,'accent',0,2.03,0,W+.04,.32,INTERCITY_CAR_LENGTH-.15,true,'Ivory locomotive waist stripe')
   else{
    box(body,'accent',0,2.03,-2.02,W+.04,.32,17.75,true,'Ivory locomotive waist stripe')
    for(const side of [-1,1])box(body,'accent',side*INTERCITY_BODY_HALF,2.03,8.92,.04,.12,4.02,false,'Cab ivory waist stripe')
   }
   box(body,'roof',0,3.62,0,W,.28,INTERCITY_CAR_LENGTH-.28,true,'Rounded locomotive roof')
   box(body,'black',0,.65,0,3.1,.41,INTERCITY_CAR_LENGTH-.6,true,'Locomotive steel frame')
   for(const side of [-1,1]){
    for(let z=-5.7;z<5.8;z+=.58)box(body,'black',side*(INTERCITY_BODY_HALF+.005),2.71,z,.06,.83,.39,true,'Locomotive ventilation grille')
    for(const z of privateCab?[-7.5]:[-7.5,7.5])box(body,'glass',side*(INTERCITY_BODY_HALF+.02),2.67,z,.07,1.0,1.3,true,'Driver side window')
    for(const zz of [-7.3,7.3])for(const k of [-1,0,1]){const o=new THREE.Mesh(wheel,m.steel);o.rotation.z=Math.PI/2;o.scale.set(.42,.18,.42);o.position.set(side*.838,.42,zz+k*.72);body.add(o)}
   }
   for(const end of [-1,1]){if(!privateCab||end<0)box(body,'black',0,2.85,end*(H-.06),2.35,1.06,.10,true,'Locomotive panoramic cab glazing');for(const x of [-.92,.92])box(body,'lamp',x,1.43,end*H,.33,.27,.08,true,'Locomotive headlamp')}
   raiseShell(body);pantograph(body,0);batch(body);continue
  }
  box(body,'floor',0,INTERCITY_FLOOR-.075,0,W-.12,.15,INTERCITY_CAR_LENGTH-.08,false,'Solid accessible floor')
  box(body,'black',0,.64,0,3.1,.36,INTERCITY_CAR_LENGTH-.5,true,'Rail underframe')
  for(const side of [-1,1])box(body,'accent',side*(INTERCITY_BODY_HALF-.055),.93,0,.11,.18,INTERCITY_CAR_LENGTH-.15,true,'Coach lower skirt')
  box(body,'roof',0,3.67,0,W,.27,INTERCITY_CAR_LENGTH-.14,true,'Rounded coach roof')
  box(body,'wall',0,3.47,0,W-.22,.08,INTERCITY_CAR_LENGTH-.46,true,'Interior ceiling')
  for(const side of [-1,1]){box(body,'lamp',side*.88,3.40,0,.11,.045,INTERCITY_CAR_LENGTH-1,true,'Warm continuous interior lighting')
   let edge=-H+.06;for(const z of INTERCITY_DOORS){bayWall(body,side,edge,z-1.02);door(body,side,z);edge=z+1.02}bayWall(body,side,edge,H-.06)
   for(const zz of [-7.0,7.0]){
    if(side===-1){box(body,'black',0,.41,zz,2.60,.26,2.0,true,'Bogie frame');for(const z of [zz-.68,zz+.68])box(body,'steel',0,.42,z,1.9,.10,.10,true,'Solid axle')}
    for(const z of [zz-.68,zz+.68]){const o=new THREE.Mesh(wheel,m.steel);o.rotation.z=Math.PI/2;o.scale.set(.42,.18,.42);o.position.set(side*.838,.42,z);body.add(o);box(body,'black',side*.99,.43,z,.12,.17,.19,true,'Axle journal');for(let k=0;k<3;k++)box(body,'steel',side*1.08,.54+k*.047,z,.30,.029,.22,true,'Visible bogie suspension leaf')}
   }
  }
  for(const side of [-1,1]){
   const end=side*(H-.08)
   box(body,'black',0,.61,end,1.05,.22,.38,true,'Connected coach coupler');box(body,'steel',0,.64,end,.60,.17,.49,true,'Coupler steel head')
   if(i===0&&side<0||i===4&&side>0||classic&&i===3&&side>0){
    // Distinct front/rear express nose or blue conventional end face with
    // open cab glazing, not an opaque box placed across the passenger aisle.
    box(body,classic?'body':'accent',0,2.06,end,W-.06,2.4,.12,true,'Train end bulkhead')
    box(body,'black',0,2.59,end+side*.07,2.24,1.04,.12,true,'Dark front windscreen')
    for(const x of [-.98,.98])box(body,'lamp',x,1.47,end+side*.13,.32,.28,.08,true,'Headlamp')
    if(!classic){
     const shell=new THREE.BufferGeometry(),v=[],idx=[],profiles=[[0,1.5,3.45],[.35,1.47,3.12],[.82,1.28,2.65],[1.25,.91,1.95],[1.48,.55,1.42]]
     for(const [length,w,h] of profiles)for(const [x,y] of [[-w,.85],[w,.85],[w,h-.22],[.72*w,h],[-.72*w,h],[-w,h-.22]])v.push(x,y,end+side*length)
     for(let j=0;j<profiles.length-1;j++)for(let i=0;i<6;i++){const a=j*6+i,b=j*6+(i+1)%6,c=a+6,d=b+6;if(side>0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
     const last=(profiles.length-1)*6;for(let i=1;i<5;i++)idx.push(last,last+i,last+i+1)
     shell.setAttribute('position',new THREE.Float32BufferAttribute(v,3));shell.setIndex(idx);shell.computeVertexNormals();const nose=new THREE.Mesh(shell,m.body);nose.name='Aerodynamic Vande Bharat tapered nose';body.add(nose)
     const wind=box(body,'black',0,2.77,end+side*.46,2.41,1.02,.10,true,'Sloping panoramic black windshield');wind.rotation.x=side*-.55
     box(body,'accent',0,1.19,end+side*1.12,2.12,.29,.15,true,'Orange nose accent')
     for(const xx of [-.55,.55])box(body,'lamp',xx,1.42,end+side*1.43,.42,.16,.075,true,'Express headlamp')
    }
   }else{
    for(const x of [-1.52,1.52])box(body,'wall',x,2.10,end,.76,2.35,.21,true,'Inter-coach gangway surround')
    box(body,'black',0,3.31,end,W-.07,.24,.21,true,'Gangway ceiling')
    // The articulated bridge is positioned between actual coach poses below.
   }
  }
  raiseShell(body);if(!classic&&i===2)pantograph(body,0);seats(body,i);for(const d of allDoors)if(d.panel.parent===body)batch(d.panel);batch(body)
 }
 // Each door-to-door vestibule has one moving connector, rather than
 // two overlapping independently rotating plates. Its floor stays flush
 // with both coaches even where their rail poses differ on a bend.
 const gangways=[],a=new THREE.Vector3(),b=new THREE.Vector3(),delta=new THREE.Vector3()
 for(let i=0;i<(classic?3:4);i++){
  const g=new THREE.Group();g.name='Articulated enclosed gangway '+(i+1);root.add(g)
  const floor=box(g,'steel',0,INTERCITY_FLOOR-.035,0,2.16,.06,1,false,'Continuous gangway floor')
  const roof=box(g,'black',0,3.86,0,2.31,.12,1,false,'Gangway roof')
  const walls=[-1,1].map(side=>box(g,'black',side*1.13,2.35,0,.13,2.88,1,false,'Enclosed rubber gangway side'))
  gangways.push({g,floor,roof,walls})
 }
 function updateGangways(){
  for(let i=0;i<gangways.length;i++){
   const {g,floor,roof,walls}=gangways[i],one=cars[i],two=cars[i+1]
   a.set(0,0,H-.30).applyQuaternion(one.quaternion).add(one.position)
   b.set(0,0,-H+.30).applyQuaternion(two.quaternion).add(two.position)
   delta.subVectors(b,a);g.position.copy(a).addScaledVector(delta,.5);g.rotation.y=Math.atan2(delta.x,delta.z)
   const length=Math.max(.60,delta.length()+.12);floor.scale.z=length;roof.scale.z=length;for(const wall of walls)wall.scale.z=length
  }
 }
 updateGangways()
 function setDoors(amount,side=1){for(const d of allDoors)d.panel.position.z=d.base+(d.side===side?d.dir*.98*amount:0)}
 setDoors(0)
 return {root,cars,driverCab:privateCab?{car:4,x:-.52,y:2.71,z:8.83}:null,furniture,gangways,updateGangways,doors:allDoors,setDoors,release(){root.removeFromParent();root.traverse(o=>{if(o.isMesh&&![cube,rounded,furnitureRound,detailRound,wheel].includes(o.geometry))o.geometry.dispose()});for(const mat of Object.values(m))mat.dispose()}}
}
