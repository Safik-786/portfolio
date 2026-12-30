import * as THREE from 'three'
import {landscapeFloor} from './bbsStationLandscape.js'
// Original architectural fixture design. Every vertical street fitting has
// a real ground/planter footing; the canopy fixtures attach to its existing
// lattice. Static emissive lenses do most of the visual work. A hard budget
// of four facade and two nearby exterior lights avoids a light per fixture.
export const BBS_LIGHT_BUDGET=Object.freeze({facade:4,outer:2,shadowLights:0})
export const BBS_OUTER_LIGHTS=Object.freeze([
 ...[42,56,70,84].map(x=>({x,z:40.3,y:.12,h:6.6,r:.34,kind:'boulevard',arms:[-1]})),
 ...[40.8,84.8].map(x=>({x,z:3.5,y:landscapeFloor(x,3.5),h:5.7,r:.29,kind:'court',arms:[1]})),
 ...[6.5,17.8].map(z=>({x:33.4,z,y:.48,h:3.6,r:.24,kind:'lantern',arms:[]})),
 ...[40,51.9,65.9,79.9].flatMap(x=>[-7.95,-3.15].map(z=>({x,z,y:landscapeFloor(x,z),h:.83,r:.16,kind:'bollard',arms:[]})))
])
export function stationLightClearance(x,z){if(x<30||x>88||z<-10||z>43)return Infinity;return Math.min(...BBS_OUTER_LIGHTS.map(p=>Math.hypot(x-p.x,z-p.z)-p.r))}
function batchBuilder(root){
 const cube=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,12),tapered=new THREE.CylinderGeometry(.68,1,1,14),oval=new THREE.SphereGeometry(1,12,7),geos=[cube,round,tapered,oval],materials=[]
 const material=(name,props)=>{const m=new THREE.MeshStandardMaterial(props);m.name=name;materials.push(m);return m}
 const steel=material('Satin anodised champagne steel',{color:0x819092,roughness:.40,metalness:.60}),bronze=material('Warm architectural brass',{color:0xb69a6c,roughness:.50,metalness:.50}),dark=material('Graphite weatherproof fixture housings',{color:0x384548,roughness:.43,metalness:.43}),stone=material('Grounded warm stone luminaire plinth',{color:0xb8a28b,roughness:.84}),lens=material('Warm 3000K frosted emissive lens',{color:0xffedc6,emissive:0xffc480,emissiveIntensity:.68,roughness:.50})
 const bins=new Map(),o=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),forward=new THREE.Vector3(0,0,1)
 function put(geo,mat,name,p,s,q=null){const key=geo.uuid+mat.uuid+name,row=bins.get(key)??{geo,mat,name,matrices:[]};o.position.set(...p);o.scale.set(...s);o.quaternion.copy(q??new THREE.Quaternion());o.updateMatrix();row.matrices.push(o.matrix.clone());bins.set(key,row)}
 function beam(geo,mat,name,a,b,w,h=w){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),roundBeam=geo!==cube,q=new THREE.Quaternion().setFromUnitVectors(roundBeam?up:forward,d.clone().normalize());put(geo,mat,name,A.addScaledVector(d,.5).toArray(),roundBeam?[w,d.length()+.015,h]:[w,h,d.length()+.015],q)}
 function flush(){for(const row of bins.values()){const mesh=new THREE.InstancedMesh(row.geo,row.mat,row.matrices.length);mesh.name=row.name;row.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();root.add(mesh)}}
 function release(){root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});root.removeFromParent();geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())}
 return {cube,round,tapered,oval,steel,bronze,dark,stone,lens,put,beam,flush,release}
}
const lightPower=(night,kind)=>night?(kind==='bollard'?22:kind==='lantern'?180:550):(kind==='bollard'?2:kind==='lantern'?6:10)
export function makeBbsCanopyLighting(parent,canopyPoint){
 const root=new THREE.Group();root.name='BBS warm architectural canopy and facade luminaires';parent.add(root)
 const b=batchBuilder(root),{put,beam,cube,round,dark,bronze,lens,steel}=b
 const C=(u,v,dy)=>canopyPoint(u,v,dy)
 // Slim, fitted linear luminaires follow existing longitudinal lattice
 // members rather than hovering across the canopy. Even warm lines at
 // measured spacing and low-profile round fittings highlight the soffit.
 for(const u of [-.75,-.5,-.25,0,.25,.5,.75])for(const v of [.16,.42,.68,.88]){
  const lo=Math.max(.04,v-.065),hi=Math.min(.98,v+.065),A=C(u,lo,-.41),B=C(u,hi,-.41)
  beam(cube,steel,'Recessed canopy linear fixture mounting tray',A,B,.22,.12)
  beam(cube,lens,'Warm linear canopy soffit diffusers',C(u,lo,-.49),C(u,hi,-.49),.125,.042)
 }
 for(const u of [-2/3,-1/3,0,1/3,2/3])for(const v of [.30,.70]){
  const p=C(u,v,-.41);put(round,dark,'Recessed canopy round luminaire housing',p,[.19,.115,.19]);put(round,lens,'Warm frosted downlight discs',[p[0],p[1]-.071,p[2]],[.145,.035,.145])
 }
 // Low wall-mounted sconce housings attach to the stone relief framing.
 // Their depth is contained in the existing masonry reveal, not a new
 // floor-standing obstacle. Tall warm cornice grazers are also attached.
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side*(11.7+i*3.95),z=-3.20
  put(cube,bronze,'Attached sandstone wall-grazing fixture',[x,1.36,-3.48],[.38,.13,.55]);put(cube,bronze,'Attached sandstone wall-grazing fixture',[x,1.36,z],[.72,.19,.23]);put(cube,lens,'Warm wall-grazing optical lens',[x,1.468,z+.025],[.59,.026,.135])
  put(cube,dark,'Architectural cornice mini-channel',[x,12.0,-3.48],[2.65,.065,.55]);put(cube,dark,'Architectural cornice mini-channel',[x,12.0,-3.23],[2.65,.085,.13]);put(cube,lens,'Warm upper cornice highlight',[x,11.948,-3.24],[2.44,.027,.07])
 }
 for(const x of [-25.8,-14.5,14.5,25.8]){
  put(cube,bronze,'Column-integrated low profile bracket',[x,1.32,-2.09],[.54,.21,.13])
  put(cube,lens,'Column grazing warm frosted lens',[x,1.44,-2.06],[.43,.028,.085])
 }
 put(cube,dark,'Name fascia concealed illumination channel',[0,12.15,-2.85],[18.55,.08,.10])
 put(cube,lens,'Warm continuous name fascia light',[0,12.09,-2.84],[18.25,.029,.055])
 b.flush()
 // Four actual light sources only, independent of the number of fixtures.
 // Two under-canopy pools approximate the combined optical power of the
 // repeated high-bay fixtures; two controlled warm spotlights graze the
 // extensive stone facade. Night power is calibrated for the tall 15m
 // soffit, while daytime values remain subtle. No fixture uses shadows.
 const lights=[]
 for(const u of [-.25,.25]){const p=C(u,.68,-.56),l=new THREE.PointLight(0xffdbad,45,27,2);l.name='Bounded warm canopy entry light';l.position.set(...p);l.castShadow=false;root.add(l);lights.push({light:l,day:45,night:1200})}
 for(const side of [-1,1]){const l=new THREE.SpotLight(0xffca8d,10,21,.54,.75,2);l.name='Bounded architectural sandstone wash';l.position.set(side*19.6,1.49,-3.075);l.target.position.set(side*19.6,9.2,-3.6);l.castShadow=false;root.add(l,l.target);lights.push({light:l,day:10,night:750})}
 let night=false
 function setNight(on){night=!!on;lens.emissiveIntensity=night?2.3:.68;for(const l of lights)l.light.intensity=night?l.night:l.day}
 return {root,lights:lights.map(l=>l.light),setNight,release(){b.release()}}
}
export function makeBbsOuterLighting(parent,world,origin){
 const root=new THREE.Group();root.name='BBS boulevard, court and landscaped garden lighting';parent.add(root)
 const b=batchBuilder(root),{put,beam,cube,round,tapered,oval,steel,bronze,dark,stone,lens}=b
 const lightSites=[]
 const p=(x,y,z)=>{const q=world(x,z);return [q.x-origin.x,y,q.z-origin.z]}
 const f=world(0,1),o=world(0,0),yaw=Math.atan2(f.x-o.x,f.z-o.z),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw)
 for(const t of BBS_OUTER_LIGHTS){
  const {x,z,y,h,r,kind}=t
  // Physical stone socket extends from actual grade: the cylinder
  // footprint is the collision circle exported from the shared plan.
  put(round,stone,'Grounded luminaire stone sockets',p(x,y+.075,z),[r,.15,r])
  put(round,dark,'Bolted metal foundation collar',p(x,y+.17,z),[r*.74,.058,r*.74])
  if(kind==='bollard'){
   put(round,dark,'Low garden bollard weatherproof body',p(x,y+.49,z),[.092,.64,.092])
   put(round,lens,'Warm low garden bollard light band',p(x,y+.79,z),[.102,.12,.102])
   put(round,bronze,'Bollard protected rounded cap',p(x,y+.878,z),[.116,.06,.116])
   lightSites.push({...t,pos:p(x,y+.79,z),range:10.5})
  }else{
   put(tapered,steel,kind==='lantern'?'Heritage garden lantern post':'Tapered steel public lamp post',p(x,y+h/2+.09,z),[kind==='lantern'?.10:.125,h-.18,kind==='lantern'?.10:.125])
   put(round,bronze,'Integrated lamp base collar',p(x,y+.44,z),[.14,.25,.14])
   if(kind==='lantern'){
    put(round,bronze,'Heritage lantern bottom cup',p(x,y+h-.17,z),[.20,.13,.20])
    put(round,lens,'Warm heritage frosted glass lantern',p(x,y+h+.04,z),[.17,.34,.17])
    put(oval,dark,'Lantern weatherproof domed cap',p(x,y+h+.27,z),[.24,.105,.24])
    lightSites.push({...t,pos:p(x,y+h+.04,z),range:15})
   }else for(const sign of t.arms){
    const reach=kind==='boulevard'?1.9:1.55
    const a=p(x,y+h-.25,z),c=p(x,y+h+.12,z+sign*.58),d=p(x,y+h+.22,z+sign*(reach-.32)),e=p(x,y+h+.18,z+sign*reach)
    for(const [A,B] of [[a,c],[c,d],[d,e]])beam(round,steel,'Connected curved lamp support arms',A,B,.065)
    put(oval,dark,'Weatherproof oval roadway luminaire housing',e,[.24,.12,.48],q)
    const lensP=[e[0],e[1]-.086,e[2]]
    put(oval,lens,'Warm elliptical protected roadway lens',lensP,[.195,.055,.36],q)
    lightSites.push({...t,pos:lensP,range:kind==='boulevard'?24:21})
   }
  }
 }
 b.flush()
 // Nearest two lights use fixed pooled objects; never one dynamic light
 // per pole. No shadows, bounded distance, hysteresis on observer update.
 const pool=Array.from({length:BBS_LIGHT_BUDGET.outer},(_,i)=>{const l=new THREE.PointLight(0xffd6a1,0,20,2);l.name='Bounded nearby station promenade light '+(i+1);l.castShadow=false;root.add(l);return l})
 let night=false,last=null,chosen=[]
 function refresh(){for(let i=0;i<pool.length;i++){const l=pool[i],t=chosen[i]?.site;if(!t){l.intensity=0;continue}l.position.set(...t.pos);l.distance=t.range;l.intensity=lightPower(night,t.kind)}}
 function setNight(on){night=!!on;lens.emissiveIntensity=night?2.1:.68;refresh()}
 function update(observer,visible=true){root.visible=visible;if(!visible||!observer){chosen=[];refresh();last=null;return}
  if(last&&Math.hypot(observer.x-last.x,observer.z-last.z)<2.25)return;last={x:observer.x,z:observer.z}
  chosen=lightSites.map(site=>{const q=world(site.x,site.z);return {site,d:Math.hypot(observer.x-q.x,observer.z-q.z)}}).filter(r=>r.d<r.site.range+8).sort((a,b)=>a.d-b.d).slice(0,pool.length);refresh()
 }
 return {root,lights:pool,setNight,update,release(){b.release()}}
}
