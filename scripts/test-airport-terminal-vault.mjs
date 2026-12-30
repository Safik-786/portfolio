import assert from 'node:assert/strict'
import * as THREE from 'three'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {AIRPORT_TERMINAL_ENVELOPE as E,AIRPORT_Y,AIRPORT_HANGAR,RUNWAY,taxiSurface,airportReserved} from '../src/three-world/airportLayout.js'
import {TERMINAL_COLUMN_X,TERMINAL_COLUMN_Z,TERMINAL_ENTRY_OPENINGS,terminalRoofHeight,terminalCeilingHeight} from '../src/three-world/airportTerminalArchitecture.js'
import {SHUTTLE_ROUTE,CHECK_IN,GATE,CLAIM,PILOT_ID} from '../src/three-world/puriPassengerFlight.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {sweepFootMovement} from '../src/three-world/mobileMovement.js'
import {makeMetro} from '../src/three-world/metroGeometry.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})};THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const root=new THREE.Group(),a=makeAirport(root),arch=a.architecture.root;root.updateMatrixWorld(true)
const mesh=name=>{const q=arch.getObjectByName(name);assert(q,name);return q},ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),up=new THREE.Vector3(0,1,0),bounds=new THREE.Box3().setFromObject(arch)
assert.equal(E.width*E.length,4312);assert(E.length===98&&E.width===44,'actual continuous terminal width and depth')
assert(bounds.max.y-AIRPORT_Y>=23.8&&bounds.max.y-AIRPORT_Y<25.2,'real vaulted roof top is 24m high')
let highest=0,lowest=Infinity;for(let z=E.minZ;z<=E.maxZ;z+=1){const h=terminalCeilingHeight(E.centerX,z);highest=Math.max(highest,h);lowest=Math.min(lowest,h)}
assert(lowest>21&&highest<25,'real continuous 21m–24m central ceiling throughout the terminal')
const opaque=mesh('Continuous 20–24m vaulted ivory ceiling'),glazed=mesh('Continuous glazed crown skylight'),roof=mesh('Pearl silver continuous sculpted wave canopy skin')
for(const z of [-622,-611,-596,-580,-554,-540,-529]){for(const x of [-805,-788]){ray.set(new THREE.Vector3(x,AIRPORT_Y+1.62,z),up);ray.far=30;const hit=ray.intersectObject(opaque)[0];assert(hit&&hit.point.y-AIRPORT_Y>20,'same real high roof on both former hall seams and northern gallery');assert(Math.abs(hit.point.y-AIRPORT_Y-terminalCeilingHeight(x,z))<.05,'ceiling curve matches actual rendered mesh')}
 ray.set(new THREE.Vector3(E.centerX,AIRPORT_Y+1.62,z),up);ray.far=30;assert(!ray.intersectObject(opaque).length,'no hidden opaque roof under skylight');assert(ray.intersectObject(glazed).length,'real visible glazing above center spine')
}
// One continuous connected main steel system, not isolated random frames.
const ribs=mesh('Sweeping primary stainless steel arch ribs'),purlins=mesh('Connected longitudinal curved steel purlins');assert(ribs.geometry.index.count>1000&&purlins.geometry.index.count>1000)
const columns=mesh('Paired tapered white roof-bearing columns'),plates=mesh('Bolted stainless column foot plates and structural caps');assert.equal(columns.count,TERMINAL_COLUMN_Z.length*2);assert.equal(plates.count,columns.count*2)
const m=new THREE.Matrix4(),obj=new THREE.Object3D();for(let i=0;i<columns.count;i++){columns.getMatrixAt(i,m);m.decompose(obj.position,obj.quaternion,obj.scale);const x=obj.position.x+E.centerX,z=obj.position.z+E.centerZ,y0=obj.position.y-obj.scale.y/2,yt=obj.position.y+obj.scale.y/2;assert(Math.abs(y0-.17)<.002);assert(Math.abs(yt-(terminalCeilingHeight(x,z)-.53))<.012);assert(!a.canWalk(x,z),'roof bearing is a genuine obstacle grounded on floor')}
for(const side of ['east','west','south','north']){const panel=mesh('Tall '+side+' glazed curtain wall with clear entrances');assert(panel.material.transparent&&panel.material.opacity<.45);const xx=side==='east'?E.maxX:E.minX,zz=side==='south'?E.maxZ:E.minZ;const across=(side==='east'||side==='west'),d=across?new THREE.Vector3(side==='east'?-1:1,0,0):new THREE.Vector3(0,0,side==='south'?-1:1)
 for(const [lo,hi] of TERMINAL_ENTRY_OPENINGS[side]){const q=(lo+hi)/2,p=across?new THREE.Vector3(xx-d.x*2,AIRPORT_Y+1.62,q):new THREE.Vector3(q,AIRPORT_Y+1.62,zz-d.z*2);ray.set(p,d);ray.far=4;assert(!ray.intersectObject(panel).length,'physical clear visitor doorway '+side);assert(a.canWalk(across?xx:q,across?q:zz),'actual entrance walk collision '+side);p.y=AIRPORT_Y+8;ray.set(p,d);assert(ray.intersectObject(panel).length,'glass header above actual open door '+side)}
 // Adjacent real glass wall must physically block the player.
 assert(!a.canWalk(across?xx:E.minX+5,across?E.minZ+5:zz),'solid glass facade collision '+side)
}
for(const z of [-623,-620,-608,-600,-588,-581,-579,-554,-530]){ray.set(new THREE.Vector3(E.centerX+4.8,AIRPORT_Y+.22,z),down);ray.far=.27;assert(ray.intersectObject(root,true).some(h=>Math.abs(h.point.y-AIRPORT_Y)<.025),'solid actual hall floor '+z)}
const metro=makeMetro(new THREE.Group(),{terrainHeight:()=>AIRPORT_Y});for(const p of [...metro.track.pierFootprints,...metro.stations.flatMap(s=>s.groundFootprints)]){if(p.z<E.roofMinZ||p.z>E.roofMaxZ)continue;assert(p.x+p.r<E.roofMinX||p.x-p.r>E.roofMaxX,'actual metro pier clear of tall roof: '+JSON.stringify(p))}
assert(AIRPORT_HANGAR.x+AIRPORT_HANGAR.w/2<E.roofMinX&&airportReserved(AIRPORT_HANGAR.x,AIRPORT_HANGAR.z)&&!taxiSurface(AIRPORT_HANGAR.x,AIRPORT_HANGAR.z),'hangar moved onto real west campus, outside runway and apron')
for(let i=1;i<SHUTTLE_ROUTE.length;i++){const [x,z]=SHUTTLE_ROUTE[i];assert(x<E.minX-3,'shuttle coordinates outside terminal solid walls')}
assert(arch.getObjectByName('Northern gallery polished floor and bronze inlay')?.isInstancedMesh)
for(const p of [CHECK_IN,GATE,CLAIM,PILOT_ID])assert(a.canWalk(...p),'original exact operational counter approach not changed')
// Actual controller route, including former back wall and concourse wall,
// crosses the whole new terminal to the newly constructed northern wing.
const player=new THREE.Vector3(),avatar={root:new THREE.Group()},scene=new THREE.Group(),c=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return false}});assert(c.teleportTo('airport'))
const target=[-791.2,-620],route=findGroundRoute([player.x,player.z],target,c.walkable,.65);assert(route.length,'new northern terminal must be reachable from real airport metro arrival')
for(const [x,z] of route){for(let n=0;n<600;n++){const dx=x-player.x,dz=z-player.z,l=Math.hypot(dx,dz);if(l<.025)break;const f=Math.min(1,.35/l),prev=player.clone();sweepFootMovement(player,dx*f,dz*f,c.walkableAirportMovement,()=>player.y=c.onFootHeight(player.x,player.z));assert(Math.hypot(player.x-prev.x,player.z-prev.z)>.001,'actual unobstructed hall route');c.afterWalk()}}
assert(Math.hypot(player.x-target[0],player.z-target[1])<.05&&Math.abs(player.y-AIRPORT_Y)<.025&&c.zone==='airport')
console.log({terminalArea:E.width*E.length,centralCeilingRange:[lowest,highest],architecturalMeshes:a.architecture.meshes.length,architecturalBatches:a.architecture.batches.length})
c.release();a.release();console.log('PASS unified structural wave canopy, tall transparent facade with physical doors, 4312m² floor, grounded columns, unobstructed north gallery and operational counters with actual metro clearance.')
