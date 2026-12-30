import * as THREE from 'three'
import {newCar,carApproach,carContains} from '../roadLayout.js'
import {driveProfile} from '../drivetrain.js'
import {updateMotorcyclePose} from '../motorcycleGeometry.js'
import {worldGroundHeight} from '../coastalLandscape.js'
import {odishaToPuri} from '../odishaMapCoordinates.js'
import {dhauliTerrainHeight} from './dhauliRoute.js'
import {FLEET_HUBS,FLEET_BAY_DIMENSIONS,fleetGroundAt} from './fleetHubLayout.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const fields=['steer','wheelSpin','lastGear','rpm','speed','braking','shiftHold','shiftLock','flame','burstId']
const articulationKeys=['convertibleRoof','scissorDoor']
const cloneMap=(source,clone)=>{const map=new Map(),walk=(a,b)=>{map.set(a,b);a.children.forEach((o,i)=>walk(o,b.children[i]))};walk(source,clone);return map}
// Share immutable frame meshes and textures, but retain independent movable
// node transforms, brake-light materials and animated cloth buffers. Exact
// OEM-inspired roof/door animation is evaluated through its own existing
// controller and restored synchronously; the tower model is never displaced.
function mirrorArticulation(template,key,map,ownedGeometry){
 const original=template[key];if(!original?.setProgress)return null
 const sourceNodes=[...map.keys()],originalProgress=original.progress??0
 const capture=o=>({p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),v:o.visible})
 const before=new Map(sourceNodes.map(o=>[o,capture(o)])),versions=new Map(sourceNodes.filter(o=>o.isMesh).map(o=>[o,o.geometry?.attributes.position?.version??0]))
 const changed=new Set(),dynamic=new Set()
 for(const p of [0,.35,.65,.91,1]){
  original.setProgress(p)
  for(const o of sourceNodes){const b=before.get(o);if(!b.p.equals(o.position)||!b.q.equals(o.quaternion)||!b.s.equals(o.scale)||b.v!==o.visible)changed.add(o);if(versions.has(o)&&versions.get(o)!==(o.geometry?.attributes.position?.version??0))dynamic.add(o)}
 }
 original.setProgress(originalProgress)
 for(const o of dynamic){const copy=map.get(o);if(copy.geometry===o.geometry){copy.geometry=o.geometry.clone();ownedGeometry.add(copy.geometry)}}
 return {side:original.side,progress:0,setProgress(value){
  const old=original.progress??0;original.setProgress(value)
  for(const o of changed){const copy=map.get(o);copy.position.copy(o.position);copy.quaternion.copy(o.quaternion);copy.scale.copy(o.scale);copy.visible=o.visible}
  for(const o of dynamic){const src=o.geometry,copy=map.get(o).geometry;for(const key of ['position','normal'])if(src.attributes[key]&&copy.attributes[key]){copy.attributes[key].array.set(src.attributes[key].array);copy.attributes[key].needsUpdate=true}copy.computeBoundingSphere()}
  original.setProgress(old);this.progress=value
 }}
}
export function cloneFleetVehicle(template,home){
 const rig=template.rig.clone(true),map=cloneMap(template.rig,rig),get=o=>map.get(o),ownedMaterials=new Set(),ownedGeometry=new Set()
 const vehicle=Object.assign(newCar(home),{index:template.index,label:template.label,kind:template.kind,bikeStyle:template.bikeStyle,halfWidth:template.halfWidth,halfLength:template.halfLength,roadFootprint:template.roadFootprint,wheelRadius:template.wheelRadius,rpm:driveProfile(template.index).idle,rig,body:get(template.body),steering:get(template.steering),riderAnchor:get(template.riderAnchor),pelvisAnchor:get(template.pelvisAnchor),standFoot:template.standFoot?.clone(),grips:template.grips.map(get),feet:template.feet.map(get),wheels:template.wheels.map(w=>({pivot:get(w.pivot),spin:get(w.spin),front:w.front,restPosition:w.restPosition?.clone()})),lamps:template.lamps.map(get),flames:template.flames.map(get),fleetId:home.id,occupied:false})
 if(template.kind==='motorcycle'&&template.motionFx){
  const source=template.motionFx,blurMaterial=source.blurMaterial.clone(),shadow=get(source.shadow)
  ownedMaterials.add(blurMaterial)
  // Fleet copies share immutable geometry and texture, but never the active
  // bike's suspension state, wheel blur levels or shadow instance matrices.
  shadow.instanceMatrix=source.shadow.instanceMatrix.clone()
  const blur=source.blur.map(get);for(const m of blur){m.material=blurMaterial;m.visible=false}
  blurMaterial.opacity=0
  vehicle.motionFx={shadow,blur,blurMaterial,dummy:new THREE.Object3D(),front:0,rear:0,frontV:0,rearV:0,lastSpeed:0,shadowSized:false,targets:vehicle.wheels.map(()=>new THREE.Vector3())}
  vehicle.lowerFork=get(template.lowerFork)
  vehicle.suspensionLinks=template.suspensionLinks.map(link=>({root:get(link.root),baseAxis:link.baseAxis.clone(),restLength:link.restLength,scratch:new THREE.Vector3()}))
  vehicle.customBodyKit=template.customBodyKit?{root:get(template.customBodyKit.root),panels:template.customBodyKit.panels,drawCalls:template.customBodyKit.drawCalls}:undefined
  updateMotorcyclePose(vehicle,home.y??0,home.y??0,home.y??0,0)
 }
 for(const lamp of vehicle.lamps){lamp.material=lamp.material.clone();ownedMaterials.add(lamp.material)}
 for(const flame of vehicle.flames)flame.visible=false
 for(const o of map.values())if(o.name==='Persistent scraped coachwork')o.visible=false
 vehicle.coachwork={contactMesh:get(template.coachwork?.contactMesh??template.coachwork?.mesh),contactMeshes:(template.coachwork?.contactMeshes??[]).map(get).filter(Boolean)}
 for(const key of articulationKeys){const a=mirrorArticulation(template,key,map,ownedGeometry);if(a){vehicle[key]=a;a.setProgress(0)}}
 vehicle.disposeFleetClone=()=>{rig.removeFromParent();ownedMaterials.forEach(o=>o.dispose());ownedGeometry.forEach(o=>o.dispose())}
 vehicle.rig.visible=true;vehicle.body.rotation.set(0,0,0);vehicle.rig.rotation.set(0,home.heading,0)
 return vehicle
}
const boxGeo=new THREE.BoxGeometry(),materials={asphalt:new THREE.MeshStandardMaterial({color:0x42474a,roughness:.96}),curb:new THREE.MeshStandardMaterial({color:0xc8c6bd,roughness:.95}),paint:new THREE.MeshStandardMaterial({color:0xf4f1de,roughness:.9}),gold:new THREE.MeshStandardMaterial({color:0xe3c87f,roughness:.8}),sign:new THREE.MeshStandardMaterial({color:0x153b34,roughness:.55})}
const puriRoadHeight=p=>{const q=odishaToPuri(p);return worldGroundHeight(q.x,q.z)+.085}
function hubGeometry(h){
 const root=new THREE.Group();root.name=h.name;root.rotation.y=h.heading
 const {halfWidth:w,halfLength:d,connectorHalf:c}=FLEET_BAY_DIMENSIONS
 const ownedGeometry=[]
 function strip(name,mat,x,y,z,width,height,length){
  if(h.localPuri&&height<.2){const nx=Math.max(1,Math.ceil(width/1.4)),nz=Math.max(1,Math.ceil(length/1.4)),p=[],idx=[]
   for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const xx=x-width/2+width*i/nx,zz=z-length/2+length*j/nz;const yy=puriRoadHeight(h.point(xx,zz))-h.surfaceY+y+height/2+.014;p.push(xx,yy,zz);if(i<nx&&j<nz){const a=i*(nz+1)+j,b=a+nz+1;idx.push(a,a+1,b,b,a+1,b+1)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.name=name;root.add(m);ownedGeometry.push(g);return}
  const mesh=new THREE.Mesh(boxGeo,mat);mesh.name=name;mesh.position.set(x,y+(h.localPuri?puriRoadHeight(h.point(x,z))-h.surfaceY:0),z);mesh.scale.set(width,height,length);root.add(mesh)
 }
 // Flat asphalt with correct support elevation and a continuous ramp to
 // the real road. Painted bay marks aren't physical walls.
 if(h.id==='dhauli'){const n=8,m=4;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const x=-w+(i+.5)*w*2/n,z=-d+(j+.5)*d*2/m,q=h.point(x,z),depth=Math.max(.18,h.surfaceY-dhauliTerrainHeight(q.x,q.z)+.12);strip('Hill parking retaining foundation',materials.curb,x,-depth/2,z,w*2/n+.025,depth,d*2/m+.025)}}
 strip('Solid visitor parking apron',materials.asphalt,0,-.055,0,w*2,.11,d*2)
 const road=h.local(h.roadPoint.x,h.roadPoint.z),len=Math.max(0,road.z-d+.4)
 strip('Connected driveway apron',materials.asphalt,road.x/2,-.056,d+len/2-.25,c*2,.11,len+.5)
 for(const side of [-1,1]){strip('Sidewalk edge',materials.curb,side*(w+.45),-.028,0,.85,.056,d*2+.7);strip('Outside pavement',materials.curb,0,-.028,-d-.45,w*2,.056,.85)}
 for(let i=0;i<h.homes.length;i++){const p=h.local(h.homes[i].x,h.homes[i].z),half=i<5?2.15:1.02,depth=i<5?6.25:2.80;for(const s of [-1,1])strip('Individual parking bay line',materials.paint,p.x+s*half,.008,p.z,.07,.016,depth);strip('Bay end line',materials.paint,p.x,.008,p.z-depth/2,half*2,.016,.07)}
 strip('Motorcycle parking separator',materials.gold,7.1,.009,-3.1,.11,.018,6.0)
 // One local wayfinding sign, on the outside sidewalk, not on any stall.
 strip('Parking sign post',materials.sign,-w-.45,.9,4,.11,1.8,.11)
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=384;c.height=160;const ctx=c.getContext('2d')
  if(ctx&&typeof ctx.fillText==='function'){
   ctx.fillStyle='#173d34';ctx.fillRect(0,0,384,160);ctx.textAlign='center';ctx.fillStyle='#f4d390';ctx.font='bold 70px Arial';ctx.fillText('P',192,75);ctx.font='bold 24px Arial';ctx.fillText('CARS + MOTORCYCLES',192,126,360)
   const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const geo=new THREE.PlaneGeometry(1.2,.51),mat=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});const sign=new THREE.Mesh(geo,mat);sign.position.set(-w-.45,1.9+(h.localPuri?puriRoadHeight(h.point(-w-.45,4))-h.surfaceY:0),4);root.add(sign);root.userData.releaseSign=()=>{geo.dispose();mat.dispose();texture.dispose()}
  }
 }
 const releaseSign=root.userData.releaseSign;root.userData.releaseSign=()=>{releaseSign?.();ownedGeometry.forEach(g=>g.dispose())}
 return root
}

