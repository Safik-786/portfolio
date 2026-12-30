import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Original game-specific electric locomotive styling. The cab windshield
// remains exactly at its existing clear viewing plane; only solid body
// panels outside the glass aperture are lofted/beveled.
export function buildModernLocomotiveFace(body,{privateCab=false,materials:m,halfLength=11,halfWidth=1.92}){
 const group=new THREE.Group();group.name='Modern Blue Electric locomotive · precision front fascia';body.add(group)
 const parts=new Map(),dynamic=[]
 const add=(material,g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();geo.deleteAttribute('uv');const list=parts.get(material)??[];list.push(geo);parts.set(material,list)
 }
 const box=(mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(mat,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
 function plate(mat,x,y,z,w,h,depth,bevel=.065,side=1){
  const s=new THREE.Shape(),a=w/2,b=h/2,r=Math.min(bevel,a*.35,b*.35)
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.lineTo(a,-b+r);s.lineTo(a,b-r);s.lineTo(a-r,b);s.lineTo(-a+r,b);s.lineTo(-a,b-r);s.lineTo(-a,-b+r);s.closePath()
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:Math.min(.025,depth*.3),bevelSize:Math.min(.025,r*.45),bevelSegments:1,curveSegments:1})
  add(mat,g,x,y,z,0,side>0?0:Math.PI)
 }
 function loft(mat,side,levels){
  // Chamfered cross-section rings in authored final cab coordinates.
  const verts=[],idx=[]
  for(const [z,w,b,t,ch] of levels)for(const [x,y] of [[-w+ch,b],[-w,b+ch],[-w,t-ch],[-w+ch,t],[w-ch,t],[w,t-ch],[w,b+ch],[w-ch,b]])verts.push(x,y,z*side)
  for(let j=0;j<levels.length-1;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8,c=a+8,d=b+8;if(side>0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c)}
  const n=(levels.length-1)*8;for(let i=1;i<7;i++){if(side>0)idx.push(n,n+i+1,n+i);else idx.push(n,n+i,n+i+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();add(mat,g)
 }
 function wrappedCheek(endSide,side){
  const z=halfLength,ring=[[1.33,z+.010],[1.48,z+.010],[1.64,z-.018],[1.79,z-.11],[1.89,z-.24],[1.92,z-.43]],v=[],idx=[]
  for(const [x,zz] of ring){v.push(side*x,1.89,endSide*zz,side*x,3.88,endSide*zz)}
  for(let i=0;i<ring.length-1;i++){const a=i*2;if(side*endSide>0)idx.push(a,a+2,a+1,a+1,a+2,a+3);else idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();add('body',geo)
 }
 const lamp=(x,y,z,side,lit,trim='steel')=>{
  plate('black',x,y,z,.48,.31,.045,.07,side);plate(trim,x,y,z+side*.046,.41,.255,.022,.055,side)
  const lens=new THREE.Mesh(new THREE.CylinderGeometry(.073,.073,.035,16),m[lit]);lens.rotation.x=Math.PI/2;lens.position.set(x-.095,y,z+side*.072);lens.name=lit==='tail'?'Locomotive red marker lens':'Locomotive white headlamp lens';group.add(lens);dynamic.push(lens)
  const lens2=lens.clone();lens2.position.x=x+.095;group.add(lens2);dynamic.push(lens2)
 }
 for(const side of [-1,1]){
  const Z=side*halfLength,front=side>0,open=front&&privateCab
  // Sculpted lower pilot panel with broad blue face and a durable silver
  // containment rim. The upper mask frames, never covers, the windscreen.
  loft('body',side,[[halfLength-.38,halfWidth-.04,.94,1.91,.13],[halfLength-.06,halfWidth-.09,.94,1.96,.13],[halfLength+.10,halfWidth-.18,1.03,1.89,.16]])
  loft('black',side,[[halfLength-.22,1.69,.56,.96,.09],[halfLength+.04,1.66,.56,.98,.09],[halfLength+.20,1.52,.61,.90,.09]])
  plate('accent',0,1.54,Z+side*.105,3.45,.29,.035,.075,side)
  // Dark horizontal belt, central locomotive identification plate.
  plate('black',0,1.78,Z+side*.115,.98,.21,.035,.04,side)
  for(const q of [-1,1]){
   // Separate polished headlamp bezels, two visible lens elements and
   // independently colored warm-white / red marker housings.
   lamp(q*1.19,1.30,Z+side*.105,side,front?'lamp':'tail')
   plate('black',q*1.62,1.20,Z+side*.05,.16,.24,.025,.03,side)
   box('steel',q*1.56,1.86,Z+side*.025,.04,.25,.035)
   // Narrow vertical grab handles and recessed weatherproof step.
   box('steel',q*1.79,1.64,Z+side*.025,.045,.37,.05)
   box('steel',q*1.30,.79,Z+side*.16,.31,.055,.26)
   for(let k=0;k<3;k++)box('black',q*1.3,.823,Z+side*(.08+k*.064),.28,.012,.025)
  }
  // Triangular chamfered body cheeks, rubber glazing surround, metal frame.
  // The cockpit ray through x=0,y=2.86 must see the original transparent pane.
  for(const q of [-1,1]){
   wrappedCheek(side,q)
   plate('black',q*1.395,2.82,Z+side*.015,.15,1.52,.047,.03,side)
   plate('steel',q*1.475,2.80,Z+side*.045,.032,1.42,.02,.012,side)
  }
  plate('black',0,1.996,Z+side*.018,2.84,.14,.05,.035,side)
  plate('black',0,3.65,Z+side*.02,2.85,.12,.05,.03,side)
  loft('roof',side,[[0,1.90,3.91,4.23,.13],[halfLength-.72,1.90,3.91,4.23,.13],[halfLength-.36,1.87,3.88,4.20,.12],[halfLength-.08,1.81,3.84,4.14,.10],[halfLength+.04,1.74,3.81,4.10,.08]])
  if(!open){
   // Public locomotives have exterior dark reflective windows; their
   // driver cab is intentionally not accessible to passengers.
   plate('black',0,2.82,Z-side*.02,2.76,1.46,.07,.10,side)
   plate('darkGlass',0,2.82,Z+side*.05,2.61,1.31,.045,.095,side)
  }
  // Wiper rests beside the central sightline, with a parked articulated arm.
  const wiperX=front?1.08:-1.08
  box('black',wiperX,2.77,Z+side*.075,.035,.73,.028,0,0,front?-.29:.29)
  box('black',wiperX-.10*side,2.98,Z+side*.078,.075,.51,.032,0,0,front?-.29:.29)
  // A compact center-mounted lamp cluster above the glazed cab.
  plate('black',0,3.82,Z+side*.095,.48,.18,.032,.035,side)
  for(const x of [-.11,.11])plate(front?'lamp':'tail',x,3.82,Z+side*.14,.145,.10,.018,.025,side)
  // Buffers, central automatic coupling socket, detachable air connectors.
  for(const q of [-1,1]){
   add('black',new THREE.CylinderGeometry(.16,.16,.25,12),q*1.00,.80,Z+side*.13,Math.PI/2)
   add('steel',new THREE.CylinderGeometry(.19,.19,.045,16),q*1.00,.80,Z+side*.29,Math.PI/2)
   box('black',q*.44,.69,Z+side*.14,.07,.22,.10,0,0,q*.23)
   box('accent',q*.44,.60,Z+side*.18,.09,.05,.13)
  }
  box('black',0,.74,Z+side*.15,.52,.24,.28)
  box('steel',0,.74,Z+side*.31,.34,.17,.10)
 }
 for(const [mat,list] of parts){
  const geo=mergeGeometries(list);list.forEach(g=>g.dispose())
  if(!geo)continue;const mesh=new THREE.Mesh(geo,m[mat]);mesh.name='Precision locomotive fascia · '+mat;group.add(mesh)
 }
 return {group}
}
