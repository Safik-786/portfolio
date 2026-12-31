import {PRIVATE_RAIL_PROFILES} from './intercity/privateRailRouteProfiles.js'
import {MAPPED_RAIL_CENTERLINE,MAPPED_RAIL_STATIONS,MAPPED_RAIL_LENGTH} from './regional/mappedRailwayRoute.js'
import {BBS_NAND_RAIL_CENTERLINE,BBS_NAND_RAIL_STATIONS} from './regional/nandankananRailRoute.js'
import {BBS_METRO_STATIONS,BBS_METRO_POINTS,BBS_BUS_STOPS,bbsBusRoute} from './regional/bbsCityTransitLayout.js'
import {BBS_STATION_CONNECTOR_POINTS} from './intercity/bbsStationRoad.js'
import {BYPASS_SLIP_POINTS,BYPASS_ISLAND_OUTLINE} from './highwayJunctionLayout.js'
import {memo,useMemo,useRef,useState} from 'react'
import LandmarkGlyph from './LandmarkGlyph.jsx'
import {roadPoint,ROAD_LENGTH,CITY_STREETS} from './roadLayout.js'
import {METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {highwayAt,HIGHWAY_LENGTH,highwayMapSegment} from './regional/regionalRoute.js'
import {SAKHI_STATION_SPURS} from './regional/sakhigopalStationLayout.js'
import {REGIONAL_DESTINATIONS} from './regional/regionalDestinations.js'
import {REGIONAL_RAIL_CENTERLINE,REGIONAL_RAIL_PASSENGER_STATIONS} from './regional/regionalRailwayRoute.js'
import {HELIPAD} from './roofLayout.js'
import {CITY_MAP_LANDMARKS} from './cityMapDestinations.js'
import {METRO_STATIONS} from './metroLayout.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {REGIONAL_MAP_ENTRIES} from './regional/mapDestinations.js'
import {regionalGuidePath} from './regional/regionalNavigation.js'

import {drivingRoadWindow,drivingRoadPaths} from './drivingMapData.js'
import {puriToOdisha,railToOdisha} from './odishaMapCoordinates.js'
const start=highwayAt(0)
const roadPoints=highwayMapSegment(0,HIGHWAY_LENGTH)
const cityRoad=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>puriToOdisha(roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18))))
const poly=points=>points.map(p=>p.x+','+p.z).join(' ')
const railPoints=REGIONAL_RAIL_CENTERLINE.map(railToOdisha),railStations=REGIONAL_RAIL_PASSENGER_STATIONS.map(railToOdisha)
const northRail=BBS_NAND_RAIL_CENTERLINE.map(railToOdisha),northStations=BBS_NAND_RAIL_STATIONS.slice(1).map(railToOdisha)
const railMapStations=[...railStations,...northStations]
const mappedRail=MAPPED_RAIL_CENTERLINE.map(railToOdisha),mappedStations=[...MAPPED_RAIL_STATIONS.map(railToOdisha),...northStations.map(s=>({...s,distance:s.distance-REGIONAL_RAIL_PASSENGER_STATIONS.at(-1).distance+MAPPED_RAIL_LENGTH}))]
const shortRailName=s=>s.code==='PURI'?'Puri':s.code==='BBS'?'Bhubaneswar':s.code==='NAND'?'Nandankanan':s.name
const all=[...roadPoints,...cityRoad,...railPoints,...northRail,...REGIONAL_DESTINATIONS.flatMap(d=>[...d.points,...(d.returnPoints??[])])]
const minX=Math.min(...all.map(p=>p.x))-600,maxX=Math.max(...all.map(p=>p.x))+600,minZ=Math.min(...all.map(p=>p.z))-1000,maxZ=Math.max(...all.map(p=>p.z))+600
const cityBusRoutes=BBS_BUS_STOPS.filter(s=>s.id!=='bhubaneswar-station').map(s=>bbsBusRoute('bhubaneswar-station',s.id)).filter(Boolean)
const fullBounds=[minX,minZ,maxX-minX,maxZ-minZ]
const mappedMinX=Math.min(minX,...mappedRail.map(p=>p.x))-600,mappedMaxX=Math.max(maxX,...mappedRail.map(p=>p.x))+600
const cityGateway=REGIONAL_MAP_ENTRIES.find(d=>d.id==='bhubaneswar')
const corridorPoints=[...cityRoad,...highwayMapSegment(0,cityGateway.exit),...REGIONAL_DESTINATIONS.filter(d=>['sakhigopal','dasia','pipili','dhauli'].includes(d.id)).flatMap(d=>d.points)]
const corridorBounds=[Math.min(...corridorPoints.map(p=>p.x))-800,Math.min(...corridorPoints.map(p=>p.z))-800,Math.max(...corridorPoints.map(p=>p.x))+3900,Math.max(...corridorPoints.map(p=>p.z))+500]
function fitBounds(points){const [l,t,r,b]=corridorBounds;return [Math.min(l,...points.map(p=>p.x-250)),Math.min(t,...points.map(p=>p.z-250)),Math.max(r,...points.map(p=>p.x+250)),Math.max(b,...points.map(p=>p.z+250))]}
const extent=b=>[b[0],b[1],b[2]-b[0],b[3]-b[1]]
const cityCenter=puriToOdisha({x:0,z:30})
const precinct=puriToOdisha(TEMPLE_SITE)
const heliPad=puriToOdisha(HELIPAD)
const labels=[
 ['sakhigopal','Sakhigopal'],['dasia','Dasia Bauri'],['pipili','Pipili Chandua Market'],['dhauli','Dhauli'],['bhubaneswar','Bhubaneswar']
].map(([id,name])=>{const entry=REGIONAL_MAP_ENTRIES.find(d=>d.id===id)||REGIONAL_MAP_ENTRIES.find(d=>d.name.toLowerCase().includes(name.toLowerCase().split(' ')[0]));return entry?{...entry,label:name,turnoff:highwayAt(entry.exit)}:null}).filter(Boolean)
const StaticOdishaNetwork=memo(function StaticOdishaNetwork({compact}){return <>
  <rect x={minX} y={minZ} width={maxX-minX} height={maxZ-minZ} fill="#f0f2ef"/>
  <rect x={minX} y={cityCenter.z+500} width={maxX-minX} height={maxZ-cityCenter.z-500} fill="#b6dce9"/>
  <polyline points={poly(roadPoints)} fill="none" stroke="#d6be91" strokeWidth="58" strokeLinejoin="round" data-testid="odisha-nh316"/>
  <polyline points={poly(BBS_STATION_CONNECTOR_POINTS)} fill="none" stroke="#c6a46c" strokeWidth="30" strokeLinejoin="round" data-testid="bbs-station-access-road"/>
  {REGIONAL_DESTINATIONS.filter(d=>!d.mapHidden).map(d=><g key={d.id}><polyline points={poly(d.points)} fill="none" stroke="#c6a46c" strokeWidth="30" strokeLinejoin="round"/>{d.returnPoints&&<polyline points={poly(d.returnPoints)} fill="none" stroke="#a8b3bc" strokeWidth="25" strokeDasharray="400 300"/>}</g>)}
  {SAKHI_STATION_SPURS.map(p=><polyline key={p.id} data-testid="sakhigopal-station-road-map" points={poly(p.points)} fill="none" stroke="#c6a46c" strokeWidth="24" strokeLinejoin="round"/>)}
  <polyline points={poly(railPoints)} fill="none" stroke="#718a9b" strokeWidth="35" strokeLinejoin="round" data-testid="odisha-intercity-rail"/>
  <polyline points={poly(railPoints)} fill="none" stroke="#f0f2ef" strokeWidth="8" strokeDasharray="180 160"/>

  <polyline data-testid="bbs-city-metro-map" points={poly(BBS_METRO_POINTS)} fill="none" stroke="#f5a54c" strokeWidth="24" strokeLinejoin="round"/>
  {cityBusRoutes.map((route,i)=><polyline key={i} data-testid="bbs-city-bus-road" points={poly(route.points)} fill="none" stroke="#57b7dc" strokeOpacity=".72" strokeWidth="9" strokeDasharray="65 42" strokeLinejoin="round"/>)}
  {BBS_METRO_STATIONS.map(s=><g key={'metro-'+s.id} transform={`translate(${s.center.x} ${s.center.z})`}><title>{s.name+' metro station'}</title><rect x="-65" y="-65" width="130" height="130" rx="25" fill="white" stroke="#d58c3f" strokeWidth="10"/><LandmarkGlyph kind="metro" transform="scale(2.2)"/></g>)}
  {BBS_BUS_STOPS.map(s=><rect key={'bus-'+s.id} x={s.point.x-24} y={s.point.z-24} width="48" height="48" rx="7" fill="#57b7dc" stroke="#f0f2ef" strokeWidth="11"><title>{s.name+' Mo Bus stop'}</title></rect>)}
  <polyline points={poly(northRail)} fill="none" stroke="#718a9b" strokeWidth="28" strokeLinejoin="round" data-testid="nandankanan-rail-extension"/>
  {northStations.map(s=><circle key={s.code} cx={s.x} cy={s.z} r={s.fictional?72:35} fill={s.fictional?"#718a9b":"#90a79c"} stroke="#f0f2ef" strokeWidth="18"><title>{s.name+(s.fictional?" · virtual terminal":" · reference location")}</title></circle>)}
  {railStations.map(s=><circle key={s.code} cx={s.x} cy={s.z} r="72" fill="#718a9b" stroke="#f0f2ef" strokeWidth="75"><title>{s.name+" railway station"}</title></circle>)}
  <rect x={precinct.x-TEMPLE_SITE.halfWidth} y={precinct.z-TEMPLE_SITE.halfDepth} width={TEMPLE_SITE.halfWidth*2} height={TEMPLE_SITE.halfDepth*2} fill="#e3d8c1" stroke="#f9e4c2" strokeWidth="5" data-testid="central-temple-precinct"/>
  <polygon points={poly(cityRoad)} fill="none" stroke="#aab8c1" strokeWidth="23"/>
  {CITY_STREETS.map((s,i)=>{const a=puriToOdisha({x:s.x0,z:s.z0}),b=puriToOdisha({x:s.x1,z:s.z1});return <line key={i} x1={a.x} y1={a.z} x2={b.x} y2={b.z} stroke="#c7d2d8" strokeWidth="18"/>})}
  <polyline points={poly(BYPASS_SLIP_POINTS.map(puriToOdisha))} fill="none" stroke="#c7d2d8" strokeWidth="20" strokeLinejoin="round" data-testid="puri-bypass-slip-map"/><polygon points={poly(BYPASS_ISLAND_OUTLINE.map(puriToOdisha))} fill="#b9c9a7" stroke="#e9e6d8" strokeWidth="3"><title>Puri bypass statue island</title></polygon>
  <polyline points={poly(METRO_ROUTE_SAMPLES.filter((_,i)=>i%12===0).map(puriToOdisha))} fill="none" stroke="#f5a54c" strokeWidth="20"/>
  {CITY_MAP_LANDMARKS.map((l,i)=>{const p=puriToOdisha(l);return <g key={l.id} transform={'translate('+p.x+' '+p.z+')'}><title>{l.name}</title><rect x="-36" y="-36" width="72" height="72" rx="8" fill="#f9e4c2"/><text fontSize="48" y="16" textAnchor="middle" fill="#33475c">{i+1}</text></g>})}
  {METRO_STATIONS.map((s,i)=>{const p=puriToOdisha(s);return <g key={s.id} transform={'translate('+p.x+' '+p.z+')'}><title>{s.name}</title><circle r="35" fill="#f5a54c"/><text fontSize="40" y="14" textAnchor="middle" fill="#33475c">{i+1}</text></g>})}
  <g transform={'translate('+heliPad.x+' '+heliPad.z+')'} data-testid="odisha-helipad"><title>Saffix Tower helipad · local sightseeing</title><circle r="75" fill="#f0f2ef" stroke="#7965a7" strokeWidth="12"/><text y="28" textAnchor="middle" fontSize="85" fontWeight="bold" fill="#7965a7">H</text></g>
  <circle cx={start.x} cy={start.z} r="80" fill="#344550" stroke="#7d8d99" strokeWidth="20" data-testid="odisha-puri-gateway"/>
  <g visibility={compact?"hidden":"visible"} fontSize="380" fontWeight="600" fill="#344550" stroke="#f0f2ef" strokeWidth="50" paintOrder="stroke" strokeLinejoin="round">
   <text x={cityCenter.x-650} y={cityCenter.z+450} textAnchor="middle">Puri</text>
   {labels.map(d=><g key={d.id}><circle cx={d.turnoff.x} cy={d.turnoff.z} r="90" fill="#e9c78b" strokeWidth="18"/><path d={'M'+d.turnoff.x+' '+d.turnoff.z+' L'+(d.turnoff.x+235)+' '+d.turnoff.z} strokeWidth="20" stroke="#e9c78b"/><text x={d.turnoff.x+295} y={d.turnoff.z+110} textAnchor="start">{d.label}</text></g>)}
  </g>
  <text visibility={compact?"hidden":"visible"} x={highwayAt(800).x+150} y={highwayAt(800).z} fill="#344550" fontSize="280" stroke="#f0f2ef" strokeWidth="31" paintOrder="stroke">NH316 · {(cityGateway.exit/1000).toFixed(1)} km to Bhubaneswar</text>
</>})

