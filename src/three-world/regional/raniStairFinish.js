import * as THREE from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const treadDepth=.32,contact=.04,railHeight=1.02
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function raniTreadTop(L,z) {
 const S=L.stair,run=L.steps*treadDepth,i=Math.floor(clamp((S.maxZ-z)/treadDepth,0,L.steps)+1e-7)
 return contact+Math.min(L.steps,i)*(L.upperDeck-L.lowerDeck)/L.steps
}
export function raniRailY(L,z) {
 const S=L.stair,run=L.steps*treadDepth
 return contact+railHeight+clamp((S.maxZ-z)/run,0,1)*(L.upperDeck-L.lowerDeck)
}
export function raniRailPosts(L) {
 const S=L.stair,z=[]
 for(let i=0;i<L.steps;i+=4)z.push(S.maxZ-(i+.5)*treadDepth)
 z.push(S.minZ-.18,S.minZ-1.90)
 return [-1,1].flatMap(side=>z.map(z=>({x:side<0?S.minX+.045:S.maxX-.045,z,base:raniTreadTop(L,z),top:raniRailY(L,z)})))
}
// One closed stepped profile, seated slightly into the existing courtyard.
// First tread is the existing flush courtyard deck; don't overlay its top.
export function buildRaniStairGeometry(L) {
 const S=L.stair,rise=(L.upperDeck-L.lowerDeck)/L.steps,profile=new THREE.Shape(),first=S.maxZ-treadDepth,back=S.minZ-2
 profile.moveTo(-first,contact-.012);profile.lineTo(-back,contact-.012)
 profile.lineTo(-back,contact+L.steps*rise);profile.lineTo(-S.minZ,contact+L.steps*rise)
 for(let i=L.steps-1;i>=1;i--){
  profile.lineTo(-(S.maxZ-(i+1)*treadDepth),contact+i*rise)
  profile.lineTo(-(S.maxZ-i*treadDepth),contact+i*rise)
 }
 profile.closePath()
 const raw=new THREE.ExtrudeGeometry(profile,{depth:S.maxX-S.minX,steps:1,bevelEnabled:false,curveSegments:1})
 raw.rotateY(Math.PI/2);raw.translate(S.minX,0,0)
 const final=mergeVertices(raw);raw.dispose();return final
}

// Existing steel material batch; rounded, closed joints on the stair slope
// and the landing, posts seated into each tread, rear landing barrier only.
export function buildRaniStairRailGeometry(L) {
 const S=L.stair,parts=[],cylinder=new THREE.CylinderGeometry(1,1,1,8),sphere=new THREE.SphereGeometry(1,8,4),Y=new THREE.Vector3(0,1,0)
 const vec=(x,y,z)=>new THREE.Vector3(x,y,z)
 function bar(a,b,r){
  const dir=b.clone().sub(a),length=dir.length();if(length<1e-6)return
  const q=new THREE.Quaternion().setFromUnitVectors(Y,dir.normalize()),m=new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,new THREE.Vector3(r,length,r))
  parts.push(cylinder.clone().applyMatrix4(m))
 }
 function joint(p,r){const g=sphere.clone();g.scale(r,r,r);g.translate(p.x,p.y,p.z);parts.push(g)}
 const posts=raniRailPosts(L)
 for(const p of posts){
  bar(vec(p.x,p.base-.004,p.z),vec(p.x,p.top,p.z),.042)
  bar(vec(p.x,p.base-.006,p.z),vec(p.x,p.base+.026,p.z),.087)
 }
 const first=S.maxZ-.16,turn=S.minZ,last=S.minZ-1.90
 for(const offset of [0,-.49]){
  const r=offset===0?.042:.032
  const points=x=>[first,turn,last].map(z=>vec(x,raniRailY(L,z)+offset,z))
  const left=points(S.minX+.045),right=points(S.maxX-.045)
  for(const row of [left,right]){bar(row[0],row[1],r);bar(row[1],row[2],r);joint(row[1],r*1.05);joint(row[2],r*1.05)}
  bar(left[2],right[2],r)
 }
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());cylinder.dispose();sphere.dispose();return g
}
