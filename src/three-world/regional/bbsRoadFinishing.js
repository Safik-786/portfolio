// Geometry finishing derived from the same mapped segments used by the
// collision solver. No invented intersection topology or road alignments.
import {bbsMappedRoadSegments,mappedSegmentRaised,BBS_ROAD_SURFACE_TOP,BBS_PAVEMENT_TOP,BBS_PAVEMENT_HALF} from './bbsRoadCorridors.js'
const dot=(a,b)=>a.x*b.x+a.z*b.z
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const roadEndKey=p=>Math.round(p.x*100)+':'+Math.round(p.z*100)+':'+Math.round((p.y??0)*50)
let cache
function build(){
 if(cache)return cache
 const rows=new Map()
 for(const s of bbsMappedRoadSegments())for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){
  const len=Math.hypot(q.x-p.x,q.z-p.z);if(len<.025)continue
  const k=roadEndKey(p);if(!rows.has(k))rows.set(k,{p,arms:[]})
  const arm={x:(q.x-p.x)/len,z:(q.z-p.z)/len,len,half:s.half,grade:((q.y??0)-(p.y??0))/len,raised:mappedSegmentRaised(s),id:s.id}
  const r=rows.get(k),same=r.arms.find(a=>dot(a,arm)>.999)
  if(!same)r.arms.push(arm);else if(arm.half>same.half||arm.len>same.len&&Math.abs(arm.half-same.half)<.01)Object.assign(same,arm)
 }
 const joints=[],masks=new Map()
 for(const [k,r] of rows){
  const arms=r.arms,half=Math.max(...arms.map(a=>a.half)),raised=arms.every(a=>a.raised),straight=arms.length===2&&dot(arms[0],arms[1])<-.998&&Math.abs(arms[0].half-arms[1].half)<.05&&arms[0].raised===arms[1].raised
  if(straight)continue
  const joint={...r,half,raised,junction:arms.length>=3}
  joints.push(joint)
  // Clear painted edge lines, curbs and centre dashes in the actual same-layer
  // junction mouth; grade-separated crossings do not share the endpoint key.
  if(joint.junction)masks.set(k,Math.min(12,half+2.0))
 }
 return cache={joints,masks}
}
export const bbsRoadJointFinishes=()=>build().joints
export function bbsRoadMarkingBounds(s){
 const len=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z),m=build().masks
 return {start:Math.min(len,m.get(roadEndKey(s.a))??0),end:Math.max(0,len-(m.get(roadEndKey(s.b))??0))}
}
// Maximum ray distance already covered by incident rectangular strips. The
// uncovered radial wedges correspond to the collision capsules at a bend.
export function jointCoveredRadius(joint,angle,outer=0){
 const v={x:Math.cos(angle),z:Math.sin(angle)},radius=joint.half+outer
 let covered=0
 for(const a of joint.arms){
  const along=dot(v,a),cross=Math.abs(v.x*a.z-v.z*a.x)
  if(along<=1e-6)continue
  if(outer>0&&a.raised)continue
  covered=Math.max(covered,Math.min(radius,cross>1e-6?(a.half+outer)/cross:radius,(a.len+.09)/along))
 }
 return clamp(covered,0,radius)
}
// Pick the physical nearest strip grade for each patch vertex. Thus a patch
// cannot introduce a flat lump on a bridge ramp.
export function jointSurfaceY(joint,x,z,offset=0){
 let best=Infinity,y=joint.p.y??0
 for(const a of joint.arms){
  const t=clamp(x*a.x+z*a.z,0,a.len),d=Math.hypot(x-a.x*t,z-a.z*t)
  if(d<best){best=d;y=(joint.p.y??0)+a.grade*t}
 }
 return y+offset
}
export function jointWedges(joint,outer=0,steps=24){
 const radius=joint.half+outer,result=[],tau=Math.PI*2,angles=new Set(Array.from({length:steps},(_,i)=>i*tau/steps))
 const record=a=>{a=((a%tau)+tau)%tau;angles.add(a)}
 // Exact strip boundary rays supplement the uniform tessellation.
 // Otherwise a 3–5° bend can hide its tiny wedge entirely between samples.
 for(const arm of joint.arms){
  if(outer>0&&arm.raised)continue
  const theta=Math.atan2(arm.z,arm.x),w=arm.half+outer
  for(const side of [-1,1]){
   const perpendicular=theta+side*Math.PI/2
   for(const delta of [-.0001,0,.0001])record(perpendicular+delta)
   if(w<radius){const a=theta+side*Math.asin(w/radius);record(a)}
   if(arm.len+.09<radius)record(theta+side*Math.acos((arm.len+.09)/radius))
  }
 }
 const sorted=[...angles].sort((a,b)=>a-b)
 for(let i=0;i<sorted.length;i++){
  const a=sorted[i],b=i+1===sorted.length?sorted[0]+tau:sorted[i+1],c=(a+b)/2
  if(b-a<1e-7)continue
  const u=jointCoveredRadius(joint,a,outer),v=jointCoveredRadius(joint,b,outer),w=jointCoveredRadius(joint,c,outer)
  if(Math.min(u,v,w)>=radius-.035)continue
  // Include the middle ray to resolve an angular change in strip coverage.
  for(const [h,k,r,s] of [[a,c,u,w],[c,b,w,v]])if(Math.min(r,s)<radius-.035){
   const ri=Math.max(0,r-.13),si=Math.max(0,s-.13)
   result.push({innerA:{x:Math.cos(h)*ri,z:Math.sin(h)*ri},outerA:{x:Math.cos(h)*radius,z:Math.sin(h)*radius},outerB:{x:Math.cos(k)*radius,z:Math.sin(k)*radius},innerB:{x:Math.cos(k)*si,z:Math.sin(k)*si},angleA:h,angleB:k})
  }
 }
 return result
}
export const ROAD_JOINT_TOP=BBS_ROAD_SURFACE_TOP-.003
export const PAVEMENT_JOINT_TOP=BBS_PAVEMENT_TOP-.003
export const ROAD_JOINT_SHOULDER=BBS_PAVEMENT_HALF
