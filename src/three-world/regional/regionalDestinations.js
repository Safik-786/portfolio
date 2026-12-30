import {SAKHIGOPAL_CENTER,SAKHIGOPAL_GATE,SAKHIGOPAL_EXIT,SAKHIGOPAL_LENGTH,SAKHIGOPAL_PARK,SAKHIGOPAL_ROUTE_POINTS,sakhigopalAt,sakhigopalInside} from './sakhigopalRoute.js'
import {DASIA_CENTER,DASIA_GATE,DASIA_EXIT,DASIA_LENGTH,DASIA_PARK,DASIA_ROUTE_POINTS,dasiaAt,dasiaFootWalkable,dasiaInside} from './dasiaRoute.js'
import {sakhiDistrictFootWalkable} from './sakhigopalStationLayout.js'
import {makeSakhigopalVisitScene} from './sakhigopalStationGeometry.js'
import {makeDasiaScene} from './dasiaGeometry.js'
import {PIPILI_CENTER,PIPILI_EXIT,PIPILI_LENGTH,PIPILI_PARK,PIPILI_ROUTE_POINTS,pipiliAt,pipiliFootWalkable,pipiliInside} from './pipiliRoute.js'
import {makePipiliScene} from './pipiliGeometry.js'
import {DHAULI_CENTER,DHAULI_EXIT,DHAULI_LENGTH,DHAULI_PARK,DHAULI_ROUTE_POINTS,dhauliAt,dhauliWalkable,dhauliInside,dhauliWalkHeight} from './dhauliRoute.js'
import {makeDhauliScene} from './dhauliGeometry.js'
import {OLD_TOWN_DESTINATION} from './oldTownVisit.js'
import {RASULGARH_DESTINATION,RASULGARH_GATEWAY_DESTINATION} from './rasulgarhVisit.js'
import {BARAMUNDA_DESTINATION} from './baramundaVisit.js'
import {BBI_AIRPORT_DESTINATION} from './bbiAirportVisit.js'
import {NANDANKANAN_DESTINATION,NANDANKANAN_RASULGARH_DESTINATION} from './nandankananVisit.js'
export const REGIONAL_DESTINATIONS=[
 {id:'sakhigopal',name:'Sakhigopal Temple',road:'Sakhigopal Temple Road',exit:SAKHIGOPAL_EXIT,length:SAKHIGOPAL_LENGTH,center:SAKHIGOPAL_CENTER,gate:SAKHIGOPAL_GATE,park:SAKHIGOPAL_PARK,points:SAKHIGOPAL_ROUTE_POINTS,at:sakhigopalAt,walkable:sakhiDistrictFootWalkable,inside:sakhigopalInside,makeScene:makeSakhigopalVisitScene},
 {id:'dasia',name:'Dasia Bauri Pitha',road:'Nirmala · Baligaon',exit:DASIA_EXIT,length:DASIA_LENGTH,center:DASIA_CENTER,gate:DASIA_GATE,park:DASIA_PARK,points:DASIA_ROUTE_POINTS,at:dasiaAt,walkable:dasiaFootWalkable,inside:dasiaInside,makeScene:makeDasiaScene},
 {id:'pipili',name:'Pipili Chandua Market',road:'Pipili · Chandua Market',exit:PIPILI_EXIT,length:PIPILI_LENGTH,center:PIPILI_CENTER,park:PIPILI_PARK,points:PIPILI_ROUTE_POINTS,at:pipiliAt,walkable:pipiliFootWalkable,inside:pipiliInside,makeScene:makePipiliScene},
 {id:'dhauli',name:'Dhauli Shanti Stupa',road:'Dhauli Hills · Peace Pagoda',exit:DHAULI_EXIT,length:DHAULI_LENGTH,center:DHAULI_CENTER,park:DHAULI_PARK,points:DHAULI_ROUTE_POINTS,at:dhauliAt,walkable:dhauliWalkable,walkHeight:dhauliWalkHeight,inside:dhauliInside,makeScene:makeDhauliScene},
 {...OLD_TOWN_DESTINATION,nextDistrict:'rasulgarh-district',nextDistricts:['rasulgarh-district','baramunda-district','bbi-airport-district','nandankanan-district']},
 {...RASULGARH_DESTINATION,nextDistrict:'nandankanan-rasulgarh',nextDistricts:['nandankanan-rasulgarh']},{...RASULGARH_GATEWAY_DESTINATION,nextDistrict:'nandankanan-rasulgarh',nextDistricts:['nandankanan-rasulgarh']},BARAMUNDA_DESTINATION,BBI_AIRPORT_DESTINATION,NANDANKANAN_DESTINATION,NANDANKANAN_RASULGARH_DESTINATION,
]
export const regionalDestination=id=>REGIONAL_DESTINATIONS.find(d=>d.id===id)
export const upcomingDestination=distance=>REGIONAL_DESTINATIONS.find(d=>!d.connectedOnly&&distance<=d.exit&&distance>=d.exit-350)??null
