import {makeMetroBridgeRailing} from './metroBridgeRailing.js'
import {STATION_SEAT as SEAT} from './stationSeatPose.js'
import {METRO_COACH_BASE_HALF,METRO_COACH_HALF,METRO_COACH_X_SCALE,METRO_CABIN_Y} from './metroCabinDimensions.js'
import {islandClearance} from './highwayJunctionLayout.js'
import {ROOF_BRIDGE_PARTS,ROOF_BRIDGE_RAIL_CHAINS} from './metroRoofBridge.js'
import {makeDriverBay,metroDriverPoint} from './metroDriverBay.js'
import {DUAL_TRACKS,TRACK2_STOP_ALONG} from './metroDualLayout.js'
import {FLEET_SERVICES,fleetSnapshot} from './metroFleetTimetable.js'
import {createLiftFinishes} from './liftFinishes.js'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {METRO_STATIONS,METRO_LENGTH,METRO_TRACK_SEPARATION,METRO_PLATFORM_LENGTH,METRO_DOOR_OFFSET,METRO_LIFT_OFFSET,METRO_LIFT_LATERAL,METRO_LIFT_SHAFT_HALF,METRO_LIFT_SHAFT_DEPTH,METRO_STREET_OFFSET,METRO_BOARD_LATERAL,metroPoint,stationPoint,metroStreetLandingHeight,metroStreetRampHeight,METRO_STREET_RAMP_END,METRO_STREET_LANDING_END,METRO_STREET_LANDING_HALF_DEPTH,METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER} from './metroLayout.js'
import {sampledCoastalHeight} from './coastalLandscape.js'
import {roadClearance} from './roadLayout.js'
import {metroAccessContains} from './metroAccess.js'
import {FARE_GATE_Z,FARE_GATE_LEFT,FARE_GATE_RIGHT,FARE_GATE_CENTER,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH,PLATFORM_TICKET_OFFSETS,PLATFORM_WAITING_OFFSETS} from './metroFareGate.js'
const clearPierGround=(x,z,r)=>roadClearance(x,z)<=-r&&islandClearance(x,z)>r&&!metroAccessContains(x,z,r)

export const METRO_TRAIN_HALF_WIDTH=METRO_COACH_HALF
export const METRO_TRAIN_FLOOR=.95
export const METRO_CARRIAGE_LENGTH=16
export const METRO_COACH_LENGTH_SCALE=METRO_CARRIAGE_LENGTH/13
// Keep one out of each four of the former 44 m track supports.
export const METRO_PIER_SPACING=176
export {METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER}
const DOOR_WIDTH=1.86
const SCREEN_DOOR_WIDTH=DOOR_WIDTH*METRO_COACH_LENGTH_SCALE
const CAR_OFFSETS=[METRO_DOOR_OFFSET-METRO_CARRIAGE_LENGTH,METRO_DOOR_OFFSET,METRO_DOOR_OFFSET+METRO_CARRIAGE_LENGTH]
export const METRO_STOP_MARK_OFFSET=CAR_OFFSETS[2]+METRO_CARRIAGE_LENGTH/2
const cube=new THREE.BoxGeometry()
const rounded=new RoundedBoxGeometry(1,1,1,3,.12)
const cylinder=new THREE.CylinderGeometry(1,1,1,18)
const v=(x,y,z)=>new THREE.Vector3(x,y,z)
const steel=(color,extra={})=>new THREE.MeshStandardMaterial({color,metalness:.65,roughness:.31,...extra})
const surface=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra})
const glowing=color=>new THREE.MeshBasicMaterial({color})
const glass=(color,opacity=.23)=>new THREE.MeshPhysicalMaterial({color,transparent:true,opacity,metalness:.08,roughness:.12,clearcoat:1,clearcoatRoughness:.045,depthWrite:false,side:THREE.DoubleSide})
// Small original neutral studio reflection map for the actual stainless
// steel panels. The warm world HDR otherwise makes highly reflective
// silver read as brass; this cool silver environment retains bright glints.
function neutralSteelReflection(){
 const w=128,h=64,data=new Float32Array(w*h*4),wrap=(a)=>Math.atan2(Math.sin(a),Math.cos(a))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const phi=x/w*Math.PI*2,theta=(y/h-.5)*Math.PI
  let l=.20
  for(const [p,t,px,ty,power] of [[.55,.05,.21,.7,2.7],[2.5,.18,.13,.85,2.9],[4.3,-.2,.42,.42,1.3],[5.65,.65,.28,.28,2.4]])l+=power*Math.exp(-((wrap(phi-p)/px)**4)-((theta-t)/ty)**4)
  const i=(y*w+x)*4;data[i]=l*.91;data[i+1]=l*.96;data[i+2]=l;data[i+3]=1
 }
 const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.FloatType);tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.LinearSRGBColorSpace;tex.needsUpdate=true;return tex
}
const cabinReflection=neutralSteelReflection()
const luxuryLift=createLiftFinishes()
for(const m of [luxuryLift.satinBronze,luxuryLift.railMat,luxuryLift.blackTrim])m.envMap=cabinReflection
const material={
 concrete:surface(0xa6adaa),slab:surface(0xc1c7c6),stone:surface(0xe3dfd5,{roughness:.62}),platformStone:surface(0xc9ccca,{name:'Satin honed station stone',roughness:.71}),platformJoint:surface(0x909c9b,{name:'Fine sealed platform joints',roughness:.84}),
 rail:steel(0xbac7ce,{metalness:.72}),tie:surface(0x454a4b),pier:surface(0xa1aaa9),base:surface(0x777f80),
 bronze:steel(0x8f7860,{metalness:.66,roughness:.26}),brushed:steel(0xbfc8ca,{metalness:.61,roughness:.38}),charcoal:surface(0x293332),
 stationSteel:steel(0xa9bdc5,{name:'Neutral satin structural stainless steel',metalness:.74,roughness:.28,envMap:cabinReflection,envMapIntensity:1.05}),stationDark:surface(0x34414a,{name:'Steel structural connection plates',metalness:.38,roughness:.53}),cabCowl:surface(0x171e23,{name:'Matte graphite anti-glare cowl',metalness:.06,roughness:.84}),
 platformGlass:glass(0xb8dbe5,.20),trainGlass:glass(0x779ba8,.32),darkGlass:glass(0x334952,.45),windshield:glass(0xa1c9d9,.14),
 jade:surface(0x123e36,{metalness:.22,roughness:.38}),ivory:surface(0xf2f3ed,{metalness:.18,roughness:.32}),
 trainOrange:new THREE.MeshPhysicalMaterial({name:'Saffron orange enamel coachwork',color:0xeb6616,metalness:.32,roughness:.24,clearcoat:1,clearcoatRoughness:.11,envMapIntensity:1.15}),
 trainDark:new THREE.MeshPhysicalMaterial({name:'Graphite metallic coachwork',color:0x30373d,metalness:.5,roughness:.24,clearcoat:1}),
 trainSteel:new THREE.MeshPhysicalMaterial({name:'Satin stainless steel interior',color:0xb6c9d7,metalness:.86,roughness:.23,clearcoat:.42,clearcoatRoughness:.17,envMap:cabinReflection,envMapIntensity:1.35}),
 trainChrome:new THREE.MeshPhysicalMaterial({name:'Polished stainless steel trim',color:0xc3dfec,metalness:.94,roughness:.14,clearcoat:1,envMap:cabinReflection,envMapIntensity:1.4}),
 trainCeiling:new THREE.MeshPhysicalMaterial({name:'Silver ceiling panels',color:0xc9d9e6,metalness:.58,roughness:.31,clearcoat:.34,envMap:cabinReflection,envMapIntensity:1.1}),
 trainSeat:surface(0xf8e7c9,{name:'Champagne executive upholstery',roughness:.57,metalness:.02}),
 trainBench:new THREE.MeshPhysicalMaterial({name:'Glossy teal molded metro bench',color:0x168e87,metalness:.08,roughness:.17,clearcoat:1,clearcoatRoughness:.12,envMap:cabinReflection,envMapIntensity:1.0,side:THREE.DoubleSide}),
 trainGrab:new THREE.MeshPhysicalMaterial({name:'Teal triangular passenger grab handle',color:0x208d85,metalness:.04,roughness:.22,clearcoat:.8,envMap:cabinReflection,envMapIntensity:.85}),
 trainSeatShell:surface(0x363b3f,{name:'Executive charcoal seat shell',roughness:.39}),
 trainSeatAccent:surface(0xf6f3eb,{name:'Ivory executive headrest',roughness:.58}),
 trainFloor:surface(0x50585e,{name:'Smoke grey non-slip cabin floor',roughness:.69,metalness:.12}),
 trainWarm:new THREE.MeshBasicMaterial({name:'Warm integrated cabin LEDs',color:0xffd5a0}),
 trainTrim:surface(0x182429,{metalness:.25,roughness:.39}),rubber:surface(0x202425,{roughness:.89}),
 leather:surface(0xb8a58d,{roughness:.67}),seat:surface(0x174d48,{roughness:.63}),floor:surface(0xc4c8c1,{roughness:.84}),wall:surface(0xf4f1e7),
 lamp:glowing(0xffe6b0),led:glowing(0xd5f9ff),red:glowing(0xec3340),gold:glowing(0xf0c05d),green:glowing(0x78e6c2),line:surface(0xb08b43),
 sign:surface(0x102f2d),
}
function box(g,m,x,y,z,w,h,d,name='',round=false){
 const o=new THREE.Mesh(round?rounded:cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.name=name;g.add(o);return o
}
function cyl(g,m,x,y,z,r,h,name=''){
 const o=new THREE.Mesh(cylinder,m);o.scale.set(r,h,r);o.position.set(x,y,z);o.name=name;g.add(o);return o
}
function between(g,m,a,b,w,h=w,name=''){
 const p=v(...a),q=v(...b),len=p.distanceTo(q)
 if(len<.001)return null
 const o=box(g,m,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,w,h,len,name)
 o.quaternion.setFromUnitVectors(v(0,0,1),q.sub(p).normalize());return o
}
function anchor(g,x,y,z,name){const o=new THREE.Object3D();o.position.set(x,y,z);o.name=name;g.add(o);return o}
function makeTexture(title,sub='ELEVATED METRO  /  CITY LINE',number=''){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const ctx=canvas.getContext('2d');if(!ctx)return null
 ctx.fillStyle='#15392e';ctx.fillRect(0,0,1024,256);ctx.fillStyle='#bd9d65';ctx.fillRect(0,0,1024,7);ctx.fillRect(0,249,1024,7)
 ctx.fillStyle='#f1e2c7';ctx.font='600 70px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,512,106,964)
 ctx.fillStyle='#c8d5cc';ctx.font='500 32px Arial';ctx.fillText(sub,512,182,964)
 if(number){ctx.fillStyle='#bd9d65';ctx.font='600 26px Arial';ctx.fillText(number,58,43)}
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex
}
function sign(g,m,x,y,z,w,h,rot,name){
 const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=rot;o.name=name;g.add(o);return o
}
function signMat(text,sub,num){const texture=makeTexture(text,sub,num);return texture?new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}):material.sign}

