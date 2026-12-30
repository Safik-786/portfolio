import assert from 'node:assert/strict'
import {RAIL_BRIDGES,railBridgeAt,railBridgeMix,railBridgeSegments} from '../src/three-world/intercity/railBridgeLayout.js'
import {REGIONAL_RAIL_TILE_LENGTH,REGIONAL_RAIL_STATIONS,regionalRailwayAt} from '../src/three-world/regional/regionalRailwayRoute.js'
import {makeRailwayTile} from '../src/three-world/intercity/regionalRailGeometry.js'
import {intercitySoundState,makeSoundBuffer} from '../src/three-world/worldAudio.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
for(const bridge of RAIL_BRIDGES){
 assert.equal(bridge.end-bridge.start,1000)
 assert(REGIONAL_RAIL_STATIONS.every(s=>s.distance<bridge.start||s.distance>bridge.end))
 assert.equal(railBridgeMix(bridge.start-1),0);assert.equal(railBridgeMix(bridge.start),0);assert.equal(railBridgeMix(bridge.start+10),10/12)
 assert.equal(railBridgeMix((bridge.start+bridge.end)/2),1);assert.equal(railBridgeMix(bridge.end),0)
 const split=railBridgeSegments(bridge.start-20,bridge.start+20)
 assert.equal(split.length,2);assert.equal(split[0].bridge,null);assert.equal(split[1].bridge,bridge)
 const tile=makeRailwayTile(Math.ceil(bridge.start/REGIONAL_RAIL_TILE_LENGTH))
 assert(tile.getObjectByName('river'),'visible river beneath bridge');assert(tile.getObjectByName('concrete'),'solid deck and piers')
 assert(!tile.getObjectByName('soil'),'no solid terrain fills the water crossing')
 const water=tile.getObjectByName('river');assert(Array.from(water.geometry.attributes.position.array).filter((_,i)=>i%3===1).every(y=>Math.abs(y-bridge.waterY)<1e-5))
 for(const d of [bridge.start,bridge.start+500,bridge.end])for(const tr of [0,1,2])assert(Number.isFinite(regionalRailwayAt(d,tr).heading))
 assert.equal(railBridgeAt(bridge.end+1),null)
}
const normal=intercitySoundState({type:'blue',speed:20,phase:'moving',bridge:0}),hollow=intercitySoundState({type:'blue',speed:20,phase:'moving',bridge:1})
assert.equal(normal.bridge,0);assert(hollow.bridge>0);assert.equal(intercitySoundState({type:'blue',speed:0,bridge:1}).bridge,0)
const clack=makeSoundBuffer('railBridge',8000);assert(clack.every(Number.isFinite));assert(clack.some(x=>Math.abs(x)>.05));assert.notDeepEqual(clack,makeSoundBuffer('railClick',8000))
console.log('PASS two continuous one-kilometre river bridges, no terrain obstruction, correct track coordinates, smooth resonance on moving trains and no bridge sound when stopped')
