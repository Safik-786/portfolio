import ConnectedCityRoads,{connectedRoutePath,regionalMapPoint} from './ConnectedCityRoads.jsx'
import {planOpenRoadGuide,openRoadTarget} from './regional/openRoadNavigation.js'
import {BYPASS_SLIP_POINTS,BYPASS_ISLAND_OUTLINE} from './highwayJunctionLayout.js'
import {useState,useMemo,useRef,useEffect} from 'react'
import {planDrivingRoute,routeSvgPath,followDrivingRoute} from './cityDirections.js'
import {LOCAL_MAP_WIDTH,LOCAL_MAP_HEIGHT,mapTranslation,mapTargetOffset} from './mapTracking.js'
import {highwayMapSegment,HIGHWAY_LENGTH} from './regional/regionalRoute.js'
import {odishaToPuri} from './odishaMapCoordinates.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import CityMap from './CityMap.jsx'
import DrivingMinimap from './DrivingMinimap.jsx'
import {puriToOdisha} from './odishaMapCoordinates.js'
import {prewarmDrivingMap,followDrivingMapGuide} from './drivingMapData.js'
import {districtReserved} from './districtLayout.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {Navigation,Building2,LocateFixed} from 'lucide-react'
const pts=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const outline=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const highwayOutline=highwayMapSegment(0,HIGHWAY_LENGTH).map(odishaToPuri).map(p=>p.x+','+p.z).join(' ')
const railOutline=METRO_ROUTE_SAMPLES.filter((_,i)=>i%12===0).map(p=>p.x+','+p.z).join(' ')
const blocks=Array.from({length:5},(_,row)=>Array.from({length:12},(_,col)=>({x:-590+col*104,z:-610+row*121}))).flat().filter(({x,z})=>!districtReserved(x+30,z+23,38))
export default function CoastalMap({location,returnToTower,lookAtTower,disabled,mobile=false,compact=false,currentPlace=null,stationId=null,selectedDestination,onDestination,reducedMotion=false,travelMode="road",regionalPosition=null,drivingMode=undefined}){
 const [expanded,setExpanded]=useState(false),[localDestination,setLocalDestination]=useState(null),routeCache=useRef(null),regionalCache=useRef(null)
 const destination=selectedDestination===undefined?localDestination:selectedDestination,setDestination=onDestination??setLocalDestination
 const p=regionalPosition?odishaToPuri(regionalPosition):location,x=p.x??0,z=p.z??30,heading=p.heading??0
 const routeX=regionalPosition?PURI_HIGHWAY_GATE.x:Math.round(x/8)*8,routeZ=regionalPosition?PURI_HIGHWAY_GATE.z:Math.round(z/8)*8
 const rx=regionalPosition?Math.round(regionalPosition.x/12)*12:null,rz=regionalPosition?Math.round(regionalPosition.z/12)*12:null
 const route=useMemo(()=>{
  if(!destination||regionalPosition&&destination.regionalId){routeCache.current=null;return null}
  const origin={x:routeX,z:routeZ},cached=routeCache.current
  if(cached?.destination.id===destination.id){const remaining=followDrivingRoute(origin,cached);if(remaining)return remaining}
  const next=planDrivingRoute(origin,destination);routeCache.current=next;return next
 },[destination,routeX,routeZ,!!regionalPosition])
 const regionalGuide=useMemo(()=>{
  const target=destination?.regionalId??(rx!=null&&destination?'puri-gateway':null)
  if(!target){regionalCache.current=null;return null}
  const origin=rx==null?openRoadTarget('puri-gateway'):{x:rx,z:rz}
  if(regionalCache.current?.target===target){
   const follow=followDrivingMapGuide(origin,regionalCache.current.guide)
   if(follow)return follow
  }
  const guide=planOpenRoadGuide(origin,target);regionalCache.current={target,guide};return guide
 },[destination,rx,rz])
 // Warm the shared spatial road index during idle time, before the player
 // enters a car; never fetch tiles or rebuild the global network per frame.
 useEffect(()=>{if(typeof window==='undefined')return;const work=()=>prewarmDrivingMap();if(window.requestIdleCallback){const id=window.requestIdleCallback(work,{timeout:2500});return ()=>window.cancelIdleCallback?.(id)}const id=window.setTimeout(work,350);return ()=>window.clearTimeout(id)},[])
 const drivingPaths=useMemo(()=>{const local=route?.points?.length?[route.points.map(puriToOdisha)]:[],regional=regionalGuide?.segments?.map(s=>s.points)??[];return regionalPosition?[...regional,...local]:[...local,...regional]},[route,regionalGuide,!!regionalPosition])
 const width=LOCAL_MAP_WIDTH,height=LOCAL_MAP_HEIGHT,viewBox=`0 0 ${width} ${height}`,indicator=mapTargetOffset(x,z,(destination?.regionalId?regionalMapPoint(destination.regionalId):destination)??(!compact?PURI_HIGHWAY_GATE:null))
 const bounds=[-50000,-50000,50000,50000]
 const followStyle={transform:mapTranslation(x,z),transition:reducedMotion?'none':'transform 110ms linear'}
 // Driving uses a bounded, heading-up road view from the actual car pose.
 // Walking/rail/air retain their original maps and destination chooser.
 const driving=travelMode==='road'&&(drivingMode??(location?.driving&&!location?.regionalFoot))
 if(driving){
  const worldPosition=regionalPosition??puriToOdisha({x,z,heading})
  const destinationPoint=destination?.regionalId?regionalMapPoint(destination.regionalId):destination
  return <><DrivingMinimap position={worldPosition} paths={drivingPaths} destination={destination} target={destinationPoint?puriToOdisha(destinationPoint):null} remaining={destination&&(route||regionalGuide)?(route?.length??0)+(regionalGuide?.length??0):null} place={currentPlace} mobile={mobile} reducedMotion={reducedMotion} onExpand={()=>setExpanded(true)}/><CityMap travelMode={travelMode} stationId={stationId} currentPlace={currentPlace} open={expanded} onClose={()=>setExpanded(false)} location={{x,z,heading}} regionalPosition={regionalPosition} destination={destination} route={route} regionalGuide={regionalGuide} onDestination={setDestination}/></>
 }


 return <><div className={`pointer-events-auto absolute left-[max(.65rem,env(safe-area-inset-left))] z-20 overflow-hidden rounded-xl border border-white/25 bg-[#122a24]/90 shadow-xl backdrop-blur-sm ${compact?"top-[max(.65rem,env(safe-area-inset-top))] w-[clamp(88px,17vw,132px)] sm:w-[132px]":mobile?"top-[max(.55rem,env(safe-area-inset-top))] w-[clamp(100px,17vw,148px)]":"top-[max(.65rem,env(safe-area-inset-top))] w-[clamp(126px,19vw,195px)]"}`} data-testid="persistent-city-minimap" aria-label="Saffix Tower city minimap">
  {!compact&&<div className="flex items-center justify-center gap-1 border-b border-white/15 px-1 py-1 text-[10px] font-semibold leading-none text-[#f8e7c9]"><Navigation size={10}/> Saffix Tower</div>}
  <button type="button" className="block w-full" aria-label="Expand city map" aria-expanded={expanded} onClick={()=>setExpanded(true)}><svg viewBox={viewBox} className={mobile?"block w-full max-h-[21dvh]":"block w-full"} aria-label="Map of the road network, Puri Golden Beach, tower and player" data-testid="following-city-map"><g data-testid="minimap-scrolling-map" style={followStyle}>
   <rect x={bounds[0]} y={bounds[1]} width={bounds[2]-bounds[0]} height={bounds[3]-bounds[1]} fill="#39534b"/>
   <rect x={bounds[0]} y="75" width={bounds[2]-bounds[0]} height={bounds[3]-75} fill="#2b737e"/>
   <rect x={bounds[0]} y="52" width={bounds[2]-bounds[0]} height="25" fill="#aa9875"/>
   {blocks.map(({x,z})=><rect key={x+','+z} x={x} y={z} width="60" height="46" fill="#85988b" opacity=".43" rx="7"/>)}
   <rect x={TEMPLE_SITE.x-TEMPLE_SITE.halfWidth} y={TEMPLE_SITE.z-TEMPLE_SITE.halfDepth} width={TEMPLE_SITE.halfWidth*2} height={TEMPLE_SITE.halfDepth*2} fill="#ad9771" stroke="#f4dfb5" strokeWidth="4" rx="5"><title>Jagannath Temple precinct</title></rect>
   <ConnectedCityRoads labels={false}/>
   <path d={outline} fill="none" stroke="#142b28" strokeWidth={ROAD_HALF*2+16}/>
   <path d={outline} fill="none" stroke="#e2d6b9" strokeWidth={ROAD_HALF*2+8}/>
   {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#e2d6b9" strokeWidth={(s.half??STREET_HALF)*2+7} strokeLinecap="round"/>)}
   <polyline points={BYPASS_SLIP_POINTS.map(p=>p.x+','+p.z).join(' ')} fill="none" stroke="#e2d6b9" strokeWidth="20" strokeLinejoin="round"/><polygon points={BYPASS_ISLAND_OUTLINE.map(p=>p.x+','+p.z).join(' ')} fill="#709154" stroke="#e9e6d8" strokeWidth="3"/>
   <polyline points={railOutline} fill="none" stroke="#e8a755" strokeWidth="14" strokeLinejoin="round"/>
   {METRO_STATIONS.map(st=><circle key={st.id} cx={st.x} cy={st.z} r="12" fill={st.id===stationId?'#fff0c8':'#f0a047'} stroke="#152e27" strokeWidth="3"><title>{st.name}</title></circle>)}
   <g transform="translate(47.5 -248)"><title>Coastal Energy fuel station</title><circle r="29" fill="#245e4d" stroke="#f7d69f" strokeWidth="5"/><path d="M-10 14V-14h18v28m-14-23h10v9h-10m14-7l7 6v10q0 4 4 4t4-4v-11l-5-5" fill="none" stroke="#f7d69f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></g>
   <circle cx="0" cy="30" r="24" fill="#17443a" stroke="#f7d69f" strokeWidth="4"><title>Saffix Tower</title></circle>
   <rect x="-16" y="3" width="32" height="54" rx="5" fill="#f7d69f"/>
   <path d="M-13 17H13M-13 30H13M-13 43H13" stroke="#17443a" strokeWidth="5"/>
   <g transform={`translate(${PURI_HIGHWAY_GATE.x} ${PURI_HIGHWAY_GATE.z})`} data-testid="nh316-minimap-gateway"><title>NH316 Bhubaneswar Gateway</title><rect x="-17" y="-17" width="34" height="34" rx="6" fill="#55c7ff" stroke="#103756" strokeWidth="4"/><path d="M0 10V-9M-8 -1L0 -9L8 -1" fill="none" stroke="#102d35" strokeWidth="4" strokeLinecap="round"/><text y="-24" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#e0f4ff" stroke="#214039" strokeWidth="2" paintOrder="stroke">NH316</text></g>
   {route&&<><path d={routeSvgPath(route)} fill="none" stroke="#133b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round"/><path d={routeSvgPath(route)} fill="none" stroke="#55c7ff" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round"/><circle cx={destination.x} cy={destination.z} r="24" fill="#55c7ff" stroke="white" strokeWidth="5"/></>}
   {regionalGuide&&<path d={connectedRoutePath(regionalGuide)} fill="none" stroke="#55c7ff" strokeWidth="16" strokeLinejoin="round" strokeLinecap="round"/>}
   </g>
   {indicator&&<g data-testid="minimap-target-bearing" transform={`translate(${indicator.x} ${indicator.z}) rotate(${indicator.rotation})`}><circle r="19" fill="#55c7ff" stroke="#103756" strokeWidth="4"/><path d="M0 -13L9 7L0 3L-9 7Z" fill="#fff"/></g>}
   <g data-testid="minimap-player-marker" data-world-position={`${x} ${z}`} transform={`translate(${width/2} ${height/2}) rotate(${180-heading*180/Math.PI})`}><circle r="18" stroke="#f8ffff" strokeWidth="3" fill="#069ec1"/><path d="M0 -21L12 13L0 7L-12 13Z" fill="#fff" stroke="#073d4b" strokeWidth="2" strokeLinejoin="round"/></g>
  </svg></button>
  {compact&&currentPlace&&<div className="truncate border-t border-white/15 px-1 py-1 text-center text-[9px] text-[#f8e7c9]" title={currentPlace}>{currentPlace}</div>}
  {!compact&&<><div className="border-t border-white/15 bg-[#235f69] px-1 py-1 text-center text-[10px] font-semibold leading-none text-[#fff1d2]">{destination?(route||regionalGuide?(((route?.length??0)+(regionalGuide?.length??0))/1000).toFixed(2)+' km · '+destination.name:'Route unavailable'):(currentPlace||'Puri Golden Beach')}</div>
  <div className="grid grid-cols-2 divide-x divide-white/20 border-t border-white/20">
   <button type="button" aria-label="Return to tower" title="Return to tower" disabled={disabled} className="flex items-center justify-center py-1.5 text-[#f8e7c9] hover:bg-white/10 disabled:opacity-50" onClick={returnToTower}><Building2 size={16}/></button>
   <button type="button" aria-label="Look at tower" title="Look at tower" className="flex items-center justify-center py-1.5 text-[#f8e7c9] hover:bg-white/10" onClick={lookAtTower}><LocateFixed size={16}/></button>
  </div>
 </>}</div><CityMap travelMode={travelMode} stationId={stationId} currentPlace={currentPlace} open={expanded} onClose={()=>setExpanded(false)} location={{x,z,heading}} regionalPosition={regionalPosition} destination={destination} route={route} regionalGuide={regionalGuide} onDestination={setDestination}/></>
}