// Instance strips in small independently frustum-culled cells. A kilometre
// of unseen guideway never consumes the near-camera draw budget.
function makeTrack(root,heightAt){
 const layer=new THREE.Group();layer.name='Continuous elevated metro viaduct';root.add(layer)
 const buckets=new Map(),pierFootprints=[]
 function append(kind,m,geometry,x,y,z,q,s){
  const key=kind+':'+Math.floor(x/128)+':'+Math.floor(z/128)
  if(!buckets.has(key))buckets.set(key,{kind,m,geometry,matrices:[]})
  buckets.get(key).matrices.push(new THREE.Matrix4().compose(v(x,y,z),q,s))
 }
 // Sweep identical end sections instead of rotating independent boxes.
 // A direction-only quaternion has unconstrained roll (near a southbound
 // graded span it can rotate the 3.96m deck almost vertically). Adjacent
 // sections now share exactly the same level cross-section, including the
 // closed-loop seam and the boundaries between 128m culling buckets.
 const stripBuckets=new Map()
 let sweptSections=0
 function crossSection(p,w,h,lift){
  const rightX=Math.cos(p.heading)*w/2,rightZ=-Math.sin(p.heading)*w/2,lo=p.y+lift-h/2,hi=p.y+lift+h/2
  return [[p.x-rightX,lo,p.z-rightZ],[p.x+rightX,lo,p.z+rightZ],[p.x+rightX,hi,p.z+rightZ],[p.x-rightX,hi,p.z-rightZ]]
 }
 function strip(kind,m,a,b,w,h,lift,stripe){
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,key=kind+':'+Math.floor(x/128)+':'+Math.floor(z/128)
  if(!stripBuckets.has(key))stripBuckets.set(key,{kind,m,positions:[],indices:[],sections:0,tails:new Map()})
  const batch=stripBuckets.get(key),A=crossSection(a,w,h,lift),B=crossSection(b,w,h,lift)
  // Four longitudinal faces; share end vertices on the same continuous
  // stripe within each cell (but keep hard rectangular profile corners).
  // The closed loop needs no redundant interior end caps.
  function ring(points){
   const i=batch.positions.length/3
   for(let j=0;j<4;j++)batch.positions.push(...points[j],...points[(j+1)%4])
   return i
  }
  const tail=batch.tails.get(stripe)
  const first=tail?.distance===a.distance?tail.index:ring(A),last=ring(B)
  for(let j=0;j<4;j++){const i=first+2*j,k=last+2*j;batch.indices.push(i,i+1,k+1,i,k+1,k)}
  batch.tails.set(stripe,{distance:b.distance,index:last})
  batch.sections++;sweptSections++
 }
 const n=Math.ceil(METRO_LENGTH/3.0),distances=[0]
 // Thin rail heads need an extra midpoint on tight curves; use the same
 // cross-section subdivision for the deck, girders and kerbs so they match.
 for(let i=0;i<n;i++){
  const d0=i*METRO_LENGTH/n,d1=(i+1)*METRO_LENGTH/n,a=metroPoint(d0),b=metroPoint(d1)
  const turn=Math.abs(Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading)))
  if(turn>.043||Math.abs(b.pitch-a.pitch)>.03)distances.push((d0+d1)/2)
  distances.push(d1)
 }
 for(const offset of [0,METRO_TRACK_SEPARATION]){
  for(let i=0;i<distances.length-1;i++){
   const d0=distances[i],d1=distances[i+1],a=metroPoint(d0,offset),b=metroPoint(d1,offset)
   strip('Precast viaduct deck',material.concrete,a,b,3.96,.42,-.52,offset)
   strip('Viaduct central box girder',material.pier,a,b,1.58,.72,-1.04,offset)
   for(const side of [-1,1]){
    const gauge=offset+side*.718,p=metroPoint(d0,gauge),q=metroPoint(d1,gauge)
    strip('Continuous polished rail head',material.rail,p,q,.082,.12,-.06,gauge)
    strip('Steel rail flange',material.rail,p,q,.145,.042,-.137,gauge)
    const outer=offset+side*1.82,s0=metroPoint(d0,outer),s1=metroPoint(d1,outer)
    strip('Guideway raised outer kerb',material.base,s0,s1,.11,.14,-.25,outer)
   }
  }
  // Keep the top of each sleeper at the old rail-flange datum; extend its
  // underside into the deck to eliminate the former floating 5cm gap.
  for(let d=0;d<METRO_LENGTH;d+=1.72){const p=metroPoint(d,offset),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-(p.pitch??0),p.heading,0,'YXZ'));append('Rail sleepers',material.tie,cube,p.x,p.y-.233,p.z,q,v(2.57,.184,.20))}
 }
 // Distribute the reduced piers evenly around the closed route so the
 // seam does not create a noticeably short spacing at the loop closure.
 const pierCount=Math.max(1,Math.round(METRO_LENGTH/METRO_PIER_SPACING))
 const pierSpacing=METRO_LENGTH/pierCount
 function supportsAt(d){
  const p=metroPoint(d),top=p.y-1.19,q=new THREE.Quaternion().setFromAxisAngle(v(0,1,0),p.heading)
  const right={x:Math.cos(p.heading),z:-Math.sin(p.heading)}
  const roadside=l=>({x:p.x+right.x*l,z:p.z+right.z*l,l})
  let supports=[roadside(METRO_TRACK_SEPARATION/2)]
  // Road-crossing portal frames remain outside sidewalks; for a long
  // boulevard alignment, adjust the support along the guideway instead
  // of placing a column on a road or leaving an extra-long visual gap.
  if(!clearPierGround(supports[0].x,supports[0].z,2.2)){
   supports=[]
   for(const side of [-1,1])for(let n=3;n<=30;n+=.5){const a=roadside(n*side);if(clearPierGround(a.x,a.z,2.2)){supports.push(a);break}}
  }
  supports=supports.filter(a=>top-heightAt(a.x,a.z)>.8)
  return supports.length?{d,p,top,q,roadside,supports}:null
 }
 for(let index=0;index<pierCount;index++){
  const nominal=index*pierSpacing
  let pier=null
  for(const delta of [0,-5,5,-10,10,-14,14]){
   const d=nominal+delta;if(d<0||d>=METRO_LENGTH)continue
   pier=supportsAt(d);if(pier)break
  }
  if(!pier)continue
  const {d,top,q,roadside,supports}=pier
  for(const a of supports){
   const ground=heightAt(a.x,a.z),h=top-ground;if(h<.8)continue
   append('Rounded thick elevated concrete pier',material.pier,cylinder,a.x,ground+h/2,a.z,q,v(1.65,h,1.65))
   append('Circular grounded pier foundation',material.base,cylinder,a.x,ground+.11,a.z,q,v(1.95,.48,1.95))
   pierFootprints.push({x:a.x,z:a.z,r:2.0,d})
  }
  const min=Math.min(0,...supports.map(a=>a.l)),max=Math.max(METRO_TRACK_SEPARATION,...supports.map(a=>a.l)),cap=roadside((min+max)/2)
  append('Viaduct pier head / clear portal crosshead',material.concrete,cube,cap.x,top-.02,cap.z,q,v(max-min+3.84,.90,3.48))
 }
 let instances=0
 // A single identity instance per swept cell keeps the exact existing
 // controller's world-space boundingSphere visibility path, while the
 // continuous four-sided indexed mesh replaces many individual boxes.
 for(const {kind,m,positions,indices,sections} of stripBuckets.values()){
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere()
  // Normalized signed-byte normals preserve the gentle curvature while
  // reducing static buffer memory and first-use GPU upload on mobile.
  const normals=geometry.getAttribute('normal').array,packed=new Int8Array(normals.length)
  for(let i=0;i<normals.length;i++)packed[i]=Math.round(THREE.MathUtils.clamp(normals[i],-1,1)*127)
  geometry.setAttribute('normal',new THREE.Int8BufferAttribute(packed,3,true))
  const mesh=new THREE.InstancedMesh(geometry,m,1);mesh.name=kind
  mesh.setMatrixAt(0,new THREE.Matrix4());mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()
  mesh.userData.sweptSections=sections;layer.add(mesh);instances++
 }
 for(const {kind,m,geometry,matrices} of buckets.values()){
  const mesh=new THREE.InstancedMesh(geometry,m,matrices.length);mesh.name=kind
  matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();layer.add(mesh);instances+=matrices.length
 }
 return {layer,instances,sweptSections,pierFootprints}
}

