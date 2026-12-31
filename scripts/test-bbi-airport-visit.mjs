import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBI_AIRPORT_DESTINATION as D,BBI_PUBLIC_LOBBIES,makeBbiAirportScene} from '../src/three-world/regional/bbiAirportVisit.js'
import {BBI_AIRPORT_T1 as T1,BBI_AIRPORT_GATE} from '../src/three-world/regional/bbiAirportRoute.js'
import {OLD_TOWN_DESTINATION} from '../src/three-world/regional/oldTownVisit.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive,stepRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
const near=(a,b,r=.04)=>Math.hypot(a.x-b.x,a.z-b.z)<r
assert(near(D.at(0),OLD_TOWN_DESTINATION.park));assert(near(D.returnAt(D.returnLength),OLD_TOWN_DESTINATION.park))
const scene=new THREE.Group(),site=makeBbiAirportScene(scene);site.root.updateMatrixWorld(true)
const district=site.root.getObjectByName('City district ground'),floor=site.root.getObjectByName(BBI_PUBLIC_LOBBIES[0].name+' floor')
assert(district.visible&&floor.visible);site.setAerialView(true);assert(!district.visible&&floor.visible,'aerial scenery keeps actual terminal floor but reveals mapped underlying terrain');site.setAerialView(false);assert(district.visible&&floor.visible)

const roads=[];site.root.traverse(o=>{if(o.isMesh&&o.name==='Mapped Old Town road surface')roads.push(o)})
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const [at,len] of [[D.at,D.length],[D.returnAt,D.returnLength]])for(let d=0;d<len;d+=73){const p=at(d);ray.set(new THREE.Vector3(p.x-T1.center.x,2,p.z-T1.center.z),down);ray.far=4;assert(ray.intersectObjects(roads).length,'public rendered road '+d)}
for(const l of BBI_PUBLIC_LOBBIES){const p=l.inside;assert(l.walkable(p.x,p.z));assert(!l.walkable(l.world(0,l.depth+1).x,l.world(0,l.depth+1).z),'visitor game gallery ends before restricted area');assert(l.depth>4)}
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],r=createRegionalDrive(scene,car)
r.driver.route='old-town';r.driver.distance=OLD_TOWN_DESTINATION.exit;r.driver.branchDistance=OLD_TOWN_DESTINATION.length;r.driver.stopIndex=OLD_TOWN_DESTINATION.stops.length-1;r.driver.atParking=true;r.driver.speed=0;r.update({},0)
assert(r.nextDistricts.some(d=>d.id===D.id));assert(r.continueDistrict(D.id));assert(near(regionalDriverPose(r.driver),BBI_AIRPORT_GATE))
function advance(){for(let i=0;i<14000&&!r.canExit&&!r.driver.atMerge;i++)stepRegionalDriver(r.driver,{throttle:1},.1);r.update({},0);assert(r.canExit||r.driver.atMerge)}
function go(t){for(let i=0;i<1200;i++){const q=r.mapPosition(),dx=t.x-q.x,dz=t.z-q.z;if(Math.hypot(dx,dz)<.15)return;r.walk({x:dx*2,z:dz*2},.05)}assert.fail('visitor path blocked '+JSON.stringify({target:t,actual:r.mapPosition()}))}
advance();assert.equal(r.destination.id,'airport-square');assert(r.continueDistrict())
for(const l of BBI_PUBLIC_LOBBIES){advance();assert.equal(r.destination.id,l.id);assert(r.enterFoot());const spawn=r.mapPosition();go(l.door);go(l.inside);assert(l.insidePublic(r.mapPosition().x,r.mapPosition().z));go(l.door);go(spawn);assert(r.board());if(l===BBI_PUBLIC_LOBBIES[0])assert(r.continueDistrict())}
assert(r.returnToHighway());advance();assert(r.driver.atMerge&&r.continueHighway());assert(r.driver.route==='old-town'&&r.destination.id==='bhubaneswar-station');r.release()
console.log('Airport Square, mapped public T1/T2 facades, fictional visitor galleries and directed railway-station return PASS')
