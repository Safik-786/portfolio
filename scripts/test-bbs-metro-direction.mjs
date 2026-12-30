import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_METRO_STATIONS as stations,bbsMetroPoint,BBS_METRO_PLATFORM_Y} from '../src/three-world/regional/bbsCityTransitLayout.js'
import {bbsMetroRunDistance,bbsMetroServicePoint} from '../src/three-world/regional/bbsMetroFleet.js'
import {bbsStationBoard} from '../src/three-world/regional/bbsMetroStation.js'
import {createBbsCityTransit} from '../src/three-world/regional/bbsCityTransit.js'
for(const s of stations)for(const track of [0,1]){
 const center=bbsMetroServicePoint(bbsMetroRunDistance(s.distance,track),track),middle=bbsMetroServicePoint(bbsMetroRunDistance(s.distance,track)-6,track),board=bbsStationBoard(s,track)
 const forward=[Math.sin(center.heading),Math.cos(center.heading)],base=bbsMetroPoint(s.distance,track),dot=forward[0]*Math.sin(base.heading)+forward[1]*Math.cos(base.heading)
 assert.equal(Math.sign(dot),track===0?1:-1,'train actually faces service direction')
 const localX=(board.x-middle.x)*Math.cos(middle.heading)-(board.z-middle.z)*Math.sin(middle.heading)
 const localZ=(board.x-middle.x)*Math.sin(middle.heading)+(board.z-middle.z)*Math.cos(middle.heading)
 assert(Math.abs(localX-2.4)<.15&&Math.abs(localZ)<.15,'designated doorway physically aligns '+s.id+' track '+track)
}
const root=new THREE.Group(),t=createBbsCityTransit(root,{districts:false})
let current=stations[0],observer=current.anchor
const wait=(check,label,max=7000)=>{for(let i=0;i<max;i++){t.update(.15,{x:observer.x,z:observer.z},observer);const s=t.status(observer);if(check(s))return s}throw Error('Timeout '+label+' '+JSON.stringify(t.status(observer)))}
function go(destination,track){
 assert(t.board(observer));wait(s=>s.platformReady,'lift to platform')
 assert(t.buy('metro',destination.id,observer));let s=wait(s=>s.canScan,'ticket ready')
 assert.equal(s.ticket.plan.track,track)
 assert(t.metroWayfindingStatus()?.visible&&t.metroWayfindingStatus()?.id.startsWith('bbs-metro-scan-'),'ticket arrow points to physical scanner')
 assert(t.scan(observer));s=wait(s=>s.canBoard,'correct platform & actual train arrive')
 assert(s.metroWaitingAtPlatform&&s.metroTrack===track+1)
 assert(t.metroWayfindingStatus()?.visible&&t.metroWayfindingStatus()?.id.startsWith('bbs-metro-board-'))
 const assigned=s.ticket.plan
 assert(t.board(observer));let seen=[]
 for(let i=0;i<7500;i++){t.update(.15,{x:observer.x,z:observer.z},observer);s=t.status(observer);if(s.station!==seen.at(-1))seen.push(s.station);if(s.phase==='arrived'&&s.canExit)break}
 assert(s.phase==='arrived'&&s.canExit,'genuine destination arrival')
 if(Math.abs(destination.index-current.index)===1)assert(seen.every(n=>n===current.name||n===destination.name),'no detour through opposite stations '+seen)
 assert(t.exit());wait(()=>!t.riding,'walk/lift street exit');const a=t.takeArrival();assert.equal(a.stationId,destination.id)
 current=destination;observer=a;console.log('BBS trip',assigned.origin,'→',assigned.destination,'Track',track+1,'stops',seen)
}
t.update(.15,{x:observer.x,z:observer.z},observer)
go(stations[3],0);go(stations[4],0);go(stations[3],1)
t.release();assert.equal(root.children.length,0)
console.log('BBS consecutive 1→4→5→4 actual timed departure, paid crossing, platform arrow and forward/reverse body alignment PASS')
