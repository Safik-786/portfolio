import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const dialAngle=kmh=>(225-270*Math.max(0,Math.min(180,kmh))/180)*Math.PI/180
const palette={charcoal:0x232b2f,graphite:0x384247,edge:0x5d6769,steel:0x9fa5a4,dark:0x10181b,cream:0xc4c1b3,amber:0xc58e42,red:0xa54e36}
export function makePrivateRailCockpit(body){
 const root=new THREE.Group();root.name='Premium private locomotive cockpit · operational controls';body.add(root)
 const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,metalness:['edge','steel'].includes(k)?.48:.13,roughness:['edge','steel'].includes(k)?.45:.79})]))
 const lamp=new THREE.MeshBasicMaterial({color:0xefb964}),dialMat=new THREE.MeshBasicMaterial({color:0x10171b}),displayMat=new THREE.MeshBasicMaterial({color:0x112b2b}),needleMat=new THREE.MeshBasicMaterial({color:0xffbc5e}),activeMat=new THREE.MeshBasicMaterial({color:0x527f70}),inactiveMat=new THREE.MeshBasicMaterial({color:0x394540}),textures=[],staticParts=new Map(),dynamicGeos=new Set(),pickTargets=[]
 function shape(w,h,d,rounded=false){return rounded?new RoundedBoxGeometry(w,h,d,2,Math.min(.075,w*.14,h*.24,d*.23)):new THREE.BoxGeometry(w,h,d)}
 function part(key,g,x,y,z,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();geo.deleteAttribute('uv');const list=staticParts.get(key)??[];list.push(geo);staticParts.set(key,list)
 }
 const box=(key,x,y,z,w,h,d,rx=0,ry=0,rounded=false)=>part(key,shape(w,h,d,rounded),x,y,z,rx,ry)
 function solid(parent,geometry,material,x=0,y=0,z=0,name=''){const o=new THREE.Mesh(geometry,material);o.name=name;o.position.set(x,y,z);parent.add(o);dynamicGeos.add(geometry);return o}
 // A wide clear central windscreen with substantial charcoal interior
 // jambs, matching tapered side-window frames, head rail and wiper arm.
 for(const side of [-1,1]){
  box('charcoal',side*1.37,2.78,10.84,.16,1.80,.17,0,0,true)
  box('graphite',side*1.74,2.75,10.65,.15,1.83,.32,0,side*.18,true)
  box('dark',side*1.81,2.75,8.70,.12,1.53,.17,0,0,true)
  box('graphite',side*1.77,1.88,9.55,.16,.15,2.12,0,0,true)
  box('graphite',side*1.77,3.61,8.95,.16,.14,3.32,0,0,true)
 }
 box('charcoal',0,3.66,10.76,2.88,.25,.20,0,0,true)
 box('edge',0,3.57,10.66,2.78,.036,.036,0,0,true)
 box('charcoal',0,1.91,10.76,2.88,.19,.20,0,0,true)
 // Wiper at the glass edge; never across the central sightline.
 part('dark',new THREE.BoxGeometry(.035,.85,.025),1.10,3.16,10.82,0,0,-.34)
 part('dark',new THREE.BoxGeometry(.075,.78,.030),1.0,2.80,10.82,0,0,-.27)
 // Sculpted steel console wraps the cab width. Actual geometry fills the
 // lower driver's view; the desk does not occupy the forward sightline.
 const desk=new THREE.Group();desk.name='Locomotive control desk';root.add(desk)
 box('charcoal',0,1.43,10.03,3.50,.97,1.46,0,0,true)
 box('graphite',0,1.96,9.99,3.62,.10,1.39,-.14,0,true)
 box('edge',0,1.89,9.30,3.50,.09,.10,0,0,true)
 box('dark',0,1.94,9.25,3.44,.038,.038,0,0,true)
 box('dark',0,1.57,9.28,1.18,.48,.07,0,0,true)
 // Recessed leg room and two equipment side cabinets.
 for(const side of [-1,1]){
  box('graphite',side*1.18,1.46,9.40,.87,.52,.08,0,0,true)
  box('edge',side*1.18,1.65,9.34,.45,.045,.055,0,0,true)
  box('charcoal',side*1.43,2.02,10.11,.55,.14,.92,-.14,side*.14,true)
  box('steel',side*1.43,2.105,9.65,.32,.035,.08,-.14,0,true)
 }
 // Elevated instrument panel, broad center gauge and flanking angled bays.
 box('charcoal',0,2.37,10.57,1.36,.61,.21,.16,0,true)
 for(const side of [-1,1])box('charcoal',side*1.09,2.29,10.51,.82,.49,.19,.16,side*.14,true)
 const gauge=new THREE.Group();gauge.position.set(0,2.38,10.43);gauge.rotation.y=Math.PI;gauge.name='Live circular speedometer';root.add(gauge)
 solid(gauge,new THREE.CircleGeometry(.274,40),dialMat,0,0,0,'Speedometer face')
 solid(gauge,new THREE.TorusGeometry(.277,.022,8,36),mats.edge,0,0,.016,'Metal gauge bezel')
 // The dial artwork uses a small atlas-style canvas; only the needle moves.
 function paintDial(c){
  c.fillStyle='#111b20';c.fillRect(0,0,512,512);c.strokeStyle='#657273';c.lineWidth=5;c.beginPath();c.arc(256,256,224,0,Math.PI*2);c.stroke()
  for(let i=0;i<=18;i++){
   const a=dialAngle(i*10),major=i%3===0,r=207,rr=major?182:195;c.strokeStyle=i>15?'#e09f62':'#d3dbd5';c.lineWidth=major?5:2;c.beginPath();c.moveTo(256+Math.cos(a)*r,256-Math.sin(a)*r);c.lineTo(256+Math.cos(a)*rr,256-Math.sin(a)*rr);c.stroke()
   if(major){c.fillStyle='#e9e7dd';c.font='bold 27px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i*10),256+Math.cos(a)*146,256-Math.sin(a)*146)}
  }
  c.fillStyle='#f2c078';c.font='bold 27px sans-serif';c.textAlign='center';c.fillText('km/h',256,351)
 }
 function canvasTexture(material,w,h,paint){if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)return null;paint(ctx);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;textures.push(tex);material.color.set(0xffffff);material.map=tex;material.needsUpdate=true;return {canvas,ctx,tex}}
 canvasTexture(dialMat,512,512,paintDial)
 // A needle is physical geometry, not a per-frame canvas redraw.
 const needle=new THREE.Group();needle.name='Live speedometer needle';needle.position.z=.031;gauge.add(needle)
 solid(needle,new THREE.BoxGeometry(.215,.015,.011),needleMat,.105,0,0,'Speedometer needle');solid(gauge,new THREE.SphereGeometry(.028,10,6),mats.steel,0,0,.035,'Needle hub')
 // Amber and green status readouts use one tiny dynamic texture at most
 // 10 times/second. No platform messages are routed here.
 const screen=new THREE.Group();screen.position.set(-1.07,2.30,10.38);screen.rotation.y=Math.PI-.14;root.add(screen)
 solid(screen,new THREE.PlaneGeometry(.59,.31),displayMat,0,0,.005,'Live traction and braking readout')
 let reading=null,lastKey='',lastPaint=-Infinity
 const paintReadout=(ctx,speed,effort,braking)=>{ctx.fillStyle='#101d20';ctx.fillRect(0,0,512,256);ctx.strokeStyle='#42636a';ctx.lineWidth=5;ctx.strokeRect(4,4,504,248);ctx.font='bold 32px sans-serif';ctx.fillStyle='#d3aa67';ctx.textAlign='left';ctx.fillText('SPEED',24,47);ctx.font='bold 78px sans-serif';ctx.fillStyle='#f2c78a';ctx.fillText(String(speed).padStart(3,'0'),24,130);ctx.font='bold 23px sans-serif';ctx.fillText('km/h',205,125);ctx.font='bold 28px sans-serif';ctx.fillStyle=braking?'#f4af75':'#9ecfac';ctx.fillText(braking?'BRAKING':effort>0?'TRACTION':'COASTING',24,183);ctx.fillStyle='#304749';ctx.fillRect(25,203,452,23);ctx.fillStyle=braking?'#edaa6e':'#88bfad';ctx.fillRect(25,203,452*(braking?1:effort),23)}
 reading=canvasTexture(displayMat,512,256,c=>paintReadout(c,0,0,false))
 const indicatorScreen=new THREE.Group();indicatorScreen.position.set(1.06,2.30,10.38);indicatorScreen.rotation.y=Math.PI+.14;root.add(indicatorScreen)
 for(let i=0;i<3;i++)solid(indicatorScreen,new THREE.BoxGeometry(.19,.048,.022),i===0?activeMat:inactiveMat,-.20+i*.2,.10,.02,'Cab system status light')
 for(let i=0;i<3;i++)solid(indicatorScreen,new THREE.BoxGeometry(.105,.06,.026),mats.edge,-.20+i*.2,-.055,.03,'Control panel bezel')
 const statusLabelMat=new THREE.MeshBasicMaterial({color:0x203331});solid(indicatorScreen,new THREE.PlaneGeometry(.62,.16),statusLabelMat,0,-.15,.022,'Driver system label')
 canvasTexture(statusLabelMat,384,96,c=>{c.fillStyle='#18272b';c.fillRect(0,0,384,96);c.textAlign='center';c.font='bold 24px sans-serif';c.fillStyle='#a7c7ad';c.fillText('PRIVATE LINE  •  READY',192,54)})
 // Visible clickable levers, no decorative non-functional switch banks.
 function lever(kind,x,color){
  const pivot=new THREE.Group();pivot.position.set(x,2.075,9.66);pivot.name=kind==='power'?'Private throttle lever':'Private brake lever';root.add(pivot)
  const base=solid(root,new THREE.CylinderGeometry(.17,.20,.085,20),mats.dark,x,2.03,9.66,kind+' control base')
  const ring=solid(root,new THREE.TorusGeometry(.15,.016,6,24),mats.edge,x,2.082,9.66);ring.rotation.x=Math.PI/2
  const shaft=solid(pivot,new THREE.CylinderGeometry(.036,.044,.29,12),mats.steel,0,.145,0,kind+' shaft')
  const grip=solid(pivot,shape(.26,.135,.12,true),color,0,.32,0,kind+' handle');grip.userData.cabControl=kind;shaft.userData.cabControl=kind;base.userData.cabControl=kind;pickTargets.push(grip,shaft,base)
  const label=new THREE.MeshBasicMaterial({color:0x263539});const panel=solid(root,new THREE.PlaneGeometry(.35,.13),label,x,2.11,9.38,kind+' label');panel.rotation.x=-Math.PI/2-.14
  canvasTexture(label,256,96,c=>{c.fillStyle='#253336';c.fillRect(0,0,256,96);c.font='bold 43px sans-serif';c.textAlign='center';c.fillStyle='#f5e8ce';c.fillText(kind.toUpperCase(),128,61)})
  return {pivot,grip,label}
 }
 const power=lever('power',-.68,mats.dark),brake=lever('brake',.68,mats.red)
 // A few clear tactile indicators across the physical deck.
 for(const z of [9.53,9.70,9.87])for(const x of [-1.48,1.48])box('steel',x,1.43,z,.24,.035,.075,0,0,true)
 for(const x of [-1.25,1.25]){box('dark',x,2.09,9.95,.33,.045,.22,-.14,0,true);box('amber',x,2.12,9.95,.13,.032,.11,-.14,0,true)}
 // A light under the visor gives depth without another real-time light.
 solid(root,new THREE.BoxGeometry(1.65,.045,.10),lamp,0,3.58,10.58,'Cab map light')
 for(const [key,parts] of staticParts){const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());solid(desk,geo,mats[key],0,0,0,'Batched cockpit '+key)}
 function update(state,time=performance.now()){
  const speed=Math.max(0,Math.round((state?.physicalSpeed??0)*3.6)),effort=Math.max(0,Math.min(1,state?.throttle??0)),braking=!!state?.braking
  needle.rotation.z=dialAngle(speed);power.pivot.rotation.x=effort>0?-effort*.48:0;brake.pivot.rotation.x=braking?.50:0
  const key=speed+'|'+Math.round(effort*10)+'|'+braking
  if(reading&&key!==lastKey&&time-lastPaint>=100){paintReadout(reading.ctx,speed,effort,braking);reading.tex.needsUpdate=true;lastKey=key;lastPaint=time}
 }
 function controlAt(raycaster){root.updateWorldMatrix(true,true);const hit=raycaster.intersectObjects(pickTargets,false).find(h=>h.distance<3.2);return hit?.object.userData.cabControl??null}
 update({physicalSpeed:0,throttle:0,braking:false},0)
 // Preserve a deterministic inspection surface in regression tests.
 let released=false
 return {root,desk,needle,power:power.pivot,brake:brake.pivot,controlAt,update,release(){if(released)return;released=true;root.removeFromParent();dynamicGeos.forEach(g=>g.dispose());const seen=new Set();root.traverse(o=>{if(o.isMesh)seen.add(o.material)});for(const material of new Set([...Object.values(mats),...seen]))material.dispose();textures.forEach(t=>t.dispose())}}
}
