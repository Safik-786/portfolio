import {METRO_STATIONS} from './metroLayout.js'
import {DISTRICT_DEFINITIONS} from './districtLayout.js'
import {rooms} from './worldData.js'
export const TELEPORT_LOCATIONS=[
 {id:'tower',name:'Saffix Tower',group:'Tower'},
 {id:'roof',name:'Rooftop · Metro & Helipad',group:'Tower'},
 {id:'beach',name:'Puri Golden Beach',group:'Coast'},
 {id:'garage',name:'Supercar Garage',group:'Coast'},
 {id:'motorcycles',name:'Motorcycle Parking',group:'Coast'},
 {id:'pier',name:'Jet Ski Pier',group:'Coast'},
 {id:'fuel',name:'Coastal Energy Gas Station',group:'City landmarks'},
 ...DISTRICT_DEFINITIONS.filter(d=>d.id!=='coastal').map(d=>({id:'landmark:'+d.id,name:d.title,group:'City landmarks'})),
 {id:'airport:bbs',name:'Bhubaneswar · Biju Patnaik Airport',group:'City landmarks'},
 {id:'airport',name:'Puri Executive Airport · Private Jet',group:'City landmarks'},
 ...METRO_STATIONS.map(s=>({id:'station:'+s.id,name:s.name+' Metro Station',group:'Metro stations'})),
 ...rooms.map(r=>({id:'room:'+r.id,name:r.name,group:'Portfolio rooms'}))
]
