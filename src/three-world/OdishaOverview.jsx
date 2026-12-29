import {memo} from 'react'
import {roadPoint,ROAD_LENGTH,CITY_STREETS} from './roadLayout.js'
import {METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {highwayAt,HIGHWAY_LENGTH,highwayMapSegment} from './regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regional/regionalDestinations.js'
import {REGIONAL_RAIL_CENTERLINE,REGIONAL_RAIL_PASSENGER_STATIONS} from './regional/regionalRailwayRoute.js'
import {HELIPAD} from './roofLayout.js'
import {ROAD_DESTINATIONS} from './cityDirections.js'
import {REGIONAL_MAP_ENTRIES} from './regional/mapDestinations.js'
import {regionalGuidePath} from './regional/regionalNavigation.js'

import {puriToOdisha} from './odishaMapCoordinates.js'
const start=highwayAt(0)
const roadPoints=highwayMapSegment(0,HIGHWAY_LENGTH)
const cityRoad=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>puriToOdisha(roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18))))
const poly=points=>points.map(p=>p.x+','+p.z).join(' ')
const all=[...roadPoints,...cityRoad,...REGIONAL_RAIL_CENTERLINE,...REGIONAL_DESTINATIONS.flatMap(d=>[...d.points,...(d.returnPoints??[])])]
const minX=Math.min(...all.map(p=>p.x))-5200,maxX=Math.max(...all.map(p=>p.x))+5200,minZ=Math.min(...all.map(p=>p.z))-2200,maxZ=Math.max(...all.map(p=>p.z))+3200
const view=[minX,minZ,maxX-minX,maxZ-minZ].join(' ')
const cityCenter=puriToOdisha({x:0,z:30})
const railPuri=REGIONAL_RAIL_PASSENGER_STATIONS.find(s=>s.code==='PURI')
const railBbs=REGIONAL_RAIL_PASSENGER_STATIONS.find(s=>s.code==='BBS')
const puriStation=puriToOdisha(ROAD_DESTINATIONS.find(d=>d.id==='railway'))
const bbsStation=REGIONAL_MAP_ENTRIES.find(d=>d.id==='bhubaneswar-station').center
const heliPad=puriToOdisha(HELIPAD)
const labels=[
 ['sakhigopal','Sakhigopal'],['dasia','Dasia Pitha'],['pipili','Pipili'],['dhauli','Dhauli'],['bhubaneswar','Bhubaneswar']
].map(([id,name])=>{const entry=REGIONAL_MAP_ENTRIES.find(d=>d.id===id)||REGIONAL_MAP_ENTRIES.find(d=>d.name.toLowerCase().includes(name.toLowerCase().split(' ')[0]));return entry?{...entry,label:name}:null}).filter(Boolean)
const StaticOdishaNetwork=memo(function StaticOdishaNetwork({compact}){return <>
  <rect x={minX} y={minZ} width={maxX-minX} height={maxZ-minZ} fill="#314f46"/>
  <rect x={minX} y={cityCenter.z+500} width={maxX-minX} height={maxZ-cityCenter.z-500} fill="#287b89"/>
  <polyline points={poly(roadPoints)} fill="none" stroke="#e0d4b4" strokeWidth="400" strokeLinejoin="round" data-testid="odisha-nh316"/>
  {REGIONAL_DESTINATIONS.filter(d=>!d.mapHidden).map(d=><g key={d.id}><polyline points={poly(d.points)} fill="none" stroke="#d8b67e" strokeWidth="240" strokeLinejoin="round"/>{d.returnPoints&&<polyline points={poly(d.returnPoints)} fill="none" stroke="#c6b19a" strokeWidth="150" strokeDasharray="400 300"/>}</g>)}
  <polyline points={poly(REGIONAL_RAIL_CENTERLINE)} fill="none" stroke="#9ecba7" strokeWidth="270" strokeLinejoin="round" data-testid="odisha-intercity-rail"/>
  <polyline points={poly(REGIONAL_RAIL_CENTERLINE)} fill="none" stroke="#314f46" strokeWidth="65" strokeDasharray="180 160"/>
  <g stroke="#9ecba7" strokeWidth="170" strokeDasharray="260 220" fill="none" data-testid="odisha-rail-transfer"><title>Game station transfer, not a physical rail extension</title><path d={'M'+puriStation.x+' '+puriStation.z+' L'+railPuri.x+' '+railPuri.z}/><path d={'M'+railBbs.x+' '+railBbs.z+' L'+bbsStation.x+' '+bbsStation.z}/></g>
  {REGIONAL_RAIL_PASSENGER_STATIONS.map(s=><circle key={s.code} cx={s.x} cy={s.z} r="210" fill="#9ecba7" stroke="#314f46" strokeWidth="75"><title>{s.name+" railway station"}</title></circle>)}
  <polygon points={poly(cityRoad)} fill="none" stroke="#eee2c4" strokeWidth="180"/>
  {CITY_STREETS.map((s,i)=>{const a=puriToOdisha({x:s.x0,z:s.z0}),b=puriToOdisha({x:s.x1,z:s.z1});return <line key={i} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke="#eee2c4" strokeWidth="150"/>})}
  <polyline points={poly(METRO_ROUTE_SAMPLES.filter((_,i)=>i%12===0).map(puriToOdisha))} fill="none" stroke="#f5a54c" strokeWidth="90"/>
  <g transform={'translate('+heliPad.x+' '+heliPad.z+')'} data-testid="odisha-helipad"><title>Saffix Tower helipad · local sightseeing</title><circle r="300" fill="#314f46" stroke="#dfb5ff" strokeWidth="100"/><text y="135" textAnchor="middle" fontSize="370" fontWeight="bold" fill="#dfb5ff">H</text></g>
  <circle cx={start.x} cy={start.z} r="220" fill="#f8e7c9" stroke="#17392f" strokeWidth="90" data-testid="odisha-puri-gateway"/>
  <g visibility={compact?"hidden":"visible"} fontSize="1500" fontWeight="600" fill="#f8e7c9" stroke="#314f46" strokeWidth="230" paintOrder="stroke" strokeLinejoin="round">
   <text x={cityCenter.x-1500} y={cityCenter.z+1950} textAnchor="middle">Puri</text>
   {labels.map(d=><g key={d.id}><circle cx={d.center.x} cy={d.center.z} r="210" fill="#e9c78b" strokeWidth="85"/><text x={d.center.x+(d.center.x>maxX-12000?-680:680)} y={d.center.z+150} textAnchor={d.center.x>maxX-12000?"end":"start"}>{d.label}</text></g>)}
  </g>
  <text visibility={compact?"hidden":"visible"} x={highwayAt(9000).x+850} y={highwayAt(9000).z} fill="#f8e7c9" fontSize="1450" stroke="#314f46" strokeWidth="190" paintOrder="stroke">NH316</text>
</>})
export default function OdishaOverview({position,city=false,cityRoute,guide,selected,mode='road',compact=false, className='h-[49dvh] w-full'}){
 const player=city?puriToOdisha(position):position
 const target=selected?.regionalId?REGIONAL_MAP_ENTRIES.find(d=>d.id===selected.regionalId)?.center:city&&selected?puriToOdisha(selected):null
 const camera=compact?[player.x-1800,player.z-1800,3600,3600].join(' '):view
 return <svg viewBox={camera} className={className+' bg-[#314f46]'} aria-label="Connected Puri to Bhubaneswar road map" data-testid="odisha-connected-map">
  <StaticOdishaNetwork compact={compact}/>
  {cityRoute&&<polyline points={poly(cityRoute.points.map(puriToOdisha))} fill="none" stroke="#55c7ff" strokeWidth="320" strokeLinecap="round" strokeLinejoin="round" data-testid="odisha-city-route"/>}
  {guide?.segments.map((segment,i)=><path key={segment.id+':'+i} d={regionalGuidePath(segment)} fill="none" stroke="#55c7ff" strokeWidth="320" strokeLinecap="round" strokeLinejoin="round" data-testid="odisha-regional-route"/>)}
  {target&&<circle cx={target.x} cy={target.z} r="450" fill="#55c7ff" stroke="white" strokeWidth="130"/>}
  <g transform={'translate('+player.x+' '+player.z+') rotate('+(180-(player.heading??0)*180/Math.PI)+')'} data-testid="odisha-player-marker"><g transform={compact?"scale(.17)":undefined}><circle r="630" fill={mode==='air'?'#af83e5':'#169dcc'} stroke="white" strokeWidth="120"/>{mode==='air'?<path d="M0 -440V440M-380 0H380M-210 -210L210 210M210 -210L-210 210" fill="none" stroke="white" strokeWidth="100" strokeLinecap="round"/>:<path d="M0 -490L300 380L0 160L-300 380Z" fill="white"/>}</g></g>
 </svg>
}
