import assert from 'node:assert/strict'
import {FLEET_SERVICES} from '../src/three-world/metroFleetTimetable.js'
import {puriMetroOptions,puriMetroTicketPlan,linearMetroTicketPlan} from '../src/three-world/metroRouteChoice.js'
import {BBS_METRO_TIMETABLE} from '../src/three-world/regional/bbsMetroFleet.js'
for(let from=0;from<8;from++)for(let to=0;to<8;to++)if(from!==to){
 const options=puriMetroOptions(from,to)
 assert.equal(options.length,2)
 assert(options[0].duration<=options[1].duration)
 for(const p of options){assert.equal(p.stops.at(-1),to);assert(p.distance>0&&p.fare>0);assert(p.stops.every(s=>s!==from))}
}
for(const [a,b,track] of [[0,3,0],[3,4,0],[4,3,1],[4,5,0],[5,4,1]]){
 const p=puriMetroTicketPlan(a,b);assert.equal(p.track,track)
 if(Math.abs(a-b)===1)assert.equal(p.stops.length,1)
 const unavailable=[true,true];unavailable[track]=false
 assert.equal(puriMetroTicketPlan(a,b,{available:unavailable}).track,track)
 assert.equal(puriMetroTicketPlan(a,b,{available:unavailable}).available,false)
 const alternate=puriMetroTicketPlan(a,b,{available:unavailable,alternate:true});assert.notEqual(alternate.track,track);assert(alternate.duration>=p.duration);assert(alternate.available)
}
for(const line of BBS_METRO_TIMETABLE)for(let i=0;i<line.stops.length-1;i++){
 const from=line.stops[i],to=line.stops[i+1],p=linearMetroTicketPlan(BBS_METRO_TIMETABLE,from.id,to.id)
 assert.equal(p.track,line.track);assert.deepEqual(p.stops,[to.id]);assert(p.duration>0&&p.distance>0)
}
console.log('Measured dual metro route selection, same ticket direction, short 4→5/5→4, explicit longer alternative, BBS terminal directional path and simulated fare PASS')
