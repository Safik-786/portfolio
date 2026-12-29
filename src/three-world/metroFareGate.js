import {METRO_PLATFORM_EDGE,METRO_PLATFORM_OUTER} from './metroLayout.js'
// Shared physical fare boundary, measured in station-local coordinates.
// Unpaid concourse is +along; the boarding area is -along.
export const FARE_GATE_Z=13.6,FARE_GATE_LEFT=4.9,FARE_GATE_RIGHT=6.9,FARE_GATE_CENTER=(FARE_GATE_LEFT+FARE_GATE_RIGHT)/2
export const FARE_GATE_APPROACH_LATERAL=6.1
export const FARE_GATE_APPROACH=16.9
export const PLATFORM_TICKET_OFFSETS=[24.6,26.15,27.7]
export const PLATFORM_WAITING_OFFSETS=[-27,-15.5,1.5,29.8]
export const fareGatePassable=amount=>amount>=.96
export function fareGateBlocks(lateral,along,r,amount){
 if(lateral<METRO_PLATFORM_EDGE-r||lateral>METRO_PLATFORM_OUTER+r)return false
 if(Math.abs(along-FARE_GATE_Z)>.30+r)return false
 return !fareGatePassable(amount)||lateral<FARE_GATE_LEFT+r||lateral>FARE_GATE_RIGHT-r
}

const aliases={
 tower:'saffix tower central reception home',
 coastal:'puri golden beach promenade sea beach',
 heritage:'jagannath temple shree jagannath puri mandir',
 mosque:'pearl mosque masjid prayer',
 innovation:'infocity it hub twin towers',
 entertainment:'royal casino grand royal mall bar entertainment',
 railway:'railway train station grand central',
 airport:'airport private jet plane',
}
export function searchMetroDestinations(stations,current,query=''){
 const normalized=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const tokens=normalized(query).split(' ').filter(Boolean)
 return stations.filter(s=>s.id!==current&&tokens.every(t=>normalized(s.name+' '+s.id+' '+(aliases[s.id]??'')).includes(t)))
}
