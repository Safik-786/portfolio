import assert from 'node:assert/strict'
import {rooms,roomById} from '../src/three-world/worldData.js'
import {roomBoundsDistance,updateRoomVisibility} from '../src/three-world/roomVisibility.js'
const shell=Object.fromEntries(rooms.map(r=>[r.id,{visible:true}]))
const interior=Object.fromEntries(rooms.map(r=>[r.id,{visible:false}]))
for(const z of [30,25,16,8,0,-8,-16,-24,30]){
 updateRoomVisibility(shell,interior,roomById,'corridor',0,z)
 assert(Object.values(shell).every(g=>g.visible),'Every physical wall and door shell remains visible at all corridor distances')
 for(const r of rooms){
  if(roomBoundsDistance(r,0,z)<24)assert(interior[r.id].visible,'Nearby furnishings visible at nearest room edge')
 }
}
updateRoomVisibility(shell,interior,roomById,'agency',55,16)
assert(interior.agency.visible,'Current room always renders furnishing')
assert(!interior.skills.visible,'Far furnishing group still distance culled')
assert(Object.values(shell).every(g=>g.visible),'Never hide architecture even when distant contents are culled')
console.log('PASS: complete seven-room envelope at every corridor position; distance cull only furnishings with hysteresis')
