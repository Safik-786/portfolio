import * as THREE from 'three'
import {BBS_CITY_ROAD_EDGES} from './bbsCityTransitLayout.js'
import {createHighwayStreamer} from './regionalHighwayGeometry.js'
import {nearestHighway} from './regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {bbsMappedRoadSegments,bbsJunctionFinishes,mappedRoadAt,mappedRoadClearance,mappedFootSurface,mappedSegmentRaised} from './bbsRoadCorridors.js'
import {bbsStationRoadContains,BBS_ACCESS_Y} from '../intercity/bbsStationRoad.js'

const TILE=384,tiles=new Map(),radius=7.6,key=(x,z)=>x+':'+z
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function cell(x,z){const k=key(x,z);if(!tiles.has(k))tiles.set(k,{edges:[],joints:[],crossings:[]});return tiles.get(k)}
let indexed=false
function indexTiles(){if(indexed)return;indexed=true;
for(const {a,b} of BBS_CITY_ROAD_EDGES){
 const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/18))
 for(let i=0;i<n;i++){
  const p={x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n},q={x:a.x+(b.x-a.x)*(i+1)/n,z:a.z+(b.z-a.z)*(i+1)/n},x=Math.floor((p.x+q.x)/2/TILE),z=Math.floor((p.z+q.z)/2/TILE)
  if(![p,{x:(p.x+q.x)/2,z:(p.z+q.z)/2},q].every(v=>mappedRoadAt(v.x,v.z,null,-1))) {cell(x,z).edges.push({a:p,b:q,half:4.8,fallback:true});cell(x,z).joints.push(p,q)}
 }
}
for(const s of bbsMappedRoadSegments()){const i=Math.floor((s.a.x+s.b.x)/2/TILE),j=Math.floor((s.a.z+s.b.z)/2/TILE);cell(i,j).edges.push(s);if(!s.bridge&&s.along===0)cell(i,j).joints.push({...s.a,half:s.half,mapped:true})}
for(const c of bbsJunctionFinishes())cell(Math.floor(c.p.x/TILE),Math.floor(c.p.z/TILE)).crossings.push(c)
}
const nearestSegment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
export function bbsCityRoadGround(x,z,r=.25,previousY=null){
 indexTiles();if(bbsStationRoadContains(x,z,r)&&(previousY===null||Math.abs(previousY-BBS_ACCESS_Y)<=.245))return BBS_ACCESS_Y
 const mapped=mappedFootSurface(x,z,r,previousY);if(mapped)return mapped.y
 if(previousY!==null&&previousY>.325)return null
 const a=Math.floor(x/TILE),b=Math.floor(z/TILE)
 for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
  for(const s of tiles.get(key(i,j))?.edges??[])if(s.fallback&&nearestSegment(x,z,s.a,s.b)<radius-r)return .08
 }
 return null
}
export function createBbsCityRoadScene(parent,{includeHighway=true}={}){
 indexTiles();const root=new THREE.Group();root.name='Streamed connected public city roads and terrain';parent.add(root)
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
  for(const s of data.edges){
   const {a,b,half}=s,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.02)continue
   const x=(a.x+b.x)/2,z=(a.z+b.z)/2,ang=Math.atan2(dx,dz),nx=dz/len,nz=-dx/len,y0=a.y??0,y1=b.y??0,y=(y0+y1)/2,pitch=Math.atan2(y1-y0,len),h=Math.hypot(len,y1-y0),main=s.kind==='trunk'||s.kind==='primary'||s.kind==='motorway',raised=mappedSegmentRaised(s)
   const base=s.fallback?0:.072
   const span=(m,off,dy,w,thick)=>add(box,m,x+nx*off,y+base+dy,z+nz*off,w,thick,h+.18,ang,pitch)
   if(raised){span(concrete,0,-.36,half*2+.45,.68);for(const side of [-1,1]){span(concrete,side*(half+.18),.36,.23,.76);span(steel,side*(half+.19),.81,.11,.08)
     // Short steel splice plates and optical reflectors on existing parapet;
     // do not add a new obstacle or narrow the roadway.
     if(Math.floor(s.along/12)!==Math.floor((s.along+len)/12)){
      add(box,steel,x+nx*side*(half+.18),y+base+.72,z+nz*side*(half+.18),.27,.18,.13,ang,pitch,true)
      add(box,side===1?yellow:line,x+nx*side*(half+.045),y+base+.56,z+nz*side*(half+.045),.025,.11,.28,ang,pitch,true)
     }
    }
    // Avoid pillars in the lower carriageway; support at bounded intervals.
    if(y>1.4&&Math.floor(s.along/30)!==Math.floor((s.along+len)/30)&&mappedRoadClearance(x,z,0)<-.5){add(box,concrete,x,y/2-.18,z,1.7,y-.36,1.8,ang);add(box,concrete,x,y-.62,z,half*1.45,.38,1.3,ang)}
   }else{
    span(pavement,0,-.035,half*2+(s.fallback?5.6:3.3),.045)
    if(!s.fallback&&main)for(const side of [-1,1]){
     span(curb,side*(half+1.5),.003,.13,.09)
     const k=s.along??0
     for(let q=(8-k%8)%8;q<len;q+=8){
      const t=q/len,px=a.x+dx*t+nx*side*(half+.82),pz=a.z+dz*t+nz*side*(half+.82)
      add(box,concrete,px,y0+(y1-y0)*t+base-.010,pz,1.48,.004,.025,ang,pitch,true)
     }
    }
   }
   span(asphalt,0,-.016,half*2,.046)
   for(const side of [-1,1])span(line,side*(half-.29),.018,.075,.012)
   if(!s.oneway&&half>=3.4||s.oneway&&half>=4.2){
    const k=s.along??0
    for(let d=(12-k%12)%12;d<len;d+=12){
     const dashLen=Math.min(3.5,len-d);if(dashLen<.35)continue
     const t=(d+dashLen/2)/len
     add(box,s.oneway?line:yellow,a.x+dx*t,y0+(y1-y0)*t+base+.019,a.z+dz*t,.10,.012,dashLen,ang,pitch)
    }
   }
   if(main&&!raised&&!s.fallback&&Math.floor(s.along/42)!==Math.floor((s.along+len)/42)){
    const off=half+1.7,px=x+nx*off,pz=z+nz*off
    if(mappedRoadClearance(px,pz,0)<-.1){add(box,steel,px,3.35,pz,.105,6.7,.105);add(box,steel,px-nx*.65,6.65,pz-nz*.65,1.3,.10,.11,ang+Math.PI/2);add(box,lamp,px-nx*1.23,6.57,pz-nz*1.23,.49,.12,.21,ang+Math.PI/2)}
   }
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
  const seen=new Set();for(const p of data.joints){const k=p.x+':'+p.z;if(seen.has(k))continue;seen.add(k);const h=p.half??4.8,base=p.mapped ? .072 : 0;add(disk,pavement,p.x,base-.032,p.z,h+1.6,.034,h+1.6);add(disk,asphalt,p.x,base-.0145,p.z,h,.041,h)}
  for(const {geo,m,items,detail} of batches.values()){
   const mesh=new THREE.InstancedMesh(geo,m,items.length);mesh.name=m===asphalt?'Connected mapped transit carriageway':m===pavement?'Walkable transit pavement':m===concrete?'Mapped flyover deck supports and parapets':m===steel||m===lamp?'Street lighting and parapet trim':'Road lane markings';items.forEach((a,k)=>mesh.setMatrixAt(k,a));mesh.computeBoundingSphere();mesh.userData.nearDetail=detail;group.add(mesh)
  }
  batches.clear();return group
 }
 let lastHighway=null,lastObserver=null,lastNear=null,lastTile=null,lastOrigin=null,lastDetailCell=null
 function update(origin,observer){
  if(!observer)return
  const x=Math.floor(observer.x/TILE),z=Math.floor(observer.z/TILE),tile=key(x,z),changed=lastTile!==tile
  if(changed){const wanted=new Set()
   for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++){const k=key(i,j);wanted.add(k);if(!active.has(k))active.set(k,make(i,j))}
   for(const [k,m] of active)if(!wanted.has(k)){m.removeFromParent();m.traverse(o=>{if(o.isInstancedMesh)o.dispose()});active.delete(k)}
   lastTile=tile
  }
  const detailCell=key(Math.floor(observer.x/48),Math.floor(observer.z/48));if(changed||detailCell!==lastDetailCell){lastDetailCell=detailCell;for(const m of active.values()){const dx=Math.max(m.userData.x-observer.x,0,observer.x-(m.userData.x+TILE)),dz=Math.max(m.userData.z-observer.z,0,observer.z-(m.userData.z+TILE)),near=Math.hypot(dx,dz)<105;for(const o of m.children)if(o.userData.nearDetail)o.visible=near}}
  if(changed||!lastOrigin||lastOrigin.x!==origin.x||lastOrigin.z!==origin.z){for(const m of active.values())m.position.set(m.userData.x-origin.x,0,m.userData.z-origin.z);lastOrigin={x:origin.x,z:origin.z}}
  if(!lastObserver||Math.hypot(observer.x-lastObserver.x,observer.z-lastObserver.z)>32){lastNear=nearestHighway(observer.x,observer.z);lastObserver={x:observer.x,z:observer.z}}
  const near=lastNear;highwayRoot.visible=!!highway&&near.error<1250
  if(highwayRoot.visible){
   if(!lastHighway||Math.abs(near.distance-lastHighway.distance)>150){const result=highway.update(near.distance,1,observer);lastHighway={distance:near.distance,origin:result.origin}}
   highwayRoot.position.set(lastHighway.origin.x-origin.x,0,lastHighway.origin.z-origin.z)
  }
 }
 return {root,update,get activeTiles(){return active.size},release(){highway?.release();for(const m of active.values())m.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent();[box,disk,plane].forEach(g=>g.dispose());[asphalt,pavement,line,concrete,curb,yellow,steel,lamp,...grass].forEach(m=>m.dispose());active.clear()}}
}
