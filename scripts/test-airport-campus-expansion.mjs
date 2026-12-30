import assert from 'node:assert/strict'
import * as THREE from 'three'
import {AIRPORT_CAMPUS,AIRPORT_OUTLINE,AIRPORT_AREA_M2,AIRPORT_AREA_ACRES,AIRPORT_BOUNDS,AIRPORT_Y,AIRPORT_STATION,AIRPORT_HOME,AIRPORT_TAXIWAYS,AIRPORT_WEST_SERVICE,AIRPORT_FLIGHT_TERRAIN,RUNWAY,airportReserved,airportTerrainExtension,onRunway,taxiSurface,canWalkAirport} from '../src/three-world/airportLayout.js'
import {AIRPORT_GROUND_TILES} from '../src/three-world/airportCampusGeometry.js'
import {makeAirport} from '../src/three-world/airportGeometry.js'
import {createTransportController} from '../src/three-world/transportController.js'
import {sweepFootMovement} from '../src/three-world/mobileMovement.js'
import {findGroundRoute} from '../src/three-world/groundPath.js'
import {JET_LIMITS,newJet,stepJet,parkJet,canExitJet,safeJetY} from '../src/three-world/jetFlight.js'
import {METRO_ROUTE_SAMPLES} from '../src/three-world/metroLayout.js'
import {REGIONAL_RAIL_CENTERLINE} from '../src/three-world/regional/regionalRailwayRoute.js'
import {HIGHWAY_LENGTH,highwayAt} from '../src/three-world/regional/regionalRoute.js'
import {odishaToPuri} from '../src/three-world/odishaMapCoordinates.js'
import {roadReserved} from '../src/three-world/roadLayout.js'
import {districtReserved} from '../src/three-world/districtLayout.js'
import {metroAccessContains} from '../src/three-world/metroAccess.js'
import {tourismReserved} from '../src/three-world/tourismLayout.js'
import {fuelStopReserved} from '../src/three-world/fuelStationLayout.js'
import {worldGroundHeight} from '../src/three-world/coastalLandscape.js'
const area=r=>(r.maxX-r.minX)*(r.maxZ-r.minZ),dist=(p,r)=>Math.hypot(Math.max(r.minX-p.x,p.x-r.maxX,0),Math.max(r.minZ-p.z,p.z-r.maxZ,0))
assert.equal(AIRPORT_AREA_M2,4043890);assert(AIRPORT_AREA_ACRES>999&&AIRPORT_AREA_ACRES<1000,'actual in-game square meters, not a label')
assert.equal(AIRPORT_GROUND_TILES.reduce((a,t)=>a+area(t),0),AIRPORT_AREA_M2)
for(const [i,t] of AIRPORT_GROUND_TILES.entries())for(const u of AIRPORT_GROUND_TILES.slice(i+1))assert(Math.min(t.maxX,u.maxX)<=Math.max(t.minX,u.minX)||Math.min(t.maxZ,u.maxZ)<=Math.max(t.minZ,u.minZ),'no overlapping ground tiles')
for(const [x,z] of [[-819.85,-600],[-820,-600],[-820.15,-600]])assert(canWalkAirport(x,z,[],.25),'no phantom collision at internal campus seam')
assert(!airportReserved(-760,-1105),'leave actual mapped intercity corridor open');assert(!canWalkAirport(-820.04,-1200,[],.25),'real outer campus edge')
assert(airportReserved(...AIRPORT_STATION.spawn)&&airportReserved(AIRPORT_HOME.x,AIRPORT_HOME.z))
const main=AIRPORT_CAMPUS[0],wing=AIRPORT_CAMPUS[1],closest=(p,r)=>dist(p,r)
let railMin=Infinity,highwayMin=Infinity,metroMin=Infinity
const rail=REGIONAL_RAIL_CENTERLINE.map(odishaToPuri)
for(let i=1;i<rail.length;i++){const a=rail[i-1],b=rail[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)));for(let j=0;j<=n;j++){const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n};railMin=Math.min(railMin,closest(p,main),closest(p,wing))}}
for(let d=0;d<=HIGHWAY_LENGTH;d+=5){const p=odishaToPuri(highwayAt(d));highwayMin=Math.min(highwayMin,closest(p,main),closest(p,wing))}
for(const p of METRO_ROUTE_SAMPLES)metroMin=Math.min(metroMin,closest(p,main))
assert(railMin>47&&highwayMin>1300&&metroMin>=50,'actual regional rail, road and metro clearance');console.log('Minimum route centerline clearances:',{railMin,highwayMin,metroMin})
for(let x=main.minX;x<=main.maxX;x+=50)for(let z=main.minZ;z<=main.maxZ;z+=50)for(const f of [roadReserved,districtReserved,metroAccessContains,tourismReserved,fuelStopReserved])assert(!f(x,z,5),'main campus avoids existing authored landmarks and public roads')
assert.equal(RUNWAY.maxZ-RUNWAY.minZ,2030);assert.equal(RUNWAY.width,36)
for(let z=RUNWAY.minZ+3;z<RUNWAY.maxZ-3;z+=7)assert(onRunway(RUNWAY.x,z)&&airportReserved(RUNWAY.x,z)&&taxiSurface(RUNWAY.x,z,-2.5)&&safeJetY(RUNWAY.x,z)===AIRPORT_Y,'actual full-length runway ground and flight envelope')
assert(JET_LIMITS.minX<AIRPORT_BOUNDS.minX&&JET_LIMITS.minZ<RUNWAY.minZ-350)
for(const b of AIRPORT_TAXIWAYS){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert(taxiSurface(x,z,-2.5)&&canWalkAirport(x,z));for(const q of AIRPORT_WEST_SERVICE)assert(!(Math.abs(q.x-x)<q.w/2&&Math.abs(q.z-z)<q.d/2),'no building on taxi lane')}
for(const z of [-610,-1160,-1780,-2440])for(let x=-946;x<=-850;x+=.35)assert(taxiSurface(x,z,-2.5),'connected taxi lane without phantom join '+x+' '+z)
const scene=new THREE.Group(),a=makeAirport(scene),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0)
let maxTiles=0,maxSkirt=0;const sample=[[-796,-520],[-2600+1,-2728+1],[-2590,-490],[-850,-2527],[-946,-1780],[-1100,-700],[-819.9,-600],[-820.1,-600]]
for(const [x,z] of sample){a.updateCampusVisibility({x,z,y:4},850);a.root.updateMatrixWorld(true);const stats=a.campus.stats;maxTiles=Math.max(maxTiles,stats.groundTiles);maxSkirt=Math.max(maxSkirt,stats.terrainTiles);assert(stats.staticDraws<=10&&stats.groundTiles<=AIRPORT_GROUND_TILES.length,'bounded mobile batches');assert(a.canWalk(x,z)&&a.surfaceY(x,z)===AIRPORT_Y,'new ground is actually walkable');ray.set(new THREE.Vector3(x,AIRPORT_Y+.20,z),down);ray.far=.25;assert(ray.intersectObject(a.root,true).some(h=>Math.abs(h.point.y-AIRPORT_Y)<.03),'rendered solid terrain under real player position '+x+','+z)}
assert(maxTiles<AIRPORT_GROUND_TILES.length,'ground tiles streamed rather than all always loaded')
const before=a.campus.stats.updates;a.updateCampusVisibility({x:-820.1,z:-600,y:4},850);assert.equal(a.campus.stats.updates,before,'no reallocation per frame')
// Existing terminal remains active near its original visitors; no huge
// detailed terminal draws when flying from the remote north runway.
a.updateCampusVisibility({x:-850,z:-2400,y:90},1230);assert(!a.detail.visible);a.updateCampusVisibility({x:-796,z:-540,y:4},850);assert(a.detail.visible)
for(const p of AIRPORT_WEST_SERVICE)assert(!a.canWalk(p.x,p.z)&&!taxiSurface(p.x,p.z),'grounded scenic service building is a real obstacle separate from taxi surface')
for(const p of [{x:-2900,z:-1000},{x:-1200,z:-3000}]){assert(airportTerrainExtension(p.x,p.z));a.updateCampusVisibility({...p,y:120},1230);a.root.updateMatrixWorld(true);ray.set(new THREE.Vector3(p.x,10,p.z),down);ray.far=12;assert(ray.intersectObject(a.campus.skirt,true).some(h=>Math.abs(h.point.y-worldGroundHeight(p.x,p.z))<.7),'actual neighbouring extension terrain')}
// Drive the same aircraft to the far threshold before takeoff, then return
// smoothly from new extended airspace using the established autopark logic.
const h=newJet();for(let i=0;i<2100;i++)stepJet(h,1,0,0,1/60);assert(h.landed&&h.z<-2200&&h.speed>25,'new runway physically driveable for more than old 560m')
for(let i=0;i<120;i++)stepJet(h,1,0,1,1/60);assert(!h.landed&&h.y>AIRPORT_Y+6,'manual lift on north runway extension')
for(const start of [h,{...newJet(),x:-2375,z:-2350,y:170,heading:-1.8,speed:42,landed:false,stage:'flight'}]){parkJet(start);let ended=false;for(let i=0;i<24000;i++){const prev={...start};stepJet(start,0,0,0,1/60);assert(Math.hypot(start.x-prev.x,start.z-prev.z)<=1.25,'return flight never teleports');if(start.landed)assert(taxiSurface(start.x,start.z,3));if(canExitJet(start)&&!start.parking){ended=true;break}}assert(ended,'autopark from expanded airport airspace')}
a.release();assert(!a.campus.root.parent)
// Verify a real player walks from the unchanged airport metro arrival to the
// far western plaza on the actual controller collision and support surfaces.
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
THREE.TextureLoader.prototype.load=()=>new THREE.Texture()
const player=new THREE.Vector3(),avatar={root:new THREE.Group()},city=new THREE.Group(),c=createTransportController({scene:city,player,avatar,notify(){},stop(){},restoreWalking(){},onState(){},walkTo(){return false}})
assert(c.teleportTo('airport'));const start=[player.x,player.z],exit=[-740,-480]
const route=findGroundRoute(start,exit,c.walkable,.65);assert(route.length,'real metro exit connects to south airport walkway')
const waypoints=[...route,[-1160,-480],[-1160,-650],[-1120,-650],[-1120,-2200],[-2500,-2200]]
let distanceWalked=0
for(const target of waypoints){for(let i=0;i<10000;i++){const dx=target[0]-player.x,dz=target[1]-player.z,d=Math.hypot(dx,dz);if(d<.025)break;const n=Math.min(1,.7/d),prev=player.clone();sweepFootMovement(player,dx*n,dz*n,c.walkableAirportMovement,()=>{player.y=c.onFootHeight(player.x,player.z)});distanceWalked+=Math.hypot(player.x-prev.x,player.z-prev.z);if(Math.hypot(player.x-prev.x,player.z-prev.z)<.001)throw new Error('Actual airport controller blocked at '+player.x+','+player.z+' towards '+target);assert(Math.abs(player.y-AIRPORT_Y)<(Math.hypot(player.x-AIRPORT_STATION.spawn[0],player.z-AIRPORT_STATION.spawn[1])<12?.17:.025),'ground '+player.x+','+player.z+' y='+player.y);c.afterWalk()}}
assert(Math.hypot(player.x+2500,player.z+2200)<.05&&distanceWalked>2800&&c.zone==='airport','real boosted walking sweep across campus, no teleport')
c.release();console.log('PASS actual 999.27 acre campus, extended north runway, regional clearance, physical western taxi/apron, streamed ground and old-terminal return with '+maxTiles+'/'+AIRPORT_GROUND_TILES.length+' maximum ground tiles, '+maxSkirt+' skirt tiles.')
