import assert from 'node:assert/strict'
import * as THREE from 'three'
import {bbsMappedRoadSegments,mappedFootSurface,mappedRoadClearance} from '../src/three-world/regional/bbsRoadCorridors.js'
import {createBbsCityRoadScene,bbsCityRoadGround} from '../src/three-world/regional/bbsCityRoadScene.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {BBS_METRO_STATIONS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
import {bbsStationStreetBlocked,bbsStationPoint} from '../src/three-world/regional/bbsMetroStation.js'
import {METRO_LIFT_OFFSET,METRO_STREET_RAMP_END} from '../src/three-world/metroLayout.js'
const center=s=>({x:(s.a.x+s.b.x)/2,z:(s.a.z+s.b.z)/2,y:(s.a.y+s.b.y)/2})
const edges=bbsMappedRoadSegments(),ramp=edges.filter(s=>s.id==='26754775')
let h=.08
for(const s of ramp){const len=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z),n=Math.max(1,Math.ceil(len/.1))
 for(let j=0;j<=n;j++){const k=j/n,x=s.a.x+(s.b.x-s.a.x)*k,z=s.a.z+(s.b.z-s.a.z)*k,y=s.a.y+(s.b.y-s.a.y)*k,f=mappedFootSurface(x,z,.24,h);assert(f,'continuous physical grade');assert(Math.abs(f.y-y-.079)<.16,'correct ramp layer');assert(Math.abs(f.y-h)<.245);h=f.y}
}
assert(h>6.5,'walk up bridge rather than teleport to ground')
const bridge=edges.find(s=>s.id==='325359753'&&s.a.y>6&&s.b.y>6&&mappedRoadClearance(center(s).x,center(s).z,0)<-.9)
assert(bridge)
const p=center(bridge),dx=bridge.b.x-bridge.a.x,dz=bridge.b.z-bridge.a.z,len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len
assert(mappedFootSurface(p.x,p.z,.24,p.y+.08));assert.equal(mappedFootSurface(p.x,p.z,.24,.08),null,'no invented ground beneath isolated elevated deck')
assert.equal(mappedFootSurface(p.x+nx*(bridge.half+.4),p.z+nz*(bridge.half+.4),.24,p.y+.08),null,'cannot walk through upper parapet')
const scene=new THREE.Group(),roads=createBbsCityRoadScene(scene,{includeHighway:false}),origin={x:p.x,z:p.z}
roads.update(origin,p);scene.updateMatrixWorld(true)
const guards=[];scene.traverseVisible(o=>{if(o.name==='Mapped flyover deck supports and parapets')guards.push(o)})
const ray=new THREE.Raycaster(new THREE.Vector3(0,p.y+.46,0),new THREE.Vector3(nx,0,nz),0,20);assert(ray.intersectObjects(guards).some(q=>q.distance>bridge.half-.15&&q.distance<bridge.half+.6),'visible guard aligned to physical deck edge')
const count=(obj,{skipFrontage=false}={})=>{let meshes=0,triangles=0,instances=0;function visit(o){if(!o.visible||skipFrontage&&o.name==='Streamed Bhubaneswar street frontage')return;if(o.isMesh){meshes++;const n=o.isInstancedMesh?o.count:1;instances+=n;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*n}o.children.forEach(visit)}visit(obj);return {meshes,triangles,instances}}
const square=BBS_METRO_STATIONS.find(s=>s.id==='rasulgarh');roads.update(square.center,square.center);const roadBudget=count(scene,{skipFrontage:true}),frontageBudget=count(roads.root.getObjectByName('Streamed Bhubaneswar street frontage')),combinedRoadBudget=count(scene)
assert.equal(roads.activeTiles,25);assert(roadBudget.meshes<=205&&roadBudget.triangles<195000,'bounded tiled road detail budget '+JSON.stringify(roadBudget))
assert(roads.frontageStats.tiles===9&&frontageBudget.meshes<=155&&frontageBudget.triangles<155000,'separate frontage budget '+JSON.stringify(frontageBudget));assert(combinedRoadBudget.meshes<=360&&combinedRoadBudget.triangles<350000,'combined road and frontage budget '+JSON.stringify(combinedRoadBudget))
roads.release();assert.equal(scene.children.length,0)
const t=createBbsCityTransit(scene),hub=BBS_METRO_STATIONS.find(s=>s.id==='bhubaneswar-station')
t.update(0,hub.anchor,hub.anchor)
const transitBudget=count(scene,{skipFrontage:true}),combinedTransitBudget=count(scene)
assert(transitBudget.meshes<900,'batched shelter and track draw-node budget '+JSON.stringify(transitBudget))
assert(combinedTransitBudget.meshes<1060,'city transit + frontage combined budget '+JSON.stringify(combinedTransitBudget))
let total=0,active=0
scene.traverse(o=>{if(o.name.startsWith('Metro structural tile')){total++;if(o.children.length)active++}})
assert(total>120&&active<23,'only nearby track tiles allocate geometry')
const q=bbsStationPoint(hub,METRO_STREET_RAMP_END-.35,METRO_LIFT_OFFSET+2.51,.16),middle=bbsStationPoint(hub,METRO_STREET_RAMP_END-.35,METRO_LIFT_OFFSET,.16)
assert(bbsStationStreetBlocked(hub,q.x,q.z,.24));assert(!bbsStationStreetBlocked(hub,middle.x,middle.z,.24),'open lift ramp approach')
const walker=createPrivateTerminalVisit({x:ramp[0].a.x,z:ramp[0].a.z,worldPoint:(x,z)=>({x,z}),accessSurface:()=>null,externalSurface:(x,z,r,y)=>t.surface(x,z,r,y)})
walker.access.paid=false
assert(walker.relocate(ramp[0].a.x,ramp[0].a.z,.08,0))
for(const s of ramp.slice(0,8)){
 for(let i=0;i<130;i++){const dx=s.b.x-walker.foot.x,dz=s.b.z-walker.foot.z;if(Math.hypot(dx,dz)<.20)break;walker.update(.05,{forward:1,orbit:Math.atan2(dx,dz),pace:3.1})}
 assert(Math.hypot(s.b.x-walker.foot.x,s.b.z-walker.foot.z)<.3,'private visitor moves along actual grade')
}
assert(walker.foot.y>.25,'private visitor elevation follows ramp')
t.update(0,square.center,square.center)
let nextActive=0;scene.traverse(o=>{if(o.name.startsWith('Metro structural tile')&&o.children.length)nextActive++})
assert(nextActive<23,'track tiles recycled on city travel')
t.release();assert.equal(scene.children.length,0)
console.log('PASS mapped bridge continuous support, physical upper parapet, actual private walker grade, guarded lift approach, road budget '+JSON.stringify(roadBudget)+' frontage budget '+JSON.stringify(frontageBudget)+' combined road '+JSON.stringify(combinedRoadBudget)+' transit budget '+JSON.stringify(transitBudget)+' combined transit '+JSON.stringify(combinedTransitBudget)+' active track '+active+'/'+total)
