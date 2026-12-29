import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createTransportController} from '../src/three-world/transportController.js'
import {METRO_STATIONS} from '../src/three-world/metroLayout.js'
import {TEMPLE_DROP_OFF,TEMPLE_FRONT_GATE} from '../src/three-world/templeSiteLayout.js'
import {DISTRICT_DEFINITIONS} from '../src/three-world/districtLayout.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)})})}
const scene=new THREE.Group(),player=new THREE.Vector3(),avatar={root:new THREE.Group()}
let ui={},time=0
const t=createTransportController({scene,player,avatar,notify(){},stop(){},restoreWalking(){},onState:v=>ui=v,walkTo(end){assert(t.walkable(...end));player.x=end[0];player.z=end[1];return true}})
for(const s of METRO_STATIONS){assert(t.teleportTo('station:'+s.id),s.name);assert.equal(ui.stationId,s.id);assert.equal(t.zone,'platform');assert(t.walkable(player.x,player.z,.25));assert(Math.abs(player.y-s.y)<1e-6)}
for(const d of DISTRICT_DEFINITIONS.filter(d=>d.id!=='coastal')){assert(t.teleportTo('landmark:'+d.id),d.title);assert.equal(t.zone,'street');assert(t.walkable(player.x,player.z,.25))}
assert(t.teleportTo('airport'));assert.equal(t.zone,'airport');assert(t.walkable(player.x,player.z))
assert(t.clearZone());assert.equal(t.zone,null)
for(let z=TEMPLE_DROP_OFF.z;z>=TEMPLE_FRONT_GATE.z;z-=.25)assert(t.outdoorWalkable(TEMPLE_DROP_OFF.x,z,.25),'driver can walk from drop-off to temple entrance: '+z)
assert(t.teleportTo('station:tower'));t.metroBackToRoof();assert.equal(t.afterWalk(),true);assert.equal(t.zone,null)
assert(t.teleportTo('station:tower'));t.requestMetroDrive();t.step(.25,{},time+=250);assert.equal(t.zone,'train')
assert.equal(t.teleportTo('landmark:temple'),false,'cannot vanish while seated in the train')
assert.equal(t.clearZone(),false)
t.release()
console.log('All eight station fast-travel destinations, all landmarks, airport, safe roof exit and occupied vehicle guard PASS')
