// R8 Spyder inspired soft-top kinematics. The licensed coupe's windshield,
// mirrors, sculpted panels and wheels remain intact; only upper cabin is cut.
// Reference: Audi MediaCenter R8 press information (2019), page 8: Z-fold
// textile canopy, separate retractable rear glazing, covered storage shelf.
import * as THREE from 'three'

const clamp=v=>THREE.MathUtils.clamp(v,0,1)
const ease=v=>{v=clamp(v);return v*v*(3-2*v)}
const phase=(p,a,b)=>ease((p-a)/(b-a))
const mix=THREE.MathUtils.lerp
// Remove the intersection of the two upper-cabin half planes, preserving
// exact cut seams by inserting interpolated vertices rather than deleting
// entire triangles. The retained windshield boundary is a little ahead of
// the roof latch. The lower edge blends into the original shoulders.
function clipCabin(g,planes){
 const p=g.attributes.position,n=g.attributes.normal,idx=g.index.array
 const pos=Array.from(p.array),nor=Array.from(n.array),out=[],get=(i)=>({i,p:new THREE.Vector3().fromBufferAttribute(p,i),n:new THREE.Vector3().fromBufferAttribute(n,i)})
 const append=v=>{if(v.i!==undefined)return v.i;let i=pos.length/3;pos.push(...v.p.toArray());nor.push(...v.n.normalize().toArray());return i}
 const clip=(poly,fn,keep)=>{const rs=[];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],da=fn(a.p),db=fn(b.p),inA=keep*da>=0,inB=keep*db>=0;if(inA)rs.push(a);if(inA!==inB){const t=da/(da-db);rs.push({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t)})}}return rs}
 const emit=poly=>{if(poly.length<3)return;const a=append(poly[0]);for(let k=1;k<poly.length-1;k++)out.push(a,append(poly[k]),append(poly[k+1]))}
 for(let i=0;i<idx.length;i+=3){
  let poly=[get(idx[i]),get(idx[i+1]),get(idx[i+2])]
  for(const f of planes){if(poly.length<3)break;emit(clip(poly,f,-1));poly=clip(poly,f,1)}
 }
 const result=new THREE.BufferGeometry();result.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));result.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));result.setIndex(out);result.computeBoundingBox();result.computeBoundingSphere();return result
}
// The glazing batch contains discrete connected pieces; classify by measured
// extents to retain the original front windshield and mirror glass exactly.
function splitGlass(g){
 const p=g.attributes.position,idx=g.index.array,parent=Int32Array.from({length:p.count},(_,i)=>i),map=new Map()
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 const join=(a,b)=>{parent[find(a)]=find(b)}
 for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(':');if(map.has(key))join(i,map.get(key));else map.set(key,i)}
 for(let i=0;i<idx.length;i+=3){join(idx[i],idx[i+1]);join(idx[i],idx[i+2])}
 const groups=new Map()
 for(let i=0;i<idx.length;i+=3){let id=find(idx[i]);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(idx[i],idx[i+1],idx[i+2])}
 const fixed=[],side=[]
 for(const ids of groups.values()){
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity
  for(const i of ids){minX=Math.min(minX,p.getX(i));maxX=Math.max(maxX,p.getX(i));minZ=Math.min(minZ,p.getZ(i));maxZ=Math.max(maxZ,p.getZ(i))}
  if(minZ>.5)fixed.push(...ids)
  else if(maxZ>.6&&Math.max(Math.abs(minX),Math.abs(maxX))>.65)side.push(...ids)
 }
 const subset=ids=>{const h=new THREE.BufferGeometry();h.setAttribute('position',g.attributes.position);h.setAttribute('normal',g.attributes.normal);h.setIndex(ids);h.computeBoundingBox();h.computeBoundingSphere();return h}
 return {fixed:subset(fixed),side:subset(side)}
}
function shaped(rows,mat,name){
 const widthSteps=16,verts=[],ind=[]
 for(let i=0;i<rows.length;i++)for(let j=0;j<=widthSteps;j++){const t=j/widthSteps*2-1,[z,y,w,sag]=rows[i];verts.push(w*t,y-sag*Math.pow(Math.abs(t),2),z)}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<widthSteps;j++){const a=i*(widthSteps+1)+j,b=a+widthSteps+1;ind.push(a,b,a+1,b,b+1,a+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(ind);g.computeVertexNormals()
 const o=new THREE.Mesh(g,mat);o.name=name;return o
}
function panel(body,geometry,mat,name,x,y,z){const o=new THREE.Mesh(geometry,mat);o.name=name;o.position.set(x,y,z);body.add(o);return o}
function box(body,mat,name,x,y,z,w,h,d){return panel(body,new THREE.BoxGeometry(w,h,d),mat,name,x,y,z)}
const closed=[
 [.578,1.363,.69,.035],[.32,1.449,.72,.068],[-.06,1.459,.75,.082],[-.45,1.429,.72,.080],[-.78,1.280,.64,.10],[-1.24,1.115,.57,.035]
]
const stages=[
 // Header detaches and lifts, then concertinas into a flat stack. Each row
 // maintains its lateral shape; changing arc lengths imply flexible fabric.
 [0,closed],
 [.26,[[.52,1.52,.69,.035],[.28,1.57,.72,.068],[-.06,1.56,.75,.08],[-.45,1.49,.72,.08],[-.78,1.36,.64,.09],[-1.24,1.12,.57,.035]]],
 [.48,[[-.18,1.83,.69,.035],[-.39,1.70,.72,.05],[-.21,1.57,.75,.065],[-.57,1.59,.72,.08],[-.79,1.38,.64,.06],[-1.24,1.13,.57,.03]]],
 [.64,[[-.91,1.49,.69,.025],[-1.24,1.47,.71,.04],[-.96,1.41,.73,.04],[-1.24,1.35,.70,.034],[-.96,1.29,.64,.03],[-1.29,1.16,.57,.03]]],
 [.79,[[-.94,1.06,.69,.02],[-1.26,1.07,.70,.025],[-.96,1.04,.70,.025],[-1.28,1.01,.69,.025],[-.97,.98,.64,.02],[-1.29,.96,.57,.02]]],
 [1,[[-.94,1.06,.69,.02],[-1.26,1.07,.70,.025],[-.96,1.04,.70,.025],[-1.28,1.01,.69,.025],[-.97,.98,.64,.02],[-1.29,.96,.57,.02]]]
]
export function addAudiConvertibleRoof(car,m){
 const b=car.body,e=car.exterior
 // Cut the genuine original coupe shell only. Preserve the large sculpted
 // lower shell, original door/body creases, front windshield, mirrors etc.
 const planes=[v=>v.y-1.055,v=>.557-v.z]
 e.paint.geometry=clipCabin(e.paint.geometry,planes)
 e.carbon.geometry=clipCabin(e.carbon.geometry,planes)
 e.trim.geometry=clipCabin(e.trim.geometry,planes)
 e.brakelight.geometry=clipCabin(e.brakelight.geometry,planes)
 e.paint.name='Licensed sculpted Audi coachwork with Spyder cabin cut'
 const {fixed,side}=splitGlass(e.glass.geometry);e.glass.geometry=fixed
 const sideGlass=new THREE.Mesh(side,m.glass);sideGlass.name='Retractable original Audi side glazing';b.add(sideGlass)
 const cloth=new THREE.MeshPhysicalMaterial({name:'Woven graphite soft top',color:0x1c2027,roughness:.92,metalness:0,side:THREE.DoubleSide,sheen:1,sheenColor:0x505259,sheenRoughness:.8})
 const lidMat=m.paint.clone();lidMat.side=THREE.DoubleSide
 // Smooth low permanent aft guard cowls bridge the source quarter panels
 // and deck. Painted service lid hides the stowed textile.
 for(const sign of [-1,1]){
  const c=shaped([[-.63,1.065,.16,.018],[-.94,1.122,.20,.022],[-1.27,1.10,.21,.024],[-1.64,1.055,.23,.025],[-1.89,1.02,.20,.022]],lidMat,'Sculpted Spyder rear deck shoulder')
  c.position.x=sign*.74;b.add(c)
 }
 const shelf=shaped([[-.72,.91,.73,0],[-1.4,.90,.70,0]],m.carbon,'Recessed roof storage tray');b.add(shelf)
 // Aft panel retains the V10 cooling slots, while the smaller forward lid
 // hinges from its rear edge to expose the textile's storage tray.
 const rearDeck=shaped([[-1.51,1.075,.72,.045],[-1.7,1.048,.78,.04],[-1.95,1.016,.68,.04],[-2.08,.98,.53,.035]],lidMat,'Permanent rear engine deck');b.add(rearDeck)
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const vent=box(b,m.carbon,'Rear engine deck cooling vent',side*.46,1.078-i*.005,-1.57-i*.055,.38,.018,.027);vent.rotation.z=side*-.06
 }
 const lidPivot=new THREE.Group();lidPivot.position.set(0,1.076,-1.51);lidPivot.name='Rear deck roof-storage lid hinge';b.add(lidPivot)
 const lid=shaped([[.78,.014,.71,.033],[.41,.03,.74,.035],[0,0,.72,.035]],lidMat,'Painted articulated roof-storage lid');lidPivot.add(lid)
 // Rear window drops vertically through bulkhead, independent of fabric.
 const rearWindow=panel(b,new THREE.BoxGeometry(.94,.23,.025),m.glass,'Independent retractable rear window',0,1.141,-.84)
 const rearSeal=box(b,m.trim,'Rear glass upper rubber gasket',0,1.258,-.84,.96,.022,.028)
 // Header bows follow the same deforming surface; dark edge seam pipes
 // are part of each cross-section rather than unrelated floating frames.
 const roof=shaped(closed,cloth,'Animated graphite textile Z-fold canopy');b.add(roof)
 // The Spyder's rear central opening looks through its separate vertical
 // window; retain the cloth buttress fins on either side.
 const roofIndex=roof.geometry.index.array;roof.geometry.setIndex(Array.from(roofIndex).filter((_,k)=>{const cell=Math.floor(k/6);return !(Math.floor(cell/16)===4&&cell%16>=2&&cell%16<14)}));roof.geometry.computeVertexNormals()
 const fins=[];for(const sign of [-1,1]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(closed.length*6),3));const ids=[];for(let i=0;i<closed.length-1;i++){let a=i*2;ids.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ids);const fin=new THREE.Mesh(g,cloth);fin.name='Folding cloth side fin';fin.userData.side=sign;b.add(fin);fins.push(fin)}
 const seams=[];for(let i=0;i<closed.length;i++){const seam=shaped([[0,0,1,0],[0,0,1,0]],m.trim,'Flexible roof cross bow');b.add(seam);seams.push(seam)}
 const setRows=(mesh,rows)=>{const a=mesh.geometry.attributes.position;for(let i=0;i<rows.length;i++)for(let j=0;j<=16;j++){const t=j/8-1,[z,y,w,sag]=rows[i];a.setXYZ(i*17+j,w*t,y-sag*t*t,z)}a.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere()}
 const api={progress:0,roof,fins,lid:lidPivot,sideGlass,rearWindow,setProgress(value){
  const p=api.progress=clamp(value)
  const drop=phase(p,0,.18),lift=phase(p,.13,.29)*(1-phase(p,.80,.99))
  sideGlass.position.y=-.43*drop;rearWindow.position.y=1.141-.34*drop;rearSeal.position.y=1.258-.34*drop
  lidPivot.rotation.x=-lift*1.17 // hinge axis spans the rear width
  let i=0;while(i<stages.length-2&&p>stages[i+1][0])i++
  const [a,ra]=stages[i],[z,rz]=stages[i+1],f=phase(p,a,z),rows=ra.map((r,k)=>r.map((v,j)=>mix(v,rz[k][j],f)))
  setRows(roof,rows)
  for(const fin of fins){const attr=fin.geometry.attributes.position,sign=fin.userData.side,fold=1-.8*phase(p,.30,.79);for(let k=0;k<rows.length;k++){const [z,y,w,sag]=rows[k],extra=[.025,.065,.065,.10,.13,.07][k]*fold,depth=[.03,.075,.08,.23,.12,.035][k]*fold;attr.setXYZ(k*2,sign*w,y-sag,z);attr.setXYZ(k*2+1,sign*(w+extra),y-sag-depth,z)}attr.needsUpdate=true;fin.geometry.computeVertexNormals();fin.geometry.computeBoundingSphere();fin.visible=p<.92}
  for(let k=0;k<seams.length;k++){const [z,y,w,sag]=rows[k];setRows(seams[k],[[z-.008,y+.003,w,sag],[z+.008,y+.003,w,sag]])}
  roof.visible=p<.92;for(const seam of seams)seam.visible=roof.visible // fully stowed beneath closed lid
  rearWindow.visible=rearSeal.visible=drop<.995
 }}
 car.convertibleRoof=api;api.setProgress(0)
 return api
}
