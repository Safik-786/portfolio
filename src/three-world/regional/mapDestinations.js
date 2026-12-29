import {REGIONAL_DESTINATIONS} from './regionalDestinations.js'
import {HIGHWAY_LENGTH,highwayAt} from './regionalRoute.js'
import {OLD_TOWN_EXIT} from './oldTownRoute.js'
import {PURI_HIGHWAY_GATE} from './regionalGateway.js'
export const REGIONAL_MAP_ENTRIES=[
 {id:'bhubaneswar',name:'Bhubaneswar · Old Town Gateway',road:'NH316',exit:OLD_TOWN_EXIT,center:highwayAt(OLD_TOWN_EXIT),parentId:null},
 ...REGIONAL_DESTINATIONS.filter(d=>!d.mapHidden).flatMap(d=>d.stops?.length?d.stops.map(s=>({...s,road:d.road,exit:d.exit,parentId:d.id,viaOldTown:Boolean(d.connectedOnly&&d.id!=='rasulgarh-district')})):[{...d,parentId:d.id}])
].map(d=>({...d,searchGroup:d.exit>=OLD_TOWN_EXIT?'Bhubaneswar':'Puri corridor'}))
export function cityChoiceForRegion(id){
 const d=REGIONAL_MAP_ENTRIES.find(v=>v.id===id)
 return d?{id:'region:'+d.id,regionalId:d.id,name:d.name,road:d.road,searchGroup:d.exit>=OLD_TOWN_EXIT?'Bhubaneswar':'Puri corridor',x:PURI_HIGHWAY_GATE.x,z:PURI_HIGHWAY_GATE.z,subtitle:'Follow NH316 through the Puri gateway'}:null
}
export const REGIONAL_CITY_CHOICES=REGIONAL_MAP_ENTRIES.map(d=>cityChoiceForRegion(d.id))
export const searchMapDestinations=(destinations,query)=>destinations.filter(d=>[d.name,d.road,d.searchGroup].filter(Boolean).join(' ').toLowerCase().includes(query.trim().toLowerCase()))
