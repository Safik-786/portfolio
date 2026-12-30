import {TEMPLE_DROP_OFF,TEMPLE_FRONT_GATE,TEMPLE_METRO_DROP_OFF,TEMPLE_METRO_RAMP,TEMPLE_EAST_GATE} from './templeSiteLayout.js'
// Connected road access to existing Puri landmarks. Arrival points are
// deliberately outside religious compounds and airport operational areas.
// The regional NH316 connector will share the same city road network.
// Park the vehicle centre 4m before the protected pedestrian ramp. The
// normal road end cap still meets its entrance; no car footprint straddles
// the incline when navigation declares arrival.
const access=[
 {id:'mosque',name:'Pearl Mosque',points:[[650,-350],[779,-350]],subtitle:'Public entrance drop-off'},
 {id:'innovation',name:'Innovation City',points:[[450,-685],[450,-783]],subtitle:'IT district arrival'},
 {id:'entertainment',name:'Royal Entertainment',points:[[145,-685],[145,-851],[101,-851]],subtitle:'Casino mall arrival'},
 {id:'railway',name:'Grand Central Railway',points:[[-442,-685],[-442,-855],[-389,-855]],subtitle:'Railway station drop-off'},
 {id:'airport',name:'Executive Airport',points:[[-650,-520],[-721,-520]],subtitle:'Public airport arrival · outside airside'},
]
export const LANDMARK_ROADS=access.flatMap(d=>d.points.slice(1).map((b,i)=>({x0:d.points[i][0],z0:d.points[i][1],x1:b[0],z1:b[1],access:d.id,dropoff:i===d.points.length-2})))
export const LANDMARK_ROAD_DESTINATIONS=access.map(d=>({id:d.id,name:d.name,x:d.points.at(-1)[0],z:d.points.at(-1)[1],subtitle:d.subtitle}))

// Last-metre pedestrian links from the road drop-off to the public precinct
// or the shared lift walkway. Cars do not enter the religious grounds.
export const LANDMARK_ARRIVAL_PATHS=[
 {station:'temple arrival',points:[[TEMPLE_DROP_OFF.x,TEMPLE_DROP_OFF.z],[TEMPLE_FRONT_GATE.x,TEMPLE_FRONT_GATE.z]],halfWidth:4.8},
 {station:'heritage pedestrian entrance',points:[[TEMPLE_METRO_RAMP.x,TEMPLE_METRO_RAMP.z],[TEMPLE_METRO_RAMP.x,TEMPLE_EAST_GATE.z],[TEMPLE_EAST_GATE.x,TEMPLE_EAST_GATE.z]],halfWidth:3.2},
 {station:'mosque arrival',points:[[779,-350],[790,-350],[790,-330],[803,-330]],halfWidth:2.8},
 {station:'innovation arrival',points:[[450,-783],[450,-789],[470,-789]],halfWidth:2.8},
 {station:'entertainment arrival',points:[[101,-851],[101,-842],[70,-842],[70,-835]],halfWidth:2.8},
 {station:'railway arrival',points:[[-389,-855],[-389,-842],[-360,-842],[-360,-837]],halfWidth:2.8},
 {station:'airport arrival',points:[[-721,-520],[-765,-520]],halfWidth:2.8},
]

// Open frontage shared by visual guardrail mesh and collision layout.
// The destination end of each public access road has a broad, unobstructed
// drop-off. Add future landmarks here when registering their road entrances.
export const LANDMARK_RAIL_OPENINGS=[
 {id:'tower',x:14.2,z:60,radius:15},
 {id:'coastal',x:250,z:70.7,radius:15},
 {id:'temple',...TEMPLE_DROP_OFF,radius:19},{id:'temple-metro',...TEMPLE_METRO_DROP_OFF,radius:14},
 {id:'fuel',x:47.5,z:-238.8,radius:17},
 ...LANDMARK_ROAD_DESTINATIONS.map(d=>({id:d.id,x:d.x,z:d.z,radius:17})),
]
export function landmarkRailOpening(x,z,margin=0){
 return LANDMARK_RAIL_OPENINGS.some(p=>Math.hypot(x-p.x,z-p.z)<=p.radius+margin)
}
