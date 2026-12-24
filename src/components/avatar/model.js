import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const V = (x,y,z) => new THREE.Vector3(x,y,z)
const TAU = Math.PI * 2
const material = (color, roughness=.65, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })

// Deterministic fabric microtexture. No photographs or external assets are embedded in the model.
function textile(color, bump=.017, repeat=5) {
  const c = document.createElement('canvas'); c.width=c.height=128
  const ctx=c.getContext('2d')
  const px=ctx.createImageData(128,128)
  let seed=1337
  for (let y=0;y<128;y++) for(let x=0;x<128;x++){
    seed=(seed*1664525+1013904223)>>>0
    const weave=Math.round(128+((x%4===0?-13:8)+(y%4===0?-13:7))+(seed%27-13))
    const i=(y*128+x)*4
    px.data[i]=px.data[i+1]=px.data[i+2]=weave
    px.data[i+3]=255
  }
  ctx.putImageData(px,0,0)
  const tex=new THREE.CanvasTexture(c); tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.repeat.set(repeat,repeat)
  return material(color,.91,{bumpMap:tex,bumpScale:bump})
}
function mesh(parent,geometry,mat,xyz=[0,0,0],rotation=[0,0,0]){
  const m=new THREE.Mesh(geometry,mat); m.position.set(...xyz); m.rotation.set(...rotation)
  m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
}
function oval(parent,mat,xyz,scale,rotation=[0,0,0],segments=32){
  const m=mesh(parent,new THREE.SphereGeometry(1,segments,24),mat,xyz,rotation);m.scale.set(...scale);return m
}
function rounded(parent,mat,xyz,size,r=.04,rot=[0,0,0]){
  return mesh(parent,new RoundedBoxGeometry(...size,4,Math.min(r,...size.map(s=>s/2-.001))),mat,xyz,rot)
}
function line(parent,mat,points,r=.012,segments=30){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)))
  return mesh(parent,new THREE.TubeGeometry(curve,segments,r,7,false),mat)
}
// A smooth variable-width sweep: continuously connected geometry, not disconnected cylinders.
function sweep(parent,mat,points,radii,steps=40,radial=16){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>V(...p)))
  const frames=curve.computeFrenetFrames(steps,false)
  const positions=[],uv=[],indices=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,loc=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(loc)),f=loc-j
    const a=radii[j],b=radii[j+1],rx=THREE.MathUtils.lerp(a[0],b[0],f),ry=THREE.MathUtils.lerp(a[1],b[1],f)
    const p=curve.getPointAt(t)
    for(let k=0;k<=radial;k++){
      const theta=k/radial*TAU
      const v=p.clone().addScaledVector(frames.normals[i],Math.cos(theta)*rx).addScaledVector(frames.binormals[i],Math.sin(theta)*ry)
      positions.push(v.x,v.y,v.z);uv.push(k/radial,t)
      if(i<steps&&k<radial){const n=i*(radial+1)+k;indices.push(n,n+1,n+radial+1,n+1,n+radial+2,n+radial+1)}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
  return mesh(parent,g,mat)
}
// Elliptical horizontal cross-sections with independently sculpted front and back.
function loft(parent,mat,rings,{steps=56,radial=64,frontPower=1}={}){
  const positions=[],uv=[],indices=[]
  const curves=[1,2,3,4].map(k=>new THREE.CatmullRomCurve3(rings.map((r,i)=>V(i,r[k],0)),false,'catmullrom',.35))
  for(let i=0;i<=steps;i++){
    const t=i/steps,idx=t*(rings.length-1),j=Math.min(rings.length-2,Math.floor(idx)),f=idx-j
    const y=THREE.MathUtils.lerp(rings[j][0],rings[j+1][0],f)
    const [rx,front,back,center]=curves.map(c=>c.getPoint(t).y)
    for(let k=0;k<=radial;k++){
      const a=k/radial*TAU,cos=Math.cos(a),z=(cos>=0?front*Math.pow(cos,frontPower):back*cos)+center
      positions.push(Math.sin(a)*Math.max(.0005,rx),y,z);uv.push(k/radial,t)
      if(i<steps&&k<radial){const n=i*(radial+1)+k;indices.push(n,n+1,n+radial+1,n+1,n+radial+2,n+radial+1)}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
  return mesh(parent,geo,mat)
}
function circleArc(parent,mat,radius,y,z,start,end,r=.012,x=0){
  const pts=[];for(let i=0;i<=32;i++){const a=start+(end-start)*i/32;pts.push([x+Math.cos(a)*radius,y+Math.sin(a)*radius,z])}
  return line(parent,mat,pts,r)
}
function makeChair(parent) {
  const fabric=textile('#a9693b',.031,9)
  const seam=material('#986238',.95), welt=material('#c39061',.95)
  // One continuous padded shell. The seat is depressed at the front and raised at the back.
  const point=(u,v)=>{
    const theta=u*TAU,phi=v*Math.PI
    const sn=Math.sin(phi),ny=Math.cos(phi),nx=sn*Math.sin(theta),nz=sn*Math.cos(theta)
    const wrinkle=1+.028*Math.sin(theta*5+.5)*Math.pow(sn,2)+.016*Math.sin(theta*9+phi*4)
    const x=nx*1.12*wrinkle
    const z=nz*1.05*wrinkle-.24
    let y=.78+ny*.78 + .43*Math.max(0,-nz)*Math.max(0,ny+.8)-.42*Math.max(0,nz)*Math.max(0,ny)
    y-=.64*Math.max(0,ny)*(1+.12*nz)*Math.exp(-Math.pow(nx/.80,4))*THREE.MathUtils.smoothstep(nz,-.55,.10)
    y=Math.max(.035,y)
    return [x,y,z]
  }
  const pos=[],uv=[],idx=[],rows=68,cols=100
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    pos.push(...point(j/cols,i/rows));uv.push(j/cols,i/rows)
    if(i<rows&&j<cols){let n=i*(cols+1)+j;idx.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2)}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  mesh(parent,geo,fabric)
  // Rear pillow rises naturally above the base, with rounded upholstery.
  const back=oval(parent,fabric,[0,1.13,-.72],[.87,.83,.51],[-.22,0,0],48)
  back.name='Padded backrest'
  // curved welt stitching wraps the visible flanks, rear and bottom.
  for(const u of [.11,.33,.67,.89]){
    const pts=[];for(let i=0;i<36;i++){const v=.17+i/35*.74;const p=point(u,v);pts.push([p[0]*1.008,p[1]+.003,(p[2]+.24)*1.008-.24])}
    line(parent,seam,pts,.005,45)
  }
  const bottom=[];for(let i=0;i<=80;i++){const p=point(i/80,.78);bottom.push([p[0]*1.01,p[1]+.005,(p[2]+.24)*1.01-.24])}
  line(parent,welt,bottom,.005,80)
  const piping=[];for(let i=0;i<45;i++){const a=Math.PI*.1+i/44*Math.PI*.8;piping.push([.855*Math.cos(a),1.2+.79*Math.sin(a),-.72-.11*Math.sin(a)])}
  line(parent,welt,piping,.005,46)
}
function makeHead(parent,skin){
  const head=new THREE.Group();head.position.set(0,2.08,-.055);head.rotation.set(.075,-.09,.025);head.scale.set(.94,.98,.96);parent.add(head)
  const skinDark=material('#885442',.84),inner=material('#a66b59',.81),lip=material('#995f54',.78)
  const white=material('#e7dacf',.54),iris=material('#4a3023',.47),pupil=material('#151210',.36),glint=material('#f6eee3',.45)
  const brow=material('#281d19',.89),beard=material('#715044',.96)
  const hair=material('#171410',.67),hairMid=material('#252019',.61),hairEdge=material('#3b2b20',.69)
  loft(head,skin,[
    [-.405,.018,.028,.028,.012],[-.385,.119,.13,.13,.018],[-.337,.186,.206,.176,.01],[-.255,.251,.252,.226,0],
    [-.137,.286,.273,.254,0],[-.012,.306,.282,.269,-.003],[.12,.310,.279,.271,-.004],
    [.246,.284,.248,.252,-.014],[.34,.214,.192,.208,-.016],[.393,.116,.105,.119,-.015],[.416,.003,.003,.003,-.01]
  ],{frontPower:.81})
  // Cheeks and ears are subtly sculpted; all face parts are volumetric.
  for(const side of [-1,1]){
    oval(head,skin,[side*.311,-.08,-.005],[.068,.115,.058],[0,side*.22,side*-.10])
    oval(head,inner,[side*.352,-.078,.017],[.024,.071,.033],[0,side*.2,side*-.1])
    oval(head,skin,[side*.323,-.143,.028],[.03,.034,.035])
    // almond-shaped eyes with dark limbal ring, iris, pupil and catchlights
    const x=side*.123
    oval(head,white,[x,.038,.269],[.077,.041,.026],[0,side*.10,side*-.025])
    oval(head,iris,[x-.003,.038,.291],[.030,.033,.010])
    oval(head,pupil,[x-.003,.038,.300],[.016,.020,.005])
    oval(head,glint,[x-.012,.048,.305],[.006,.006,.003])
    line(head,skinDark,[[x-.073,.035,.281],[x-.045,.067,.287],[x,.079,.296],[x+.046,.066,.287],[x+.074,.035,.278]],.006,22)
    line(head,skinDark,[[x-.073,.034,.278],[x-.042,.004,.289],[x+.012,.000,.293],[x+.071,.035,.278]],.004,20)
    // Strong but naturally shaped eyebrows, tapered at the temple.
    sweep(head,brow,[[x-side*.083,.123,.281],[x-side*.043,.138,.293],[x+.014*side,.146,.294],[x+side*.081,.126,.277]],[[.007,.006],[.016,.009],[.013,.008],[.002,.002]],28,10)
  }
  // A shaped nose bridge and rounded nose tip, with small recessed nostrils.
  sweep(head,skin,[[0,.071,.285],[0,-.015,.314],[0,-.091,.347],[0,-.143,.335]],[[.045,.036],[.045,.042],[.056,.045],[.04,.025]],28,20)
  oval(head,skin,[0,-.106,.337],[.057,.044,.048])
  for(const side of[-1,1]){
    oval(head,skin,[side*.046,-.126,.312],[.031,.025,.032])
    oval(head,skinDark,[side*.034,-.142,.335],[.013,.006,.008],[.4,side*.12,0],20)
  }
  // Relaxed closed smile, natural lip volume and a subtle moustache/goatee.
  line(head,lip,[[-.104,-.234,.271],[-.052,-.227,.293],[0,-.232,.313],[.055,-.227,.293],[.105,-.228,.271]],.009,28)
  line(head,material('#b77c69',.83),[[-.081,-.242,.279],[0,-.252,.305],[.081,-.241,.279]],.008,24)
  for(const side of[-1,1]){
    for(let i=0;i<12;i++){
      const t=i/11;const x=side*(.018+t*.092),y=-.186-.019*t,z=.312-.032*t*t
      line(head,beard,[[x,y,z],[x+side*.007,y-.015,z+.004],[x+side*.009,y-.028,z]],.0018,5)
    }
  }
  for(let i=0;i<23;i++){
    const t=i/22,x=(t-.5)*.19,y=-.303-.037*Math.sin(t*Math.PI),z=.238+.027*Math.sin(t*Math.PI)
    line(head,beard,[[x,y,z],[x*.99,y-.019,z-.002]],.0016,4)
  }
  // Clear acetate eyeglass frames: rounded rectangular lenses, bridge and temples.
  const frame=new THREE.MeshPhysicalMaterial({color:'#cdbbab',roughness:.47,transparent:true,opacity:.64,metalness:.02,clearcoat:.12})
  const glass=new THREE.MeshPhysicalMaterial({color:'#e0edf0',transparent:true,opacity:.045,roughness:.38,metalness:0,envMapIntensity:.07,depthWrite:false,side:THREE.DoubleSide})
  const hinge=material('#a59a8c',.3,{metalness:.65})
  function lens(side){
    const cx=side*.144,cy=.035,cz=.326,hw=.119,hh=.099,r=.037
    const shape=new THREE.Shape()
    shape.moveTo(cx-hw+r,cy-hh);shape.lineTo(cx+hw-r,cy-hh);shape.quadraticCurveTo(cx+hw,cy-hh,cx+hw,cy-hh+r);shape.lineTo(cx+hw,cy+hh-r);shape.quadraticCurveTo(cx+hw,cy+hh,cx+hw-r,cy+hh);shape.lineTo(cx-hw+r,cy+hh);shape.quadraticCurveTo(cx-hw,cy+hh,cx-hw,cy+hh-r);shape.lineTo(cx-hw,cy-hh+r);shape.quadraticCurveTo(cx-hw,cy-hh,cx-hw+r,cy-hh)
    const outline=shape.getPoints(12).map(p=>V(p.x,p.y,cz-.10*Math.abs(p.x)))
    const outlineCurve=new THREE.CatmullRomCurve3(outline,false)
    mesh(head,new THREE.TubeGeometry(outlineCurve,64,.0075,8,false),frame)
    const lensMesh=mesh(head,new THREE.ShapeGeometry(shape,20),glass,[0,0,cz-.023]);lensMesh.castShadow=false;lensMesh.receiveShadow=false
    line(head,frame,[[side*.265,.104,.307],[side*.305,.105,.227],[side*.337,.037,.015],[side*.31,-.02,-.073]],.006,22)
    rounded(head,hinge,[side*.266,.099,.307],[.025,.02,.018],.003)
  }
  lens(-1);lens(1)
  line(head,frame,[[-.026,.071,.337],[0,.09,.352],[.026,.071,.337]],.008,15)
  // Sculpted hair cap with a formally shaped hairline and full geometry at the back.
  const hpos=[],huv=[],hidx=[],rows=36,cols=72
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const theta=j/cols*TAU,front=Math.max(0,Math.cos(theta))
    const maxPhi=2.22-.94*front +.10*Math.sin(theta*2)
    const phi=i/rows*maxPhi,sp=Math.sin(phi)
    const ridge=1+.017*Math.sin(theta*24+phi*9)
    const quiff=.10*Math.exp(-Math.pow((phi-.44)/.44,2))*front*front
    hpos.push(.338*sp*Math.sin(theta)*ridge,.115+.36*Math.cos(phi)*ridge+quiff,-.035+.311*sp*Math.cos(theta)*ridge);huv.push(j/cols,i/rows)
    if(i<rows&&j<cols){const n=i*(cols+1)+j;hidx.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2)}
  }
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hpos,3));hg.setAttribute('uv',new THREE.Float32BufferAttribute(huv,2));hg.setIndex(hidx);hg.computeVertexNormals();mesh(head,hg,hair)
  // Broad swept locks, each tapered and shaped, not floating spikes.
  const locks=[
    [[-.27,.22,.17],[-.27,.36,.22],[-.17,.48,.22],[.045,.48,.21],[.19,.355,.216]],
    [[-.19,.26,.25],[-.14,.43,.31],[.03,.51,.30],[.215,.445,.22],[.275,.31,.18]],
    [[-.075,.29,.305],[-.02,.46,.375],[.145,.47,.335],[.28,.37,.235]],
    [[.03,.29,.30],[.10,.405,.365],[.24,.391,.28],[.306,.28,.17]],
    [[-.29,.15,.095],[-.32,.28,.005],[-.23,.43,-.055],[-.04,.49,-.09],[.20,.41,-.13]],
    [[-.25,.20,-.12],[-.20,.37,-.20],[0,.46,-.25],[.25,.32,-.20]],
    [[-.19,.19,-.26],[-.13,.36,-.315],[.11,.39,-.337],[.24,.24,-.294]],
    [[.13,.29,-.26],[.29,.30,-.14],[.32,.19,.02],[.29,.1,.105]],
    [[-.31,.12,-.09],[-.30,.30,-.12],[-.23,.38,-.03],[-.09,.42,.13]]
  ]
  locks.forEach((pts,i)=>{
    sweep(head,i%3===0?hairMid:hair,pts,pts.map((_,j)=>j===pts.length-1?[.002,.002]:j===0?[.025,.021]:[.035,.027]),35,16)
    if(i<4)line(head,hairEdge,pts.map((p,j)=>[p[0],p[1]+(j===0||j===pts.length-1?.002:.025),p[2]+.024]),.0018,36)
  })
  return head
}
function makeLaptop(parent){
  const alu=material('#777a78',.34,{metalness:.74}),silver=material('#a4a8a6',.35,{metalness:.7}),black=material('#171f20',.56),keyMat=material('#29302e',.73),screen=material('#182a2c',.4,{emissive:'#0a1719',emissiveIntensity:.3})
  const laptop=new THREE.Group();laptop.position.set(0,1.137,.78);laptop.rotation.y=-.045;parent.add(laptop)
  rounded(laptop,alu,[0,0,0],[.82,.048,.59],.018)
  rounded(laptop,silver,[0,.025,0],[.8,.009,.565],.004)
  rounded(laptop,black,[0,.032,.082],[.714,.008,.275],.004)
  const keygeo=new RoundedBoxGeometry(.052,.007,.034,2,.003)
  const keys=new THREE.InstancedMesh(keygeo,keyMat,60);const mat=new THREE.Matrix4()
  let n=0;for(let row=0;row<5;row++)for(let col=0;col<12;col++){mat.makeTranslation(-.314+col*.057,.042,.205-row*.047);keys.setMatrixAt(n++,mat)}
  keys.castShadow=true;laptop.add(keys)
  rounded(laptop,silver,[0,.035,-.142],[.29,.009,.17],.009)
  // Trackpad outline / ports / hinge / bottom rubber feet.
  for(const side of[-1,1]){
    for(let i=0;i<3;i++)rounded(laptop,black,[side*.412,-.003,-.08+i*.083],[.004,.015,.049],.001)
    for(const z of[-.22,.22])oval(laptop,black,[side*.31,-.029,z],[.038,.007,.038],undefined,16)
    rounded(laptop,black,[side*.23,.031,.277],[.16,.032,.036],.012)
  }
  const lid=new THREE.Group();lid.position.set(0,.035,.275);lid.rotation.x=.32;laptop.add(lid)
  // Local +Y is vertical, front of display faces the character (-Z).
  rounded(lid,alu,[0,.278,0],[.83,.56,.038],.021)
  rounded(lid,black,[0,.277,-.022],[.795,.524,.012],.004)
  rounded(lid,screen,[0,.278,-.03],[.746,.47,.005],.002)
  const uiMat=material('#7ea69a',.72,{emissive:'#385e55',emissiveIntensity:.4})
  const uiMute=material('#496664',.8,{emissive:'#183933',emissiveIntensity:.2})
  for(let i=0;i<8;i++)rounded(lid,i%3===0?uiMat:uiMute,[-.13+i%2*.027,.46-i*.040,-.034],[.26-(i%3)*.045,.009,.0025],.001)
  for(let i=0;i<4;i++)rounded(lid,uiMute,[.24,.44-i*.085,-.034],[.12,.046,.0025],.001)
  oval(lid,black,[0,.525,-.03],[.012,.009,.003],undefined,16)
  rounded(lid,silver,[0,.292,.021],[.106,.077,.005],.012)
  return laptop
}
function makeShoe(parent,xyz,angle,shoe,sole,laces){
  const group=new THREE.Group();group.position.set(...xyz);group.rotation.set(-.10,angle,0);parent.add(group)
  rounded(group,sole,[0,.025,.095],[.235,.082,.43],.04)
  oval(group,shoe,[0,.107,.112],[.115,.106,.214],[.10,0,0],32)
  oval(group,shoe,[0,.155,-.057],[.112,.14,.112],[0,0,0],28)
  rounded(group,shoe,[0,.135,-.086],[.19,.13,.15],.035)
  for(let i=0;i<5;i++)line(group,laces,[[-.071,.180-i*.006,-.005+i*.042],[0,.202-i*.010,.014+i*.042],[.071,.18-i*.006,-.005+i*.042]],.008,12)
  line(group,material('#d0d0c7',.86),[[-.11,.105,-.12],[-.116,.093,.07],[-.091,.083,.24]],.006,20)
  return group
}
function makeHeadphones(parent){
  const rubber=material('#292c2a',.72),metal=material('#484947',.42,{metalness:.5})
  const phones=new THREE.Group();phones.position.set(0,1.79,-.11);parent.add(phones)
  const band=[];for(let i=0;i<=28;i++){const a=.02+i/28*Math.PI;band.push([Math.cos(a)*.29,-.01, -.12-Math.sin(a)*.18])}
  line(phones,rubber,band,.034,32)
  for(const side of[-1,1]){
    const cup=new THREE.Group();cup.position.set(side*.265,-.012,.12);cup.rotation.set(.20,side*.38,side*-.17);phones.add(cup)
    oval(cup,rubber,[0,0,0],[.105,.127,.067],undefined,32)
    oval(cup,metal,[0,0,.046],[.088,.11,.027],undefined,32)
    oval(cup,rubber,[0,0,.065],[.073,.092,.018],undefined,28)
    circleArc(cup,material('#a1a199',.4,{metalness:.48}),.078,0,.073,0,TAU,.004)
  }
}
export function buildAvatar(){
  const group=new THREE.Group();group.name='Safik - seated 360 character'
  const skin=material('#b47f61',.82,{envMapIntensity:.25}),shirt=textile('#526b59',.017,7),shirtEdge=material('#425947',.93),pants=textile('#ad9b84',.021,7),pantsSeam=material('#93816c',.94)
  const shoe=textile('#f0f0e7',.010,5),sole=material('#e8e5dc',.86),laces=material('#faf9f3',.78)
  const chair=new THREE.Group();chair.name='Complete upholstered beanbag';group.add(chair);makeChair(chair)
  const body=new THREE.Group();body.name='Seated character';group.add(body)
  // Pelvis and trousers; continuous bent leg meshes with garment fold contours.
  oval(body,pants,[0,.89,.20],[.43,.265,.36],[-.20,0,0],36)
  const legPoints=[
    [[-.205,.96,.13],[-.36,.99,.46],[-.39,.89,.78],[-.43,.62,1.12],[-.41,.40,1.33]],
    [[.185,.96,.13],[.32,.99,.42],[.32,.96,.80],[.23,.73,1.18],[.055,.50,1.57]]
  ]
  legPoints.forEach((pts,i)=>{
    sweep(body,pants,pts,[[.22,.205],[.21,.196],[.18,.175],[.139,.139],[.105,.112]],64,24)
    const side=i?1:-1
    line(body,pantsSeam,pts.map((p,j)=>[p[0]+side*(.15-j*.016),p[1]+.04,p[2]+.01]),.006,40)
    for(let j=0;j<3;j++)line(body,pantsSeam,[[pts[2][0]-.10,pts[2][1]+.13-j*.037,pts[2][2]+.05+j*.045],[pts[2][0],pts[2][1]+.142-j*.033,pts[2][2]+.08+j*.05],[pts[2][0]+.10,pts[2][1]+.11-j*.035,pts[2][2]+.06+j*.04]],.006,14)
    oval(body,skin,[pts[4][0],pts[4][1]-.033,pts[4][2]+.035],[.095,.105,.09])
    makeShoe(body,[pts[4][0],pts[4][1]-.21,pts[4][2]+.015],side*.13,shoe,sole,laces)
  })
  const torso=new THREE.Group();torso.position.set(0,1.33,-.09);torso.rotation.x=-.10;body.add(torso)
  loft(torso,shirt,[[-.37,.28,.19,.22,.04],[-.30,.36,.245,.275,.025],[-.13,.36,.24,.27,0],[.08,.40,.235,.25,-.012],[.26,.43,.21,.23,-.016],[.35,.35,.17,.18,-.02],[.415,.18,.13,.13,-.012],[.43,.132,.12,.12,0]],{frontPower:.9})
  // collar and neck
  oval(body,skin,[0,1.78,-.065],[.144,.224,.136],[-.05,0,0],32)
  const collar=[];for(let i=0;i<=64;i++){const a=i/64*TAU;collar.push([Math.cos(a)*.154,.426+.009*Math.sin(a),Math.sin(a)*.139])}
  line(torso,shirtEdge,collar,.021,64)
  // Sleeve forms and bare forearms. Wrists and fingers rest on the keyboard.
  for(const side of [-1,1]){
    const shoulder=[side*.34,1.605,-.10],elbow=[side*.475,1.205,.285],wrist=[side*.25,1.202,.63]
    sweep(body,shirt,[shoulder,[side*.43,1.49,.015],[side*.475,1.365,.14]],[[.183,.18],[.168,.158],[.135,.127]],30,24)
    sweep(body,skin,[[side*.475,1.365,.14],elbow,[side*.395,1.18,.45],wrist],[[.115,.113],[.112,.108],[.101,.092],[.073,.064]],46,24)
    const sleeveRim=[];for(let i=0;i<=36;i++){const a=i/36*TAU;sleeveRim.push([side*.475+.132*Math.cos(a),1.365+.094*Math.sin(a)*.72,.14+.094*Math.sin(a)*.67])}
    line(body,shirtEdge,sleeveRim,.009,38)
  }
  const laptop=makeLaptop(group)
  const hands=[]
  for(const side of[-1,1]){
    const hand=new THREE.Group();hand.position.set(side*.25,1.195,.63);hand.rotation.y=side*-.18;body.add(hand)
    oval(hand,skin,[0,0,.048],[.082,.044,.105],[-.15,0,0],28)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.035
      sweep(hand,skin,[[x,-.005,.105],[x,-.013,.147],[x,-.040,.179]],[[.019,.016],[.017,.014],[.009,.01]],16,12)
    }
    sweep(hand,skin,[[side*-.053,-.007,.029],[side*-.106,-.019,.075],[side*-.103,-.036,.113]],[[.025,.023],[.022,.018],[.013,.011]],16,12)
    hands.push(hand)
  }
  makeHeadphones(body)
  const head=makeHead(body,new THREE.MeshLambertMaterial({color:"\u0023b98368"}))
  group.rotation.y=-.03
  return {group, head, hands, laptop}
}
