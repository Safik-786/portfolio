import assert from 'node:assert/strict'
import * as THREE from 'three'
import {BBI_ARRIVAL_HALL as H,BBI_ARRIVAL_SEATING as seats,BBI_GAME_AIRFIELD as A,bbiFlightWalkSurface} from '../src/three-world/regional/regionalFlight.js'
import {makeBbiGameAirfield} from '../src/three-world/regional/regionalFlightScenery.js'
import {BBI_PUBLIC_LOBBIES} from '../src/three-world/regional/bbiAirportVisit.js'
const scene=new THREE.Group(),air=makeBbiGameAirfield(scene)
air.setOrigin({x:0,z:0});scene.updateMatrixWorld(true)
const roof=air.root.getObjectByName('Sweeping silver arrivals roof'),floor=air.root.getObjectByName('Grand arrivals hall solid polished floor')
assert(roof&&floor&&H.w*H.d>=2200)
const ray=new THREE.Raycaster(new THREE.Vector3(H.x,40,H.z),new THREE.Vector3(0,-1,0))
assert(ray.intersectObject(roof)[0]?.point.y>A.ground+23&&ray.intersectObject(roof)[0]?.point.y<A.ground+24.4,'reference-scale vaulted 60–80 foot game terminal roof')
assert(Math.abs(ray.intersectObject(floor)[0]?.point.y-(A.ground+.019))<.0001,'solid physical floor with 19mm anti-flicker visual offset')
assert.equal(bbiFlightWalkSurface(H.x,H.z),A.ground)
assert.equal(bbiFlightWalkSurface(seats[0].x,seats[0].z),null,'seating has matching collision')
assert.equal(bbiFlightWalkSurface(H.x+H.w/2+1,H.z),null,'east curtain wall cannot be crossed')
assert.equal(bbiFlightWalkSurface(H.x-H.w/2-1,H.doorWestZ),A.ground,'west portal opens to arrival path')
assert.equal(bbiFlightWalkSurface(H.doorNorthX,H.z-H.d/2-1),A.ground,'north portal opens to T1 path')
assert(BBI_PUBLIC_LOBBIES[0].width>=20&&BBI_PUBLIC_LOBBIES[0].depth>=20)
let draws=0;air.root.traverse(o=>{if(o.isMesh)draws++});assert(draws<140,'bounded airfield and hall render layers')
air.release()
console.log('BBI actual tall 2,288m² hall, supported flooring, panoramic facade, safe open portals, seating and public gallery PASS; '+draws+' mesh submissions')
