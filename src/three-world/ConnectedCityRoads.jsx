import {FLYOVER_SERVICE_PATHS} from './regional/highwayFlyovers.js'
import {memo} from 'react'
import {highwayMapSegment,HIGHWAY_LENGTH} from './regional/regionalRoute.js'
import {REGIONAL_DESTINATIONS} from './regional/regionalDestinations.js'
import {REGIONAL_MAP_ENTRIES} from './regional/mapDestinations.js'
import {odishaToPuri,railToOdisha} from './odishaMapCoordinates.js'
import {REGIONAL_RAIL_CENTERLINE} from './regional/regionalRailwayRoute.js'
const xy=p=>odishaToPuri(p)
const line=pts=>pts.map(xy).map(p=>p.x+','+p.z).join(' ')
const highway=highwayMapSegment(0,HIGHWAY_LENGTH)
const roads=REGIONAL_DESTINATIONS.filter(d=>!d.mapHidden).map(d=>({id:d.id,path:line(d.points),back:d.returnPoints?line(d.returnPoints):null}))
const markers=REGIONAL_MAP_ENTRIES.map(d=>({...d,position:xy(d.center)}))
const rail=line(REGIONAL_RAIL_CENTERLINE.map(railToOdisha))
const all=[...highway,...REGIONAL_DESTINATIONS.flatMap(d=>[...d.points,...(d.returnPoints??[])])].map(xy)
// These projections intentionally share the exact same source as the rendered map.
/* eslint-disable react-refresh/only-export-components */
export const CONNECTED_CITY_BOUNDS=[Math.min(-1120,...all.map(p=>p.x))-250,Math.min(-1600,...all.map(p=>p.z))-450,Math.max(1130,...all.map(p=>p.x))+250,Math.max(185,...all.map(p=>p.z))+450]
export const regionalMapPoint=id=>markers.find(d=>d.id===id)?.position
export const connectedRoutePath=guide=>guide?.segments.map(s=>s.points.map((p,i)=>{const q=xy(p);return (i?'L':'M')+q.x+' '+q.z}).join(' ')).join(' ')??''
/* eslint-enable react-refresh/only-export-components */
export default memo(function ConnectedCityRoads({labels=true,showMarkers=true,theme='original',worldUnitsPerPixel=1}){
 const light=theme==='light',width=(base,min)=>light?Math.max(base,min*worldUnitsPerPixel):base
 return <g data-testid="connected-city-road-extension">
  <polyline points={line(highway)} fill="none" stroke={light?"#aeb9bd":"#17372e"} strokeWidth={width(30,2.5)} strokeLinejoin="round"/>
  <polyline points={line(highway)} fill="none" stroke={light?"#fff1c9":"#e0d4b4"} strokeWidth={width(24,1.55)} strokeLinejoin="round" data-testid="odisha-nh316"/>
  {FLYOVER_SERVICE_PATHS.map(p=><polyline key={p.id} points={line(p.points)} fill="none" stroke={light?"#a6b3bc":"#b6b8a4"} strokeWidth={width(8,.75)} strokeLinejoin="round"/>)}
  {roads.map(d=><g key={d.id}><polyline points={d.path} fill="none" stroke={light?"#9baab1":"#e0d4b4"} strokeWidth={width(14,1.10)} strokeLinejoin="round"/>{d.back&&<polyline points={d.back} fill="none" stroke={light?"#a9b6bd":"#e0d4b4"} strokeWidth={width(12,.85)} strokeLinejoin="round"/>}</g>)}
  <polyline points={rail} fill="none" stroke={light?"#778c99":"#9ecba7"} strokeWidth={width(10,1.15)} strokeLinejoin="round" data-testid="odisha-intercity-rail"/>
  {showMarkers&&markers.map(m=><g key={m.id} transform={'translate('+m.position.x+' '+m.position.z+')'}><title>{m.name}</title><circle r="18" fill="#e9c78b" stroke="#17392f" strokeWidth="4"/>{labels&&<text x="35" y="10" fontSize="31" fontWeight="600" fill="#f8e7c9" stroke="#314f46" strokeWidth="7" paintOrder="stroke">{m.name}</text>}</g>)}
 </g>
})
