import assert from 'node:assert/strict'
import * as THREE from 'three'
import {createAirportWayfinding} from '../src/three-world/airportWayfinding.js'
// A blocked straight line must yield a visible arrow aimed around a real
// obstruction, not through it. Movement refreshes only when it must.
const scene=new THREE.Group(),player=new THREE.Vector3(0,2,0)
const allowed=(x,z,r)=>!(x>2-r&&x<5+r&&z>-2-r&&z<2+r)
const guide=createAirportWayfinding(scene,allowed,()=>2)
const target={id:'scanner',point:[8,0],label:'Scanner',radius:.7}
guide.update(target,player,.016)
const first=guide.status()
assert(first.visible&&first.route.length>1&&Math.abs(first.next[1])>1,'routes around wall')
assert.equal(scene.getObjectByName('Collision-aware airport direction arrow').visible,true)
for(let i=0;i<60;i++)guide.update(target,player,.016)
assert.equal(guide.status().revision,first.revision,'no replan while standing on route')
player.set(first.next[0],2,first.next[1]);guide.update(target,player,.016)
assert.notDeepEqual(guide.status().next,first.next,'progress to next waypoint')
player.set(8,2,0);guide.update(target,player,.016)
assert.equal(scene.getObjectByName('Collision-aware airport direction arrow').visible,false)
assert.equal(scene.getObjectByName('Airport step destination marker').visible,true)
guide.update(null,player,.016);assert(!guide.root.visible)
guide.release();assert(!scene.getObjectByName('Airport live wayfinding'))
console.log('Airport wayfinding: safe bend, single arrow, no framewise pathfinding, waypoint progression, destination marker and disposal PASS')
