import * as THREE from 'three'
import {createBbsStreetFrontage} from './bbsStreetFrontage.js'
import {BBS_CITY_ROAD_EDGES} from './bbsCityTransitLayout.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {nearestHighway} from './regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {bbsMappedRoadSegments,bbsJunctionFinishes,mappedRoadAt,mappedRoadClearance,mappedFootSurface,mappedSegmentRaised} from './bbsRoadCorridors.js'
import {bbsRoadJointFinishes,bbsRoadMarkingBounds,jointWedges,jointSurfaceY,ROAD_JOINT_TOP,PAVEMENT_JOINT_TOP,ROAD_JOINT_SHOULDER} from './bbsRoadFinishing.js'
import {bbsStationRoadContains,bbsForecourtContains,BBS_ACCESS_Y,bbsStationBarrierAt,bbsStationParkingSurface,bbsStationLandscapeSurface} from '../intercity/bbsStationRoad.js'

const TILE=384,tiles=new Map(),key=(x,z)=>x+':'+z
// The fallback road graph is used beyond the mapped-road footprint. Its
// geometry, walk collision and bus wheel heights must use the same values.
const FALLBACK_HALF=4.8,FALLBACK_SHOULDER=2.8,FALLBACK_RADIUS=FALLBACK_HALF+FALLBACK_SHOULDER
const FALLBACK_ASPHALT_TOP=.007,FALLBACK_PAVEMENT_TOP=-.0125
const FALLBACK_CELL=64,fallbackCells=new Map(),fallbackEnds=new Set()
function indexFallback(s){
 // A shared endpoint belongs to exactly one tile, so crossing a streaming
 // seam cannot stack two identical coplanar caps.
 for(const p of [s.a,s.b]){
  const k=key(p.x,p.z);if(!fallbackEnds.has(k)){
   fallbackEnds.add(k);cell(Math.floor(p.x/TILE),Math.floor(p.z/TILE)).joints.push(p)
  }
 }
 const r=FALLBACK_RADIUS
 for(let x=Math.floor((Math.min(s.a.x,s.b.x)-r)/FALLBACK_CELL);x<=Math.floor((Math.max(s.a.x,s.b.x)+r)/FALLBACK_CELL);x++)for(let z=Math.floor((Math.min(s.a.z,s.b.z)-r)/FALLBACK_CELL);z<=Math.floor((Math.max(s.a.z,s.b.z)+r)/FALLBACK_CELL);z++){
  const k=key(x,z);if(!fallbackCells.has(k))fallbackCells.set(k,[]);fallbackCells.get(k).push(s)
 }
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function cell(x,z){const k=key(x,z);if(!tiles.has(k))tiles.set(k,{edges:[],joints:[],finishJoints:[],crossings:[]});return tiles.get(k)}
let indexed=false
function indexTiles(){if(indexed)return;indexed=true;
 // Color potentially overlapping, same-height road strips into separate
 // millimetre levels. This avoids exact coplanar intersections even when
 // multiple OSM ways begin at the same node. Use a bounded spatial index.
 const occupied=new Map(),CELL=32
 function colored(s){
  const w=s.half+(s.fallback?2.8:1.65),bounds={x0:Math.min(s.a.x,s.b.x)-w,x1:Math.max(s.a.x,s.b.x)+w,z0:Math.min(s.a.z,s.b.z)-w,z1:Math.max(s.a.z,s.b.z)+w,y0:Math.min(s.a.y??0,s.b.y??0),y1:Math.max(s.a.y??0,s.b.y??0)},keys=[],used=new Set()
  for(let i=Math.floor(bounds.x0/CELL);i<=Math.floor(bounds.x1/CELL);i++)for(let j=Math.floor(bounds.z0/CELL);j<=Math.floor(bounds.z1/CELL);j++){
   const k=key(i,j);keys.push(k)
   for(const o of occupied.get(k)??[])if(o.fallback===!!s.fallback&&bounds.x0<=o.x1&&bounds.x1>=o.x0&&bounds.z0<=o.z1&&bounds.z1>=o.z0&&bounds.y0<=o.y1+.035&&bounds.y1>=o.y0-.035)used.add(o.slot)
  }
  let slot=0;while(used.has(slot))slot++
  const row={...bounds,slot,fallback:!!s.fallback};for(const k of keys){if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push(row)}
  return {...s,finishBias:slot*.0015}
 }

for(const {a,b} of BBS_CITY_ROAD_EDGES){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/18))
 for(let i=0;i<n;i++){
  const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},q={x:a.x+(b.x-a.x)*(i+1)/n,z:a.z+(b.z-a.z)*(i+1)/n},x=Math.floor((p.x+q.x)/2/TILE),z=Math.floor((p.z+q.z)/2/TILE)
  if(![p,{x:(p.x+q.x)/2,z:(p.z+q.z)/2},q].every(v=>mappedRoadAt(v.x,v.z,null,-1))) {const s=colored({a:p,b:q,half:FALLBACK_HALF,fallback:true});cell(x,z).edges.push(s);indexFallback(s)}
 }
}
for(const s of bbsMappedRoadSegments()){const i=Math.floor((s.a.x+s.b.x)/2/TILE),j=Math.floor((s.a.z+s.b.z)/2/TILE);cell(i,j).edges.push(colored(s))}
for(const j of bbsRoadJointFinishes())cell(Math.floor(j.p.x/TILE),Math.floor(j.p.z/TILE)).finishJoints.push(j)
for(const c of bbsJunctionFinishes())cell(Math.floor(c.p.x/TILE),Math.floor(c.p.z/TILE)).crossings.push(c)
}
const nearestSegment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
export function bbsCityRoadGround(x,z,r=.25,previousY=null,legacyStationRoad=true){
 if((previousY===null||previousY<.8)&&bbsStationBarrierAt(x,z,r))return null
 const parking=legacyStationRoad?(bbsStationParkingSurface(x,z,r)??bbsStationLandscapeSurface(x,z,r)):null;if(parking!==null&&(previousY===null||Math.abs(previousY-parking)<=.245))return parking
 indexTiles();if(legacyStationRoad&&(bbsForecourtContains(x,z,r)||bbsStationRoadContains(x,z,r))&&(previousY===null||Math.abs(previousY-BBS_ACCESS_Y)<=.245))return BBS_ACCESS_Y
 const mapped=mappedFootSurface(x,z,r,previousY);if(mapped)return mapped.y
 // Only nearby fallback segments: avoid repeatedly scanning all mapped
 // roads in nine entire 384m tiles during each character/camera probe.
 if(previousY!==null&&previousY>FALLBACK_ASPHALT_TOP+.245)return null
 let distance=Infinity
 for(const s of fallbackCells.get(key(Math.floor(x/FALLBACK_CELL),Math.floor(z/FALLBACK_CELL)))??[]){
  distance=Math.min(distance,nearestSegment(x,z,s.a,s.b))
 }
 if(distance>=FALLBACK_RADIUS-r)return null
 const y=distance<=FALLBACK_HALF?FALLBACK_ASPHALT_TOP:FALLBACK_PAVEMENT_TOP
 return previousY===null||Math.abs(previousY-y)<=.245?y:null
}
export function createBbsCityRoadScene(parent,{includeHighway=true,incremental=false}={}){
 indexTiles();const root=new THREE.Group();root.name='Streamed connected public city roads and terrain';parent.add(root)
 const frontage=createBbsStreetFrontage(root,{incremental})
 const highwayRoot=new THREE.Group();highwayRoot.name='Shared NH316 highway and grade-separated junctions';root.add(highwayRoot)
 const highway=includeHighway?createHighwayStreamer(highwayRoot,{behind:1,ahead:1,signs:REGIONAL_DESTINATIONS.filter(d=>!d.connectedOnly).map(d=>({id:d.id,name:d.name,exit:d.exit}))}):null
 const box=new THREE.BoxGeometry(),disk=new THREE.CylinderGeometry(1,1,1,16),plane=new THREE.PlaneGeometry(TILE,TILE)
 const mat=color=>new THREE.MeshStandardMaterial({color,roughness:1}),asphalt=mat(0x45494d),pavement=mat(0xc4bdad),line=mat(0xf2eed9),concrete=mat(0x919691),curb=mat(0x32383b),yellow=mat(0xe4b652),steel=mat(0x728080),lamp=new THREE.MeshBasicMaterial({color:0xf3e8c9}),grass=[mat(0x9ba87c),mat(0x9da983),mat(0x96a17b)],batches=new Map(),active=new Map()
 const tmp=new THREE.Object3D()
 function make(i,j){
  const group=new THREE.Group();group.name='City road tile '+key(i,j);group.userData={x:i*TILE,z:j*TILE};root.add(group)
  const ground=new THREE.Mesh(plane,grass[Math.abs(i*17+j*13)%grass.length]);ground.name='Continuous streamed city terrain';ground.rotation.x=-Math.PI/2;ground.position.set(TILE/2,-.14,TILE/2);group.add(ground)
  const data=tiles.get(key(i,j));if(!data)return group
  function add(geo,m,x,y,z,w,h,d,angle=0,pitch=0,detail=false){
   const k=geo.id+':'+m.id+':'+detail;let b=batches.get(k);if(!b)batches.set(k,b={geo,m,items:[],detail});tmp.position.set(x-i*TILE,y,z-j*TILE);tmp.rotation.set(-pitch,angle,0,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();b.items.push(tmp.matrix.clone())
  }
  const patches=new Map()
  function triangle(m,a,b,c){
   // Test after Float32 quantization too: tile-local boundary rays can
   // collapse to the same GPU vertex even when double coordinates differ.
   a=a.map(Math.fround);b=b.map(Math.fround);c=c.map(Math.fround)
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
   // A boundary ray can coincide with the outer radius. Do not emit
   // zero-area triangles or undefined normal vectors at those joins.
   if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-6)return
   let arr=patches.get(m);if(!arr)patches.set(m,arr=[]);arr.push(...a,...b,...c)
  }
  function subMillimeterKey(x,z,salt=0){let h=Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)^Math.imul(salt+1,83492791);h^=h>>>13;return (h>>>0)%251/250}

  for(const s of data.edges){
   const {a,b,half}=s,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.02)continue
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2,ang=Math.atan2(dx,dz),nx=dz/len,nz=-dx/len,y0=a.y??0,y1=b.y??0,y=(y0+y1)/2,pitch=Math.atan2(y1-y0,len),h=Math.hypot(len,y1-y0),main=s.kind==='trunk'||s.kind==='primary'||s.kind==='motorway',raised=mappedSegmentRaised(s)
   const base=s.fallback?0:.072
   const span=(m,off,dy,w,thick)=>add(box,m,x+nx*off,y+base+dy,z+nz*off,w,thick,h+.18,ang,pitch)
   const range=(m,off,dy,w,thick,start,end,pad=.04)=>{
    if(end-start<.025)return
    const t=(start+end)/(2*len)
    add(box,m,a.x+dx*t+nx*off,y0+(y1-y0)*t+base+dy,a.z+dz*t+nz*off,w,thick,(end-start)*h/len+pad,ang,pitch)
   }
   const trim=bbsRoadMarkingBounds(s)
   const marked=(m,off,dy,w,thick)=>range(m,off,dy,w,thick,trim.start,trim.end)
   // Merge top and exposed outer faces of the road and pavement with corner
   // patches. This removes six hidden box faces per strip and avoids a new
   // draw batch for the seam geometry.
   function groundStrip(m,width,top,thickness){
    // Connected strips can overlap at a shared node or intersection.
    // Offset each entire layer by a stable 0–4mm to avoid coplanar
    // ray/shadow/depth fighting, still below the walking tolerance.
    const bias=s.finishBias??0
    const p=(d,side,down=0)=>[a.x+dx*d/len+nx*side*width-i*TILE,y0+(y1-y0)*d/len+base+top+bias-down,a.z+dz*d/len+nz*side*width-j*TILE]
    const A=p(-.045,-1),B=p(-.045,1),C=p(len+.045,1),D=p(len+.045,-1),a0=p(-.045,-1,thickness),b0=p(-.045,1,thickness),c0=p(len+.045,1,thickness),d0=p(len+.045,-1,thickness)
    // With the road's right-hand normal, this winding points upward.
    triangle(m,A,C,B);triangle(m,A,D,C)
    triangle(m,A,d0,D);triangle(m,A,a0,d0);triangle(m,B,C,c0);triangle(m,B,c0,b0)
   }


   if(raised){span(concrete,0,-.36,half*2+.45,.68);for(const side of [-1,1]){
     // A merge/inside corner may put the old straight parapet across a
     // connected lane. Retain only outside pieces and close outer corner
     // gaps with the grade-aware joint arcs below.
     const off=side*(half+.18),n=Math.max(1,Math.ceil(len/2)),safe=t=>mappedRoadClearance(a.x+dx*t+nx*off,a.z+dz*t+nz*off,y0+(y1-y0)*t)<.035
     if(safe(.04)&&safe(.5)&&safe(.96)){span(concrete,off,.36,.23,.76);span(steel,side*(half+.19),.81,.11,.08)}
     else for(let k=0;k<n;k++){
      const a0=k*len/n,b0=(k+1)*len/n,t=(a0+b0)/(2*len),px=a.x+dx*t+nx*off,pz=a.z+dz*t+nz*off,py=y0+(y1-y0)*t
      if(mappedRoadClearance(px,pz,py)<.035){range(concrete,off,.36,.23,.76,a0,b0,.08);range(steel,side*(half+.19),.81,.11,.08,a0,b0,.08)}
     }
     // Short steel splice plates and optical reflectors on existing parapet;
     // do not add a new obstacle or narrow the roadway.
     if(Math.floor(s.along/12)!==Math.floor((s.along+len)/12)&&mappedRoadClearance(x+nx*side*(half+.18),z+nz*side*(half+.18),y)<.035){
      add(box,steel,x+nx*side*(half+.18),y+base+.72,z+nz*side*(half+.18),.27,.18,.13,ang,pitch,true)
      add(box,side===1?yellow:line,x+nx*side*(half+.045),y+base+.56,z+nz*side*(half+.045),.025,.11,.28,ang,pitch,true)
     }
    }
    // Avoid pillars in the lower carriageway; support at bounded intervals.
    if(y>1.4&&Math.floor(s.along/30)!==Math.floor((s.along+len)/30)&&mappedRoadClearance(x,z,0)<-.5){add(box,concrete,x,y/2-.18,z,1.7,y-.36,1.8,ang);add(box,concrete,x,y-.62,z,half*1.45,.38,1.3,ang)}
   }else{
    groundStrip(pavement,half+(s.fallback?FALLBACK_SHOULDER:1.65),FALLBACK_PAVEMENT_TOP,.045)
    if(!s.fallback&&main)for(const side of [-1,1]){
     marked(curb,side*(half+1.5),.003,.13,.09)
     const k=s.along??0
     for(let q=(8-k%8)%8;q<len;q+=8){
      const t=q/len,px=a.x+dx*t+nx*side*(half+.82),pz=a.z+dz*t+nz*side*(half+.82)
      add(box,concrete,px,y0+(y1-y0)*t+base-.010,pz,1.48,.004,.025,ang,pitch,true)
     }
    }
   }
   groundStrip(asphalt,half,FALLBACK_ASPHALT_TOP,.046)
   for(const side of [-1,1])marked(line,side*(half-.29),.018,.075,.012)
   if(!s.oneway&&half>=3.4||s.oneway&&half>=4.2){
    const k=s.along??0
    for(let d=(12-k%12)%12;d<len;d+=12){
     const from=Math.max(d,trim.start),to=Math.min(d+3.5,len,trim.end);if(to-from<.35)continue
     range(s.oneway?line:yellow,0,.019,.10,.012,from,to,0)
    }
   }
   if(main&&!raised&&!s.fallback&&Math.floor(s.along/42)!==Math.floor((s.along+len)/42)){
    const off=half+1.7,px=x+nx*off,pz=z+nz*off
    if(mappedRoadClearance(px,pz,0)<-.1){add(box,steel,px,3.35,pz,.105,6.7,.105);add(box,steel,px-nx*.65,6.65,pz-nz*.65,1.3,.10,.11,ang+Math.PI/2);add(box,lamp,px-nx*1.23,6.57,pz-nz*1.23,.49,.12,.21,ang+Math.PI/2)}
   }
  }
  // True round caps only fill wedges left between connected segment strips.
  // Grade-aware vertex heights prevent horizontal disks clipping a ramp.
  for(const join of data.finishJoints){
   const bias=-.002*subMillimeterKey(join.p.x,join.p.z,91),point=(v,h)=>[join.p.x+v.x-i*TILE,jointSurfaceY(join,v.x,v.z,h+bias),join.p.z+v.z-j*TILE]
   function fill(w,m,h,slab=false){
    const a=point(w.innerA,h),b=point(w.outerA,h),c=point(w.outerB,h),d=point(w.innerB,h)
    triangle(m,a,c,b);triangle(m,a,d,c)
    if(slab){const lo=-.63,A=point(w.innerA,lo),B=point(w.outerA,lo),C=point(w.outerB,lo),D=point(w.innerB,lo);triangle(m,A,C,B);triangle(m,A,D,C);triangle(m,b,c,C);triangle(m,b,C,B)}
   }
   for(const w of jointWedges(join)){
    fill(w,asphalt,ROAD_JOINT_TOP)
    if(join.raised){fill(w,concrete,ROAD_JOINT_TOP-.12,true)
     // Add only an outward round closure, never a transverse rail across
     // a same-layer merging carriageway.
     const r=join.half+.18,a={x:Math.cos(w.angleA)*r,z:Math.sin(w.angleA)*r},b={x:Math.cos(w.angleB)*r,z:Math.sin(w.angleB)*r},dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),x=join.p.x+(a.x+b.x)/2,z=join.p.z+(a.z+b.z)/2,y0=jointSurfaceY(join,a.x,a.z),y1=jointSurfaceY(join,b.x,b.z),y=(y0+y1)/2
     if(len>.04&&mappedRoadClearance(x,z,y)<.035){const angle=Math.atan2(dx,dz),pitch=Math.atan2(y1-y0,len);add(box,concrete,x,y+.432,z,.23,.76,Math.hypot(len,y1-y0)+.05,angle,pitch);add(box,steel,x,y+.882,z,.11,.08,Math.hypot(len,y1-y0)+.05,angle,pitch)}
    }
   }
   if(!join.raised)for(const w of jointWedges(join,ROAD_JOINT_SHOULDER))fill(w,pavement,PAVEMENT_JOINT_TOP)
  }
  for(const [mat,positions] of patches){
   if(!positions.length)continue
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();g.computeBoundingSphere()
   const o=new THREE.Mesh(g,mat);o.name=mat===asphalt?'Connected mapped transit carriageway':mat===pavement?'Walkable transit pavement':'Mapped flyover deck supports and parapets';o.userData.roadJointFinish=true;group.add(o)
  }
  // Ground-level junction paint is rendered separately from ramps, not
  // across the flyover. All stripes share the instanced markings material.
  for(const c of data.crossings){const x=c.p.x,z=c.p.z,ang=c.heading,nx=Math.cos(ang),nz=-Math.sin(ang)
   for(let off=-c.half+.38;off<c.half-.3;off+=.72)add(box,line,x+nx*off,.102,z+nz*off,.36,.012,2.65,ang)
   // Tactile pads are flush shoulder details, never a bollard or barrier
   // across an existing crossing. Only paint where a true shoulder exists.
   for(const side of [-1,1]){
    const q={x:x+nx*side*(c.half+.75),z:z+nz*side*(c.half+.75)}
    if(mappedRoadClearance(q.x,q.z,0)<-.15)add(box,yellow,q.x,.062,q.z,.88,.009,2.45,ang,0,true)
   }
  }
  // Fill the complete fallback support capsule at a bend/end. A sixteen-
  // sided disk is inflated only enough for its *inscribed* radius to match
  // the collision width; the top sits 1mm below the strip to avoid z-fight.
  const seen=new Set(),diskScale=1/Math.cos(Math.PI/16)
  for(const p of data.joints){
   const k=p.x+':'+p.z;if(seen.has(k))continue;seen.add(k)
   const edge=FALLBACK_RADIUS*diskScale,lane=FALLBACK_HALF*diskScale
   add(disk,pavement,p.x,FALLBACK_PAVEMENT_TOP-.001-.017,p.z,edge,.034,edge)
   add(disk,asphalt,p.x,FALLBACK_ASPHALT_TOP-.001-.0205,p.z,lane,.041,lane)
  }
  for(const {geo,m,items,detail} of batches.values()){
   const mesh=new THREE.InstancedMesh(geo,m,items.length);mesh.name=m===asphalt?'Connected mapped transit carriageway':m===pavement?'Walkable transit pavement':m===concrete?'Mapped flyover deck supports and parapets':m===steel||m===lamp?'Street lighting and parapet trim':'Road lane markings';items.forEach((a,k)=>mesh.setMatrixAt(k,a));mesh.computeBoundingSphere();mesh.userData.nearDetail=detail;group.add(mesh)
  }
  batches.clear();return group
 }
 let lastHighway=null,lastObserver=null,lastNear=null,lastTile=null,lastOrigin=null,lastDetailCell=null,center=null,wanted=new Set(),pending=[]
 function update(origin,observer,prime=false){
  if(!observer)return
  frontage.update(origin,observer,prime)
  const rawX=Math.floor(observer.x/TILE),rawZ=Math.floor(observer.z/TILE),margin=incremental?48:0
  if(!center||observer.x<center.x*TILE-margin||observer.x>=(center.x+1)*TILE+margin||observer.z<center.z*TILE-margin||observer.z>=(center.z+1)*TILE+margin)center={x:rawX,z:rawZ}
  const {x,z}=center,tile=key(x,z),changed=lastTile!==tile
  if(changed){wanted=new Set();pending=[]
   for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++){const k=key(i,j);wanted.add(k);if(!active.has(k))pending.push({i,j,k})}
   pending.sort((a,b)=>Math.hypot((a.i+.5)*TILE-observer.x,(a.j+.5)*TILE-observer.z)-Math.hypot((b.i+.5)*TILE-observer.x,(b.j+.5)*TILE-observer.z));lastTile=tile
  }
  // Nearby walking terrain remains covered by the prewarmed 5×5 ring.
  // On a new cell, fill only one missing outer tile per simulation update.
  // Keep the old ring until the replacement is complete.
  const count=incremental&&!prime?Math.min(1,pending.length):pending.length
  for(let n=0;n<count;n++){const q=pending.shift(),m=make(q.i,q.j);active.set(q.k,m);m.position.set(m.userData.x-origin.x,0,m.userData.z-origin.z)}
  if(!pending.length)for(const [k,m] of active)if(!wanted.has(k)){m.removeFromParent();m.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.roadJointFinish)o.geometry.dispose()});active.delete(k)}
  const detailCell=key(Math.floor(observer.x/48),Math.floor(observer.z/48));if(changed||count||detailCell!==lastDetailCell){lastDetailCell=detailCell;for(const m of active.values()){const dx=Math.max(m.userData.x-observer.x,0,observer.x-(m.userData.x+TILE)),dz=Math.max(m.userData.z-observer.z,0,observer.z-(m.userData.z+TILE)),near=Math.hypot(dx,dz)<105;for(const o of m.children)if(o.userData.nearDetail)o.visible=near}}
  if(changed||!lastOrigin||lastOrigin.x!==origin.x||lastOrigin.z!==origin.z){for(const m of active.values())m.position.set(m.userData.x-origin.x,0,m.userData.z-origin.z);lastOrigin={x:origin.x,z:origin.z}}
  if(!lastObserver||Math.hypot(observer.x-lastObserver.x,observer.z-lastObserver.z)>32){lastNear=nearestHighway(observer.x,observer.z);lastObserver={x:observer.x,z:observer.z}}
  const near=lastNear;highwayRoot.visible=!!highway&&near.error<1250
  if(highwayRoot.visible){
   if(!lastHighway||Math.abs(near.distance-lastHighway.distance)>150){const result=highway.update(near.distance,1,observer);lastHighway={distance:near.distance,origin:result.origin}}
   highwayRoot.position.set(lastHighway.origin.x-origin.x,0,lastHighway.origin.z-origin.z)
  }
 }
 return {root,update,get activeTiles(){return active.size},get pendingTiles(){return pending.length},get frontageStats(){return frontage.stats},release(){frontage.release();highway?.release();for(const m of active.values())m.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.roadJointFinish)o.geometry.dispose()});root.removeFromParent();[box,disk,plane].forEach(g=>g.dispose());[asphalt,pavement,line,concrete,curb,yellow,steel,lamp,...grass].forEach(m=>m.dispose());active.clear()}}
}
