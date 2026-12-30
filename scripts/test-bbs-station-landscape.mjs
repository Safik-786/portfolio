import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import * as THREE from 'three'
import {BBS_LANDSCAPE as G,BBS_LANDSCAPE_TREES as trees,landscapeFloor,landscapeBlockClearance} from '../src/three-world/intercity/bbsStationLandscape.js'
import {bbsTerminalWorld,bbsNorthBridgeGround,bbsStationLandscapeSurface,bbsStationBarrierAt,bbsStationSiteReserved,makeBbsStationRoad} from '../src/three-world/intercity/bbsStationRoad.js'
import {openRoadClearance,openFootClearance} from '../src/three-world/regional/openRoadLayout.js'
import {frontageProtectedPoint} from '../src/three-world/regional/bbsStreetFrontage.js'
import {BBS_BUS_STOPS} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {fleetReserved} from '../src/three-world/regional/fleetHubLayout.js'
import {regionalRailwayNearest} from '../src/three-world/regional/regionalRailwayRoute.js'
import {createPrivateTerminalVisit} from '../src/three-world/intercity/privateTerminalVisit.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
const root=new THREE.Group(),road=makeBbsStationRoad(root,{northExtension:true,connectorOnly:true});road.setOrigin({x:0,z:0});root.updateMatrixWorld(true)
const garden=road.root.getObjectByName('BBS landscaped public garden and ordered station planting islands');assert(garden)
const ray=new THREE.Raycaster()
function solid(x,z,y){const p=bbsTerminalWorld(x,z);ray.set(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));return ray.intersectObject(garden,true).some(h=>Math.abs(h.point.y-y)<.027)}
assert(trees.length>=16&&trees.some(t=>t.kind==='palm')&&trees.some(t=>t.kind==='blossom')&&trees.some(t=>t.kind==='mature'))
for(const n of ['mature-broadleaf.glb','mature-tree-pink.png','palm-coastal.glb'])assert(existsSync(new URL('../src/three-world/assets/'+n,import.meta.url)),'existing licensed local asset '+n)
for(const t of trees){const p=bbsTerminalWorld(t.x,t.z);assert(landscapeBlockClearance(t.x,t.z)<-.4&&solid(t.x,t.z,t.y),'actual soil raised bed under each rooted tree');assert(!fleetReserved(p.x,p.z,2)&&regionalRailwayNearest(p.x,p.z).error>27,'no tree inside existing rail/car rental reservation');assert(BBS_BUS_STOPS.flatMap(s=>s.bays).every(b=>Math.hypot(b.center.x-p.x,b.center.z-p.z)>14),'no tree in a bus bay')}
for(const b of G.beds){const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,p=bbsTerminalWorld(x,z);assert(bbsStationBarrierAt(p.x,p.z)&&bbsNorthBridgeGround(p.x,p.z,.24)===null&&openFootClearance(p.x,p.z,.155)<0&&openRoadClearance(p.x,p.z,.155)<0,'actual raised stone planter blocks foot and cars');assert(bbsStationSiteReserved(p.x,p.z)&&frontageProtectedPoint(p.x,p.z),'no generated street building through park')}
for(const b of G.benches){const p=bbsTerminalWorld(b.x,b.z);assert(solid(b.x,b.z,landscapeFloor(b.x,b.z)+.4925)&&bbsStationBarrierAt(p.x,p.z,.24),'grounded solid bench and real body collision')}
for(const [x,z] of [[37.8,-4.8],[45.6,-5.5],[53.65,-12],[65,-5.6],[83.9,-12.2],[87,-5.5],[37.8,3.6]]){const p=bbsTerminalWorld(x,z),y=bbsStationLandscapeSurface(p.x,p.z,.24);assert(y!==null&&solid(x,z,y)&&openFootClearance(p.x,p.z,.155)>.24&&openRoadClearance(p.x,p.z,.155)<0,'real connected private pedestrian-only garden floor')}
const city=createBbsCityTransit(root,{districts:false,roadGroundOverride:bbsNorthBridgeGround})
const v=createPrivateTerminalVisit({x:37.8,z:5.15,accessSurface:bbsNorthBridgeGround,externalBlocked:(x,z,r,y)=>city.blocksFoot(x,z,r,y)});v.access.paid=false;v.foot.y=.30
function go(x,z){for(let i=0;i<1000;i++){const dx=x-v.foot.x,dz=z-v.foot.z,d=Math.hypot(dx,dz);if(d<.09)return;city.update(0,{x:0,z:0},bbsTerminalWorld(v.foot.x,v.foot.z));v.update(Math.min(.05,d/3),{forward:1,orbit:Math.atan2(dx,dz),pace:3})}assert.fail('physical park walk blocked '+JSON.stringify({x,z,foot:v.foot}))}
for(const p of [[37.8,0],[37.8,-5.5],[53.65,-5.5],[53.65,-12],[53.65,-5.5],[78,-5.5],[37.8,-5.5],[37.8,5.15]])go(...p)
city.release();road.release();assert.equal(root.children.length,0)
console.log('PASS grounded station garden paths, planted-bed and bench collisions, real visitor round-trip, reserved vegetation placements clear of rail/fleet/bus and local licensed assets.')