// Driver-focused chart: the railway dominates while other transport paths
// are quiet context rather than competing labels and station markers.
const DriverRailNetwork=memo(function DriverRailNetwork({route}){return <>
 <rect x={mappedMinX-10000} y={minZ-10000} width={mappedMaxX-mappedMinX+20000} height={maxZ-minZ+20000} fill="#f0f2ef"/>
 <polyline points={poly(roadPoints)} fill="none" stroke="#bac5cc" strokeWidth="42" strokeOpacity=".45" data-testid="odisha-nh316"/>
 <polyline points={poly(BBS_METRO_POINTS)} fill="none" stroke="#bac5cc" strokeWidth="24" strokeOpacity=".36"/>
 <polyline points={poly(railPoints)} fill="none" stroke={route==='compact'?'#597b95':'#9aaab6'} strokeWidth={route==='compact'?58:32} strokeLinejoin="round" data-testid="odisha-intercity-rail"/>
 <polyline points={poly(mappedRail)} fill="none" stroke={route==='mapped'?'#597b95':'#9aaab6'} strokeWidth={route==='mapped'?58:32} strokeLinejoin="round" data-testid="odisha-mapped-rail"/>
 <polyline points={poly(northRail)} fill="none" stroke="#597b95"  strokeWidth="58" strokeLinejoin="round" data-testid="nandankanan-rail-extension"/>
 </>})
