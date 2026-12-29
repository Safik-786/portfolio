import * as THREE from 'three'

// The existing CC BY Arion Digital model has authored UV/index islands
// for the actual roof skin, door panels, mirrors and side glazing. Move
// those source triangles intact; never overlay an artificial body part.
const clamp=THREE.MathUtils.clamp
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)}
function indexedIslands(g){
 const index=g.index.array,n=g.attributes.position.count,parent=new Int32Array(n)
 for(let i=0;i<n;i++)parent[i]=i
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 for(let i=0;i<index.length;i+=3){parent[root(index[i])]=root(index[i+1]);parent[root(index[i+1])]=root(index[i+2])}
 const result=new Map()
 for(let i=0;i<index.length;i+=3){const k=root(index[i]);if(!result.has(k))result.set(k,[]);result.get(k).push(i)}
 return [...result.values()]
}
function bounds(g,list){
 const p=g.attributes.position,uv=g.attributes.uv,index=g.index.array,a=new THREE.Vector3(),lo=new THREE.Vector3(Infinity,Infinity,Infinity),hi=new THREE.Vector3(-Infinity,-Infinity,-Infinity)
 let u0=Infinity,u1=-Infinity
 for(const i of list)for(let j=0;j<3;j++){const k=index[i+j];a.fromBufferAttribute(p,k);lo.min(a);hi.max(a);u0=Math.min(u0,uv.getX(k));u1=Math.max(u1,uv.getX(k))}
 return {lo,hi,u0,u1}
}
function partGeometry(g,triangles,origin=new THREE.Vector3()){
 const original=g.index.array,p=[],n=[],uv=[],index=[],map=new Map()
 for(const t of triangles)for(let k=0;k<3;k++){
  const i=original[t+k]
  if(!map.has(i)){
   map.set(i,p.length/3);const a=g.attributes.position,b=g.attributes.normal,c=g.attributes.uv
   p.push(a.getX(i)-origin.x,a.getY(i)-origin.y,a.getZ(i)-origin.z);n.push(b.getX(i),b.getY(i),b.getZ(i));uv.push(c.getX(i),c.getY(i))
  }
  index.push(map.get(i))
 }
 const part=new THREE.BufferGeometry();part.setAttribute('position',new THREE.Float32BufferAttribute(p,3));part.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));part.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));part.setIndex(index);part.computeBoundingBox();part.computeBoundingSphere()
 return part
}
function partition(g,glass=false){
 const parts={fixed:[],roofLeft:[],roofRight:[],doorLeft:[],doorRight:[]}
 for(const list of indexedIslands(g)){
  const {lo,hi,u0,u1}=bounds(g,list)
  const roof=!glass&&list.length>8&&lo.y>=1.23&&lo.z>-.71&&hi.z<.585&&lo.x>-.65&&hi.x<.65&&u0>.41&&u1<.67
  if(roof){parts[hi.x<=.001?'roofLeft':'roofRight'].push(...list);continue}
  let kind='fixed'
  for(const side of [-1,1]){
   const l=side<0?-hi.x:lo.x,h=side<0?-lo.x:hi.x
   const skin=!glass&&l>=.56&&h>.65&&hi.z<=1.035&&lo.z>=-.365&&lo.y>=.275&&hi.y<=1.25&&h<=1.11
   const mirror=!glass&&l>=.945&&h<=1.24&&lo.z>=.70&&hi.z<.965&&lo.y>=.69&&hi.y<=1.055
   const window=glass&&l>=.62&&h<=.96&&lo.z>=-.20&&hi.z<=.84&&lo.y>=.8&&hi.y<=1.22
   if(skin||mirror||window){kind=side<0?'doorLeft':'doorRight';break}
  }
  parts[kind].push(...list)
 }
 // Keep the windshield, its header, rear hatch and buttresses stationary.
 // A small interior headliner may use a separate shared UV island; extract
 // only its actual horizontal cabin-area triangles, never the pillars.
 if(!glass){
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,ids=g.index.array,fixed=[]
  for(const t of parts.fixed){
   const v=[ids[t],ids[t+1],ids[t+2]],xs=v.map(i=>p.getX(i)),ys=v.map(i=>p.getY(i)),zs=v.map(i=>p.getZ(i))
   const sign=xs.reduce((a,b)=>a+b,0)<0?-1:1
   // Dark inner door trim uses a shared black atlas region rather than
   // a discrete island. Move its actual door-area faces too so a closed
   // black wall cannot obstruct the revealed cockpit opening.
   const innerDoor=v.every(i=>sign*p.getX(i)>=.60&&sign*p.getX(i)<=.98&&p.getZ(i)>=-.365&&p.getZ(i)<=1.035&&p.getY(i)>=.175&&p.getY(i)<=1.24&&uv.getX(i)>.940&&uv.getX(i)<.954)
   if(innerDoor){parts[sign<0?'doorLeft':'doorRight'].push(t);continue}
   const liner=v.every(i=>p.getY(i)>1.12&&Math.abs(p.getX(i))<.650&&p.getZ(i)>-.705&&p.getZ(i)<.582&&n.getY(i)<-.58)&&Math.min(...zs)<.49&&Math.max(...zs)>-.55
   // Original side roof caps above the door window must join the
   // removable roof panel instead of forming a false longitudinal cage.
   const sideRail=v.every(i=>sign*p.getX(i)>.54&&sign*p.getX(i)<.78&&p.getZ(i)>-.725&&p.getZ(i)<.60&&p.getY(i)>1.145)&&Math.max(...ys)>1.215
   // Preserve the windshield's actual transverse fixed header at z>.50.
   if(liner||sideRail){parts[sign<0?'roofLeft':'roofRight'].push(t)}
   else fixed.push(t)
  }
  parts.fixed=fixed
 }
 return parts
}
function makeMesh(root,g,material,name){const m=new THREE.Mesh(g,material);m.name=name;root.add(m);return m}
// Carbon underside/edge closure, preserving exact outer licensed skin.
function panelBacking(geo,depth=.014){
 const pos=geo.attributes.position,index=geo.index.array,p=[],idx=[],keys=new Map(),edges=new Map(),vertices=[]
 const key=i=>{const x=Math.round(pos.getX(i)*1e4),y=Math.round(pos.getY(i)*1e4),z=Math.round(pos.getZ(i)*1e4),k=x+':'+y+':'+z;if(!keys.has(k)){keys.set(k,vertices.length);vertices.push([x/1e4,y/1e4,z/1e4])}return keys.get(k)}
 for(let i=0;i<index.length;i+=3){
  const a=key(index[i]),b=key(index[i+1]),c=key(index[i+2])
  for(const [u,v] of [[a,b],[b,c],[c,a]]){const k=u<v?u+':'+v:v+':'+u;if(edges.has(k))edges.get(k).count++;else edges.set(k,{u,v,count:1})}
  idx.push(a,c,b)
 }
 for(const [x,y,z] of vertices)p.push(x,y-depth,z)
 const n=vertices.length
 for(const [x,y,z] of vertices)p.push(x,y,z)
 for(const {u,v,count} of edges.values())if(count===1)idx.push(u,v,u+n,v,v+n,u+n)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g
}
export function installAventadorOpenings(body,sourceBody,sourceGlass,paint,glazing){
 const bp=partition(sourceBody),gp=partition(sourceGlass,true)
 const shell=makeMesh(body,partGeometry(sourceBody,bp.fixed),paint,'Aventador detailed licensed coachwork')
 const fixedGlass=makeMesh(body,partGeometry(sourceGlass,gp.fixed),glazing,'Aventador fixed windshield rear glass and light lenses')
 const carbon=new THREE.MeshPhysicalMaterial({color:0x101518,roughness:.52,metalness:.34,clearcoat:.38,side:THREE.DoubleSide})
 const roofPanels=[]
 for(const [side,kind] of [[-1,'roofLeft'],[1,'roofRight']]){
  const origin=new THREE.Vector3(side*.315,1.30,-.055),root=new THREE.Group();root.name=side<0?'Left removable carbon roof panel':'Right removable carbon roof panel';root.position.copy(origin);body.add(root)
  const roofMat=paint.clone(),backMat=carbon.clone(),geo=partGeometry(sourceBody,bp[kind],origin)
  const skin=makeMesh(root,geo,roofMat,'Original UV-mapped removable roof skin')
  const outerFaces=bp[kind].filter(t=>{const idx=sourceBody.index.array,n=sourceBody.attributes.normal;return [idx[t],idx[t+1],idx[t+2]].every(i=>n.getY(i)>.20)})
  const outer=partGeometry(sourceBody,outerFaces,origin),backing=makeMesh(root,panelBacking(outer),backMat,'Low profile carbon-fibre underside');outer.dispose()
  roofPanels.push({side,root,origin,skin,backing,roofMat,backMat,triangles:bp[kind].length})
 }
 // Game-specific rear-deck storage cradle. The Aventador Roadster has
 // removable rigid panels; this is a fictional assisted rear stow rather
 // than a claim that the actual car has a powered retractable roof.
 // Low-profile carbon rails follow the slope of the original engine deck
 // and retain both panels side by side, leaving the cockpit unobstructed.
 const cradle=new THREE.Group();cradle.name='Rear deck removable roof docking cradle';body.add(cradle)
 const latchMat=new THREE.MeshStandardMaterial({color:0x383e40,metalness:.75,roughness:.29})
 for(const side of [-1,1]){
  const rail=makeMesh(cradle,new THREE.BoxGeometry(.065,.045,1.01),carbon,'Recessed rear roof docking rail')
  rail.position.set(side*.51,1.205,-1.365);rail.rotation.x=-.18
  // Pad heights are fitted to the measured deck and stowed panel
  // surfaces, so the rack is mechanically supported instead of floating.
  for(const [z,deckY,panelY] of [[-.94,1.222,1.414],[-1.76,1.035,1.332]]){
   const height=panelY-deckY-.015
   const latch=makeMesh(cradle,new THREE.BoxGeometry(.095,height,.085),latchMat,'Roof panel retaining pedestal')
   latch.position.set(side*.51,deckY+height/2-.006,z)
  }
 }
 const rearDockZ=-1.31,rearDockY=1.43
 function setRoof(progress){
  const p=clamp(Number(progress)||0,0,1)
  const lift=smooth(p/.27),travel=smooth((p-.27)/.48),seat=smooth((p-.75)/.25)
  for(const r of roofPanels){
   // Lift clear of the windshield header and buttresses, translate toward
   // the negative-Z rear deck, then settle onto the sloped storage rails.
   // No fade, scale change, or mesh disappearance: the actual panels
   // remain visible and the closing sequence traces the same path back.
   r.root.position.set(r.origin.x+r.side*.035*lift*(1-travel),
    THREE.MathUtils.lerp(r.origin.y+.34*lift,rearDockY,seat),
    THREE.MathUtils.lerp(r.origin.z,rearDockZ,travel))
   r.root.rotation.set(-.18*travel,0,.045*r.side*lift*(1-travel))
   r.root.visible=true
  }
  roof.progress=p
 }
 const roof={panels:roofPanels,meshes:roofPanels.flatMap(p=>[p.skin,p.backing]),cradle,setProgress:setRoof,progress:0}
 const doors=[]
 for(const [side,kind] of [[-1,'doorLeft'],[1,'doorRight']]){
  const hinge=new THREE.Vector3(side*1.025,.65,1.025),pivot=new THREE.Group();pivot.name=side<0?'Driver front-pivot scissor door':'Passenger front-pivot scissor door';pivot.position.copy(hinge);body.add(pivot)
  const skin=makeMesh(pivot,partGeometry(sourceBody,bp[kind],hinge),paint,'Original scissor door coachwork mirror and handle')
  const window=makeMesh(pivot,partGeometry(sourceGlass,gp[kind],hinge),glazing,'Original frameless moving door glass')
  // Compact physical hinge hardware fixed to the front sill, hidden
  // behind the correctly aligned closed door panel.
  const hingeMat=new THREE.MeshStandardMaterial({color:0x33383b,metalness:.72,roughness:.28})
  const pin=makeMesh(body,new THREE.CylinderGeometry(.053,.053,.12,12),hingeMat,'Scissor door front hinge pin')
  pin.rotation.z=Math.PI/2;pin.position.copy(hinge)
  const door={side,pivot,skin,window,hinge,progress:0,setProgress(progress){
   const p=clamp(Number(progress)||0,0,1),t=smooth(p)
   pivot.position.copy(hinge);pivot.position.x+=side*.035*t
   pivot.rotation.set(1.31*t,0,-side*.034*t)
   pin.visible=p>.04
   door.progress=p
  }}
  door.setProgress(0);doors.push(door)
 }
 setRoof(0)
 sourceBody.dispose();sourceGlass.dispose()
 return {shell,fixedGlass,roof,doors,triangleCounts:{body:Object.fromEntries(Object.entries(bp).map(([k,v])=>[k,v.length])),glass:Object.fromEntries(Object.entries(gp).map(([k,v])=>[k,v.length]))}}
}
