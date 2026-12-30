import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_LIGHT_BUDGET as budget,BBS_OUTER_LIGHTS as poles,stationLightClearance} from '../src/three-world/intercity/bbsStationLighting.js'
import {makeBbsStationExterior,bbsCanopyPoint,bbsStationExteriorBlocks} from '../src/three-world/intercity/bbsStationExterior.js'
import {makeBbsStationRoad,bbsTerminalWorld,bbsStationBarrierAt,bbsNorthBridgeGround} from '../src/three-world/intercity/bbsStationRoad.js'
import {openRoadClearance,openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
import {bbsCityRoadGround} from '../src/three-world/regional/bbsCityRoadScene.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
import {BBS_BUS_STOPS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
const ex=makeBbsStationExterior(),root=new THREE.Group();root.add(ex.root);ex.root.updateMatrixWorld(true)
const A=ex.exteriorLighting.root,trays=A.getObjectByName('Recessed canopy linear fixture mounting tray'),diffusers=A.getObjectByName('Warm linear canopy soffit diffusers'),dots=A.getObjectByName('Warm frosted downlight discs')
assert(trays.isInstancedMesh&&diffusers.isInstancedMesh&&trays.count===28&&diffusers.count===28&&dots.count===10)
const M=new THREE.Matrix4(),N=new THREE.Matrix4(),a=new THREE.Vector3(),b=new THREE.Vector3()
let i=0
for(const u of [-.75,-.5,-.25,0,.25,.5,.75])for(const v of [.16,.42,.68,.88]){
 trays.getMatrixAt(i,M);diffusers.getMatrixAt(i,N);a.setFromMatrixPosition(M);b.setFromMatrixPosition(N);const p=bbsCanopyPoint(u,v,-.41)
 assert(Math.abs(a.x-p[0])<.01&&Math.abs(a.z-p[2])<.08&&Math.abs(a.y-p[1])<.06,'housing physically follows original lattice')
 assert(a.y-b.y>.07&&a.y-b.y<.1,'recessed warm lens attached below tray')
 assert(a.y>11.6,'no hanging low object obstructs player')
 i++
}
const L=ex.exteriorLighting.lights,day=L.map(l=>l.intensity)
assert.equal(L.length,budget.facade);assert(L.every(l=>!l.castShadow&&l.distance>0&&l.intensity>0))
ex.setNight(true);assert(diffusers.material.emissiveIntensity>2&&L.every((l,i)=>l.intensity>day[i]))
ex.setNight(false);assert.deepEqual(L.map(l=>l.intensity),day)
for(const x of [-6.25,0,6.25]){const ray=new THREE.Raycaster(new THREE.Vector3(x,1.8,14),new THREE.Vector3(0,0,-1));assert(!ray.intersectObject(ex.root,true).some(h=>h.distance<23),'actual station entrance clear through lighting geometry');assert(!bbsStationExteriorBlocks(x,0,.25))}
ex.release()
const road=makeBbsStationRoad(root,{northExtension:true,connectorOnly:true}),place=bbsTerminalWorld(56,40.3);road.setOrigin({x:0,z:0},true,place);root.updateMatrixWorld(true)
const group=road.lighting.root,base=group.getObjectByName('Grounded luminaire stone sockets'),pole=group.getObjectByName('Tapered steel public lamp post')
assert(base?.isInstancedMesh&&base.count===poles.length&&pole?.count===6)
const ray=new THREE.Raycaster(),city=createBbsCityTransit(root,{districts:false,roadGroundOverride:bbsNorthBridgeGround});city.update(0,{x:0,z:0},place)
for(const p of poles){
 const w=bbsTerminalWorld(p.x,p.z);assert(stationLightClearance(p.x,p.z)<0&&bbsStationBarrierAt(w.x,w.z,.24),'solid base is a real obstacle')
 assert(openRoadClearance(w.x,w.z,.155)<0&&openFootClearance(w.x,w.z,.155)<0&&bbsNorthBridgeGround(w.x,w.z,.24)===null&&bbsCityRoadGround(w.x,w.z,.24,.24)===null&&city.blocksFoot(w.x,w.z,.24,.24),'physical base blocks all movement entry points')
 assert(!fleetReserved(w.x,w.z,1)&&BBS_BUS_STOPS.flatMap(s=>s.bays).every(b=>Math.hypot(b.center.x-w.x,b.center.z-w.z)>15),'lamp never overlaps bus or rental bay')
 ray.set(new THREE.Vector3(w.x,2,w.z),new THREE.Vector3(0,-1,0));assert(ray.intersectObject(base,true).some(h=>Math.abs(h.point.y-(p.y+.15))<.015),'real grounded plinth at stated support datum')
}
const outer=road.lighting.lights;assert.equal(outer.length,budget.outer);assert(outer.every(l=>!l.castShadow&&l.intensity>0));const d=outer.map(l=>l.intensity)
road.setNight(true);assert(outer.every((l,i)=>l.intensity>d[i])&&group.getObjectByName('Warm elliptical protected roadway lens').material.emissiveIntensity>2)
road.setOrigin({x:0,z:0},true,bbsTerminalWorld(40,-5.5));assert(outer.some(l=>l.intensity===22),'actual nearest garden bollard lighting')
road.setOrigin({x:0,z:0},true,bbsTerminalWorld(1100,30));assert(outer.every(l=>l.intensity===0),'distant lights do not illuminate unseen terrain')
road.setOrigin({x:0,z:0},false,place);assert(outer.every(l=>l.intensity===0))
let draws=0,triangles=0;group.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}})
assert(draws<=16&&triangles<16000,'bounded exterior luminaire geometry')
city.release();road.release();assert.equal(root.children.length,0)
console.log('PASS canopy fitted lights, actual solid outdoor fixtures, bounded six no-shadow day/night lights, collision and cleanup',JSON.stringify({draws,triangles,poles:poles.length,lights:budget.facade+budget.outer}))
