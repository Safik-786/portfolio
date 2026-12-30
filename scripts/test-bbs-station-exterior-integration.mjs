import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBS_FACADE_COLUMNS,bbsStationExteriorBlocks} from '../src/three-world/intercity/bbsStationExterior.js'
import {makeIntercityRailYard} from '../src/three-world/intercity/intercityStationGeometry.js'
import {privateTerminalSurface} from '../src/three-world/intercity/privateTerminalVisit.js'
import {INTERCITY_TERMINAL_FORECOURT,INTERCITY_HALL_COUNTERS,intercityTicketNearby,intercityYardWalkable,INTERCITY_PLATFORM_HEIGHT} from '../src/three-world/intercity/intercityStationLayout.js'
import {bbsTerminalWorld,bbsPublicRailTerminalSurface,bbsStationRoadContains,BBS_STATION_CONNECTOR_POINTS,BBS_ACCESS_Y} from '../src/three-world/intercity/bbsStationRoad.js'
import {RAIL_GATE_OUTER_Z,RAIL_GATE_INNER_Z} from '../src/three-world/intercity/intercityFareAccess.js'
globalThis.document={createElement:()=>({width:512,height:256,getContext:()=>new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})}
const yard=makeIntercityRailYard({name:'Bhubaneswar Railway Station',parked:false,terminal:true})
yard.root.updateMatrixWorld(true)
assert(yard.exterior?.root.parent===yard.root)
for(const phrase of ['Sandstone wing masonry','Flowing projecting canopy skin','Blue glass curtain wall panel','Branching structural column · connected main stem','Bhubaneswar Railway Station · bilingual departure facade','Side forecourt terraced base face','Massive sandstone-clad canopy column pier','Large curved temple-shaped heritage relief','Large tiered temple-shaped heritage relief'])assert(yard.root.getObjectByName(phrase),phrase)
assert(yard.signs.some(g=>g.name==='PLATFORMS 1–4'))
assert(yard.counterStaff&&yard.fareGates.length===6)
assert(intercityTicketNearby(-17,-24.9,.24,true))
for(const x of [-6.25,0,6.25]){
 const ray=new THREE.Raycaster(new THREE.Vector3(x,1.95,13),new THREE.Vector3(0,0,-1));assert(!ray.intersectObject(yard.exterior.root,true).some(h=>h.distance<24),'entrance aperture collision clear')
 for(let z=16;z>=-31;z-=.2)assert(intercityYardWalkable(x,z,.24,true))
}
const center=bbsTerminalWorld(0,15.8);assert(bbsStationRoadContains(center.x,center.z,.24));assert(BBS_STATION_CONNECTOR_POINTS.length>8)
assert.equal(INTERCITY_TERMINAL_FORECOURT.height,BBS_ACCESS_Y)
for(const p of BBS_FACADE_COLUMNS){assert(bbsStationExteriorBlocks(p.x,p.z,.24));assert.equal(privateTerminalSurface(p.x,p.z,.24,.24,'BBS'),null);assert.equal(privateTerminalSurface(p.x,p.z,.24,.24,'NAND'),.24);const q=bbsTerminalWorld(p.x,p.z);assert.equal(bbsPublicRailTerminalSurface(q.x,q.z,.24),null,'station pier blocks canonical visitor floor')}
assert.equal(bbsPublicRailTerminalSurface(center.x,center.z,.24),BBS_ACCESS_Y,'canonical gate stays open')
const controlPuri=makeIntercityRailYard({name:'Grand Central Railway · Puri',parked:false,terminal:true}),nand=makeIntercityRailYard({name:'NANDANKANAN PARK ACCESS · VIRTUAL STATION',parked:false,terminal:true})
assert(!controlPuri.exterior&&!nand.exterior,'other station appearances unchanged')
assert(!controlPuri.root.getObjectByName('Sandstone wing masonry')&&!nand.root.getObjectByName('Sandstone wing masonry'))
for(const a of [controlPuri,nand,yard])a.release()
assert(!yard.exterior.root.parent)
console.log('BBS exterior integrated in shared railway yard; actual entrance doors, ticket desks/scanners, local walk access and public road preserved; Puri/NAND unchanged PASS')
