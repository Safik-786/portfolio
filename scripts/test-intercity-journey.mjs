import assert from 'node:assert/strict'
import {createIntercityJourney} from '../src/three-world/intercity/intercityJourney.js'
for(const type of ['blue','vande'])for(const [from,to] of [['PURI','BBS'],['BBS','PURI']]){
 const j=createIntercityJourney(type,from,to);assert(!j.canExit());j.move(-.48,0);assert(j.canExit());j.move(1.33,0);j.move(0,2.4)
 if(type==='blue'){j.move(.53-j.state.local.x,0);assert(j.choose('sleep'));assert(j.state.furniture);assert(!j.move(0,3));assert(j.choose())}
 j.start();let t=0,previous=j.state.distance,stops=[]
 for(;t<900;t+=.1){j.update(.1);const s=j.state;assert(s.distance>=0&&s.distance<=s.trip.length+.01);assert(s.trip.direction*(s.distance-previous)>=-.001);if(s.speed>0)assert.equal(s.doors,0);previous=s.distance
  if(s.phase==='opening'&&!stops.includes(s.station.code))stops.push(s.station.code)
  if(s.finished)break}
 assert(j.state.finished);assert.equal(j.state.station.code,to);assert.equal(stops.length,4);assert(t<150)
 console.log(type,from,to,Math.ceil(t)+'s',stops.length+' arrivals')
}