function StationPin({station,next,scale,showLabel,side=1,player,route}){
 const profile=PRIVATE_RAIL_PROFILES[route]??PRIVATE_RAIL_PROFILES.compact,reference=!!station.referenceOnly,name=shortRailName(station),bbs=profile.length,distance=Number.isFinite(player?.distance)&&((player.distance<=bbs&&station.distance<=bbs)||(player.distance>=bbs&&station.distance>=bbs))?profile.remaining(player.distance,station.distance):null
 return <g transform={`translate(${station.x} ${station.z}) scale(${scale})`} data-testid={reference?'rail-reference-marker':'rail-passenger-marker'} data-station-code={station.code} data-next={next?'true':'false'} data-distance-display={distance??undefined}>
  <title>{name+(reference?' · geographic reference only':station.fictional?' · virtual terminal':' · passenger station')+(next?' · next station':'')+(distance===null?'':` · ${(distance/1000).toFixed(1)} km ${Math.max(player.distance,station.distance)<=bbs?'route equivalent':'virtual distance'} away`)}</title>
  {reference?<path d="M0 -7 7 0 0 7 -7 0Z" fill="#f0f2ef" stroke="#657888" strokeWidth="1.5" strokeDasharray="2 1"/>:<>
   {next&&<circle r="11" fill="none" stroke="#d79c42" strokeWidth="1.8"/>}
   <rect x="-7.5" y="-8" width="15" height="16" rx="4" fill={next?'#fae3b3':'#fff'} stroke="#576d7e" strokeWidth="1.25"/>
   <path d="M-4 -4Q-4 -5 0 -5T4 -4V3Q4 5 0 5T-4 3ZM-3 -1H3M-3 3H3M-3 5 -5 7M3 5 5 7" stroke="#26323c" fill="none" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round"/>
   </>}
  {showLabel&&<text x={side*12} y="3.6" textAnchor={side>0?'start':'end'} stroke="#f0f2ef" strokeWidth="3.5" paintOrder="stroke" strokeLinejoin="round" fontSize={reference?9:11} fontWeight={next?750:600} fill={next?'#986419':reference?'#6c7a89':'#33475c'}>{name}{reference?' · ref':''}</text>}
 </g>
}
function RailStationLayer({camera,compact,nextCode,player,route}){
 const [left,top,width,height]=camera,scale=height/(compact?110:260),inside=s=>s.x>=left-scale*12&&s.x<=left+width+scale*12&&s.z>=top-scale*12&&s.z<=top+height+scale*12
 // Always render actual passenger pins before the live train. Prioritise
 // the next stop and visible neighbouring stops; suppress only overlapping
 // labels (not markers), and distinguish non-boardable references.
 const visible=(route==='mapped'?mappedStations:railMapStations).filter(inside).sort((a,b)=>Number(b.code===nextCode)-Number(a.code===nextCode)||Number(a.referenceOnly)-Number(b.referenceOnly)||Math.abs(a.z-player.z)-Math.abs(b.z-player.z))
 const labels=[]
 return <g>{visible.map(s=>{const side=s.x>left+width*.63?-1:1,near=labels.some(p=>Math.abs(p.z-s.z)<scale*14&&p.side===side&&Math.abs(p.x-s.x)<scale*110),showLabel=(s.code===nextCode)||(!near&&(!compact||!s.referenceOnly));if(showLabel)labels.push({...s,side});return <StationPin key={s.code} station={s} next={s.code===nextCode} scale={scale} showLabel={showLabel} side={side} player={player} route={route}/>})}</g>
}

