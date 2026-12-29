import assert from 'node:assert/strict'
import * as THREE from 'three'
import {NANDANKANAN_DESTINATION as D,NANDANKANAN_RASULGARH_DESTINATION as R,NAND_PUBLIC_PATH,NAND_FOREST_TRAIL,NAND_VIEWPOINT,makeNandankananScene,nandWalkable} from '../src/three-world/regional/nandankananVisit.js'
import {NAND_ENTRY,NAND_PARK,NAND_LAKE,NAND_PATHS,NAND_ROAD_NETWORK} from '../src/three-world/regional/nandankananRoute.js'
import {OLD_TOWN_DESTINATION} from '../src/three-world/regional/oldTownVisit.js'
import {RASULGARH_DESTINATION} from '../src/three-world/regional/rasulgarhVisit.js'
import {makeCoastalDrive} from '../src/three-world/coastalDrive.js'
import {createRegionalDrive,stepRegionalDriver,regionalDriverPose} from '../src/three-world/regional/regionalDriving.js'
import {pointInRing} from '../src/three-world/regional/binduSagarGeometry.js'
const near=(a,b,r=.05)=>Math.hypot(a.x-b.x,a.z-b.z)<r
assert(near(D.at(0),OLD_TOWN_DESTINATION.park));assert(near(R.at(0),RASULGARH_DESTINATION.park));assert(near(D.returnAt(D.returnLength),OLD_TOWN_DESTINATION.park))
assert(D.length>16000&&D.length<17000&&R.length>15000&&R.length<16000)
for(const net of NAND_ROAD_NETWORK)assert(!['private','no','customers','permit'].includes(net.tags.access),'public car route')
assert(near(NAND_PUBLIC_PATH.at(-1),NAND_ENTRY));assert(near(NAND_PUBLIC_PATH[0],NAND_PARK))
for(const p of [NAND_PUBLIC_PATH,NAND_FOREST_TRAIL])for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5);for(let k=0;k<=n;k++){const t=k/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;assert(nandWalkable(x,z,.32));assert(!pointInRing(x,z,NAND_LAKE))}}
assert(!nandWalkable(NAND_ENTRY.x-94,NAND_ENTRY.z-64),'fictional animal meadow not walkable')
const scene=new THREE.Group(),site=makeNandankananScene(scene);site.root.updateMatrixWorld(true)
assert(site.root.getObjectByName('Kanjia Lake · mapped shoreline'))
const roads=[];site.root.traverse(o=>{if(o.isMesh&&o.name==='Mapped Old Town road surface')roads.push(o)})
const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
for(const path of Object.values(NAND_PATHS))for(let d=0;d<path.length;d+=113){const p=path.at(d);ray.set(new THREE.Vector3(p.x-NAND_ENTRY.x,2,p.z-NAND_ENTRY.z),down);ray.far=4;assert(ray.intersectObjects(roads).length,'public rendered road '+d)}
for(const p of NAND_FOREST_TRAIL){ray.set(new THREE.Vector3(p.x-NAND_ENTRY.x,1,p.z-NAND_ENTRY.z),down);ray.far=2;assert(ray.intersectObject(site.root,true).some(h=>Math.abs(h.point.y-.08)<.025),'trail solid surface')}
site.release()
globalThis.document={createElement:()=>({width:256,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const car=makeCoastalDrive(scene).cars[0],r=createRegionalDrive(scene,car)
function placeAtLast(b){r.driver.route=b.id;r.driver.distance=b.exit;r.driver.branchDistance=b.length;r.driver.stopIndex=b.stops.length-1;r.driver.atParking=true;r.driver.speed=0;r.update({},0)}
placeAtLast(RASULGARH_DESTINATION);assert(r.nextDistricts.some(p=>p.id===R.id));assert(r.continueDistrict(R.id));assert(near(regionalDriverPose(r.driver),RASULGARH_DESTINATION.park))
placeAtLast(OLD_TOWN_DESTINATION);assert(r.nextDistricts.some(p=>p.id===D.id));assert(r.continueDistrict(D.id));assert(near(regionalDriverPose(r.driver),OLD_TOWN_DESTINATION.park))
function advance(){for(let i=0;i<30000&&!r.canExit&&!r.driver.atMerge;i++)stepRegionalDriver(r.driver,{throttle:1},.1);r.update({},0);assert(r.canExit||r.driver.atMerge)}
function go(t){for(let i=0;i<2400;i++){const q=r.mapPosition(),dx=t.x-q.x,dz=t.z-q.z;if(Math.hypot(dx,dz)<.14)return;r.walk({x:dx*2,z:dz*2,boost:true},.05)}assert.fail('visitor blocked '+JSON.stringify({target:t,actual:r.mapPosition()}))}
advance();assert.equal(r.destination.id,'jayadev-vihar');assert(r.continueDistrict());advance();assert.equal(r.destination.id,'nandankanan');assert(r.enterFoot());const spawn=r.mapPosition()
for(const p of NAND_PUBLIC_PATH.slice(1))go(p)
for(const p of NAND_FOREST_TRAIL.slice(1,8))go(p)
assert(near(r.mapPosition(),NAND_VIEWPOINT,.4));for(const p of NAND_FOREST_TRAIL.slice(0,7).reverse())go(p)
for(const p of NAND_PUBLIC_PATH.slice(1,-1).reverse())go(p)
go(spawn);assert(r.board());assert(r.returnToHighway());advance();assert(r.driver.atMerge&&r.continueHighway());assert.equal(r.destination.id,'bhubaneswar-station');r.release()
console.log('Nandankanan: both directed road gateways, physical visitor approach, forest trail, lake viewpoint, wildlife boundary and return to BBS PASS')
