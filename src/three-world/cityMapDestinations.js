import {ROAD_DESTINATIONS} from './cityDirections.js'
import {METRO_STATIONS} from './metroLayout.js'
import {metroAccessRoutes} from './metroAccess.js'

// Keep the landmark list tied to actual drivable drop-offs, never the
// building centre (which can be inside a temple, the sea, or a runway).
export const CITY_MAP_LANDMARK_IDS=['tower','beach','fuel','nh316','temple','mosque','innovation','entertainment','railway','airport']
export const CITY_MAP_LANDMARKS=CITY_MAP_LANDMARK_IDS.map(id=>ROAD_DESTINATIONS.find(d=>d.id===id))

// For the first three stops use the road-side lift approach. Elsewhere the
// public arrival roads link directly to the station pedestrian access.
const stationRoadIds={mosque:'mosque',innovation:'innovation',entertainment:'entertainment',railway:'railway',airport:'airport'}
export const CITY_MAP_METRO_DESTINATIONS=METRO_STATIONS.map(station=>{
 const road=ROAD_DESTINATIONS.find(d=>d.id===stationRoadIds[station.id])
 const [x,z]=road?[road.x,road.z]:metroAccessRoutes.find(r=>r.station===station.id).points[0]
 return {id:'metro:'+station.id,name:station.name,x,z,subtitle:'Metro station road access · walk to the lift',searchGroup:'Metro stations'}
})
