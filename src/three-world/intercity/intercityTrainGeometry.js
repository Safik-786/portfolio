import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {TRAIN_TYPES,INTERCITY_BODY_HALF,INTERCITY_FLOOR,INTERCITY_CAR_OFFSETS,INTERCITY_DOORS,trainFurniture} from './intercityTrainLayout.js'
const cube=new THREE.BoxGeometry(),rounded=new RoundedBoxGeometry(1,1,1,3,.11),wheel=new THREE.CylinderGeometry(1,1,1,16)
const metallic=(color,metalness=.45,roughness=.36)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
export function makeIntercityTrain(type='blue'){
 const spec=TRAIN_TYPES[type];if(!spec)throw new Error('unknown train')
 const classic=type==='blue',root=new THREE.Group();root.name=spec.name
 const m={body:metallic(spec.color,.32,.28),accent:metallic(spec.accent,.38,.31),roof:metallic(classic?0xa4aaa7:0xf1f1ef,.46,.28),black:metallic(0x22292d,.6,.36),steel:metallic(0xb8c5c9,.75,.27),floor:metallic(0x5c605e,.08,.82),wall:metallic(classic?0xe5e1d3:0xf0eee7,.08,.53),seat:metallic(classic?0x356087:0xd8c8b1,.08,.65),bunk:metallic(0x2e5278,.04,.74),lamp:new THREE.MeshBasicMaterial({color:0xfff0ce}),glass:new THREE.MeshPhysicalMaterial({color:0x7997a7,transparent:true,opacity:.24,roughness:.16,side:THREE.DoubleSide,depthWrite:false})}
 const allDoors=[],cars=[],furniture=trainFurniture(type)
 const box=(g,mat,x,y,z,w,h,d,round=false,name='')=>{const o=new THREE.Mesh(round?rounded:cube,m[mat]);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o}
 function batch(g){const groups=new Map();for(const o of g.children.slice()){if(!o.isMesh)continue;const k=o.geometry.uuid+o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}for(const a of groups.values()){if(a.length<3)continue;const p=new THREE.InstancedMesh(a[0].geometry,a[0].material,a.length);p.name=a[0].name;for(let i=0;i<a.length;i++){a[i].updateMatrix();p.setMatrixAt(i,a[i].matrix);a[i].removeFromParent()}p.computeBoundingSphere();g.add(p)}}
 function bayWall(g,side,z0,z1){
  if(z1<=z0)return;const z=(z0+z1)/2,len=z1-z0,x=side*INTERCITY_BODY_HALF
  box(g,'body',x,1.33,z,.105,.82,len);box(g,'accent',x,1.76,z,.112,.10,len);box(g,'body',x,3.23,z,.13,.52,len)
  const n=Math.max(1,Math.floor(len/1.32))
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
  for(const dir of [-1,1]){const panel=new THREE.Group(),base=z+dir*.48;panel.position.set(x,0,base);panel.name='Sliding passenger door';g.add(panel);box(panel,'body',0,1.44,0,.105,1.04,.94);box(panel,'body',0,2.98,0,.105,.26,.94);for(const edge of [-1,1])box(panel,'body',0,2.45,edge*.43,.105,1.0,.084);box(panel,'glass',0,2.45,0,.045,.78,.77);box(panel,'accent',side*.066,1.40,0,.024,.13,.93);allDoors.push({panel,side,base,dir})}
  box(g,'steel',x-side*.035,INTERCITY_FLOOR-.025,z,.30,.07,2.04,'')
 }
 function seats(g,car){
  const rows=furniture.filter(s=>s.car===car&&s.kind==='seat')
  for(const seat of rows){const z=seat.z-INTERCITY_CAR_OFFSETS[car],x=seat.x,side=Math.sign(x)
   if(classic){
    for(let level=0;level<3;level++){const y=INTERCITY_FLOOR+.48+level*.66
     box(g,'steel',x,y-.075,z,.76,.11,2.20,false,'Sleeper berth frame');box(g,'bunk',x,y,z,.73,.13,2.12,true,'Blue sleeper mattress')
     box(g,'wall',x,y+.08,z-.79,.63,.16,.43,true,'White sleeper pillow')
     if(level>0)box(g,'steel',x-side*.34,y+.13,z,.043,.26,2.02,true,'Upper berth protective rail')
    }
    for(const xx of [x-side*.32,x-side*.19])box(g,'steel',xx,2.08,z+1.02,.035,2.26,.045,true,'Berth ladder rail')
    for(let k=0;k<6;k++)box(g,'steel',x-side*.25,1.06+k*.30,z+1.02,.22,.04,.065,true,'Berth ladder step')
   }else{
    box(g,'black',x,INTERCITY_FLOOR+.21,z,.52,.41,.61,true,'Executive seat base')
    box(g,'seat',x,INTERCITY_FLOOR+.48,z,.66,.155,.75,true,'Champagne upholstered seat')
    box(g,'seat',x,INTERCITY_FLOOR+.91,z-.33,.65,.84,.17,true,'High reclining seat back')
    box(g,'wall',x,INTERCITY_FLOOR+1.31,z-.34,.55,.24,.19,true,'White headrest')
    for(const xx of [-.31,.31])box(g,'steel',x+xx,INTERCITY_FLOOR+.72,z,.075,.09,.60,true,'Seat armrest')
   }
  }
 }
 function raiseShell(g){const map=y=>y<=1.5?y:1.5+(y-1.5)*1.22;const walk=(o)=>{if(o.isMesh){if(o.geometry===cube||o.geometry===rounded||o.geometry===wheel){if(o.position.y<=1.5&&o.position.y+o.scale.y/2<=1.5)return;const a=o.position.y-o.scale.y/2,b=o.position.y+o.scale.y/2;o.position.y=(map(a)+map(b))/2;o.scale.y=map(b)-map(a)}else{const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,map(p.getY(i)));p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()}}else for(const c of o.children)walk(c)};walk(g)}
 function pantograph(g,z=0){
  box(g,'black',0,4.35,z,1.70,.15,2.88,true,'Electric roof equipment enclosure')
  for(const side of [-1,1]){const x=side*.42;for(const [zz,yy,rot] of [[z-.44,4.70,-.60],[z+.44,4.70,.60]]){const rod=box(g,'steel',x,yy,zz,.055,.94,.06,false,'Pantograph lower linkage');rod.rotation.x=rot}
   for(const [zz,yy,rot] of [[z-.33,5.07,.58],[z+.33,5.07,-.58]]){const rod=box(g,'steel',x,yy,zz,.055,.95,.06,false,'Pantograph upper linkage');rod.rotation.x=rot}}
  box(g,'steel',0,5.53,z,1.45,.06,.19,false,'Overhead contact strip')
 }
 for(let i=0;i<5;i++){
  const body=new THREE.Group();body.name=spec.name+' · Coach '+(i+1);body.position.z=INTERCITY_CAR_OFFSETS[i];root.add(body);cars.push(body)
  if(classic&&i===4){
   body.name='Blue electric locomotive'
   box(body,'body',0,2.08,0,3.38,2.87,19.8,true,'Electric locomotive body')
   box(body,'accent',0,2.03,0,3.44,.32,19.85,true,'Ivory locomotive waist stripe')
   box(body,'roof',0,3.62,0,3.39,.28,19.72,true,'Rounded locomotive roof')
   box(body,'black',0,.65,0,2.9,.41,19.4,true,'Locomotive steel frame')
   for(const side of [-1,1]){
    for(let z=-5.7;z<5.8;z+=.58)box(body,'black',side*1.705,2.71,z,.06,.83,.39,true,'Locomotive ventilation grille')
    for(const z of [-6.8,6.8])box(body,'glass',side*1.72,2.67,z,.07,1.0,1.3,true,'Driver side window')
    for(const zz of [-6.7,6.7])for(const k of [-1,0,1]){const o=new THREE.Mesh(wheel,m.steel);o.rotation.z=Math.PI/2;o.scale.set(.42,.18,.42);o.position.set(side*.838,.42,zz+k*.72);body.add(o)}
   }
   for(const end of [-1,1]){box(body,'black',0,2.85,end*9.94,2.35,1.06,.10,true,'Locomotive panoramic cab glazing');for(const x of [-.92,.92])box(body,'lamp',x,1.43,end*10,.33,.27,.08,true,'Locomotive headlamp')}
   raiseShell(body);pantograph(body,0);batch(body);continue
  }
  box(body,'floor',0,INTERCITY_FLOOR-.075,0,3.28,.15,19.92,false,'Solid accessible floor')
  box(body,'black',0,.64,0,2.95,.36,19.5,true,'Rail underframe')
  box(body,'roof',0,3.67,0,3.39,.27,19.86,true,'Rounded coach roof')
  box(body,'wall',0,3.47,0,3.19,.08,19.54,true,'Interior ceiling')
  for(const side of [-1,1]){box(body,'lamp',side*.68,3.40,0,.11,.045,19.0,true,'Warm continuous interior lighting')
   let edge=-9.94;for(const z of INTERCITY_DOORS){bayWall(body,side,edge,z-1.02);door(body,side,z);edge=z+1.02}bayWall(body,side,edge,9.94)
   for(const zz of [-6.2,6.2]){const b=box(body,'black',0,.41,zz,2.60,.26,2.0,true,'Bogie frame');for(const x of [side*.838])for(const z of [zz-.68,zz+.68]){const o=new THREE.Mesh(wheel,m.steel);o.rotation.z=Math.PI/2;o.scale.set(.42,.18,.42);o.position.set(x,.42,z);body.add(o)}}
  }
  for(const side of [-1,1]){
   const end=side*9.92
   if(i===0&&side<0||i===4&&side>0||classic&&i===3&&side>0){
    // Distinct front/rear express nose or blue conventional end face with
    // open cab glazing, not an opaque box placed across the passenger aisle.
    box(body,classic?'body':'accent',0,2.06,end,3.34,2.4,.12,true,'Train end bulkhead')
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
    for(const x of [-1.36,1.36])box(body,'wall',x,2.10,end,.61,2.35,.21,true,'Inter-coach gangway surround')
    box(body,'black',0,3.31,end,3.33,.24,.21,true,'Gangway ceiling')
    box(body,'steel',0,INTERCITY_FLOOR-.03,end,2.10,.075,.58,false,'Inter-coach bridge plate')
   }
  }
  raiseShell(body);if(!classic&&i===2)pantograph(body,0);seats(body,i);batch(body)
 }
 function setDoors(amount,side=1){for(const d of allDoors)d.panel.position.z=d.base+(d.side===side?d.dir*.98*amount:0)}
 setDoors(0)
 return {root,cars,furniture,doors:allDoors,setDoors,release(){root.removeFromParent();root.traverse(o=>{if(o.isMesh&&![cube,rounded,wheel].includes(o.geometry))o.geometry.dispose()});for(const mat of Object.values(m))mat.dispose()}}
}
