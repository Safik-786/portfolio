import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {REGIONAL_RAIL_LENGTH,REGIONAL_RAIL_STATIONS} from '../src/three-world/regional/regionalRailwayRoute.js'
import {BBS_NAND_RAIL_END,BBS_NAND_RAIL_STATIONS,bbsNandRailAt} from '../src/three-world/regional/nandankananRailRoute.js'
import {createPrivateRailDrive} from '../src/three-world/intercity/privateRailDrive.js'
import {railDisplayChainage,railDisplayLeg,railDisplayRemaining} from '../src/three-world/intercity/railDistanceDisplay.js'
const [puri,sil,pipili,dhauli,bbs]=REGIONAL_RAIL_STATIONS
const near=(a,b,e=.001)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`)
near(railDisplayChainage(puri.distance),0);near(railDisplayChainage(sil.distance),16170);near(railDisplayChainage(bbs.distance),62611)
near(railDisplayLeg(bbs.distance,puri.distance,sil.distance).distance,46441)
near(railDisplayLeg(bbs.distance,BBS_NAND_RAIL_END).total,BBS_NAND_RAIL_END-bbs.distance)
assert.equal(railDisplayLeg(bbs.distance,BBS_NAND_RAIL_END).kind,'game-distance')
const d=createPrivateRailDrive(),s=d.state
function advanceUntil(predicate,cap=16000){let prev=s.physicalSpeed;for(let i=0;i<cap;i++){if(predicate())return;d.update(.1,{throttle:1});assert.ok(s.physicalSpeed>=0);assert.ok(prev-s.physicalSpeed<2.1*.1+.25,'smooth rather than snapping to stop');prev=s.physicalSpeed}assert.fail('condition not reached')}
function approach(code){let lastGap=Infinity;for(let i=0;i<16000;i++){const p=d.stationPrompt();if(p){assert.equal(p.code,code);const station=REGIONAL_RAIL_STATIONS.find(t=>t.code===code);const gap=railDisplayRemaining(s.distance,station.distance);assert.ok(gap<=2000&&gap>1800);assert.ok(lastGap>2000);return}const station=REGIONAL_RAIL_STATIONS.find(t=>t.code===code);lastGap=railDisplayRemaining(s.distance,station.distance);d.update(.1,{throttle:1})}assert.fail('prompt not reached')}
assert(!d.stationPrompt());assert(!d.chooseStation('SIL','stop'))
approach('SIL');assert(d.chooseStation('SIL','stop'));assert(!d.stationPrompt());assert(!d.chooseStation('SIL','skip'))
advanceUntil(()=>s.phase==='stationStop');near(s.distance,sil.distance);assert.equal(s.station,'SIL');assert.equal(s.physicalSpeed,0);assert(!d.canDisembark());assert.equal(s.stationStops,1)
for(let i=0;i<80;i++)d.update(.1,{throttle:1});assert.equal(s.phase,'stationStop','held throttle must be released')
d.update(.1);d.update(.1,{throttle:1});assert.notEqual(s.phase,'stationStop')
approach('PIPILI');assert(d.chooseStation('PIPILI','skip'));assert(!d.stationPrompt());assert.equal(d.nextStation().code,'DHAULI')
approach('DHAULI');assert(d.chooseStation('DHAULI','skip'));advanceUntil(()=>s.phase==='arrived');assert.equal(s.station,'BBS');assert.equal(s.stationStops,2)
assert(!d.chooseStation('BBS','skip'));assert(d.continueJourney());assert.equal(d.nextStation().code,'NAND');assert(!d.stationPrompt())
advanceUntil(()=>s.phase==='arrived');assert.equal(s.station,'NAND');assert(!d.chooseStation('NAND','skip'));assert(d.turnAround());assert.equal(d.nextStation().code,'BBS')
advanceUntil(()=>s.phase==='arrived');assert.equal(s.station,'BBS');assert(d.continueJourney());approach('DHAULI');assert(d.chooseStation('DHAULI','stop'));advanceUntil(()=>s.phase==='stationStop');near(s.distance,dhauli.distance)
assert.equal(s.direction,-1);assert.equal(s.physicalSpeed,0)
const vite=await createServer({server:{middlewareMode:true,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'})
try{
 const {default:Hud}=await vite.ssrLoadModule('/src/three-world/PrivateRailDriverHud.jsx')
 const {default:Map}=await vite.ssrLoadModule('/src/three-world/OdishaOverview.jsx');const commands={current:{}}
 const pos=bbsNandRailAt(sil.distance-150)
 const html=renderToStaticMarkup(createElement(Hud,{transport:{zone:'intercityDriver',intercityMap:pos,intercityNextCode:'SIL',intercityNext:'Sakhigopal',intercityDistance:0,intercityTotal:REGIONAL_RAIL_LENGTH,intercityDisplayDistance:0,intercityDisplayTotal:62611,intercityDistanceKind:'route-equivalent',privateRailStationPrompt:{code:'SIL',name:'Sakhigopal'}},commands,mobile:true}))
 assert.match(html,/62\.6 km left/);assert.match(html,/private-rail-station-prompt/);assert.match(html,/>Stop<\/button>/);assert.match(html,/>Skip<\/button>/);assert.match(html,/data-station-code="SIL" data-next="true"/);assert.match(html,/live-train-map-icon/)
 const refPos=bbsNandRailAt(BBS_NAND_RAIL_STATIONS[2].distance)
 const map=renderToStaticMarkup(createElement(Map,{position:refPos,driver:true,mode:'rail',nextRailCode:'NAND',compact:false}))
 assert.match(map,/rail-reference-marker/);assert.match(map,/reference only/);assert.match(map,/data-station-code="NAND" data-next="true"/)
 const terminal=renderToStaticMarkup(createElement(Hud,{transport:{zone:'intercityDriver',intercityPhase:'arrived',intercityNextCode:'BBS',intercityNext:'Bhubaneswar',intercityMap:bbsNandRailAt(bbs.distance),intercityDisplayDistance:62611,intercityDisplayTotal:62611,privateRailCanContinue:true,privateRailContinueTarget:'Nandankanan'},commands,mobile:true}))
 assert.doesNotMatch(terminal,/private-rail-station-prompt/);assert.match(terminal,/0\.0 km left/);assert.match(terminal,/Continue to Nandankanan/)
}finally{await vite.close()}
console.log('PASS official-equivalent rail display, two-km decision windows, smooth stops, skip once, reverse route, terminal safety, virtual extension, distinct station map pins and neutral HUD')