export default function OdishaOverview({position,city=false,cityRoute,guide,selected,mode='road',compact=false,follow=false,driver=false,nextRailCode=null,railRoute='compact',placeTitle=null,flightTarget=null,className='h-[49dvh] w-full'}){
 const player=city?puriToOdisha(position):mode==='rail'?railToOdisha(position):position
 const target=selected?.regionalId?REGIONAL_MAP_ENTRIES.find(d=>d.id===selected.regionalId)?.center:city&&selected?puriToOdisha(selected):null
 const [viewport,setViewport]=useState(null),drag=useRef(new Map()),svg=useRef(null)
 const next=driver?(railRoute==='mapped'?mappedStations:railMapStations).find(s=>s.code===nextRailCode):null
 const flightDestination=mode==='air'?flightTarget:null,focusTarget=next??flightDestination
 const defaultInitial=extent(fitBounds([player,...(target?[target]:[]),...(flightDestination?[flightDestination]:[])]))
 const initial=driver&&next?[mappedMinX,minZ,mappedMaxX-mappedMinX,maxZ-minZ]:defaultInitial
 const span=mode==='rail'?2400:3600
  // Fit the live train and the next stop together even on the long route.
 // A fixed 12km cap centered between cities could hide the actual train at
 // the start of the 14.4km Nandankanan extension.
 const separation=focusTarget?Math.hypot(player.x-focusTarget.x,player.z-focusTarget.z):0
 const focusSpan=focusTarget?Math.max(span,separation*1.45+700):span
 const focusX=focusTarget?(player.x+focusTarget.x)/2:player.x,focusZ=focusTarget?(player.z+focusTarget.z)/2:player.z
 const cameraBounds=compact||follow?[focusX-focusSpan/2,focusZ-focusSpan/2,focusSpan,focusSpan]:(viewport??initial)
 const camera=cameraBounds.join(' ')
 const roadCellX=Math.floor(focusX/256)*256,roadCellZ=Math.floor(focusZ/256)*256
 const localRoads=useMemo(()=>mode!=='air'&&!driver&&(compact||follow)?drivingRoadPaths(drivingRoadWindow({x:roadCellX,z:roadCellZ},focusSpan).segments,focusSpan):[],[mode,driver,compact,follow,roadCellX,roadCellZ,focusSpan])
 const zoom=(factor,px=.5,py=.5)=>setViewport(v=>{const a=v??initial,w=Math.max(450,Math.min((driver?mappedMaxX-mappedMinX:fullBounds[2])*1.5,a[2]*factor)),h=w*a[3]/a[2];return [a[0]+(a[2]-w)*px,a[1]+(a[3]-h)*py,w,h]})
 const pointerDown=e=>{if(compact||follow)return;e.currentTarget.setPointerCapture?.(e.pointerId);drag.current.set(e.pointerId,{x:e.clientX,y:e.clientY})}
 const pointerMove=e=>{
  if(compact||follow||!drag.current.has(e.pointerId))return
  const points=drag.current,old=points.get(e.pointerId),next={x:e.clientX,y:e.clientY},other=[...points.entries()].find(([id])=>id!==e.pointerId)?.[1]
  if(other){const d0=Math.hypot(old.x-other.x,old.y-other.y),d1=Math.hypot(next.x-other.x,next.y-other.y);if(d0>5&&d1>5)zoom(d0/d1)}
  else{const r=svg.current?.getBoundingClientRect();if(r?.width&&r.height)setViewport(v=>{const a=v??initial,scale=Math.max(a[2]/r.width,a[3]/r.height);return [a[0]-(next.x-old.x)*scale,a[1]-(next.y-old.y)*scale,a[2],a[3]]})}
  points.set(e.pointerId,next)
 }
 const pointerUp=e=>drag.current.delete(e.pointerId)
 const iconScale=cameraBounds[3]/(compact?110:260)

 return <svg ref={svg} viewBox={camera} preserveAspectRatio="xMidYMid meet" style={compact?undefined:{touchAction:"none",cursor:"grab"}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onDoubleClick={()=>!compact&&!follow&&zoom(.55)} onWheel={e=>{if(!compact&&!follow)zoom(e.deltaY>0?1.18:.85)}} className={className+' bg-[#f0f2ef]'} aria-label={mode==='air'?"Game flight destination map":mode==='rail'?"Connected railway map":"Connected Puri to Bhubaneswar road map"} data-testid="odisha-connected-map">
  {driver?<><DriverRailNetwork route={railRoute}/><RailStationLayer camera={cameraBounds} compact={compact} nextCode={nextRailCode} player={player} route={railRoute}/></>:<><StaticOdishaNetwork compact={compact}/>{localRoads.map(g=><path key={g.key} d={g.path} fill="none" stroke={g.bridge?'#9dade4':g.kind==='highway'?'#d6be91':'#c6d1d7'} strokeWidth={g.width} strokeLinecap="round" strokeLinejoin="round" data-testid="odisha-local-road"/>)}{mode==='rail'&&compact&&<RailStationLayer camera={cameraBounds} compact nextCode={nextRailCode} player={player} route={railRoute}/>}</>}
  {placeTitle&&(compact||follow)&&<g data-testid="rail-place-in-map"><title>{placeTitle}</title><text x={player.x} y={player.z-cameraBounds[3]*(compact?.20:.11)} textAnchor="middle" fontSize={cameraBounds[3]*(compact?.05:.044)} fontWeight="750" paintOrder="stroke" stroke="#f0f2ef" strokeWidth={cameraBounds[3]*.011} strokeLinejoin="round" fill="#344550" aria-label="Current railway location">{placeTitle.replace(/ Railway Station$/,' Railway')}</text></g>}
  {cityRoute&&<polyline points={poly(cityRoute.points.map(puriToOdisha))} fill="none" stroke="#55c7ff" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" data-testid="odisha-city-route"/>}
  {guide?.segments.map((segment,i)=><path key={segment.id+':'+i} d={regionalGuidePath(segment)} fill="none" stroke="#55c7ff" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" data-testid="odisha-regional-route"/>)}
  {flightDestination&&<g data-testid="flight-direct-game-route">
   <path d={'M'+player.x+' '+player.z+'L'+flightDestination.x+' '+flightDestination.z} fill="none" stroke="#f7fbff" strokeWidth={iconScale*4.5} strokeLinecap="round"/><path d={'M'+player.x+' '+player.z+'L'+flightDestination.x+' '+flightDestination.z} fill="none" stroke="#277de3" strokeWidth={iconScale*2.3} strokeDasharray={iconScale*5+' '+iconScale*3.5} strokeLinecap="round"/>
   <g transform={'translate('+flightDestination.x+' '+flightDestination.z+') scale('+iconScale+')'} data-testid="flight-game-target" data-world-position={flightDestination.x+' '+flightDestination.z}><title>{flightDestination.name+' · direct virtual game distance'}</title><path d="M0 -9 9 0 0 9 -9 0Z" fill="#257be8" stroke="#fff" strokeWidth="1.8"/><circle r="2.5" fill="#fff"/><text textAnchor="middle" y={flightDestination.z<player.z?17:-13} fontSize="9" fontWeight="700" fill="#205fa6" stroke="#f0f2ef" paintOrder="stroke" strokeWidth="2.5">{flightDestination.code==='BBS'?'Bhubaneswar':'Puri'}</text></g>
  </g>}
  {target&&<circle cx={target.x} cy={target.z} r="120" fill="#55c7ff" stroke="white" strokeWidth="25"/>}
  <g data-world-position={player.x+' '+player.z} transform={'translate('+player.x+' '+player.z+') rotate('+(180-(player.heading??0)*180/Math.PI)+')'} data-testid="odisha-player-marker">{mode==='air'&&flightDestination?<g transform={'scale('+iconScale+')'} data-testid="live-aircraft-map-icon"><circle r="9" fill="#1a5fbb" stroke="white" strokeWidth="1.5"/><path d="M0 -8 1.6 -6 1.6 -2 7 1.9 7 3 1.6 1.7 1.6 5 3 6.8 0 6.2 -3 6.8 -1.6 5 -1.6 1.7 -7 3 -7 1.9 -1.6 -2 -1.6 -6Z" fill="#fff" strokeLinejoin="round"/></g>:driver&&next?<g transform={`scale(${cameraBounds[3]/(compact?110:260)})`} data-testid="live-train-map-icon"><circle r="9" fill="#168cca" stroke="#fff" strokeWidth="1.5"/><rect x="-4" y="-5.5" width="8" height="10.5" rx="2" fill="white"/><path d="M-2.5 -3H2.5M-2.5 1.5H2.5M-3 5 0 7 3 5" fill="none" stroke="#168cca" strokeWidth="1.2" strokeLinecap="round"/></g>:<g transform={(compact||follow)?(mode==='rail'?"scale(.92)":"scale(.42)"):undefined}><circle r="160"  fill={mode==='air'?'#af83e5':'#169dcc'} stroke="white" strokeWidth="22"/>{mode==='air'?<path d="M0 -100V100M-88 0H88M-50 -50L50 50M50 -50L-50 50" fill="none" stroke="white" strokeWidth="12" strokeLinecap="round"/>:<path d="M0 -140L85 105L0 48L-85 105Z" fill="white"/>}</g>}</g>
 </svg>
}
