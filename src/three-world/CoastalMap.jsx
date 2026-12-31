import ConnectedCityRoads,{connectedRoutePath,regionalMapPoint} from './ConnectedCityRoads.jsx'
import {planOpenRoadGuide,openRoadTarget} from './regional/openRoadNavigation.js'
import {BYPASS_SLIP_POINTS,BYPASS_ISLAND_OUTLINE} from './highwayJunctionLayout.js'
import {useState,useMemo,useRef,useEffect} from 'react'
import {planDrivingRoute,routeSvgPath,followDrivingRoute} from './cityDirections.js'
import {LOCAL_MAP_WIDTH,LOCAL_MAP_HEIGHT,mapTranslation,mapTargetOffset} from './mapTracking.js'
import {odishaToPuri} from './odishaMapCoordinates.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import CityMap from './CityMap.jsx'
import RegionalTransitMap from './RegionalTransitMap.jsx'
import DrivingMinimap from './DrivingMinimap.jsx'
import {puriToOdisha} from './odishaMapCoordinates.js'
import {prewarmDrivingMap,followDrivingMapGuide,drivingTurnCue,drivingCueText,regionalRailMapPaths} from './drivingMapData.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {Navigation,Building2,LocateFixed,Maximize2,CornerUpLeft,CornerUpRight,ArrowUp} from 'lucide-react'
import LandmarkGlyph from './LandmarkGlyph.jsx'
import {walkingMiniatures,walkingRouteDistance} from './walkingMapLayout.js'
import './walkingMinimap.css'
const pts=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const outline=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const railOutline=METRO_ROUTE_SAMPLES.filter((_,i)=>i%12===0).map(p=>p.x+','+p.z).join(' ')
export default function CoastalMap({location,returnToTower,lookAtTower,disabled,mobile=false,compact=false,currentPlace=null,stationId=null,nextMetroId=null,selectedDestination,onDestination,reducedMotion=false,travelMode="road",regionalPosition=null,drivingMode=undefined,flightTarget=null}){
 const [expanded,setExpanded]=useState(false),[localDestination,setLocalDestination]=useState(null),routeCache=useRef(null),regionalCache=useRef(null)
 const destination=selectedDestination===undefined?localDestination:selectedDestination,setDestination=onDestination??setLocalDestination
 const isRegional=Boolean(regionalPosition),activeFlightGuidance=!!(regionalPosition&&travelMode==='air'&&flightTarget)
 const p=regionalPosition?odishaToPuri(regionalPosition):location,x=p.x??0,z=p.z??30,heading=p.heading??0
 const routeX=regionalPosition?PURI_HIGHWAY_GATE.x:Math.round(x/8)*8,routeZ=regionalPosition?PURI_HIGHWAY_GATE.z:Math.round(z/8)*8
 const rx=regionalPosition?Math.round(regionalPosition.x/12)*12:null,rz=regionalPosition?Math.round(regionalPosition.z/12)*12:null
 const route=useMemo(()=>{
  if(activeFlightGuidance||!destination||isRegional&&destination.regionalId){routeCache.current=null;return null}
  const origin={x:routeX,z:routeZ},cached=routeCache.current
  if(cached?.destination.id===destination.id){const remaining=followDrivingRoute(origin,cached);if(remaining)return remaining}
  const next=planDrivingRoute(origin,destination);routeCache.current=next;return next
 },[destination,routeX,routeZ,isRegional,activeFlightGuidance])
 const regionalGuide=useMemo(()=>{
  if(activeFlightGuidance){regionalCache.current=null;return null}
  const target=destination?.regionalId??(rx!=null&&destination?'puri-gateway':null)
  if(!target){regionalCache.current=null;return null}
  const origin=rx==null?openRoadTarget('puri-gateway'):{x:rx,z:rz}
  if(regionalCache.current?.target===target){
   const follow=followDrivingMapGuide(origin,regionalCache.current.guide)
   if(follow)return follow
  }
  const guide=planOpenRoadGuide(origin,target);regionalCache.current={target,guide};return guide
 },[destination,rx,rz,activeFlightGuidance])
 // Warm the shared spatial road index during idle time, before the player
 // enters a car; never fetch tiles or rebuild the global network per frame.
 useEffect(()=>{if(typeof window==='undefined')return;const work=()=>prewarmDrivingMap();if(window.requestIdleCallback){const id=window.requestIdleCallback(work,{timeout:2500});return ()=>window.cancelIdleCallback?.(id)}const id=window.setTimeout(work,350);return ()=>window.clearTimeout(id)},[])
 const drivingPaths=useMemo(()=>{const local=route?.points?.length?[route.points.map(puriToOdisha)]:[],regional=regionalGuide?.segments?.map(s=>s.points)??[];return isRegional?[...regional,...local]:[...local,...regional]},[route,regionalGuide,isRegional])
 const width=LOCAL_MAP_WIDTH,height=LOCAL_MAP_HEIGHT,viewBox=`0 0 ${width} ${height}`,indicator=mapTargetOffset(x,z,destination?.regionalId?regionalMapPoint(destination.regionalId):destination)
 const bounds=[-50000,-50000,50000,50000]
 const followStyle={transform:mapTranslation(x,z),transition:reducedMotion?'none':'transform 110ms linear'}
 // Driving uses a bounded, heading-up road view from the actual car pose.
 // Walking/rail/air retain their original maps and destination chooser.
 const driving=travelMode==='road'&&(drivingMode??(location?.driving&&!location?.regionalFoot))
 const regionalWalking=isRegional&&!driving&&travelMode==='road'
 if(isRegional&&travelMode==='air'&&flightTarget)return <RegionalTransitMap position={regionalPosition} mobile={mobile} mode="air" reducedMotion={reducedMotion} flightTarget={flightTarget} detail={flightTarget.name+' · '+(flightTarget.distance/1000).toFixed(1)+' km game distance'} detailTitle="Direct virtual destination; arcade world only"/>
 if(driving||regionalWalking){
  const worldPosition=regionalPosition??puriToOdisha({x,z,heading})
  const destinationPoint=destination?.regionalId?regionalMapPoint(destination.regionalId):destination
  const turnCue=driving&&destination?drivingTurnCue(drivingPaths,worldPosition):null
  return <><DrivingMinimap position={worldPosition} mapMode={regionalWalking?'walk':'drive'} placeTitle={regionalWalking?currentPlace:null} railPaths={regionalWalking?regionalRailMapPaths:undefined} paths={drivingPaths} destination={destination} target={destinationPoint?puriToOdisha(destinationPoint):null} mobile={mobile} reducedMotion={reducedMotion} onExpand={()=>setExpanded(true)}/>{!expanded&&turnCue&&<div className="driving-navigation-cue" role="status" data-testid="driving-navigation-cue">{turnCue.kind==='left'?<CornerUpLeft size={18}/>:turnCue.kind==='right'?<CornerUpRight size={18}/>:<ArrowUp size={18}/>}<span>{drivingCueText(turnCue)}</span></div>}<CityMap travelMode={travelMode} stationId={stationId} currentPlace={currentPlace} open={expanded} onClose={()=>setExpanded(false)} location={{x,z,heading}} regionalPosition={regionalPosition} destination={destination} route={route} regionalGuide={regionalGuide} turnCue={expanded?turnCue:null} onDestination={setDestination}/></>
 }


 const distance=walkingRouteDistance(destination,route,regionalGuide)
 const icons=walkingMiniatures(x,z,stationId,travelMode==='rail',nextMetroId),placeTitle=currentPlace||'Puri Golden Beach'
 return <><section className={'walking-minimap'+(mobile?' walking-minimap-mobile':'')} data-testid="persistent-city-minimap" aria-label="Saffix Tower city minimap" title={placeTitle+(destination?' · '+destination.name:'')}>
  <button type="button" className="walking-map-canvas" aria-label="Expand city map" aria-expanded={expanded} onClick={()=>setExpanded(true)}>
   <svg viewBox={viewBox} className="walking-map-svg" aria-label="Map of roads, Puri Golden Beach, Saffix Tower and player" data-testid="following-city-map">
    <g data-testid="minimap-scrolling-map" style={followStyle}>
     <rect x={bounds[0]} y={bounds[1]} width={bounds[2]-bounds[0]} height={bounds[3]-bounds[1]} fill="#f0f2ef"/>
     <rect x={bounds[0]} y="75" width={bounds[2]-bounds[0]} height={bounds[3]-75} fill="#c3dfea"/>
     <rect x={bounds[0]} y="52" width={bounds[2]-bounds[0]} height="25" fill="#e9ddbd"/>
     <rect x={TEMPLE_SITE.x-TEMPLE_SITE.halfWidth} y={TEMPLE_SITE.z-TEMPLE_SITE.halfDepth} width={TEMPLE_SITE.halfWidth*2} height={TEMPLE_SITE.halfDepth*2} fill="#e1d4bd" stroke="#c5ad8b" strokeWidth="4" rx="5"><title>Jagannath Temple precinct</title></rect>
     <ConnectedCityRoads labels={false} showMarkers={false} theme="light" worldUnitsPerPixel={width/(mobile?120:156)}/>
     <path d={outline} fill="none" stroke="#a4b0b8" strokeWidth={ROAD_HALF*2+14}/><path d={outline} fill="none" stroke="#fff" strokeWidth={ROAD_HALF*2+6}/>
     {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#b0bbc3" strokeWidth={(s.half??STREET_HALF)*2+5} strokeLinecap="round"/>)}
     <polyline points={BYPASS_SLIP_POINTS.map(p=>p.x+','+p.z).join(' ')} fill="none" stroke="#a6b2bb" strokeWidth="20" strokeLinejoin="round"/>
     <polygon points={BYPASS_ISLAND_OUTLINE.map(p=>p.x+','+p.z).join(' ')} fill="#d7ddd2" stroke="#becbc3" strokeWidth="3"/>
     <polyline points={railOutline} fill="none" stroke="#dda765" strokeWidth="13" strokeLinejoin="round"/>
     <g transform={`translate(${PURI_HIGHWAY_GATE.x} ${PURI_HIGHWAY_GATE.z})`} data-testid="nh316-minimap-gateway"><title>NH316 Bhubaneswar Gateway</title><rect x="-20" y="-20" width="40" height="40" rx="7" fill="#fff" stroke="#a7b8ca" strokeWidth="3"/><path d="M0 10V-9M-8 -1L0 -9L8 -1" fill="none" stroke="#2563a9" strokeWidth="4" strokeLinecap="round"/></g>
     {route&&<><path d={routeSvgPath(route)} fill="none" stroke="#f7fcff" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round"/><path d={routeSvgPath(route)} fill="none" stroke="#287ae9" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round"/><circle cx={destination.x} cy={destination.z} r="19" fill="#287ae9" stroke="white" strokeWidth="5"/></>}
     {regionalGuide&&<path d={connectedRoutePath(regionalGuide)} fill="none" stroke="#287ae9" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round"/>}
     <g data-testid="walking-landmark-miniatures">{icons.map(m=><g key={m.id} transform={`translate(${m.x} ${m.z})`}><title>{m.name}</title><rect x={-m.size*.48} y={-m.size*.53} width={m.size*.96} height={m.size*1.02} rx={m.size*.22} fill="#fff" fillOpacity=".95" stroke={m.id==='metro:'+nextMetroId?'#287ae9':'#ccd6df'} strokeWidth={m.id==='metro:'+nextMetroId?5:3}/><LandmarkGlyph kind={m.kind} transform={`scale(${m.size/50})`}/></g>)}</g>
    </g>
    {indicator&&<g data-testid="minimap-target-bearing" transform={`translate(${indicator.x} ${indicator.z}) rotate(${indicator.rotation})`}><circle r="22" fill="#287ae9" stroke="#fff" strokeWidth="4"/><path d="M0 -15L11 8L0 4L-11 8Z" fill="#fff"/></g>}
    <g data-testid="minimap-player-marker" data-world-position={`${x} ${z}`} transform={`translate(${width/2} ${height/2}) rotate(${180-heading*180/Math.PI})`}><circle r="32" fill="#287ae9" opacity=".19"/><circle r="24" stroke="#fff" strokeWidth="4" fill="#287ae9"/><path d="M0 -25L15 14L0 8L-15 14Z" fill="#fff" stroke="#205eac" strokeWidth="2.6" strokeLinejoin="round"/></g>
   </svg>
   <span className="walking-map-expand" aria-hidden="true"><Maximize2 size={12}/></span>
  </button>
  {!compact&&<div className="walking-map-strip">
   <button type="button" aria-label="Return to tower" title="Return to tower" disabled={disabled} onClick={returnToTower}><Building2 size={16}/></button>
   {distance?<span className="walking-map-distance" title={destination?.name}><Navigation size={10} aria-hidden="true"/>{distance}</span>:<span aria-hidden="true"/>}
   <button type="button" aria-label="Look at tower" title="Look at tower" onClick={lookAtTower}><LocateFixed size={16}/></button>
  </div>}
  {compact&&distance&&<div className="walking-map-compact-distance" title={destination?.name}><Navigation size={10} aria-hidden="true"/>{distance}</div>}
 </section><CityMap travelMode={travelMode} stationId={stationId} currentPlace={currentPlace} open={expanded} onClose={()=>setExpanded(false)} location={{x,z,heading}} regionalPosition={regionalPosition} destination={destination} route={route} regionalGuide={regionalGuide} onDestination={setDestination}/></>
}
