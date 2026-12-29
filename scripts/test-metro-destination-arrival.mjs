import assert from 'node:assert/strict'
import {makeMetroTransit,buyMetroTicket,useMetroGate,requestMetroTrain,metroTrainEta,metroCanBoard,boardMetro,stepMetroTransit} from '../src/three-world/metroTransit.js'
const s=makeMetroTransit(),station=1,destination=4
assert(!buyMetroTicket(s,station,station),'must choose a different destination')
assert(buyMetroTicket(s,station,destination));assert.equal(s.ticket.destination,destination)
assert.equal(metroTrainEta(s,station),null,'no forecast until dispatch')
assert(useMetroGate(s,station));assert(requestMetroTrain(s,station))
let elapsed=0,initialEstimate=metroTrainEta(s,station),lastEstimate=initialEstimate
assert(initialEstimate>10)
for(let i=0;i<7200&&!metroCanBoard(s,station);i++){
 stepMetroTransit(s,.1);elapsed+=.1
 if(i%10===0){const n=metroTrainEta(s,station);assert(n===null||n<=lastEstimate+2,'forecast converges instead of jumping');lastEstimate=n}
}
assert(metroCanBoard(s,station));assert.equal(metroTrainEta(s,station),0)
assert(Math.abs(initialEstimate-elapsed)<3,`forecast ${initialEstimate}, actual ${elapsed}`)
assert(!boardMetro(s,station,{destination:3}),'cannot change issued destination at board')
assert(boardMetro(s,station));assert.equal(s.destination,destination)
console.log('Destination ticket, scan-triggered real countdown, correct station boarding and ticket-locked destination PASS')