function platformScreenDoors(g,center,doorPairs){
 // Fixed safety partition terminates at each train door. Moving screen gate
 // leaves the real opening uncovered only during the matching station stop.
 const x=METRO_PLATFORM_EDGE+.08,half=SCREEN_DOOR_WIDTH/2
 for(const s of [-1,1]){
  const panel=new THREE.Group();panel.name='Platform screen sliding gate';panel.position.z=center+s*half/2;g.add(panel)
  box(panel,material.platformGlass,x,1.06,0,.045,1.82,half-.035)
  for(const side of [-1,1])box(panel,material.stationSteel,x,1.06,side*(half-.03)/2,.07,1.91,.045)
  box(panel,material.stationSteel,x,2.018,0,.07,.065,half)
  box(panel,material.stationSteel,x,.15,0,.07,.075,half)
  doorPairs.push({panel,z:panel.position.z,sign:s})
 }
}
// Batch repeated architecture/furniture by identical geometry/material.
// Movers (child groups), anchors and textured signs retain their individual
// identities and transforms.
function batchStatic(g,minBatch=3){
 const groups=new Map()
 for(const o of g.children.slice()){
  if(!o.isMesh||![cube,rounded,cylinder].includes(o.geometry))continue
  const key=o.geometry.id+':'+o.material.id
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(o)
 }
 for(const pieces of groups.values()){
  if(pieces.length<minBatch)continue
  const first=pieces[0],mesh=new THREE.InstancedMesh(first.geometry,first.material,pieces.length)
  mesh.name='Batched '+first.name
  pieces.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix);g.remove(o)})
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh)
 }
}
function ticketMachine(g,x,z,rotation=0){
 const c=Math.cos(rotation),s=Math.sin(rotation)
 function part(m,dx,y,dz,w,h,d,name,round=false){const o=box(g,m,x+c*dx+s*dz,y,z-s*dx+c*dz,w,h,d,name,round);o.rotation.y=rotation;return o}
 const kiosk=part(material.jade,0,.85,0,.53,1.70,.64,'Contactless ticket machine',true)
 part(luxuryLift.satinBronze,-.25,1.58,0,.07,.09,.58,'Bronze vending machine header')
 part(material.charcoal,-.28,1.19,0,.055,.40,.46,'Ticket screen',true)
 part(material.led,-.311,1.20,0,.009,.27,.32,'Ticket terminal display')
 part(material.brushed,-.308,.81,0,.012,.055,.23,'Ticket slot')
 return kiosk
}
// Two real station-integrated buildings. Their upper levels span the
// guideway and passenger platform; structural columns sit outside the
// walking/vehicle corridor. The metro enters and leaves an open portal
// rather than crossing through opaque building mesh.
function integratedStationBuilding(parent,station,index,heightAt){
 if(index!==4&&index!==6)return null
 const hub=new THREE.Group();hub.name=station.name+' · rail-through station building';hub.userData.groundRects=[];parent.add(hub)
 const innovation=index===4,levels=innovation?9:7,base=5.48,step=3.17,length=innovation?36:42,width=innovation?18.6:21.4,cx=4.52
 const facade=innovation?surface(0x46727d,{metalness:.40,roughness:.24}):surface(0x789293,{metalness:.27,roughness:.37})
 const structure=innovation?steel(0xb7c5c7,{metalness:.51,roughness:.31}):surface(0xc6bca5,{roughness:.58})
 const dark=innovation?surface(0x1a373f,{metalness:.30,roughness:.41}):surface(0x574e42,{roughness:.55})
 const xLeft=cx-width/2,xRight=cx+width/2
 // Elevated podium is suspended above the complete station canopy and
 // the train roof (minimum underside height 5.1m above platform).
 box(hub,structure,cx,base,0,width+.4,.64,length+.24,'Elevated building podium above open track')
 for(const x of [xLeft+.34,xRight-.34])for(const z of [-length/2+1.1,-length/6,length/6,length/2-1.1]){
  const point=stationPoint(station,x,z),ground=heightAt(point.x,point.z)-station.y,top=base-.31,h=top-ground
  if(h>.18){box(hub,dark,x,ground+h/2,z,.80,h,.85,'Grounded building support outside metro clearance',true);box(hub,structure,x,ground+.12,z,1.8,.50,1.8,'Building support foundation')}

 }
 // Ground-to-podium glazed service wings create an actual occupied
 // building envelope around the wide open rail/platform tunnel. The
 // lift-side wing stops before the street-to-lift door corridor.
 const wings=[{a:xLeft,b:-2.58,spans:[[-length/2,length/2]]},
  {a:METRO_TRACK_SEPARATION+2.6,b:xRight,spans:[[-length/2,Math.min(length/2,METRO_LIFT_OFFSET-3.4)]]}]
 for(const {a,b,spans} of wings){
  if(b-a<.40)continue
  for(const [z0,z1] of spans){
   if(z1-z0<1)continue
   const x=(a+b)/2,z=(z0+z1)/2,wp=stationPoint(station,x,z),ground=heightAt(wp.x,wp.z)-station.y,top=base-.30
   const height=top-ground,rows=Math.max(1,Math.ceil(height/3.16)),dy=height/rows,nz=Math.max(2,Math.ceil((z1-z0)/2.55))
   const corners=[stationPoint(station,a,z0),stationPoint(station,b,z0),stationPoint(station,a,z1),stationPoint(station,b,z1)]
   hub.userData.groundRects.push([Math.min(...corners.map(p=>p.x))-.06,Math.max(...corners.map(p=>p.x))+.06,Math.min(...corners.map(p=>p.z))-.06,Math.max(...corners.map(p=>p.z))+.06])
   box(hub,dark,x,ground+height/2,z,b-a-.13,height,z1-z0-.10,'Ground-to-podium station service wing')
   box(hub,structure,x,ground+.18,z,b-a+.12,.36,z1-z0+.12,'Grounded station building base')
   for(let n=0;n<rows;n++){
    const y=ground+(n+.5)*dy
    box(hub,structure,x,y-dy/2+.10,z,b-a+.08,.20,z1-z0+.10,'Lower building floor band')
    for(const edge of [a,b])for(let j=0;j<nz;j++){const width=(z1-z0)/nz,zz=z0+(j+.5)*width
     box(hub,facade,edge,y,zz,.08,dy-.35,width-.11,'Lower glazed building wall panel')
     box(hub,structure,edge,y,zz-width/2,.14,dy-.18,.09,'Lower building vertical mullion')
    }
    for(const edge of [z0,z1])box(hub,facade,x,y,edge,b-a-.10,dy-.35,.09,'Lower building glazed end facade')
   }
  }
 }
 for(let floor=0;floor<levels;floor++){
  const inset=innovation?floor*.055:floor>=levels-2?(floor-levels+3)*.9:0
  const w=width-inset*2,l=length-inset*2,y=base+.38+step*(floor+.5)
  // Continuous floor and four facade planes; each is a distinct physical
  // upper level, never a full building-sized solid through the railway.
  box(hub,dark,cx,y,0,w-.10,step-.26,l-.10,'Upper floor interior mass')
  box(hub,structure,cx,y-step/2+.12,0,w+.15,.24,l+.15,'Horizontal facade floor band')
  const nx=Math.max(5,Math.floor(w/2.1)),nz=Math.max(8,Math.floor(l/2.25))
  for(const side of [-1,1]){
   for(let j=0;j<nx;j++){
    const x=cx-w/2+(j+.5)*w/nx,z=side*l/2
    box(hub,facade,x,y,z,w/nx-.11,step-.43,.10,'Premium glazed upper office facade')
    box(hub,structure,x-w/nx/2,y,z,.09,step-.22,.18,'Vertical facade mullion')
   }
   for(let j=0;j<nz;j++){
    const z=-l/2+(j+.5)*l/nz,x=cx+side*w/2
    box(hub,facade,x,y,z,.10,step-.43,l/nz-.11,'Glazed side facade')
    box(hub,structure,x,y,z-l/nz/2,.17,step-.22,.09,'Vertical facade mullion')
   }
   box(hub,structure,cx+side*w/2,y,zSign(side,l),.22,step,.22,'Building corner column')
  }
 }
 const roofY=base+.40+levels*step
 box(hub,structure,cx,roofY,0,width-(innovation?1:3),.36,length-(innovation?1:3),'Building roof cornice')
 if(innovation){
  box(hub,dark,cx,roofY+.8,0,width*.65,1.4,length*.55,'Modern mechanical penthouse',true)
  box(hub,material.lamp,cx,roofY+.15,0,width*.68,.035,length*.58,'Rooftop accent lighting')
 }else{
  box(hub,dark,cx,roofY+.62,0,width*.69,1.10,length*.52,'Stepped terminal crown',true)
 }
 const mark=signMat(innovation?'INNOVATION CITY':'GRAND CENTRAL RAILWAY','METRO STATION  /  OPEN THROUGH LINE')
 for(const side of [-1,1]){
  const z=side*(length/2+.18)
  // Obvious rail portal, with both jambs outside the train envelope,
  // and a bright head above the open, unobstructed platform.
  box(hub,structure,-2.35,2.18,z,.19,4.35,.43,'Open building track portal left jamb')
  box(hub,material.bronze,1.66,2.18,z,.075,4.35,.43,'Open building track portal screen jamb')
  box(hub,structure,-.34,4.52,z,4.29,.50,.50,'Open building track portal header')
  box(hub,material.jade,cx,5.68,z+side*.17,9.7,.86,.18,'Integrated station building name board',true)
  sign(hub,mark,cx,5.68,z+side*.28,9.54,.78,side===1?0:Math.PI,'Rail-through building station name')
 }
 batchStatic(hub)
 return hub
}
const zSign=(side,l)=>side*l/2
// One shared elevated station kit is used at every stop. Terrain height,
// name, direction and the roof connection are placement data, not separate
// station designs. Surrounding through-buildings remain independent scenery.
export const STANDARD_STATION_TEMPLATE='Saffix elevated station / lift access'
export function makeStation(parent,station,index,heightAt,{city=false,stationList=METRO_STATIONS,pierClear=clearPierGround,alignedReverse=false}={}){
 const roofBridge=!city&&index===0
 const group=new THREE.Group();group.name=station.name;group.userData.template=STANDARD_STATION_TEMPLATE;group.position.set(station.x,station.y,station.z);group.rotation.y=station.heading;parent.add(group)
 const g=new THREE.Group();g.scale.x=station.side;group.add(g)
 if(roofBridge){
  const bridge=new THREE.Group();bridge.name='Grade-separated rooftop pedestrian bridge';g.add(bridge)
  for(const q of ROOF_BRIDGE_PARTS){const x=(q.x0+q.x1)/2-station.x,z0=q.z0-station.z,z1=q.z1-station.z
   between(bridge,material.stationDark,[x,q.y0-.16,z0],[x,q.y1-.16,z1],q.x1-q.x0,.27,'Connected rooftop bridge structural slab')
   between(bridge,material.stone,[x,q.y0-.035,z0],[x,q.y1-.035,z1],q.x1-q.x0,.07,'Walkable rooftop bridge ramp surface')
  }
  makeMetroBridgeRailing(bridge,ROOF_BRIDGE_RAIL_CHAINS,material.stationSteel,material.stationDark,{offset:[-station.x,0,-station.z],name:'Continuous roof connector stainless railings'})
  batchStatic(bridge,2)
 }
 const groundFootprints=[]
 const half=METRO_PLATFORM_LENGTH/2,edge=METRO_PLATFORM_EDGE,out=METRO_PLATFORM_OUTER
 const shaftX=METRO_LIFT_LATERAL,shaftZ=METRO_LIFT_OFFSET,shaftHalf=METRO_LIFT_SHAFT_HALF,shaftDepth=METRO_LIFT_SHAFT_DEPTH
 const jointVertices=[],jointIndices=[]
 const jointQuad=(x0,x1,z0,z1)=>{
  if(x1<=x0||z1<=z0)return
  const i=jointVertices.length/3
  jointVertices.push(x0,.001,z0,x0,.001,z1,x1,.001,z1,x1,.001,z0)
  jointIndices.push(i,i+1,i+2,i,i+2,i+3)
 }
 const stationFloor=(x0,x1,z0,z1)=>{
  if(x1<=x0||z1<=z0)return
  // Structural slab and unbroken finish reach the exact walking datum.
  // Hairline sealed joints sit on top; the actual slab has no physical gaps.
  box(g,material.slab,(x0+x1)/2,-.35,(z0+z1)/2,x1-x0,.60,z1-z0,'Solid station platform')
  box(g,material.platformStone,(x0+x1)/2,-.025,(z0+z1)/2,x1-x0,.05,z1-z0,'Solid honed stone walking surface')
  const tile=1.2
  // Keep the exact joint footprint but eliminate intersecting coplanar faces.
  // Longitudinal strips are unbroken; transverse strips terminate at their edges.
  const strips=[]
  for(let x=Math.ceil((x0+.02)/tile)*tile;x<x1-.02;x+=tile){
   strips.push([x-.006,x+.006]);jointQuad(x-.006,x+.006,z0,z1)
  }
  for(let z=Math.ceil((z0+.02)/tile)*tile;z<z1-.02;z+=tile){
   let x=x0
   for(const [a,b] of strips){jointQuad(x,a,z-.006,z+.006);x=b}
   jointQuad(x,x1,z-.006,z+.006)
  }
 }
 const tileMatA=material.stationSteel,tileMatB=material.brushed
 function liftTiles(parent,x0,x1,z0,z1,y=0){
  const nx=Math.ceil((x1-x0)/.62),nz=Math.ceil((z1-z0)/.62),w=(x1-x0)/nx,d=(z1-z0)/nz
  for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++)box(parent,(ix+iz)%2?tileMatA:tileMatB,x0+(ix+.5)*w,y+.001,z0+(iz+.5)*d,w-.009,.006,d-.009,'Flush brushed metallic lift floor tile')
 }
 // Actual shaft opening (no slab clipping through a moving lift cabin).
 stationFloor(edge,out,-half,shaftZ-shaftDepth);stationFloor(edge,out,shaftZ+shaftDepth,half)
 stationFloor(edge,shaftX-shaftHalf,shaftZ-shaftDepth,shaftZ+shaftDepth)
 stationFloor(shaftX+shaftHalf,out,shaftZ-shaftDepth,shaftZ+shaftDepth)
 const jointGeometry=new THREE.BufferGeometry()
 jointGeometry.setAttribute('position',new THREE.Float32BufferAttribute(jointVertices,3))
 jointGeometry.setIndex(jointIndices);jointGeometry.computeVertexNormals();jointGeometry.computeBoundingSphere()
 const jointMesh=new THREE.Mesh(jointGeometry,material.platformJoint)
 jointMesh.name='Continuous nonoverlapping sealed stone joints';g.add(jointMesh)
 // Premium platform waiting pad, with continuous level tiles to the door.
 liftTiles(g,edge+.49,shaftX-shaftHalf,shaftZ-2.70,shaftZ+2.70)
 const sillStart=1.15*1.42+.012,sillEnd=shaftHalf+.016
 box(g,material.stationSteel,shaftX-(sillStart+sillEnd)/2,-.023,shaftZ,sillEnd-sillStart,.046,1.90,'Solid flush platform lift threshold plate')

 box(g,material.line,edge+.26,.006,0,.22,.012,METRO_PLATFORM_LENGTH,'Tactile boarding line')
 for(let z=-half+1;z<half;z+=2.4)box(g,material.brushed,edge+.265,.013,z,.14,.018,.068,'Tactile warning studs')
 // Elegant glass platform screen; three paired doors align exactly with
 // the articulated train carriage centres, including the principal zone.
 const doors=[],reverseDoors=[]
 const doorCenters=CAR_OFFSETS.filter(z=>Math.abs(z)<half-2)
 let z0=-half
 for(const center of doorCenters){
  const end=center-SCREEN_DOOR_WIDTH/2
  if(end>z0+.08)screenSpan(g,edge,z0,end)
  platformScreenDoors(g,center,doors);z0=center+SCREEN_DOOR_WIDTH/2
 }
 if(z0<half)screenSpan(g,edge,z0,half)
 // The second track's three matching door openings face the island.
 const opposite=new THREE.Group();opposite.name='Track 2 island platform safety screen';opposite.position.x=METRO_TRACK_SEPARATION;opposite.scale.set(-1,1,alignedReverse?1:-1);g.add(opposite)
 let reverseStart=-half
 for(const center of doorCenters.map(z=>alignedReverse?z:z-TRACK2_STOP_ALONG)){const end=center-SCREEN_DOOR_WIDTH/2;if(end>reverseStart+.08)screenSpan(opposite,edge,reverseStart,end);platformScreenDoors(opposite,center,reverseDoors);reverseStart=center+SCREEN_DOOR_WIDTH/2}
 if(reverseStart<half)screenSpan(opposite,edge,reverseStart,half)
 box(g,material.line,out-.26,.006,0,.22,.012,METRO_PLATFORM_LENGTH,'Track 2 tactile boarding line')
 for(let z=-half+1;z<half;z+=2.4)box(g,material.brushed,out-.265,.013,z,.14,.018,.068,'Track 2 tactile warning studs')

 // Track-level stopping stripe at the leading nose, plus a visible STOP
 // plate just outside the train envelope. No new walking/rail collider.
 const stopMarker=new THREE.Group();stopMarker.name='Exact metro front stop marker';stopMarker.position.z=METRO_STOP_MARK_OFFSET;g.add(stopMarker)
 for(const [x,w] of [[-1.4,.57],[0,1.18],[1.4,.57]])box(stopMarker,material.gold,x,-METRO_TRAIN_FLOOR-.294,0,w,.024,.22,'High visibility stop stripe')
 box(stopMarker,material.charcoal,edge+.28,1.20,0,.075,2.4,.075,'Stop signal support')
 box(stopMarker,material.red,edge+.28,2.28,0,.91,.56,.09,'Red station stop board',true)
 const stopFace=sign(stopMarker,signMat('STOP','',null),edge+.28,2.28,-.054,.80,.45,Math.PI,'STOP face');stopFace.scale.x*=station.side

 const reverseStop=stopMarker.clone(true);reverseStop.name='Exact Track 2 front stop marker';reverseStop.position.set(METRO_TRACK_SEPARATION,0,(alignedReverse?CAR_OFFSETS[0]-METRO_CARRIAGE_LENGTH/2:TRACK2_STOP_ALONG-METRO_STOP_MARK_OFFSET));reverseStop.rotation.y=Math.PI;g.add(reverseStop)
 // Outer glazed barrier, with the tower-side connector opening left clear.
 for(const [a,b] of [[-half,half]])outerBarrier(g,METRO_TRACK_SEPARATION+2.46,a,b)
 for(const side of [-1,1]){
  const z=side*half
  const spans=roofBridge&&side===1?[[edge,3.35],[5.65,out]]:[[edge,out]]
  for(const [a,b] of spans){box(g,material.bronze,(a+b)/2,.73,z,b-a,.095,.07,'Platform end rail');box(g,material.platformGlass,(a+b)/2,.7,z,b-a-.06,1.26,.055,'Platform end glazing')}
 }
 // Structural steel portal frames are fixed to a continuous deck edge;
 // no track-side post ends in empty air. The maintenance ledge is outside
 // the train envelope, connected down to the viaduct by transverse beams.
 const roofY=4.45,leftPost=-2.18,rightPost=METRO_TRACK_SEPARATION+2.18
 const frame=new THREE.Group();frame.name='Connected stainless station structural frame';g.add(frame)
 for(const x of [-2.21,METRO_TRACK_SEPARATION+2.21])box(frame,material.stationSteel,x,-.30,0,1.03,.36,METRO_PLATFORM_LENGTH+.25,'Trackside continuous cantilever maintenance deck')
 box(frame,material.stationDark,-2.21,-.64,0,.68,.68,METRO_PLATFORM_LENGTH+.25,'Continuous trackside steel edge girder')
 box(frame,material.stationDark,rightPost,-.70,0,.40,.68,METRO_PLATFORM_LENGTH+.25,'Continuous outer steel edge girder')
 box(frame,material.stationSteel,-2.21,-.098,0,1.02,.05,METRO_PLATFORM_LENGTH+.25,'Trackside stainless base sill')
 const roofEdgeY=roofY-.13
 for(const x of [leftPost,rightPost])box(frame,material.stationSteel,x,roofEdgeY,0,.24,.26,METRO_PLATFORM_LENGTH+.35,'Continuous steel roof eave beam')
 // A connected lower longitudinal guard rail on the non-platform side.
 for(const y of [.12,1.05])box(frame,material.stationSteel,-2.46,y,0,.075,.075,METRO_PLATFORM_LENGTH+.1,'Trackside steel safety rail')
 const framePositions=Array.from({length:9},(_,i)=>-half+2+i*7.5)
 for(const z of framePositions){
  // Transverse floor beams lie BELOW the guideway, not across rail heads.
  box(frame,material.stationDark,(leftPost+rightPost)/2,-1.55,z,rightPost-leftPost+.44,.37,.34,'Steel transverse deck crossbeam')
  box(frame,material.stationDark,-2.21,-1.10,z,.58,.64,.36,'Continuous deck girder connection web')
  box(frame,material.stationDark,rightPost,-1.11,z,.42,.63,.36,'Platform girder connection web')
  for(const x of [leftPost,rightPost]){
   // Preserve the broad existing rooftop and lift openings.
   // Columns are outboard of both moving trains.
   box(frame,material.stationSteel,x,roofEdgeY/2,z,.23,roofEdgeY,.25,'Grounded steel portal column',true)
   box(frame,material.stationDark,x,.025,z,.40,.09,.39,'Bolted steel column foot plate')
   box(frame,material.stationSteel,x,roofEdgeY-.035,z,.32,.18,.36,'Continuous steel column head connection')
  }
  if(roofBridge&&z>3.3&&z<19.0)continue
  const curve=[[leftPost,roofY-.16,z],[-1.75,roofY+.18,z],[.45,roofY+.49,z],[2.7,roofY+.56,z],[5.2,roofY+.56,z],[8.5,roofY+.43,z],[rightPost,roofY-.13,z]]
  for(let i=1;i<curve.length;i++)between(frame,material.stationSteel,curve[i-1],curve[i],.15,.17,'Connected stainless canopy rib')
 }
 // Instance the repeated ribs and columns without exceeding the mobile draw budget.
 batchStatic(frame,2)
 const profile=[[-2.24,roofY-.10],[-1.75,roofY+.18],[.45,roofY+.49],[2.7,roofY+.56],[5.2,roofY+.56],[8.5,roofY+.43],[rightPost+.06,roofY-.13]]
 for(const [z0,z1] of (roofBridge?[[-half-.25,3.3],[19,half+.25]]:[[-half-.25,half+.25]])){
  const roofPos=[],roofIdx=[]
  for(const z of [z0,z1])for(const [x,y] of profile)roofPos.push(x,y,z)
  for(let i=0;i<profile.length-1;i++){const k=i+profile.length;roofIdx.push(i,k,i+1,k,k+1,i+1)}
  const canopyGeo=new THREE.BufferGeometry();canopyGeo.setAttribute('position',new THREE.Float32BufferAttribute(roofPos,3));canopyGeo.setIndex(roofIdx);canopyGeo.computeVertexNormals()
  const canopyMat=material.slab.clone();canopyMat.side=THREE.DoubleSide
  for(let i=0;i<profile.length-1;i++)canopyGeo.addGroup(i*6,6,i===2?1:0)
  const canopy=new THREE.Mesh(canopyGeo,[canopyMat,glass(0xa9ccd3,.36)]);canopy.name='Connected sweeping station canopy with panoramic skylight';g.add(canopy)
 }
 for(const [x,y] of [profile[0],profile.at(-1)])box(g,material.stationSteel,x,y,0,.092,.12,METRO_PLATFORM_LENGTH+.55,'Continuous canopy edge fascia')
 // Finished portal end caps and roof fascia visually close the exposed
 // structural frame, without reducing the verified rolling-stock envelope.
 for(const z of (roofBridge?[-half-.24,3.3,19,half+.24]:[-half-.24,half+.24])){
  for(let i=1;i<profile.length;i++){
   const [ax,ay]=profile[i-1],[bx,by]=profile[i]
   between(g,material.stationSteel,[ax,ay,z],[bx,by,z],.14,.16,'Finished steel canopy end fascia')
  }
  const infill=[],ids=[]
  for(const [x,y] of profile)infill.push(x,Math.min(y,4.46),z,x,y,z)
  for(let i=0;i<profile.length-1;i++){const a=i*2;ids.push(a,a+1,a+2,a+1,a+3,a+2)}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.Float32BufferAttribute(infill,3));m.setIndex(ids);m.computeVertexNormals()
  const panel=new THREE.Mesh(m,material.platformGlass);panel.name='Completed glazed canopy gable';g.add(panel)
 }
 box(g,material.stationDark,out-.02,-.20,0,.12,.27,METRO_PLATFORM_LENGTH,'Continuous finished platform edge plinth')

 // Use the same panoramic glazed facade at every elevated station.
 // The Saffix Tower rooftop opening is retained for direct lift access.
 for(const [a,b] of [[-half,half]]){
  const facadeX=rightPost+.28;const len=b-a,n=Math.max(1,Math.ceil(len/3.6))
  for(const y of [.055,1.70,4.27])box(g,material.stationSteel,facadeX,y,(a+b)/2,.095,.095,len,'Connected facade horizontal steel rail')
  box(g,material.stationSteel,facadeX,2.14,b,.085,4.28,.09,'Facade terminal steel mullion')
  for(let i=0;i<n;i++){const width=len/n,z=a+(i+.5)*width
   box(g,material.platformGlass,facadeX,3.0,z,.045,2.56,width-.07,'Panoramic station facade glazing')
   box(g,material.stationSteel,facadeX,3.0,z-width/2,.085,2.64,.08,'Station facade steel mullion')
  }
 }
 for(const x of [edge+.4,4.35,out-.5])box(g,material.lamp,x,roofY-.07,0,.045,.035,METRO_PLATFORM_LENGTH-.85,'Continuous warm ceiling lighting')
 // End portals on every station, built from separate architectural jambs
 // and a header; train can travel straight through, never into a wall.
 for(const s of [-1,1]){
  const z=s*(half+.015)
  box(g,material.slab,-2.34,2.14,z,.39,4.28,.48,'Rail portal left jamb',true)
  box(g,material.slab,1.98,2.14,z,.35,4.28,.48,'Rail portal right jamb',true)
  box(g,material.slab,-.20,4.27,z,4.68,.35,.55,'Open train clearance portal',true)
  box(g,material.stationSteel,-.20,4.08,z+s*.28,4.35,.045,.075,'Portal steel reveal')
  for(const x of [METRO_TRACK_SEPARATION-1.98,METRO_TRACK_SEPARATION+2.34])box(g,material.slab,x,2.14,z,.35,4.28,.48,'Track 2 open portal jamb')
  box(g,material.slab,METRO_TRACK_SEPARATION+.20,4.27,z,4.68,.35,.55,'Track 2 open train clearance portal')
 }
 // A station building with luxury upholstered seating and visible ticket
 // infrastructure, leaving the central route wide enough for players.
 const waitingSeats=[]
 for(const z of PLATFORM_WAITING_OFFSETS){
  for(const dz of [-.84,0,.84]){const p=stationPoint(station,out-1.08,z+dz),a=stationPoint(station,out-2.10,z+dz),c=stationPoint(station,out-3.1,z+dz+1.1);waitingSeats.push({id:station.id+'-waiting-'+z+'-'+dz,label:'Metro waiting seat',x:p.x,z:p.z,heading:station.heading-station.side*Math.PI/2,approach:[a.x,a.z],camera:[c.x,c.z],work:false,stationBench:true,level:0,floorY:station.y})}
  box(g,material.jade,out-1.08+SEAT.behind,SEAT.top-.09,z,SEAT.depth,.18,2.60,'Station lounge bench',true)
  box(g,material.leather,out-1.08+SEAT.backrest,.78,z,SEAT.backDepth,.62,2.65,'Premium upholstered backrest',true)
  for(const side of [-1,1])box(g,material.bronze,out-1.08,.21,z+side*.92,.14,.42,.11,'Station bench leg')
 }
 const platformTickets=PLATFORM_TICKET_OFFSETS.map(z=>{ticketMachine(g,out-.44,z);return stationPoint(station,out-1.16,z)})
 // Complete fare line with fixed side partitions and a two-leaf
 // automatic glass speed gate. The only entrance to the paid boarding area
 // is the clear central lane, with a physically animated ticket reader.
 const gateZ=FARE_GATE_Z,gateAssembly=new THREE.Group();gateAssembly.name='Animated contactless fare gate';g.add(gateAssembly)
 for(const x of [FARE_GATE_LEFT-.22,FARE_GATE_RIGHT+.22]){
  box(gateAssembly,material.stationSteel,x,.58,gateZ,.40,1.16,1.05,'Grounded stainless fare gate pedestal',true)
  box(gateAssembly,material.trainTrim,x,1.17,gateZ,.36,.07,.80,'Reader housing',true)
  box(gateAssembly,material.trainTrim,x,1.212,gateZ+.24,.22,.012,.25,'Contactless card reader',true)
 }
 const gateLight=box(gateAssembly,material.red,FARE_GATE_LEFT-.22,1.215,gateZ+.26,.17,.015,.12,'Fare reader red / green status')
 for(const [a,b] of [[edge,FARE_GATE_LEFT-.43],[FARE_GATE_RIGHT+.43,out]]){
  box(gateAssembly,material.platformGlass,(a+b)/2,.70,gateZ,b-a,1.24,.045,'Fixed fare partition safety glazing')
  for(const y of [.09,1.36])box(gateAssembly,material.stationSteel,(a+b)/2,y,gateZ,b-a,.09,.08,'Connected fare partition steel rail')
  for(const x of [a+.033,b-.033])box(gateAssembly,material.stationSteel,x,.70,gateZ,.075,1.4,.08,'Grounded fare partition post')
 }
 const leafWidth=(FARE_GATE_RIGHT-FARE_GATE_LEFT)/2
 const fareLeaves=[-1,1].map(side=>{
  const pivot=new THREE.Group();pivot.name='Swinging glass fare gate leaf';pivot.position.set(side<0?FARE_GATE_LEFT:FARE_GATE_RIGHT,.14,gateZ);gateAssembly.add(pivot)
  const x=-side*leafWidth/2
  box(pivot,material.platformGlass,x,.54,0,leafWidth-.035,1.08,.055,'Ticket gate glass leaf')
  for(const y of [.035,1.075])box(pivot,material.stationSteel,x,y,0,leafWidth,.065,.075,'Ticket gate leaf stainless trim')
  box(pivot,material.stationSteel,-side*(leafWidth-.035),.54,0,.068,1.08,.075,'Ticket gate vertical edge')
  return {side,pivot}
 })
 function setFareGate(amount){
  const t=THREE.MathUtils.smoothstep(amount,0,1)
  for(const {side,pivot} of fareLeaves)pivot.rotation.y=-side*Math.PI/2*t
  gateLight.material=amount>.95?material.green:material.red
 }
 setFareGate(0)
 batchStatic(gateAssembly,2);for(const leaf of fareLeaves)batchStatic(leaf.pivot,2)
 // Support the broad platform itself, not just the rail guideway. Each
 // column lands on the rendered terrain at this exact oriented station.
 for(const z of [-26,-10,7,26]){
  if(Math.abs(z-shaftZ)<3)continue
  const orig=out-.78;let x=orig,wp=stationPoint(station,x,z)
  for(let n=0;n<35&&!pierClear(wp.x,wp.z,1.7);n++){x+=.50;wp=stationPoint(station,x,z)}
  const groundY=heightAt(wp.x,wp.z)-station.y,height=-groundY-.53
  if(height>1.0&&pierClear(wp.x,wp.z,1.7)){
   cyl(g,material.pier,x,groundY+height/2,z,1.10,height,'Rounded station support column')
   box(g,material.concrete,(orig+x)/2,-.69,z,2.85+Math.abs(x-orig),.65,2.1,'Station column cap')
   cyl(g,material.base,x,groundY+.12,z,1.40,.48,'Rounded station column foundation')
   groundFootprints.push({x:wp.x,z:wp.z,r:1.53})
  }
 }
 const signMaterial=signMat(station.name,city?'BHUBANESWAR METRO / ELEVATED LINE':'SAFFIX CITY METRO  /  ELEVATED LINE',String(index+1).padStart(2,'0'))
 for(const z of [-18,0,18]){
  box(g,material.jade,edge+.15,3.38,z,.12,.8,4.65,'Station name board',true)
  sign(g,signMaterial,edge+.226,3.38,z,4.60,.78,Math.PI/2,'Station name signage')
 }
 // Clear direction signs on the actual two sides of the island.
 const forwardName=city&&index===stationList.length-1?'Terminus':stationList[(index+1)%stationList.length].name,reverseName=city&&index===0?'Terminus':stationList[(index+stationList.length-1)%stationList.length].name
 const trackOneMat=signMat('TRACK 1',forwardName),trackTwoMat=signMat('TRACK 2',reverseName)
 for(const z of [-24,-9]){
  for(const [x,m,rotation] of [[edge+.12,trackOneMat,Math.PI/2],[out-.12,trackTwoMat,-Math.PI/2]]){
   box(g,material.stationDark,x,3.36,z,.10,.82,3.9,'Connected track direction board',true)
   sign(g,m,x+(rotation>0?.061:-.061),3.36,z,3.8,.76,rotation,'Track platform direction sign')
   box(g,material.stationSteel,x,3.97,z,.10,.46,.12,'Direction board suspended support')
  }
 }
 const fareMat=signMat('TICKETS  /  ENTRY',city?"Contactless travel · 15 stations":"Contactless travel  ·  All eight stations")
 sign(g,fareMat,out-.025,2.45,gateZ,3.2,.73,-Math.PI/2,'Ticket gate signage')
 // Street-level lift, floor/ceiling cabin and dual-ended doors. Elevation
 // follows real terrain rather than floating off the expanded map.
 const street=stationPoint(station,METRO_STREET_OFFSET,shaftZ)
 const streetHeight=metroStreetLandingHeight(station,heightAt)
 const travel=station.y-streetHeight
 const shaft=new THREE.Group();shaft.name='Panoramic station lift shaft';shaft.position.set(shaftX,0,shaftZ);shaft.scale.set(1.42,1,1.67);g.add(shaft)
 for(const x of [-1,1])for(const z of [-1,1]){
  box(shaft,material.stationSteel,x*1.27,-travel/2+1.72,z*1.36,.20,travel+3.44,.20,'Solid brushed stainless steel shaft column')
 }
 for(let y=-travel+3.1;y<2.8;y+=5.4){
  for(const s of [-1,1]){
   if(!(y>-.12&&y<3.14)&&!(y>-travel-.12&&y<-travel+3.14))box(shaft,material.stationSteel,s*1.27,y,0,.16,.19,2.78,'Lift shaft cross brace')
   box(shaft,material.stationSteel,0,y,s*1.36,2.62,.19,.16,'Lift shaft cross brace')
  }
 }
 // Continuous bronze-and-glass tower-style enclosure. The only
 // openings are framed landings with independently interlocked doors.
 for(const side of [-1,1])box(shaft,material.platformGlass,0,-travel/2+1.52,side*1.36,2.43,travel+3.44,.035,'Panoramic shaft glass')
 // Stainless cladding is supported by the continuous shaft columns, with
 // narrow full-height panoramic glazing between the metallic panels.
 for(const side of [-1,1]){
   for(const edge of [-1,1]){
     box(shaft,material.stationSteel,edge*.96,-travel/2+1.52,side*1.38,.52,travel+3.44,.12,'Continuous brushed steel exterior cladding')
     box(shaft,luxuryLift.satinBronze,edge*.70,-travel/2+1.52,side*1.45,.042,travel+3.44,.05,'Champagne metallic shaft reveal')
   }
   for(let y=-travel+.2;y<2.85;y+=5.4)box(shaft,material.stationSteel,0,y,side*1.39,2.54,.25,.13,'Anchored steel shaft facade belt')
 }
 const landingDoors=[]
 for(const side of [-1,1]){
  const landingY=side<0?0:-travel
  const lower=-travel-.12,upper=3.32
  for(const [a,b] of [[lower,landingY],[landingY+2.99,upper]])if(b-a>.05)box(shaft,material.stationSteel,side*1.29,(a+b)/2,0,.095,b-a,2.68,'Continuous metallic lift shaft enclosure')
  for(const z of [-1,1]){
   box(shaft,material.platformGlass,side*1.29,landingY+1.495,z*.975,.045,2.99,.72,'Landing glass sidelight')
   box(shaft,luxuryLift.satinBronze,side*1.30,landingY+1.495,z*.61,.13,2.99,.10,'Luxury bronze landing jamb')
   const panel=new THREE.Group();panel.name='Interlocked landing sliding door';panel.position.set(side*1.282,landingY,z*.28);shaft.add(panel);panel.scale.y=1.15
   box(panel,material.platformGlass,0,1.27,0,.046,2.51,.55,'Landing door glass')
   for(const edge of [-1,1])box(panel,luxuryLift.satinBronze,0,1.27,edge*.258,.075,2.52,.042,'Bronze landing door stile')
   for(const y of [.045,2.51])box(panel,luxuryLift.satinBronze,0,y,0,.075,.074,.56,'Bronze landing door rail')
   landingDoors.push({panel,z:panel.position.z,sign:z,side})
  }
  box(shaft,material.stationSteel,side*1.32,landingY+3.17,0,.22,.22,2.68,'Anchored structural portal header');box(shaft,luxuryLift.blackTrim,side*1.32,landingY+3.0475,0,.19,.16,2.68,'Finished luxury bronze portal lintel')
  box(shaft,luxuryLift.warmLight,side*1.335,landingY+2.9325,0,.035,.032,2.40,'Warm portal light')
 }
 const liftCabin=new THREE.Group();liftCabin.name='Moving station lift cabin';liftCabin.position.y=-travel;liftCabin.scale.y=1.15;shaft.add(liftCabin)
 box(liftCabin,luxuryLift.blackTrim,0,-.19,0,2.34,.16,2.54,'Luxury lift floor base')
 box(liftCabin,luxuryLift.cabinStone,0,-.055,0,2.30,.11,2.52,'Solid lift floor')
 // Dark polished border and bright bronze door sill contrast with the
 // cream street landing; the central stone walking plane stays at y=0.
 for(const side of [-1,1]){
  box(liftCabin,luxuryLift.darkPanel,side*1.055,.009,0,.15,.018,2.48,'Dark contrasting lift floor border')
  box(liftCabin,luxuryLift.satinBronze,side*1.135,.013,0,.05,.026,2.48,'Bronze lift threshold sill')
  box(liftCabin,luxuryLift.darkPanel,0,.009,side*1.17,2.0,.018,.12,'Dark contrasting lift floor edge')
 }
 for(const s of [-1,1]){
  box(liftCabin,luxuryLift.satinBronze,s*1.02,.009,0,.045,.018,2.27,'Bronze marble floor inlay')
  box(liftCabin,luxuryLift.satinBronze,0,.009,s*1.09,2.02,.018,.045,'Bronze marble floor inlay')
 }
 box(liftCabin,luxuryLift.blackTrim,0,2.78,0,2.34,.15,2.54,'Black bronze ceiling fascia')
 box(liftCabin,luxuryLift.satinBronze,0,2.62,0,2.30,.16,2.52,'Lift ceiling')
 box(liftCabin,luxuryLift.panel,0,2.529,0,2.03,.035,2.22,'Recessed architectural bronze soffit')
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.72,.026,10,64),luxuryLift.warmLight);ring.name='Saffix luxury lift ceiling ring';ring.rotation.x=Math.PI/2;ring.position.set(0,2.49,0);ring.scale.x=1.16;liftCabin.add(ring)
 const trim=new THREE.Mesh(new THREE.TorusGeometry(.76,.015,8,64),luxuryLift.satinBronze);trim.rotation.x=Math.PI/2;trim.position.copy(ring.position);trim.scale.x=1.16;liftCabin.add(trim)
 for(const x of [-.8,.8])for(const z of [-.83,.83]){cyl(liftCabin,luxuryLift.blackTrim,x,2.50,z,.049,.025,'Inset lift downlight rim');cyl(liftCabin,luxuryLift.warmLight,x,2.48,z,.032,.013,'Warm recessed downlight')}
 for(const s of [-1,1]){
  box(liftCabin,material.platformGlass,0,1.65,s*1.20,2.10,1.70,.055,'Panoramic observation window');box(liftCabin,material.stationSteel,0,.43,s*1.20,2.28,.86,.085,'Solid brushed metal cabin lower wall');box(liftCabin,material.stationSteel,0,2.48,s*1.20,2.28,.20,.085,'Metal observation window frame')
  for(const x of [-1.11,0,1.11])box(liftCabin,material.stationSteel,x,1.28,s*1.20,.12,2.56,.12,'Luxury observation window bronze mullion')
  box(liftCabin,luxuryLift.blackTrim,0,.17,s*1.18,2.22,.30,.075,'Dark bronze window skirting')
  box(liftCabin,luxuryLift.railMat,0,1.02,s*1.14,2.18,.058,.082,'Polished bronze handrail',true)
  for(const x of [-.78,.78])box(liftCabin,luxuryLift.satinBronze,x,1.02,s*1.18,.055,.055,.13,'Bronze handrail mount')
 }
 const cabinDoors=[]
 for(const side of [-1,1])for(const s of [-1,1]){
  box(liftCabin,material.platformGlass,side*1.13,1.29,s*.87,.055,2.58,.64,'Fixed lift entry sidelight')
  box(liftCabin,luxuryLift.satinBronze,side*1.13,1.28,s*1.19,.075,2.56,.065,'Lift entry edge post')
  const panel=new THREE.Group();panel.name='Lift sliding glass door';panel.position.set(side*1.08,0,s*.28);liftCabin.add(panel)
  box(panel,material.platformGlass,0,1.29,0,.06,2.58,.55,'Glass lift door')
  for(const edge of [-1,1])box(panel,luxuryLift.satinBronze,0,1.26,edge*.265,.075,2.56,.04,'Polished bronze door frame')
  for(const y of [.045,2.55])box(panel,luxuryLift.satinBronze,0,y,0,.075,.075,.55,'Bronze door rail')
  cabinDoors.push({panel,z:panel.position.z,sign:s,side})
 }
 const controls=new THREE.Group();controls.name='Saffix Tower style stainless control panel';controls.position.set(.74,1.13,-1.13);liftCabin.add(controls)
 box(controls,material.stationSteel,0,.14,0,.27,.76,.07,'Brushed metal control fascia')
 box(controls,luxuryLift.blackTrim,0,.39,.05,.20,.16,.045,'Digital floor indicator')
 sign(controls,signMat('↑ ↓','LIFT'),0,.39,.08,.18,.14,0,'Illuminated cabin status display')
 for(const y of [-.05,.15]){box(controls,luxuryLift.blackTrim,0,y,.055,.14,.14,.035,'Control button housing');box(controls,luxuryLift.warmLight,0,y,.08,.09,.09,.018,'Illuminated floor selector')}
 const liftMarker=anchor(liftCabin,0,0,0,'Lift passenger floor position')
 const streetLanding=new THREE.Group();streetLanding.name=station.name+' street lift entrance';streetLanding.position.y=-travel;g.add(streetLanding)
 // The landing starts at the lift threshold and never overlaps the
 // moving cabin floor. Slab and finish occupy distinct height layers.
 const landingStart=shaftX+1.15*1.42,landingEnd=METRO_STREET_LANDING_END,landingWidth=landingEnd-landingStart,landingMid=(landingEnd+landingStart)/2
 box(streetLanding,material.concrete,landingMid,-.26,shaftZ,landingWidth,.416,5.2,'Raised street lift foundation')
 box(streetLanding,material.stone,landingMid,-.026,shaftZ,landingWidth,.052,5.2,'Street access floor')
 liftTiles(streetLanding,landingStart,landingEnd,shaftZ-2.58,shaftZ+2.58)
 box(streetLanding,luxuryLift.darkPanel,landingStart+.065,.009,shaftZ,.13,.018,5.1,'Contrasting street lift sill')
 box(streetLanding,luxuryLift.satinBronze,landingStart+.015,.012,shaftZ,.03,.024,5.1,'Street lift bronze threshold')
 box(streetLanding,material.charcoal,landingEnd-.035,-.064,shaftZ,.075,.128,5.2,'Visible raised street landing edge')
 // Continuous accessibility transition for uneven terrain by the entrance.
 const rampVertices=[],rampIndices=[],rampSections=8
 for(let i=0;i<=rampSections;i++){
  const x=landingEnd+(METRO_STREET_RAMP_END-landingEnd)*i/rampSections
  for(const side of [-1,1]){const z=shaftZ+side*METRO_STREET_LANDING_HALF_DEPTH;rampVertices.push(x,metroStreetRampHeight(station,x,z,streetHeight,heightAt)-streetHeight,z)}
  if(i<rampSections){const k=i*2;rampIndices.push(k,k+1,k+2,k+1,k+3,k+2)}
 }
 const rampGeo=new THREE.BufferGeometry();rampGeo.setAttribute('position',new THREE.Float32BufferAttribute(rampVertices,3));rampGeo.setIndex(rampIndices);rampGeo.computeVertexNormals()
 const ramp=new THREE.Mesh(rampGeo,material.brushed);ramp.name='Raised lift entrance access ramp';ramp.receiveShadow=true;streetLanding.add(ramp)
 // The city street ramp has two continuous guards that follow its grade.
 // The public approach remains open at both ends; no transverse barriers.
 if(city)for(const side of [-1,1]){
  const z=shaftZ+side*(METRO_STREET_LANDING_HALF_DEPTH-.09),x0=landingEnd,x1=METRO_STREET_RAMP_END
  const at=x=>metroStreetRampHeight(station,x,z,streetHeight,heightAt)-streetHeight
  for(const y of [.14,1.04])between(streetLanding,material.stationSteel,[x0,at(x0)+y,z],[x1,at(x1)+y,z],.075,.075,'Grade-following city access ramp guardrail')
  for(let i=0;i<=3;i++){const x=x0+(x1-x0)*i/3,y=at(x);box(streetLanding,material.stationSteel,x,y+.52,z,.075,1.04,.075,'Anchored access ramp guard post');box(streetLanding,material.stationSteel,x,y+.025,z,.18,.05,.18,'Ramp guard base plate')}
 }

 // Low-profile anti-slip strips follow the continuous slope rather than
 // making raised obstacles in the walking path.
 for(let i=1;i<8;i++){const x=landingEnd+(METRO_STREET_RAMP_END-landingEnd)*i/8;const y=metroStreetRampHeight(station,x,shaftZ,streetHeight,heightAt)-streetHeight;box(streetLanding,material.stationDark,x,y+.006,shaftZ,.022,.012,5.08,'Flush non-slip metal ramp seam')}
 box(streetLanding,luxuryLift.blackTrim,shaftX+2.05,3.32,shaftZ,4.0,.18,5.2,'Finished street entrance canopy')
 box(streetLanding,luxuryLift.satinBronze,shaftX+2.05,3.20,shaftZ,3.87,.075,5.07,'Bronze street entrance soffit')
 box(streetLanding,luxuryLift.warmLight,shaftX+2.05,3.15,shaftZ,2.8,.025,.07,'Warm street entrance light')
 for(const s of [-1,1]){box(streetLanding,material.stationSteel,shaftX+2.4,1.66,shaftZ+s*2.45,.20,3.32,.20);box(streetLanding,material.platformGlass,shaftX+2.72,1.63,shaftZ+s*2.45,3.15,3.09,.045,'Finished street entrance side glazing');box(streetLanding,material.stationSteel,shaftX+2.72,.28,shaftZ+s*2.45,3.15,.56,.10,'Bronze entrance glazed wall base')}
 for(const side of [-1,1]){box(streetLanding,material.stationSteel,landingEnd-.20,1.66,shaftZ+side*2.45,.19,3.32,.19,'Anchored outer entrance canopy column');box(streetLanding,material.stationSteel,landingEnd-.20,3.28,shaftZ+side*2.45,.36,.12,.36,'Canopy steel connection plate')}
 sign(streetLanding,signMaterial,shaftX+2.5,3.03,shaftZ,2.75,.65,Math.PI/2,'Street-level station sign')
 // Purchase tickets upstairs at the three shared platform vending machines.
 // Keep the street vestibule empty so the lift entrance is clear.
 const streetTickets=[]
 const liftUpMat=signMat('LIFT ↑','Elevated platform')
 const liftDownMat=signMat('LIFT ↓','Street entrance')
 sign(streetLanding,liftUpMat,shaftX+2.55,2.01,shaftZ+1.22,1.22,.46,Math.PI/2,'Shared street lift directions')
 sign(g,liftDownMat,shaftX-.1,2.90,shaftZ-2.32,2.25,.55,Math.PI,'Shared platform lift directions')
 const boarding=anchor(g,METRO_BOARD_LATERAL,0,METRO_DOOR_OFFSET,'Metro boarding point')
 const access=anchor(g,FARE_GATE_APPROACH_LATERAL,0,FARE_GATE_APPROACH,'Station unpaid ticket scanner approach')
 const topLift=anchor(g,shaftX,0,shaftZ,'Platform lift point')
 const groundLift=anchor(g,METRO_STREET_OFFSET,-travel,shaftZ,'Street entrance point')
 function setLift(fraction=1,amount=0){
  const f=THREE.MathUtils.clamp(fraction,0,1),e=THREE.MathUtils.smoothstep(amount,0,1)
  liftCabin.position.y=-travel*(1-f)
  const side=f>.99999?-1:f<.00001?1:0
  for(const d of [...cabinDoors,...landingDoors])d.panel.position.z=d.z+d.sign*.56*(side===d.side?e:0)
 }
 setLift(1,0)
 const building=city?null:integratedStationBuilding(g,station,index,heightAt)
 batchStatic(g,2);batchStatic(shaft,2);batchStatic(liftCabin,2);batchStatic(streetLanding,2)
 for(const d of [...doors,...reverseDoors,...landingDoors,...cabinDoors])batchStatic(d.panel,2)
 function setScreen(amount,track2=null){for(const [list,value] of [[doors,amount],[reverseDoors,track2]])if(value!==null)for(const d of list)d.panel.position.z=d.z+d.sign*.91*METRO_COACH_LENGTH_SCALE*THREE.MathUtils.smoothstep(value,0,1)}
 function release(){
  // The shared Puri material/geometry palette is retained. Dispose only
  // generated station roof, sign, ramp and cabin accent allocations.
  const shared=new Set([...Object.values(material),...Object.values(luxuryLift)]),gs=new Set(),ms=new Set(),ts=new Set()
  group.traverse(o=>{if(o.geometry&&![cube,rounded,cylinder].includes(o.geometry))gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!shared.has(m)){ms.add(m);if(m.map&&m.map!==cabinReflection)ts.add(m.map)}})
  group.removeFromParent();gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())
 }
 return {release,group,building,station,frame,groundFootprints,streetHeight,street:{...street,y:streetHeight},streetExit:{...street,y:streetHeight},gate:stationPoint(station,FARE_GATE_APPROACH_LATERAL,FARE_GATE_APPROACH),board:stationPoint(station,METRO_BOARD_LATERAL,METRO_DOOR_OFFSET),lift:stationPoint(station,shaftX,shaftZ),boarding,access,topLift,groundLift,liftCabin,liftMarker,landingDoors,cabinDoors,platformTickets,streetTickets,waitingSeats,stopMarker,reverseDoors,setLift,setScreen,setReverseScreen:value=>{for(const d of reverseDoors)d.panel.position.z=d.z+d.sign*.91*METRO_COACH_LENGTH_SCALE*THREE.MathUtils.smoothstep(value,0,1)},setFareGate,gateAssembly,fareLeaves}
}
function screenSpan(g,edge,a,b){
 const len=b-a,count=Math.max(1,Math.ceil(len/3.4))
 for(let i=0;i<count;i++){
  const w=len/count,z=a+(i+.5)*w
  box(g,material.platformGlass,edge+.03,1.04,z,.045,1.87,w-.08,'Platform safety glazing')
  box(g,material.stationSteel,edge+.03,1.04,z-w/2,.07,2.02,.055,'Platform screen pillar')
  box(g,material.stationSteel,edge+.03,2.05,z,.08,.08,w+.015,'Platform screen handrail')
  box(g,material.stationSteel,edge+.03,.10,z,.08,.08,w+.015,'Platform screen sill')
 }
}
function outerBarrier(g,x,a,b){
 const len=b-a,count=Math.max(1,Math.ceil(len/3.45))
 for(let i=0;i<count;i++){
  const w=len/count,z=a+(i+.5)*w
  box(g,material.platformGlass,x,.86,z,.045,1.57,w-.08,'Outer panoramic glass railing')
  box(g,material.stationSteel,x,.86,z-w/2,.065,1.73,.065,'Outer rail post')
  box(g,material.stationSteel,x,1.70,z,.07,.07,w+.016,'Outer handrail')
 }
}

