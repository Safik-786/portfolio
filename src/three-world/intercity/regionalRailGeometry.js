import {addRailSet,makeSleeperGeometry,makeRailFastenerGeometry,RAIL_SLEEPER_SPACING,RAIL_SLEEPER_Y} from './railTrackProfile.js'
import {railBridgeAt,railBridgeSegments} from './railBridgeLayout.js'
import {makeBallastTexture} from './ballastTexture.js'
import * as THREE from 'three'
import {REGIONAL_RAIL_TILE_COUNT,REGIONAL_RAIL_LENGTH,regionalRailwayTileRange,regionalRailwayFloatingOrigin,desiredRegionalRailwayTiles,regionalRailwayAt,REGIONAL_RAIL_STATIONS} from '../regional/regionalRailwayRoute.js'
import {nearestHighway} from '../regional/regionalRoute.js'
import {makeSakhigopalVisitScene} from '../regional/sakhigopalStationGeometry.js'
import {extendedRailPose} from './intercityJourney.js'
import {makeRailwayCivicLandmark} from './railwayCivicLandmark.js'
const seed=n=>{n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
const mats={soil:0x92846d,ballast:0x998e80,rail:0x717d84,shine:0xc2c8c9,tie:0xaaa8a0,field:0x8c9a66,green:0x688a4a,brown:0xb2a57b,trunk:0x7a5d41,leaf:0x4e7445,cropGreen:0x577a34,cropGold:0xb6a14c,cropSoil:0x795a3d,parkLawn:0x6a944f,parkPath:0xd9cabc,flowering:0xdb9769,river:0x397c88,riverDeep:0x2c6875,concrete:0xc2bbb0,bridgeSteel:0x526770,riverBank:0x9a8669,fastener:0x525554,insulator:0xdfd4bd}
function makeMaterials(){const m=Object.fromEntries(Object.entries(mats).map(([n,color])=>[n,new THREE.MeshStandardMaterial({color,roughness:n==='rail'||n==='shine'?.35:.94,metalness:n==='rail'||n==='shine'?.62:.04})]));const texture=makeBallastTexture();if(texture){m.ballast.map=texture;m.ballast.color.set(0xffffff)}return m}
export const DEFAULT_RAIL_GEOMETRY=Object.freeze({pose:extendedRailPose,at:regionalRailwayAt,range:regionalRailwayTileRange,count:REGIONAL_RAIL_TILE_COUNT,origin:regionalRailwayFloatingOrigin,desired:desiredRegionalRailwayTiles,stations:REGIONAL_RAIL_STATIONS,bridgeAt:railBridgeAt,bridgeSegments:railBridgeSegments,authoredSakhi:true})
export function makeRailwayTile(index,materials=makeMaterials(),profile=DEFAULT_RAIL_GEOMETRY){
 const pose=profile.pose,stations=profile.stations,bridgeAt=profile.bridgeAt,point=(d,t,off,y,origin)=>{const p=pose(d,t);return new THREE.Vector3(p.x+p.nx*off-origin.x,y,p.z+p.nz*off-origin.z)}
 const {start,end}=profile.range(index),origin=profile.at(start),root=new THREE.Group();root.name='Three track intercity corridor tile '+index;root.userData={index,origin:{x:origin.x,z:origin.z}}
 // terminal extension of straight rolling-stock length and scenery.
 const a=index===0?-120:start,b=index===profile.count-1?end+120:end
 const box=new THREE.BoxGeometry(),cyl=new THREE.CylinderGeometry(1,1,1,9),leaf=new THREE.IcosahedronGeometry(1,0),sleeper=makeSleeperGeometry(),fastener=makeRailFastenerGeometry(),batches=new Map()
 function append(name,geo,pos,scale,quaternion=new THREE.Quaternion()){
  const k=name+geo.uuid;if(!batches.has(k))batches.set(k,{name,geo,list:[]})
  batches.get(k).list.push(new THREE.Matrix4().compose(pos,quaternion,scale))
 }
 function strip(name,track,left,right,y0,y1=null,step=4,from=a,to=b){
  const n=Math.ceil((to-from)/step),vertices=[],indices=[],uv=[]
  for(let i=0;i<=n;i++){const d=from+(to-from)*i/n;for(const [offset,y] of [[left,y0],[right,y1??y0]]){vertices.push(...point(d,track,offset,y,origin).toArray());uv.push(offset/1.8,d/1.8)}if(i<n){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,materials[name]);mesh.name=name;root.add(mesh)
 }
 function line(name,track,offset,y,w,h){
  for(let d=a;d<b;d+=4){const u=point(d,track,offset,y,origin),v=point(Math.min(b,d+4),track,offset,y,origin),dir=v.clone().sub(u);append(name,box,u.clone().addScaledVector(dir,.5),new THREE.Vector3(w,h,dir.length()+.035),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir.clone().normalize()))}
 }
 // Expansive agricultural setting, ballast bed and each rail head.
 for(const section of profile.bridgeSegments(a,b)){
  const {start:from,end:to,bridge}=section
  if(!bridge){
   strip('soil',1,-25,25,-.12,null,4,from,to)
   for(const side of [-1,1])for(let off=25;off<220;off+=35)strip(['field','green','brown'][Math.floor(seed(index*97+off+side*17)*3)],1,Math.min(side*off,side*(off+35)),Math.max(side*off,side*(off+35)),-.15,null,24,from,to)
   continue
  }
  // Water surface spans the whole visible valley below three separate
  // running tracks. The deck stays on the exact existing rail elevation.
  strip('river',1,-220,220,bridge.waterY,null,12,from,to)
  strip('riverDeep',1,-160,-125,bridge.waterY+.003,null,12,from,to)
  strip('riverDeep',1,110,140,bridge.waterY+.003,null,12,from,to)
  strip('concrete',1,-10.3,10.3,.02,null,4,from,to)
  for(const side of [-1,1]){
   strip('bridgeSteel',1,side*9.98-.18,side*9.98+.18,.62,null,4,from,to)
   strip('concrete',1,side*10.24-.12,side*10.24+.12,-.75,.08,4,from,to)
   for(let d=Math.ceil(from/8)*8;d<to;d+=8){
    const p=pose(d,1),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading)
    append('bridgeSteel',box,point(d,1,side*9.98,.34,origin),new THREE.Vector3(.16,.75,.16),q)
   }
  }
  for(let d=Math.ceil(from/32)*32;d<to;d+=32){
   const p=pose(d,1),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading)
   append('bridgeSteel',box,point(d,1,0,.035,origin),new THREE.Vector3(20.25,.041,.09),q)
   for(const off of [-6.1,6.1])append('concrete',box,point(d,1,off,-2.25,origin),new THREE.Vector3(2.2,4.6,2.7),q)
   append('concrete',box,point(d,1,0,-.42,origin),new THREE.Vector3(20.6,.72,2.1),q)
  }
  for(const edge of [bridge.start,bridge.end])if(edge>=from&&edge<=to){
   const p=pose(edge,1),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading)
   append('riverBank',box,point(edge,1,0,-1.65,origin),new THREE.Vector3(440,3.1,2.6),q)
  }
 }

 addRailSet(root,pose,[0,1,2],a,b,origin,materials.rail,materials.shine)
 for(const tr of [0,1,2]){
  strip('ballast',tr,-1.80,1.80,.195)
  strip('ballast',tr,-2.45,-1.80,-.12,.195);strip('ballast',tr,1.80,2.45,.195,-.12)
  for(let d=Math.ceil(a/RAIL_SLEEPER_SPACING)*RAIL_SLEEPER_SPACING;d<b;d+=RAIL_SLEEPER_SPACING){const p=pose(d,tr),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading);append('tie',sleeper,new THREE.Vector3(p.x-origin.x,RAIL_SLEEPER_Y,p.z-origin.z),new THREE.Vector3(1,1,1),q);append('fastener',fastener,new THREE.Vector3(p.x-origin.x,0,p.z-origin.z),new THREE.Vector3(1,1,1),q)}
  // Staggered contact wire and sagging messenger with repeatable chainage.
  // Pantograph crown remains at 5.53, just beneath the contact wire.
  const stagger=d=>.12*(1-2*(((Math.floor(d/48)%2+2)%2)))*(1-2*((d%48+48)%48)/48)
  for(let d=a;d<b;d+=8){const e=Math.min(b,d+8),w1=point(d,tr,stagger(d),5.55,origin),w2=point(e,tr,stagger(e),5.55,origin),sag=v=>6.18+.82*Math.pow(2*((v%48+48)%48)/48-1,2)
   const u=point(d,tr,stagger(d),sag(d),origin),v=point(e,tr,stagger(e),sag(e),origin)
   for(const [p1,p2,w] of [[w1,w2,.035],[u,v,.024]]){const dv=p2.clone().sub(p1);append('rail',box,p1.clone().addScaledVector(dv,.5),new THREE.Vector3(w,w,dv.length()+.008),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dv.clone().normalize()))}
   const h=sag(d)-5.56;append('rail',box,point(d,tr,stagger(d),5.56+h/2,origin),new THREE.Vector3(.024,h,.024))
  }
 }
 for(let d=Math.ceil(a/48)*48;d<=b;d+=48){const l=point(d,0,-3.8,0,origin),r=point(d,2,3.8,0,origin)
  for(const p of [l,r]){append('rail',cyl,p.clone().add(new THREE.Vector3(0,3.8,0)),new THREE.Vector3(.14,7.6,.14));append('concrete',box,p.clone().add(new THREE.Vector3(0,.16,0)),new THREE.Vector3(.62,.32,.62));append('rail',box,p.clone().add(new THREE.Vector3(0,6.9,0)),new THREE.Vector3(.31,.23,.31))}
  const vec=r.clone().sub(l);append('rail',box,l.clone().addScaledVector(vec,.5).add(new THREE.Vector3(0,7.05,0)),new THREE.Vector3(.12,.13,vec.length()),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),vec.normalize()))
  for(const tr of [0,1,2]){append('rail',box,point(d,tr,0,6.3,origin),new THREE.Vector3(.035,1.5,.035));append('insulator',cyl,point(d,tr,0,6.85,origin),new THREE.Vector3(.105,.20,.105))}
 }
 for(let d=a+12;d<b;d+=25)if(!bridgeAt(d))for(const side of [-1,1])if(seed(Math.round(d)*31+side)>.2){
  const p=point(d,1,side*(22+16*seed(Math.round(d)*13+side)),0,origin),s=.8+seed(Math.round(d)*41)*.6
  append('trunk',cyl,p.clone().add(new THREE.Vector3(0,1.8*s,0)),new THREE.Vector3(.13*s,3.6*s,.13*s));append('leaf',leaf,p.clone().add(new THREE.Vector3(0,4.4*s,0)),new THREE.Vector3(2*s,3*s,2*s))
 }
 // Distinct field parcels, crop rows, gardens and small landscaped parks
 // built with the tile's instanced primitives. Keep the actual rail/road
 // clearance and every station's walkable approaches unobstructed.
 for(let d=Math.ceil((a+36)/72)*72;d+28<b;d+=72){
  if(stations.some(st=>Math.abs(st.distance-d)<220)||bridgeAt(d-30)||bridgeAt(d)||bridgeAt(d+30))continue
  const yaw=pose(d,1).heading,q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw)
  for(const side of [-1,1]){
   const off=side*78,p=point(d,1,off,-.105,origin)
   if(nearestHighway(p.x+origin.x,p.z+origin.z).error<38)continue
   const park=seed(Math.round(d)*19+side)<.16
   append(park?'parkLawn':'cropSoil',box,p,new THREE.Vector3(39,.075,56),q)
   if(park){
    append('parkPath',box,point(d,1,off,-.052,origin),new THREE.Vector3(2.4,.045,52),q)
    append('parkPath',box,point(d,1,off,-.025,origin),new THREE.Vector3(35,.045,2.4),q)
    for(const edge of [-1,1])for(const along of [-19,-9,9,19]){
     const v=point(d+along,1,off+edge*13,.6,origin);append('leaf',leaf,v,new THREE.Vector3(1.15,.95,1.15));append('flowering',leaf,v.clone().add(new THREE.Vector3(0,.65,0)),new THREE.Vector3(.52,.38,.52))
    }
   }else{
    const crop=seed(Math.round(d)*13+side)>.44?'cropGreen':'cropGold'
    for(let row=-16;row<=16;row+=4)append(crop,box,point(d,1,off+row,.025,origin),new THREE.Vector3(2.2,.23,48),q)
   }
  }
 }
 // Small real-named intermediate station platforms recognizable from the
 // running train; terminal architecture is handled separately.
 const civicPlaces=[]
 for(const station of stations.filter(s=>s.passenger&&s.code!=='PURI'&&s.code!=='BBS'&&(!profile.authoredSakhi||s.code!=='SIL')&&s.distance>=start&&s.distance<end)){
  for(const tr of [0,2]){
   const d=station.distance,p=pose(d,tr),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.heading),side=tr===0?1:-1
   append('tie',box,point(d,tr,side*3.05,.46,origin),new THREE.Vector3(2.2,.92,108),q)
   if(typeof document!=='undefined'){const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#174b39';c.fillRect(0,0,1024,256);c.textAlign='center';c.fillStyle='#fff';c.font='bold 68px sans-serif';c.fillText(station.name.toUpperCase(),512,110,980);c.font='50px sans-serif';c.fillText('PLATFORM '+(tr===0?1:2),512,200);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});const board=new THREE.Mesh(new THREE.PlaneGeometry(5.4,1.35),mat);board.position.copy(point(d,tr,side*3.6,3.28,origin));board.rotation.y=p.heading+Math.PI/2;board.name=station.name+' platform '+(tr===0?1:2);board.userData.ownedMaterial=true;root.add(board)}
   append('rail',box,point(d,tr,side*3.15,4.1,origin),new THREE.Vector3(2.05,.13,50),q)
   for(let along=-20;along<=20;along+=10)append('rail',cyl,point(d+along,tr,side*3.7,2.5,origin),new THREE.Vector3(.12,3.1,.12))
  }
  // Pipili and Dhauli are scenery stops in this build, not pedestrian
  // destinations. Their flags stand beyond all rail clearances and scenery
  // tree strips, and stream out with the tile, just like the major stations.
  const p=point(station.distance,1,43,-.15,origin),civic=makeRailwayCivicLandmark({x:p.x,z:p.z,poleHeight:30})
  civic.root.position.y=p.y;civic.root.rotation.y=pose(station.distance,1).heading-Math.PI/2;civic.root.name=station.name+' railway national flag plaza';root.add(civic.root);civicPlaces.push(civic)
 }
 root.userData.civicPlaces=civicPlaces
 for(const {name,geo,list} of batches.values()){const m=new THREE.InstancedMesh(geo,materials[name],list.length);m.name=name;list.forEach((v,i)=>m.setMatrixAt(i,v));m.computeBoundingSphere();if(name==='fastener')m.userData.nearRailDetail=true;root.add(m)}
 const sil=stations.find(s=>s.code==='SIL')
 if(profile.authoredSakhi&&sil&&sil.distance>=start&&sil.distance<end){const site=makeSakhigopalVisitScene(root);site.setOrigin(origin);root.userData.sakhigopalSite=site}
 return root
}
export function createRegionalRailStreamer(scene,profile=DEFAULT_RAIL_GEOMETRY){
 const group=new THREE.Group();group.name='Regional Puri–Bhubaneswar three-track railway';scene.add(group)
 const mats=makeMaterials(),tiles=new Map();let origin={x:0,z:0}
 return {group,get origin(){return origin},get activeTiles(){return [...tiles.keys()]},update(distance,direction=1){
  origin=profile.origin(distance)
  const wanted=profile.desired(distance,{ahead:5,behind:2,direction})
  for(const [i,t] of tiles)if(!wanted.includes(i)){t.removeFromParent();t.userData.sakhigopalSite?.release();for(const civic of t.userData.civicPlaces??[])civic.release();t.traverse(o=>{o.geometry?.dispose();if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}});tiles.delete(i)}
  // Build the current and nearest tile first, then prefetch only one
  // additional tile per frame. This bounds main-thread geometry spikes
  // when the express crosses a 512m streaming boundary on mobile.
  const current=Math.min(profile.count-1,Math.floor(distance/512)),missing=wanted.filter(i=>!tiles.has(i)).sort((a,b)=>Math.abs(a-current)-Math.abs(b-current));const limit=tiles.size===0?Math.min(3,missing.length):1
  for(const i of missing.slice(0,limit)){const t=makeRailwayTile(i,mats,profile);group.add(t);tiles.set(i,t)}
  for(const t of tiles.values()){const p=t.userData.origin;t.position.set(p.x-origin.x,0,p.z-origin.z);for(const o of t.children)if(o.userData.nearRailDetail)o.visible=Math.abs(distance-(t.userData.index+.5)*512)<350}
  return origin
 },release(){group.removeFromParent();for(const t of tiles.values()){t.userData.sakhigopalSite?.release();for(const civic of t.userData.civicPlaces??[])civic.release();t.traverse(o=>{o.geometry?.dispose();if(o.userData.ownedMaterial){o.material.map?.dispose();o.material.dispose()}})};for(const m of Object.values(mats)){m.map?.dispose();m.dispose()};tiles.clear()}}
}
