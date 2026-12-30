import assert from 'node:assert/strict'
import {LANDMARK_ROAD_DESTINATIONS,LANDMARK_ROADS,LANDMARK_ARRIVAL_PATHS} from '../src/three-world/landmarkRoads.js'
import {AIRPORT_APPROACH,airportApproachVehicleClearance} from '../src/three-world/airportLayout.js'
import {canDrive,newCar,roadClearance} from '../src/three-world/roadLayout.js'
const point=LANDMARK_ROAD_DESTINATIONS.find(d=>d.id==='airport'),road=LANDMARK_ROADS.find(s=>s.access==='airport'),walk=LANDMARK_ARRIVAL_PATHS.find(s=>s.station==='airport arrival')
assert(point.x===road.x1&&point.z===road.z1)
assert.deepEqual(walk.points[0],[point.x,point.z])
assert(point.x>=AIRPORT_APPROACH.maxX+4,'safe center anchor behind pedestrian ramp')
const heading=Math.atan2(road.x1-road.x0,road.z1-road.z0)
// Upper envelope of the actual coastal car design dimensions (Phantom
// length and G-Wagon width). Both road lanes must fit at arrival.
const car=newCar({x:point.x,z:point.z,heading})
car.halfWidth=1.30*1.07;car.halfLength=2.28*1.24
for(const z of [point.z-2.5,point.z,point.z+2.5])assert(canDrive(point.x,z,heading,[],car),'largest existing car fits public drop-off')
assert(!canDrive(AIRPORT_APPROACH.maxX,AIRPORT_APPROACH.z,heading,[],car),'do not relax pedestrian ramp exclusion')
assert(airportApproachVehicleClearance(-731,-520)<0)
assert(roadClearance(-725,-520)>0,'road cap still connects to start of pedestrian incline')
console.log('PASS airport arrival anchor, two lane vehicle envelopes, approach road cap, protected pedestrian ramp and continuous walking route origin')