// Build a single real shell section from an elliptical rounded rectangle.
// Side wall apertures are separate physical geometry, allowing the camera
// and rider to look outside through actual windows instead of fake decals.
function roofSkin(group,z0,z1){
 const positions=[],indices=[],N=20
 const section=(z,i)=>{const a=Math.PI*i/N,x=METRO_COACH_BASE_HALF*Math.cos(a),y=2.70+.48*Math.sin(a);return [x,y,z]}
 for(const z of [z0,z1])for(let i=0;i<=N;i++)positions.push(...section(z,i))
 for(let i=0;i<N;i++)indices.push(i,i+1,i+N+1,i+1,i+N+2,i+N+1)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals()
 const o=new THREE.Mesh(g,material.trainOrange);o.material.side=THREE.DoubleSide;o.name='Continuous curved metallic metro roof';group.add(o)
 // Ceiling lining underneath, with a warm converging light strip.
 box(group,material.trainCeiling,0,2.79,(z0+z1)/2,2.67,.105,z1-z0,'Brushed silver metro interior ceiling')
 // Centered reflective ceiling channel and continuous warm linear lights.
 box(group,material.trainSteel,0,2.726,(z0+z1)/2,.62,.025,z1-z0-.10,'Central stainless ceiling feature')
 box(group,material.trainWarm,0,2.707,(z0+z1)/2,.045,.017,z1-z0-.15,'Warm central ceiling light')
 for(let z=z0+.8;z<z1-.28;z+=1.4)box(group,material.trainChrome,0,2.725,z,2.42,.018,.018,'Ceiling panel joint')
 for(const side of [-1,1]){
  box(group,material.trainChrome,side*.87,2.744,(z0+z1)/2,.13,.022,z1-z0-.09,'Polished LED channel');box(group,material.trainWarm,side*.87,2.725,(z0+z1)/2,.085,.016,z1-z0-.12,'Continuous interior LED strip')
  box(group,material.trainDark,side*1.435,2.72,(z0+z1)/2,.09,.065,z1-z0,'Polished roof gutter')
 }
}
function sideWall(group,side,z0,z1){
 const len=z1-z0,z=(z0+z1)/2,x=side*(METRO_COACH_BASE_HALF-.055)
 if(len<.04)return
 box(group,material.trainOrange,x,1.22,z,.12,.54,len,'Solid sculpted lower body')
 box(group,material.trainDark,x+side*.067,1.50,z,.022,.19,len,'Graphite metallic window beltline')
 box(group,material.trainDark,x+side*.065,1.016,z,.024,.15,len,'Graphite lower body skirting')
 box(group,material.trainChrome,x+side*.081,1.390,z,.013,.030,len,'Fine metallic beltline pinstripe')
 box(group,material.trainOrange,x,2.67,z,.12,.25,len,'Metallic window header')
 box(group,material.trainSteel,x-side*.07,1.20,z,.045,.51,len,'Satin stainless interior sidewall lining')
 box(group,material.trainChrome,x-side*.107,1.52,z,.045,.055,len,'Polished stainless window sill')
 box(group,material.trainSteel,x-side*.072,2.67,z,.045,.25,len,'Stainless steel upper window header')
 box(group,material.trainWarm,x-side*.103,2.55,z,.017,.018,len-.03,'Warm indirect window accent')
 // Slim luggage rack and polished rails above the windows, only over
 // the solid coach-wall spans (never over the boarding door aperture).
 box(group,material.trainChrome,x-side*.37,2.455,z,.055,.055,len-.09,'Polished luggage shelf inner rail')
 box(group,material.trainSteel,x-side*.21,2.48,z,.34,.035,len-.09,'Stainless steel shelf')
 for(const end of [-1,1])box(group,material.trainChrome,x-side*.20,2.49,z+end*(len/2-.09),.36,.045,.06,'Shelf end bracket')
 const count=Math.max(1,Math.ceil(len/2.0))
 for(let i=0;i<count;i++){
  const w=len/count,at=z0+(i+.5)*w
  box(group,material.trainGlass,x,2.07,at,.055,.98,w-.17,'Real panoramic train window')
  box(group,material.trainTrim,x,2.07,at-w/2,.126,1.07,.13,'Window B-pillar')
  box(group,material.trainChrome,x-side*.077,2.07,at-w/2,.023,1.01,.075,'Interior polished window mullion')
  box(group,material.brushed,x+side*.065,1.58,at,.021,.04,w,'Window lower gasket')
 }
 box(group,material.trainTrim,x,2.07,z1,.12,1.07,.10,'Window end pillar')
}
function trainDoor(group,side,doors){
 const x=side*(METRO_COACH_BASE_HALF-.045)
 box(group,material.trainTrim,x,1.89,-DOOR_WIDTH/2-.032,.13,1.88,.085,'Train door opening post')
 box(group,material.trainTrim,x,1.89, DOOR_WIDTH/2+.032,.13,1.88,.085,'Train door opening post')
 box(group,material.trainOrange,x,2.79,0,.14,.19,DOOR_WIDTH+.2,'Train door opening header')
 box(group,material.brushed,x,2.86,0,.15,.035,DOOR_WIDTH+.25,'Train door sliding guide')
 for(const s of [-1,1]){
  const panel=new THREE.Group();panel.name='Train sliding passenger door';panel.position.set(x,0,s*DOOR_WIDTH/4);group.add(panel)
  const w=DOOR_WIDTH/2-.025
  box(panel,material.trainOrange,0,1.37,0,.095,.82,w,'Painted lower sliding door leaf',true)
  box(panel,material.trainGlass,0,2.14,0,.052,.65,w-.09,'Door window')
  box(panel,material.trainOrange,0,2.64,0,.095,.34,w,'Upper sliding door panel',true)
  for(const edge of [-1,1])box(panel,material.trainTrim,0,2.08,edge*w*.49,.075,1.34,.06,'Door window seal')
  box(panel,material.trainDark,side*.052,1.49,0,.02,.18,w,'Door beltline')
  box(panel,material.trainSteel,-side*.057,1.37,0,.021,.81,w-.035,'Interior stainless door panel',true)
  box(panel,material.trainSteel,-side*.057,2.64,0,.022,.32,w-.035,'Interior stainless upper door panel',true)
  box(panel,material.trainChrome,-side*.077,1.65,0,.018,.035,w-.05,'Door polished metal trim')
  doors.push({panel,side,z:panel.position.z,sign:s})
 }
 box(group,material.brushed,x-side*.05,METRO_TRAIN_FLOOR-.015,0,.22,.03,DOOR_WIDTH+.10,'Flush boarding threshold')
}
function passengerSeat(group,side,z){
 const x=side*1.10
 box(group,material.trainSteel,x,1.11,z,.42,.31,.74,'Executive seat stainless pedestal',true)
 box(group,material.trainSeatShell,x,1.34,z,.53,.16,.78,'Executive seat shell',true)
 box(group,material.trainSeat,x-side*.015,1.43,z,.49,.15,.72,'Champagne premium passenger cushion',true)
 box(group,material.trainSeatShell,x+side*.235,1.79,z,.16,.74,.78,'Executive upright backrest shell',true)
 box(group,material.trainSeat,x+side*.144,1.75,z,.10,.53,.71,'Champagne premium passenger backrest',true)
 box(group,material.trainSeatAccent,x+side*.13,2.095,z,.085,.20,.51,'Premium ivory headrest',true)
 for(const n of [-1,1]){
  box(group,material.trainChrome,x-side*.14,1.61,z+n*.38,.31,.056,.065,'Polished stainless armrest',true)
  box(group,material.trainSeatShell,x-side*.16,1.649,z+n*.38,.22,.03,.055,'Armrest comfort pad',true)
 }
 box(group,material.trainSeatShell,x+side*.07,1.44,z,.028,.045,.072,'Individual seat seam')
 return {anchor:anchor(group,x,METRO_TRAIN_FLOOR,z,'Passenger seat location'),heading:-side*Math.PI/2}
}
// The standard coaches follow the supplied contemporary metro reference:
// continuous sculpted teal benches, stainless support rails, scalloped seat
// wells and open gangways. No separate furniture boxes split each seat.
function metroBench(group,side,zValues){
 if(!zValues.length)return []
 const start=zValues[0]-.43,end=zValues.at(-1)+.43,len=end-start
 const profile=[[.83,1.36],[.82,1.40],[.84,1.45],[.89,1.47],[.96,1.45],[1.08,1.45],[1.17,1.49],[1.22,1.59],[1.27,1.75],[1.29,1.87],[1.32,1.91],[1.35,1.88],[1.36,1.77],[1.35,1.58],[1.32,1.42],[1.26,1.35],[.97,1.33],[.86,1.34]]
 const pos=[],indices=[],rows=zValues.length*14,N=profile.length
 for(let i=0;i<=rows;i++){
  const t=i/rows,z=start+t*len,center=zValues.reduce((best,q)=>Math.abs(q-z)<Math.abs(best-z)?q:best,zValues[0])
  const dip=.5+.5*Math.cos(Math.min(1,Math.abs(z-center)/.445)*Math.PI)
  const endRounded=Math.max(0,1-Math.min(i,rows-i)/2)*.035
  for(let k=0;k<N;k++){
   let [x,y]=profile[k]
   if(k>=2&&k<=7){y-=.025*dip;x+=.008*dip}
   if(k>=7&&k<=11){x+=.015*dip;y-=.016*dip}
   x+=(1.08-x)*endRounded/.20
   pos.push(side*x,y,z)
  }
 }
 const push=(a,b,c)=>side>0?indices.push(a,b,c):indices.push(a,c,b)
 for(let i=0;i<rows;i++)for(let k=0;k<N;k++){const a=i*N+k,b=i*N+(k+1)%N,c=a+N,d=b+N;push(a,c,b);push(b,c,d)}
 for(const row of [0,rows]){
  const c=pos.length/3;pos.push(side*1.075,1.53,row===0?start:end)
  for(let k=0;k<N;k++){const a=row*N+k,b=row*N+(k+1)%N;if(row===0)push(c,b,a);else push(c,a,b)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals()
 const shell=new THREE.Mesh(geo,material.trainBench);shell.name='Continuous scalloped glossy teal molded bench';group.add(shell)
 const mid=(start+end)/2
 box(group,material.trainSteel,side*1.15,1.14,mid,.34,.37,len-.09,'Stainless continuous bench base',true)
 box(group,material.trainTrim,side*.963,1.16,mid,.025,.13,len-.23,'Bench ventilation recess',true)
 for(let z=start+.18;z<end-.10;z+=.20)box(group,material.trainChrome,side*.944,1.16,z,.013,.10,.024,'Perforated bench ventilation trim')
 // Bent floor-to-ceiling dividers, with rounded stainless hand grips
 // and a second curved member that frames the end of each bench.
 for(const dir of [-1,1]){
  const z=dir<0?start-.040:end+.040
  const pole=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(side*.85,.96,z),v(side*.85,1.45,z),v(side*.85,2.13,z),v(side*.88,2.54,z),v(side*.95,2.69,z)]),22,.026,10,false),material.trainChrome);pole.name='Continuous curved stainless standing divider';group.add(pole)
  const guard=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(side*1.31,2.51,z),v(side*1.32,1.64,z),v(side*1.26,1.42,z),v(side*.94,1.38,z),v(side*.85,1.47,z)]),18,.022,10,false),material.trainChrome);guard.name='Curved stainless end-seat handrail';group.add(guard)
  cyl(group,material.trainChrome,side*.85,.966,z,.045,.034,'Divider floor fitting')
 }
 return zValues.map(z=>({anchor:anchor(group,side*1.10,METRO_TRAIN_FLOOR,z,'Standard metro bench seat location'),heading:-side*Math.PI/2}))
}
function triangularHandle(group,side,z){
 const x=side*.95,y=2.435,r=.092
 const points=[v(x,y+r*.83,z),v(x,y+r*.52,z+r*.33),v(x,y-r*.40,z+r),v(x,y-r*.73,z+r*.56),v(x,y-r*.73,z-r*.56),v(x,y-r*.40,z-r),v(x,y+r*.52,z-r*.33)]
 const loop=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true,'centripetal'),20,.013,8,true),material.trainGrab);loop.name='Triangular molded passenger grip';group.add(loop)
}
function makeNose(group,front){
 // Shaped end bonnet, low collision bumper, wide swept-back windshield.
 // The center of the cabin is clear, not a filled box with decorative glass.
 const s=front?1:-1,z=s*6.42
 const profiles=[
  {z:s*5.02,w:1.48,base:.70,shoulder:2.72,roof:3.18},
  {z:s*5.77,w:1.42,base:.71,shoulder:2.66,roof:3.10},
  {z:s*6.18,w:1.33,base:.75,shoulder:2.58,roof:2.94},
  {z:s*6.48,w:1.19,base:.81,shoulder:2.38,roof:2.72},
 ]
 // Continuous tapered side posts, bonnet and sweeping roof outline.
 const pos=[],idx=[],N=18
 for(const p of profiles)for(let i=0;i<=N;i++){
  const a=Math.PI*i/N;pos.push(p.w*Math.cos(a),p.shoulder+(p.roof-p.shoulder)*Math.sin(a),p.z)
 }
 for(let k=0;k<profiles.length-1;k++)for(let i=0;i<N;i++){const a=k*(N+1)+i,b=a+N+1;idx.push(a,a+1,b,a+1,b+1,b)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals()
 const roof=new THREE.Mesh(geo,material.trainOrange);roof.name='Aerodynamic tapered metro nose crown';group.add(roof)
 // Close the front roof to the top edge of the real windshield so the
 // curved cap cannot expose a gap or display bare orange paint overhead.
 const capPos=[],capIndex=[]
 for(let i=0;i<=N;i++){
  const a=Math.PI*i/N
  capPos.push(1.19*Math.cos(a),2.38+.34*Math.sin(a),s*6.48,1.29*Math.cos(a),2.46,s*6.14)
 }
 for(let i=0;i<N;i++){const a=i*2;capIndex.push(a,a+2,a+1,a+1,a+2,a+3)}
 const capGeo=new THREE.BufferGeometry();capGeo.setAttribute('position',new THREE.Float32BufferAttribute(capPos,3));capGeo.setIndex(capIndex);capGeo.computeVertexNormals()
 const capMat=material.trainDark.clone();capMat.side=THREE.DoubleSide
 for(const side of [-1,1]){
  const bridge=new THREE.BufferGeometry()
  bridge.setAttribute('position',new THREE.Float32BufferAttribute([side*1.45,2.43,s*5.02,side*1.48,2.72,s*5.02,side*1.27,2.46,s*6.14,side*1.33,2.58,s*6.18],3))
  bridge.setIndex([0,1,2,1,3,2]);bridge.computeVertexNormals()
  const lining=new THREE.Mesh(bridge,material.trainCeiling.clone());lining.material.side=THREE.DoubleSide;lining.name='Finished driver cab upper side lining';group.add(lining)
 }
 const cap=new THREE.Mesh(capGeo,capMat);cap.name='Closed graphite upper windshield surround';group.add(cap)
 // A proper silver cabin headliner, distinct from the orange outer shell.
 const cabinGeo=new THREE.BufferGeometry();cabinGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1.29,2.72,s*5.03,1.29,2.72,s*5.03,-1.2,2.49,s*6.15,1.2,2.49,s*6.15],3));cabinGeo.setIndex([0,1,2,1,3,2]);cabinGeo.computeVertexNormals()
 const cabinMat=material.trainCeiling.clone();cabinMat.side=THREE.DoubleSide
 const liner=new THREE.Mesh(cabinGeo,cabinMat);liner.name='Driver cab stainless headliner';group.add(liner)
 const bumper=box(group,material.trainDark,0,.98,z,2.35,.47,.29,'Sculpted front bumper',true);bumper.scale.z=.34
 box(group,material.trainOrange,0,1.36,z,2.34,.32,.25,'Solid aerodynamic end fascia',true)
 // tapered wraparound front windshield; rail operations visibility
 const p=[v(-1.16,1.48,s*6.53),v(1.16,1.48,s*6.53),v(1.29,2.46,s*6.14),v(-1.29,2.46,s*6.14)]
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.flatMap(v=>v.toArray()),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const window=new THREE.Mesh(g,material.windshield);window.name='Wide sloped driver windshield';group.add(window)
 const windowFrame=new THREE.Group();windowFrame.name='Connected cockpit window frame';group.add(windowFrame)
 for(const side of [-1,1]){
  // Match frame vertices to the actual glass corner coordinates.
  // Closed junction covers and continuous upper/lower corner rails
  // form one neat frame instead of disconnected floating bars.
  const frontBottom=[side*1.16,1.48,s*6.53],frontTop=[side*1.29,2.46,s*6.14],
   sideBottom=[side*1.45,1.63,s*5.02],sideTop=[side*1.45,2.45,s*5.02]
  between(windowFrame,material.trainTrim,frontBottom,frontTop,.095,.095,'Windshield A-pillar')
  between(windowFrame,material.trainTrim,frontBottom,sideBottom,.085,.075,'Continuous cockpit window lower sill')
  between(windowFrame,material.trainTrim,frontTop,sideTop,.085,.075,'Continuous cockpit window upper header')
  between(windowFrame,material.trainTrim,sideBottom,sideTop,.09,.09,'Connected cockpit rear window post')
  for(const [x,y,z] of [frontBottom,frontTop,sideBottom,sideTop])box(windowFrame,material.trainTrim,x,y,z,.115,.105,.115,'Closed cockpit frame corner joint',true)
  const lower=box(group,material.trainOrange,side*1.30,1.15,s*5.76,.25,.62,1.45,'Tapered solid carriage cheek',true);lower.rotation.y=side*s*.16
  // Angular corner glazing follows the tapered cheek behind the windshield.
  const cornerGeo=new THREE.BufferGeometry();cornerGeo.setAttribute('position',new THREE.Float32BufferAttribute([side*1.45,1.63,s*5.02,side*1.45,2.45,s*5.02,side*1.29,2.46,s*6.14,side*1.16,1.48,s*6.53],3));cornerGeo.setIndex([0,1,2,0,2,3]);cornerGeo.computeVertexNormals();const corner=new THREE.Mesh(cornerGeo,material.darkGlass);corner.name='Driver panoramic corner window';group.add(corner)
  const light=box(group,front?material.led:material.red,side*.75,1.19,z+s*.18,.46,.09,.06,'Metro headlight / tail light',true)
  light.rotation.y=side*s*.09
 }
 between(windowFrame,material.trainTrim,[-1.18,1.48,s*6.53],[1.18,1.48,s*6.53],.065,.07,'Windshield cowl')
 between(windowFrame,material.trainTrim,[-1.29,2.46,s*6.14],[1.29,2.46,s*6.14],.065,.075,'Windshield top border')
 // Working-looking paired black wiper arms set against the sloped glass.
 for(const side of [-1,1]){
  const base=[side*.92,1.53,s*6.48],tip=[side*.82,2.12,s*6.22]
  between(group,material.trainTrim,base,tip,.032,.040,'Front windscreen wiper arm')
  between(group,material.rubber,[side*.82,1.86,s*6.32],[side*.82,2.38,s*6.11],.035,.045,'Front windscreen wiper blade')
 }
 if(front){
  box(group,material.cabCowl,0,1.63,5.88,2.35,.14,1.09,'Continuous windshield dashboard cowl',true)
  box(group,material.trainChrome,0,1.67,5.45,2.26,.026,.07,'Dashboard satin metallic edge')
 }
 const m=signMat(front?'PURI METRO / 01':'PURI METRO','SAFFIX CITY LINE')
 sign(group,m,0,1.30,z+s*.183,1.22,.25,front?0:Math.PI,'Front train destination display')
}
function endWall(group,side){
 const z=side*6.43
 // Flexible gangway safely connects articulated cars at the inner aisle;
 // no giant wall across the passage.
 for(const x of [-1,1]){
  box(group,material.trainTrim,x*1.25,1.77,z,.44,1.65,.19,'Carriage gangway side surround',true)
  box(group,material.rubber,x*1.05,1.75,z+side*.10,.095,1.75,.20,'Gangway flexible bellows')
 }
 box(group,material.trainTrim,0,2.69,z,2.75,.29,.22,'Gangway upper header')
 box(group,material.brushed,0,METRO_TRAIN_FLOOR-.065,z,2.08,.13,.34,'Gangway bridge plate')
}
function instrumentMaterial(kind){
 if(typeof document==='undefined')return material.charcoal
 const c=document.createElement('canvas');c.width=640;c.height=300;const ctx=c.getContext('2d');if(!ctx)return material.charcoal
 const draw=(speed=0,current=0,accel=0,phase='ready',doors=0,quick=false)=>{
 ctx.fillStyle='#0b1b24';ctx.fillRect(0,0,640,300);ctx.strokeStyle='#476779';ctx.lineWidth=3;ctx.strokeRect(9,9,622,282)
 const label=(str,x,y,size=22,col='#a3c5cc')=>{ctx.fillStyle=col;ctx.font='600 '+size+'px Arial';ctx.fillText(str,x,y)}
 const status=phase==='aligning'?'ALIGNING':phase==='stationStop'?'STOPPED':doors>.01?'DOORS OPEN':phase==='moving'?'DRIVING':'READY'
 if(kind===0){
  label('SPEED',28,44,24,'#a3c5cc')
  ctx.lineWidth=13;ctx.strokeStyle='#2b4858';ctx.beginPath();ctx.arc(146,187,98,Math.PI*1.05,Math.PI*1.95);ctx.stroke()
  const a=Math.PI*(1.05+.9*THREE.MathUtils.clamp(speed/(quick?144:90),0,1));ctx.strokeStyle='#6ce6bd';ctx.beginPath();ctx.arc(146,187,98,Math.PI*1.05,a);ctx.stroke()
  label(String(speed).padStart(2,'0'),speed>99?79:102,174,67,'#f1fbfd');label('km/h',113,221,23,'#a3c5cc')
  label('PURI METRO',315,74,31,'#f1fbfd');label(status,315,130,28,doors>.01?'#ffcf85':'#8ee5bc');label(quick?'LIMIT 144 km/h':'LIMIT 90 km/h',315,194,25);label('DRIVE / LINE 01',315,248,21)
 }else if(kind===1){
  label('ROUTE 01',28,44,25,'#a3c5cc')
  label(METRO_STATIONS[current]?.name??'Saffix Tower',28,97,33,'#f1fbfd')
  ctx.strokeStyle='#65d8b7';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(48,163);ctx.lineTo(592,163);ctx.stroke()
  for(let i=0;i<8;i++){ctx.beginPath();ctx.arc(48+i*544/7,163,i===current?12:7,0,Math.PI*2);ctx.fillStyle=i===current?'#fff0bc':'#65d8b7';ctx.fill()}
  label('TRACK 01',28,235,23);label(status,335,235,25,'#87e5b5')
 }else{
  label('TRACTION / BRAKE',28,45,28,'#f1fbfd')
  const values=[Math.max(0,Math.min(1,accel/(quick?3.2:1))),Math.max(0,Math.min(1,-accel/(quick?4.2:1.35))),Math.max(0,Math.min(1,doors))]
  for(let i=0;i<3;i++){const z=80+i*63;ctx.fillStyle='#2b4858';ctx.fillRect(207,z,375,32);ctx.fillStyle=['#75e0b5','#ffbc77','#85bdc7'][i];ctx.fillRect(207,z,375*values[i],32);label(['POWER','BRAKE','DOORS'][i],28,z+26,23);label(Math.round(values[i]*100)+'%',525,z+25,22,'#f1fbfd')}
 }
 }
 draw()
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})
 let last=''
 m.userData.updateMetroInstrument=(speed,station,acceleration=0,phase='ready',doors=0,quick=false)=>{
  const a=Math.round(acceleration*10)/10,d=Math.round(doors*10)/10,k=[speed,station,a,phase,d,quick].join(':')
  if(k!==last){last=k;draw(speed,station,a,phase,d,quick);t.needsUpdate=true}
 }
 return m
}
function driverCabin(car){
 const z=4.16,x=0
 // A compact pilot position and real driver display. Seating and feet
 // anchors align with the same humanoid rig used in the road vehicles.
 box(car,material.trainTrim,x,1.19,z,.51,.42,.55,'Driver seat base',true)
 const seat=box(car,material.trainSeat,x,1.45,z,.53,.16,.58,'Metro driver seat cushion',true)
 const back=box(car,material.trainSeat,x,1.82,z-.28,.50,.62,.15,'Metro driver backrest',true);back.rotation.x=-.10
 box(car,material.trainSeatAccent,x,2.17,z-.32,.31,.22,.16,'Metro driver headrest',true)
 // Complete continuous fascia and solid desk, with a recessed instrument
 // bank raised clear of the worktop. All screens share the same tilted
 // aluminium housing; no display plane sits below a desk or lid.
 box(car,material.trainSteel,0,1.31,5.28,2.33,.70,.47,'Metro driver desk',true)
 box(car,material.cabCowl,0,1.68,5.26,2.38,.085,.59,'Continuous graphite console worktop',true)
 box(car,material.trainChrome,0,1.645,4.985,2.29,.027,.045,'Polished continuous desk edge')
 const fascia=new THREE.Group();fascia.name='Integrated sloped driver instrument bank';fascia.position.set(0,1.935,5.23);fascia.rotation.x=.16;car.add(fascia)
 box(fascia,material.trainSteel,0,0,0,2.26,.46,.17,'Satin stainless instrument fascia',true)
 box(fascia,material.cabCowl,0,0,-.090,2.10,.365,.030,'Inset black instrument panel')
 box(fascia,material.cabCowl,0,.225,-.013,2.29,.055,.24,'Matte anti-glare instrument brow',true)
 // Sculpted operator console: dark instrument surrounds, brushed metal
 // control wings and hardware rather than floating screen panels.
 for(const side of [-1,1]){
  const wing=box(car,material.trainSteel,side*.91,1.59,4.77,.70,.14,.88,'Brushed metal wraparound console wing',true);wing.rotation.y=side*.19
  const edging=box(car,material.trainDark,side*.92,1.53,4.77,.75,.18,.90,'Dark padded operator desk surround',true);edging.rotation.y=side*.19
  wing.position.y=1.66
  box(car,material.trainSteel,side*1.13,1.27,4.81,.24,.54,.68,'Floor-mounted operator console side support',true)
  box(car,material.trainChrome,side*.91,1.605,4.35,.66,.025,.045,'Continuous rounded console edge')
  for(let row=0;row<2;row++)for(let col=0;col<3;col++){
   const bx=side*(.70+col*.16),bz=4.80+row*.17
   cyl(car,material.trainTrim,bx,1.743,bz,.047,.040,'Operator control switch bezel')
   cyl(car,[material.red,material.trainChrome,material.jade][(col+row)%3],bx,1.77,bz,.034,.035,'Operator control switch cap')
  }
  cyl(car,material.trainTrim,side*1.13,1.76,4.41,.065,.055,'Emergency controller housing')
  cyl(car,material.red,side*1.13,1.815,4.41,.057,.065,'Red emergency control cap')
 }
 const displays=[]
 for(const [i,x] of [-.68,0,.68].entries()){
  box(fascia,material.trainTrim,x,0,-.112,.635,.335,.045,'Flush instrument display bezel',true)
  const m=instrumentMaterial([2,0,1][i]);displays.push(m)
  sign(fascia,m,x,0,-.139,.57,.27,Math.PI,'Fully visible driver instrument display '+i)
 }
 for(const side of [-1,1])box(car,material.trainTrim,side*.35,1.58,4.74,.30,.17,.60,'Driver integrated control pod',true)
 const lever=new THREE.Group();lever.name='Traction controller';lever.position.set(.35,1.68,4.61);car.add(lever)
 const stem=cyl(lever,material.brushed,0,.08,0,.043,.16);stem.rotation.x=-.22
 box(lever,material.charcoal,0,.18,-.035,.18,.075,.075,'Traction lever grip',true)
 const handle=new THREE.Group();handle.name='Driver handrail control';handle.position.set(-.35,1.73,4.59);car.add(handle);box(handle,material.brushed,0,0,0,.25,.055,.065,'Driver grip')
 const grips=[anchor(lever,0,.18,-.035,'Right traction grip'),anchor(handle,0,0,0,'Left control grip')]
 const feet=[anchor(car,.11,1.10,4.64,'Driver right foot'),anchor(car,-.11,1.10,4.64,'Driver left foot')]
 const cockpitCamera=anchor(car,0,2.43,4.10,'First-person forward cockpit camera')
 const driverAnchor=anchor(car,seat.position.x,seat.position.y+.17-.552,z+.69,'Seated driver rig anchor')
 // Glazed partition and open aisle, so visitor can walk into the cab.
 for(const side of [-1,1]){
  box(car,material.trainTrim,side*1.11,1.72,3.35,.62,1.52,.10,'Cab partition base')
  box(car,material.trainGlass,side*1.08,2.40,3.35,.67,.55,.048,'Cab partition glazing')
 }
 return {cockpitCamera,driverAnchor,driverGrips:grips,driverFeet:feet,lever,displays,fascia}
}
// Preserve bogies, floor, seats, control reach and the platform datum. Raise
// the envelope above the window sill to create adult standing headroom.
// Shared primitive meshes retain their geometry for existing GPU instancing.
export const metroCoachY=METRO_CABIN_Y
function raiseMetroCoach(body){
 const keep=/seat|bench|upholstery|cushion|headrest|armrest|ventilation|Passenger seat location|seat seam/i
 const box3=new THREE.Box3(),p=new THREE.Vector3()
 body.updateMatrixWorld(true)
 body.traverse(o=>{
  if(!o.isMesh||keep.test(o.name))return
  const relative=new THREE.Matrix4().multiplyMatrices(body.matrixWorld.clone().invert(),o.matrixWorld)
  o.geometry.computeBoundingBox()
  box3.copy(o.geometry.boundingBox).applyMatrix4(relative)
  if(box3.max.y<=1.75)return
  const basic=[cube,rounded,cylinder].includes(o.geometry)&&Math.abs(o.rotation.x)<1e-6&&Math.abs(o.rotation.z)<1e-6
  if(basic){
   const lo=metroCoachY(box3.min.y),hi=metroCoachY(box3.max.y)
   o.position.y+=(lo+hi-box3.min.y-box3.max.y)/2
   o.scale.y*=(hi-lo)/Math.max(1e-8,box3.max.y-box3.min.y)
  }else{
   const geo=o.geometry.clone(),pos=geo.getAttribute('position'),inv=relative.clone().invert()
   for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(relative);p.y=metroCoachY(p.y);p.applyMatrix4(inv);pos.setXYZ(i,p.x,p.y,p.z)}
   pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();o.geometry=geo
  }
 })
}
function makeCarriage(parent,index,offset){
 const body=new THREE.Group();body.name=['Rear carriage','Central passenger carriage','Front driving carriage'][index];parent.add(body)
 // Walking surface is physically flush to the station deck and door sill.
 box(body,material.trainFloor,0,METRO_TRAIN_FLOOR-.105,0,2.84,.21,12.95,'Solid train passenger floor')
 // Thin stainless kick plates and edge strips leave the centre aisle open.
 for(const side of [-1,1]){
  box(body,material.trainSteel,side*1.37,METRO_TRAIN_FLOOR+.018,0,.075,.025,12.64,'Stainless floor kick plate')
  box(body,material.trainChrome,side*.64,METRO_TRAIN_FLOOR+.009,0,.022,.018,12.68,'Executive aisle metallic inlay')
 }
 box(body,material.trainTrim,0,.51,0,2.60,.43,12.74,'Rail carriage underframe',true)
 for(const z of [-4.25,4.25]){
  box(body,material.trainTrim,0,.44,z,2.16,.16,1.79,'Steel rail bogie',true)
  for(const az of [-.54,.54]){
   const axle=cyl(body,material.brushed,0,.32,z+az,.075,1.65,'Wheelset axle');axle.rotation.z=Math.PI/2
   for(const side of [-1,1]){
    const wheel=cyl(body,material.rail,side*.718,.329,z+az,.329,.17,'Steel rail wheel');wheel.rotation.z=Math.PI/2
    const flange=cyl(body,material.trainTrim,side*.63,.329,z+az,.356,.045,'Rail wheel flange');flange.rotation.z=Math.PI/2
   }
  }
 }
 const z0=index===0?-5.10:-6.44,z1=index===2?5.10:6.44
 roofSkin(body,z0,z1)
 const doors=[],seats=[],seatBanks=[]
 for(const side of [-1,1]){
  sideWall(body,side,z0,-DOOR_WIDTH/2-.055)
  sideWall(body,side, DOOR_WIDTH/2+.055,z1)
  trainDoor(body,side,doors)
  const positions=[-4.35,-3.46,-2.57,-1.68,1.68,2.57,3.46,4.35].filter(z=>!(index===2&&z>2.9)&&!(index===0&&z< -4.0))
  const bank=new THREE.Group();bank.name='Spacious passenger seat bank';body.add(bank);seatBanks.push({bank,side})
  if(index===2)for(const z of positions)seats.push(passengerSeat(bank,side,z))
  else for(const dir of [-1,1])seats.push(...metroBench(bank,side,positions.filter(z=>Math.sign(z)===dir)))
  // Real ceiling handrail and hanging handles; middle aisle remains clear.
  box(body,material.trainChrome,side*.95,2.69,index===2?-1.3:0,.036,.036,index===2?7.7:10.3,'Long overhead handrail')
  const gripPositions=index===2?[-4.3,-2.35,-1.3,1.3,2.35]:[-4.5,-3.7,-2.9,-2.1,-1.3,1.3,2.1,2.9,3.7,4.5]
  for(const z of gripPositions){
   box(body,material.trainChrome,side*.95,2.565,z,.03,.23,.028,'Hanging handle stem')
   if(index!==2)triangularHandle(body,side,z)
   else {const loop=new THREE.Mesh(new THREE.TorusGeometry(.074,.014,6,16),material.trainChrome);loop.position.set(side*.95,2.435,z);loop.rotation.y=Math.PI/2;body.add(loop)}
  }
 }
 if(index===2)makeNose(body,true);else endWall(body,1)
 if(index===0)makeNose(body,false);else endWall(body,-1)
 // Sleek exterior line number and accent stripe are small physical signs.
 const m=signMat('PURI METRO','Saffix City Line')
 for(const side of [-1,1])sign(body,m,side*1.489,1.27,3.6,2.05,.37,side*Math.PI/2,'Train exterior line emblem')
 raiseMetroCoach(body)
 for(const {bank,side} of seatBanks){bank.scale.x=.80;bank.position.x=side*.275;bank.updateMatrix();for(const o of bank.children.slice()){o.applyMatrix4(bank.matrix);body.add(o)}bank.removeFromParent()}
 // Keep standard-gauge wheelset geometry independent of enlarged cabin.
 for(const o of body.children){if(/Wheelset axle|Steel rail wheel|Rail wheel flange|Steel rail bogie/i.test(o.name)){o.position.x/=METRO_COACH_X_SCALE;o.scale.x/=METRO_COACH_X_SCALE}}
 const windowFrame=body.getObjectByName('Connected cockpit window frame');if(windowFrame)batchStatic(windowFrame,2)
 // Keep the driver cockpit ergonomics intact as the longer shell grows.
 const cabinRoot=new THREE.Group();cabinRoot.name='Human-scale driver cockpit';if(index===2)body.add(cabinRoot)
 cabinRoot.position.z=4.16*(1-1/METRO_COACH_LENGTH_SCALE);cabinRoot.scale.z=1/METRO_COACH_LENGTH_SCALE;cabinRoot.scale.x=1/METRO_COACH_X_SCALE
 const cabin=index===2?driverCabin(cabinRoot):null
 if(cabin)batchStatic(cabinRoot)
 body.scale.set(METRO_COACH_X_SCALE,1,METRO_COACH_LENGTH_SCALE)
 batchStatic(body)
 return {body,offset,doors,seats,cabin}
}
const headingQuat=p=>new THREE.Quaternion().setFromEuler(new THREE.Euler(-(p.pitch??Math.atan2(p.ty??0,Math.hypot(p.tx??0,p.tz??1))),p.heading,0,'YXZ'))
export function makeTrain(parent,pointAt=metroPoint){
 const root=new THREE.Group();root.name='Rideable three-car Saffix saffron luxury metro train';parent.add(root)
 const cars=CAR_OFFSETS.map((offset,i)=>makeCarriage(root,i,offset))
 const main=cars[1],pilot=cars[2].cabin
 const passengerAnchor=anchor(main.body,0,METRO_TRAIN_FLOOR,0,'Passenger arrival inside middle carriage')
 const boardingAnchor=anchor(main.body,METRO_COACH_BASE_HALF-.08,METRO_TRAIN_FLOOR,0,'Passenger boarding threshold')
 const passengerSeats=cars.flatMap(c=>c.seats)
 const delta=new THREE.Vector3(),inverse=new THREE.Quaternion(),rotation=new THREE.Quaternion()
 function update(state){
  const p=pointAt(state.distance??0),q=headingQuat(p),inv=inverse.copy(q).invert()
  root.position.set(p.x,p.y,p.z);root.quaternion.copy(q)
  for(const car of cars){
   const s=pointAt((state.distance??0)+car.offset),cq=headingQuat(s)
   car.body.position.copy(delta.set(s.x-p.x,s.y-p.y,s.z-p.z).applyQuaternion(inv));car.body.quaternion.copy(rotation.copy(inv).multiply(cq))
   for(const d of car.doors)d.panel.position.z=d.z+(d.side===(state.doorSide??1)?THREE.MathUtils.smoothstep(state.doors??0,0,1)*d.sign*.91:0)
  }
  boardingAnchor.position.x=(state.doorSide??1)*(METRO_COACH_BASE_HALF-.08)
  pilot.lever.rotation.x=-Math.min(.37,Math.abs(state.speed??0)*.035)
  for(const m of pilot.displays)m.userData.updateMetroInstrument?.(Math.round(Math.abs(state.speed??0)*3.6),Math.max(0,state.station>=0?state.station:state.target??0),state.acceleration??0,state.phase??'ready',state.doors??0,Boolean(state.quickDriver))
  // Renderer updates visible matrices; driver anchors use getWorldPosition.
  root.updateWorldMatrix(true,false)
 }
 function release(){
  root.removeFromParent();const gs=new Set(),ms=new Set(),shared=new Set(Object.values(material)),ts=new Set();root.traverse(o=>{if(o.geometry&&![cube,rounded,cylinder].includes(o.geometry))gs.add(o.geometry);if(o.material&&!shared.has(o.material)){ms.add(o.material);if(o.material.map&&o.material.map!==cabinReflection)ts.add(o.material.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())
 }
 return {root,cars,pointAt,passengerAnchor,boardingAnchor,passengerSeats,cockpitCamera:pilot.cockpitCamera,driverAnchor:pilot.driverAnchor,driverGrips:pilot.driverGrips,driverFeet:pilot.driverFeet,update,release}
}
// A light exterior consist for distant service. A single full-detail
// reverse train takes over the exact same timetable pose near boarding
// or when occupied, so mobile devices need not render nine interiors.
// Clone the exact original three-car mesh hierarchy. Geometry/materials
// are shared across the fleet, not rebuilt into flat box-shaped proxies.
export function cloneServiceTrain(parent,template,pointAt){
 const root=template.root.clone(true);root.name='Original detailed metro train · service clone';parent.add(root)
 const mapping=new Map();function map(a,b){mapping.set(a,b);a.children.forEach((o,i)=>map(o,b.children[i]))}map(template.root,root)
 const cars=template.cars.map(c=>({body:mapping.get(c.body),offset:c.offset,doors:c.doors.map(d=>({...d,panel:mapping.get(d.panel)}))}))
 function update(state){const p=pointAt(state.distance),q=headingQuat(p),inv=q.clone().invert();root.position.set(p.x,p.y,p.z);root.quaternion.copy(q)
  for(const car of cars){const s=pointAt(state.distance+car.offset);car.body.position.copy(v(s.x-p.x,s.y-p.y,s.z-p.z).applyQuaternion(inv));car.body.quaternion.copy(inv.clone().multiply(headingQuat(s)));for(const d of car.doors)d.panel.position.z=d.z+(d.side===(state.doorSide??1)?THREE.MathUtils.smoothstep(state.doors??0,0,1)*d.sign*.91:0)}
 }
 return {root,cars,update}
}
export function makeMetro(parent,{terrainHeight=sampledCoastalHeight,progressive=false}={}){
 const root=new THREE.Group();root.name='Saffix Puri elevated metropolitan rail network';parent.add(root)
 const track=makeTrack(root,terrainHeight),stations=METRO_STATIONS.map((s,i)=>makeStation(root,s,i,terrainHeight)),train=makeTrain(root,metroDriverPoint),driverBay=makeDriverBay(root,terrainHeight)
 const forwardService=FLEET_SERVICES[0],reverseService=FLEET_SERVICES[1],forwardTrain=makeTrain(root,DUAL_TRACKS[0].point),reverseTrain=makeTrain(root,DUAL_TRACKS[1].point)
 forwardTrain.root.visible=false;reverseTrain.root.visible=false
 const forwardExteriors=progressive?[]:Array.from({length:forwardService.trainCount},()=>cloneServiceTrain(root,forwardTrain,DUAL_TRACKS[0].point)),reverseExteriors=progressive?[]:Array.from({length:reverseService.trainCount},()=>cloneServiceTrain(root,reverseTrain,DUAL_TRACKS[1].point))
 let reverseSnapshot=[],forwardSnapshot=[]
 const screenState=stations.map(()=>[-1,-1])
 function updateFleet(elapsed,selectedId=null,camera=null,forwardOverride=null,inside=false){
  forwardSnapshot=forwardOverride??fleetSnapshot(forwardService,elapsed);reverseSnapshot=fleetSnapshot(reverseService,elapsed)
  for(const [rows,model,pool,line] of [[forwardSnapshot,forwardTrain,forwardExteriors,DUAL_TRACKS[0]],[reverseSnapshot,reverseTrain,reverseExteriors,DUAL_TRACKS[1]]]){
   const chosen=rows.find(t=>t.id===selectedId);model.root.visible=!!chosen
   if(chosen)model.update({...chosen,doorSide:1})
   // A consist is interchangeable. Reuse hidden clones before allocating
   // another, preserving the service IDs and the exact timetable poses.
   let used=0
   for(const t of rows){
    if(t.id===selectedId)continue
    const p=line.point(t.distance)
    if(camera&&Math.hypot(p.x-camera.x,p.z-camera.z)>=(inside?125:360))continue
    const clone=pool[used]??=cloneServiceTrain(root,model,line.point)
    clone.root.visible=true
    clone.update({...t,doorSide:1})
    used++
   }
   for(let i=used;i<pool.length;i++)pool[i].root.visible=false
  }
  for(let i=0;i<stations.length;i++){const f=forwardSnapshot.find(t=>t.station===i)?.doors??0,r=reverseSnapshot.find(t=>t.station===i)?.doors??0,previous=screenState[i];if(previous[0]!==f){stations[i].setScreen(f);previous[0]=f}if(previous[1]!==r){stations[i].setReverseScreen(r);previous[1]=r}}
  return reverseSnapshot
 }
 function update(state){
  if(!state)return
  train.update(state)
 }
 function setLift(index,fraction,doors=0){stations[index]?.setLift(fraction,doors)}
 update({distance:METRO_STATIONS[0].distance,doors:0,station:0,doorSide:METRO_STATIONS[0].side,speed:0})
 const groundGrid=new Map(),cell=12,buildingGroundRects=stations.flatMap(s=>s.building?.userData.groundRects??[])
 for(const p of [...track.pierFootprints,...stations.flatMap(s=>s.groundFootprints)]){
  for(let x=Math.floor((p.x-p.r)/cell);x<=Math.floor((p.x+p.r)/cell);x++)for(let z=Math.floor((p.z-p.r)/cell);z<=Math.floor((p.z+p.r)/cell);z++){
   const k=x+':'+z;if(!groundGrid.has(k))groundGrid.set(k,[]);groundGrid.get(k).push(p)
  }
 }
 function groundContains(x,z,r=.25){
  if(buildingGroundRects.some(b=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r))return true
  for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const p of groundGrid.get(i+':'+j)||[])if(Math.hypot(x-p.x,z-p.z)<p.r+r)return true
  return false
 }
 return {root,track,stations,train,driverBay,forwardTrain,reverseTrain,forwardExteriors,reverseExteriors,forwardService,reverseService,updateFleet,get reverseSnapshot(){return reverseSnapshot},get forwardSnapshot(){return forwardSnapshot},update,setLift,groundContains}
}