// The state list is tiny for the entire region. Only the closest public
// facility's eight models and a small number of individually parked cars
// are instantiated. Active car is moved out of the shared streaming group.
export function createRegionalFleet(templates){
 const root=new THREE.Group();root.name='Streamed regional rental fleet'
 const byIndex=new Map(templates.map(t=>[t.index,t])),records=new Map(),active=new Map(),spares=new Map(),hubs=new Map()
 for(const h of FLEET_HUBS)for(const home of h.homes){const type=byIndex.get(home.index);if(type)records.set(home.id,{...home,y:h.localPuri?puriRoadHeight(home):home.y,home:{...home},label:type.label,kind:type.kind,halfWidth:type.halfWidth,halfLength:type.halfLength,speed:0,occupied:false,roadY:h.roadLevel})}
 let origin={x:0,z:0},observer=null,currentParent=null,checkedOut=null,importSerial=0
 function materialize(record){
  let v=active.get(record.id)
  if(v)return v
  const pool=spares.get(record.index)??[],template=byIndex.get(record.index)
  v=pool.pop()??cloneFleetVehicle(template,record.home);spares.set(record.index,pool)
  Object.assign(v,{...newCar(record.home),...record,home:{...record.home},fleetId:record.id,occupied:false})
  // Articulation may have belonged to a previously visited rented vehicle.
  for(const key of articulationKeys){const p=record[key+'Progress']??0;v[key]?.setProgress(p);if(v[key])v[key+'Motion']={progress:p,target:p}}
  for(const w of v.wheels){w.spin.rotation.x=(record.wheelSpin??0)*.36/v.wheelRadius;w.pivot.rotation.y=0}
  v.steering.rotation.set(0,0,0);v.body.rotation.set(0,0,0);for(const f of v.flames)f.visible=false
  if(v.kind==='motorcycle'&&v.motionFx)updateMotorcyclePose(v,record.y,record.y,record.y,0)
  active.set(record.id,v);root.add(v.rig);return v
 }
 function place(record,v){if(!v||v===checkedOut)return;v.rig.position.set(record.x-origin.x,record.y,record.z-origin.z);v.rig.rotation.set(0,record.heading,0);v.rig.visible=true}
 function dematerialize(id,v){if(v===checkedOut)return;v.rig.removeFromParent();active.delete(id);const pool=spares.get(v.index)??[];if(pool.length<1)pool.push(v);else v.disposeFleetClone();spares.set(v.index,pool)}
 function sync(parent,point,nextOrigin={x:0,z:0}){
  if(!point){root.visible=false;return}
  if(currentParent!==parent){parent.add(root);currentParent=parent}
  root.visible=true;observer=point;origin=nextOrigin
  const nextHub=FLEET_HUBS.filter(h=>distance(h,point)<200).sort((a,b)=>distance(a,point)-distance(b,point))[0]
  for(const [id,g] of hubs){if(id!==nextHub?.id){g.removeFromParent();g.userData.releaseSign?.();hubs.delete(id)}}
  if(nextHub){let g=hubs.get(nextHub.id);if(!g){g=hubGeometry(nextHub);hubs.set(nextHub.id,g);root.add(g)}g.position.set(nextHub.x-origin.x,nextHub.surfaceY,nextHub.z-origin.z)}
  const wanted=[...records.values()].filter(r=>!r.occupied&&((nextHub&&distance(r,nextHub)<60&&r.hubId===nextHub.id)||distance(r,point)<105)).sort((a,b)=>distance(a,point)-distance(b,point)).slice(0,10)
  const ids=new Set(wanted.map(r=>r.id));for(const [id,v] of active)if(!ids.has(id))dematerialize(id,v)
  for(const r of wanted)place(r,materialize(r))
 }
 function contains(x,z,r=.25,exclude=null){for(const o of records.values())if(!o.occupied&&o.id!==exclude&&Math.abs(x-o.x)<o.halfWidth+o.halfLength+r&&Math.abs(z-o.z)<o.halfWidth+o.halfLength+r&&carContains(o,x,z,r))return true;return false}
 function nearby(point,max=2.15,exclude=null){if(!point)return null;let best=null,distance=max
  for(const r of records.values()){if(r.occupied||r.id===exclude||Math.abs((point.y??r.y)-r.y)>.55)continue
   for(const side of [-1,1]){const p=carApproach(r,side),d=Math.hypot(point.x-p[0],point.z-p[1]);if(d<distance){distance=d;best=r}}
  }return best
 }
 function checkout(record){
  if(!record||record.occupied||checkedOut)return null
  const v=materialize(record);record.occupied=true;v.occupied=true;checkedOut=v;active.delete(record.id);v.rig.removeFromParent();return v
 }
 function park(vehicle,worldPose){
  if(vehicle!==checkedOut)return false
  const r=records.get(vehicle.fleetId);if(!r)return false
  Object.assign(r,{x:worldPose.x,z:worldPose.z,y:worldPose.y??r.y,roadY:worldPose.roadY??r.roadY,heading:worldPose.heading,speed:0,occupied:false})
  for(const k of fields)if(k!=='speed')r[k]=vehicle[k]
  for(const k of articulationKeys)if(vehicle[k])r[k+'Progress']=vehicle[k+'Motion']?.progress??vehicle[k].progress??0
  vehicle.occupied=false;if(vehicle.kind==='motorcycle'&&vehicle.motionFx){vehicle.speed=0;updateMotorcyclePose(vehicle,r.y,r.y,r.y,0)}vehicle.rig.removeFromParent();checkedOut=null;active.set(r.id,vehicle);root.add(vehicle.rig);place(r,vehicle);return true
 }
 function storeOriginal(v,worldPose){const id='previous-car:'+v.index+':'+ ++importSerial;const home={x:worldPose.x,z:worldPose.z,heading:worldPose.heading,y:worldPose.y??.08,index:v.index,id};const r={...home,home,hubId:null,kind:v.kind,label:v.label,halfWidth:v.halfWidth,halfLength:v.halfLength,roadY:worldPose.roadY??0,speed:0,occupied:false};for(const k of articulationKeys)if(v[k])r[k+'Progress']=v[k+'Motion']?.progress??v[k].progress??0;records.set(id,r);return r}
 function colliders(point,exclude=null){return [...records.values()].filter(o=>!o.occupied&&o.id!==exclude&&distance(o,point)<20)}
 return {root,records,sync,contains,nearby,checkout,park,storeOriginal,colliders,get activeCount(){return active.size},get checkedOut(){return checkedOut},get observer(){return observer},groundAt:fleetGroundAt,hide(){root.visible=false;root.removeFromParent();currentParent=null},release(){for(const v of [...active.values(),...[...spares.values()].flat(),...(checkedOut?[checkedOut]:[])])v.disposeFleetClone();for(const g of hubs.values())g.userData.releaseSign?.();active.clear();spares.clear();hubs.clear();root.removeFromParent();checkedOut=null}}
}
