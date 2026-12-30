import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_CENTERLINE} from '../src/three-world/regional/regionalRailwayRoute.js'
import {MAPPED_RAIL_LENGTH,MAPPED_RAIL_FORK,MAPPED_RAIL_MERGE,MAPPED_RAIL_COMMON_BBS,MAPPED_RAIL_STATIONS,MAPPED_RAIL_BRIDGES,mappedRailAt,mappedRailDisplayChainage} from '../src/three-world/regional/mappedRailwayRoute.js'
import {extendedRailPose} from '../src/three-world/intercity/intercityJourney.js'
import {createPrivateRailDrive} from '../src/three-world/intercity/privateRailDrive.js'
import {createPrivateRailRide} from '../src/three-world/intercity/privateRailRide.js'
import {makeRailwayTile,createRegionalRailStreamer} from '../src/three-world/intercity/regionalRailGeometry.js'
import {MAPPED_RAIL_GEOMETRY,makeRailSwitchPreview} from '../src/three-world/intercity/mappedRailGeometry.js'
import {keyAction} from '../src/three-world/keyboardControls.js'
const near=(a,b,e=.0001)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
const compare=(p,q)=>{near(p.x,q.x);near(p.z,q.z);near(p.tx,q.tx);near(p.tz,q.tz)}
assert.ok(MAPPED_RAIL_LENGTH>REGIONAL_RAIL_LENGTH*2)
for(const dir of [1,-1])for(const track of [0,1,2]){
 for(const d of [-120,0,50,180,300,760,900])compare(mappedRailAt(d,track,dir),extendedRailPose(d,track,dir))
 for(const d of [-120,-180,-60,0,100,120])compare(mappedRailAt(MAPPED_RAIL_LENGTH+d,track,dir),extendedRailPose(REGIONAL_RAIL_LENGTH+d,track,dir))
}
let old=mappedRailAt(0)
for(let d=5;d<MAPPED_RAIL_LENGTH;d+=5){const p=mappedRailAt(d);assert.ok(Math.abs(Math.atan2(Math.sin(p.heading-old.heading),Math.cos(p.heading-old.heading)))<.12,'smooth track at '+d);old=p}
assert.deepEqual(MAPPED_RAIL_STATIONS.map(s=>s.code),['PURI','SIL','DEG','KUR','RTN','LGTR','BBS'])
for(const s of MAPPED_RAIL_STATIONS)near(mappedRailDisplayChainage(s.distance),s.officialDistanceKm*1000)
const p=mappedRailAt(MAPPED_RAIL_FORK+100),q=extendedRailPose(MAPPED_RAIL_FORK+100,1);assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>10)
const d=createPrivateRailDrive(),s=d.state
for(let i=0;i<60;i++)d.update(.1,{throttle:1})
const before=d.route.pose(s.distance,0);assert(d.selectRoute('mapped'));assert.equal(d.route.id,'mapped');compare(d.route.pose(s.distance,0),before)
function advance(predicate){for(let i=0;i<40000;i++){if(predicate())return;d.update(.15,{throttle:1})}assert.fail('did not advance')}
advance(()=>d.stationPrompt()?.code==='SIL')
assert(d.route.remaining(s.distance,d.nextStation().distance)<=2000);assert(d.chooseStation('SIL','stop'));advance(()=>s.phase==='stationStop');near(s.distance,MAPPED_RAIL_STATIONS[1].distance);near(s.physicalSpeed,0)
for(let i=0;i<30;i++)d.update(.1);d.update(.1,{throttle:1});advance(()=>s.distance>5000)
assert(d.selectRoute('compact'));assert.equal(d.route.id,'mapped');assert.equal(d.pendingRoute,'compact');assert(d.selectRoute('mapped'));assert.equal(d.pendingRoute,null)
advance(()=>s.phase==='arrived');assert.equal(s.station,'BBS');near(s.distance,MAPPED_RAIL_LENGTH);near(d.displayLeg.total,62611);assert(d.turnAround());advance(()=>d.stationPrompt()?.code==='LGTR');assert(d.chooseStation('LGTR','skip'));advance(()=>s.phase==='arrived');assert.equal(s.station,'PURI')
assert(d.selectRoute('compact'));assert.equal(d.route.id,'mapped');assert(d.turnAround());assert.equal(d.route.id,'compact');near(s.distance,0);advance(()=>s.phase==='arrived');assert.equal(s.station,'BBS');near(s.distance,REGIONAL_RAIL_LENGTH)
const bridge=MAPPED_RAIL_BRIDGES[0],tile=makeRailwayTile(Math.floor((bridge.start+bridge.end)/2/512),undefined,MAPPED_RAIL_GEOMETRY)
assert.ok(tile.children.some(o=>o.name==='river'));assert.ok(tile.children.some(o=>o.name==='bridgeSteel'));assert.ok(tile.children.some(o=>o.name==='rail'))
const scene=new THREE.Group(),stream=createRegionalRailStreamer(scene,MAPPED_RAIL_GEOMETRY);stream.update(bridge.start+200);assert.ok(stream.activeTiles.length<=8);stream.release()
const switches=makeRailSwitchPreview(scene);switches.update('compact',mappedRailAt(MAPPED_RAIL_FORK),{x:0,z:0});assert(scene.children.some(o=>o.name.includes('mapped-puri')&&o.visible));switches.release()
const ride=createPrivateRailRide(scene);assert(ride.selectRoute('mapped'));assert.equal(ride.status().privateRailRoute,'mapped')
Object.assign(ride.drive.state,{distance:MAPPED_RAIL_LENGTH,phase:'arrived',station:'BBS',speed:0,physicalSpeed:0})
assert(ride.disembark());assert.equal(ride.foot.code,'BBS');assert(ride.boardReturn());for(let k=0;k<160&&ride.foot;k++)ride.update(.05);assert(!ride.foot);assert(ride.continueJourney());assert.equal(ride.status().intercityDestination,'NAND');ride.release()
assert.equal(keyAction('m','privateRail'),'switchRailRoute')
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{const {default:Hud}=await vite.ssrLoadModule('/src/three-world/PrivateRailDriverHud.jsx'),{default:Map}=await vite.ssrLoadModule('/src/three-world/OdishaOverview.jsx')
 const loc=mappedRailAt(MAPPED_RAIL_STATIONS[3].distance-400);const map=renderToStaticMarkup(createElement(Map,{position:loc,mode:'rail',driver:true,railRoute:'mapped',nextRailCode:'KUR',compact:true}))
 assert.match(map,/odisha-mapped-rail/);assert.match(map,/data-station-code="KUR" data-next="true"/);assert.match(map,/Khurda Road/)
 const hud=renderToStaticMarkup(createElement(Hud,{commands:{current:{}},transport:{privateRailRoute:'mapped',privateRailPendingRoute:'compact',intercityMap:loc,intercityNextCode:'KUR',intercityNext:'Khurda Road'},mobile:true}));assert.match(hud,/Choose railway route/);assert.match(hud,/Route change queued/)
}finally{await vite.close()}
console.log('PASS independent long OSM-derived rail, shared physical switches, smooth curves, real stations, both directions, queued switching without teleport, bridge/scenery streaming, BBS and Nandankanan integration, map and keyboard')
