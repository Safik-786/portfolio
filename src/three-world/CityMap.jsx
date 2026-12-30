import {planOpenRoadGuide,openRoadTarget} from './regional/openRoadNavigation.js'
import {BYPASS_SLIP_POINTS,BYPASS_ISLAND_OUTLINE} from './highwayJunctionLayout.js'
import {useEffect,useState,useRef,useMemo} from 'react'
import {X,MapPin,TrainFront,Navigation,Search,Route,Plus,Minus,Maximize2,List,LocateFixed,CornerUpLeft,CornerUpRight,ArrowUp} from 'lucide-react'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {REGIONAL_CITY_CHOICES,searchMapDestinations} from './regional/mapDestinations.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import {ROAD_DESTINATIONS,routeSvgPath} from './cityDirections.js'
import {CITY_MAP_LANDMARKS,CITY_MAP_METRO_DESTINATIONS} from './cityMapDestinations.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import ConnectedCityRoads,{CONNECTED_CITY_BOUNDS,regionalMapPoint,connectedRoutePath} from './ConnectedCityRoads.jsx'
import LandmarkGlyph,{LandmarkThumbnail} from './LandmarkGlyph.jsx'
import {expandedLandmarkLayout,landmarkForDestination} from './landmarkMapData.js'

const points=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const path=pts=>pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const rail=path(METRO_ROUTE_SAMPLES.filter((_,i)=>i%8===0)),roads=path(points)
function DestinationButton({item,kind,selected,onSelect}){
 const active=selected?.id===item.id
 return <button type="button" data-map-destination={item.id} aria-pressed={active} aria-label={'Route to '+item.name+(kind==='metro'?' metro station':'')} onClick={()=>onSelect(item)} className={'flex min-h-10 w-full items-center gap-1.5 rounded-md px-1 py-1 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#55c7ff] '+(active?'bg-blue-100 text-blue-800':'text-slate-700 hover:bg-slate-100 active:bg-slate-200')}>
  <LandmarkThumbnail kind={landmarkForDestination(item.id)?.kind??(kind==='metro'?'metro':'landmark')} size={26}/>
  <span className="min-w-0 flex-1">{item.id==='fuel'?'Coastal Energy':item.name}</span>{active&&<Route size={13} className="shrink-0 text-blue-600"/>}
 </button>
}
export default function CityMap({open,onClose,location={},stationId,destination,route,regionalGuide:providedGuide,turnCue=null,onDestination,currentPlace,regionalPosition=null}){
 const [query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false),[placesOpen,setPlacesOpen]=useState(false),[following,setFollowing]=useState(false),[viewport,setViewport]=useState(null)
 const mapScroll=useRef(null)
 const regionalGuide=useMemo(()=>providedGuide!==undefined?providedGuide:destination?.regionalId?planOpenRoadGuide(regionalPosition??openRoadTarget('puri-gateway'),destination.regionalId):null,[providedGuide,destination,regionalPosition])
 const matches=searchMapDestinations([...ROAD_DESTINATIONS,...CITY_MAP_METRO_DESTINATIONS,...REGIONAL_CITY_CHOICES],query)
 const selectDestination=d=>{onDestination?.(d);setSearchOpen(false);setPlacesOpen(false);setQuery('');setFollowing(false);setViewport(null);if(mapScroll.current)mapScroll.current.scrollTop=0}
 const mapSvg=useRef(null),pointers=useRef(new Map()),[mapSize,setMapSize]=useState({width:580,height:430})
 useEffect(()=>{if(!open||!mapSvg.current)return;const element=mapSvg.current,measure=()=>{const r=element.getBoundingClientRect(),width=Math.round(r.width),height=Math.round(r.height);if(width>0&&height>0)setMapSize(v=>v.width===width&&v.height===height?v:{width,height})};measure();if(typeof ResizeObserver==='undefined')return;const o=new ResizeObserver(measure);o.observe(element);return()=>o.disconnect()},[open])
 useEffect(()=>{if(!open)return;const onKey=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[open,onClose])
 if(!open)return null
 const current=METRO_STATIONS.find(s=>s.id===stationId),x=location.x??current?.x??0,z=location.z??current?.z??30
 const target=destination?.regionalId?regionalMapPoint(destination.regionalId):destination
 const localBounds=regionalPosition?[x-760,z-640,x+760,z+640]:[Math.min(-1120,x-100),Math.min(PURI_HIGHWAY_GATE.z-220,z-100),Math.max(1130,x+100),Math.max(185,z+100)]
 const selectedBounds=target?[Math.min(localBounds[0],target.x-300),Math.min(localBounds[1],target.z-300),Math.max(localBounds[2],target.x+300),Math.max(localBounds[3],target.z+300)]:localBounds
 const bounds=following?[x-430,z-320,x+430,z+320]:viewport??selectedBounds,viewBox=[bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]].join(" ")
 const pxPerWorld=Math.max(1e-8,Math.min(mapSize.width/(bounds[2]-bounds[0]),mapSize.height/(bounds[3]-bounds[1])))
 const markerScale=12/(34*pxPerWorld),routeStroke=(base,minPx)=>Math.max(base,minPx/pxPerWorld)
 const miniatures=expandedLandmarkLayout({bounds,viewWidth:mapSize.width,viewHeight:mapSize.height,selectedId:destination?.id,player:{x,z},target})
 const zoomBy=f=>{setFollowing(false);setViewport(v=>{const a=v??bounds,cx=(a[0]+a[2])/2,cz=(a[1]+a[3])/2,w=Math.max(180,Math.min(65000,(a[2]-a[0])*f)),h=w*(a[3]-a[1])/(a[2]-a[0]);return [cx-w/2,cz-h/2,cx+w/2,cz+h/2]})}
 const pointerDown=e=>{e.currentTarget.setPointerCapture?.(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});setFollowing(false)}
 const pointerMove=e=>{const old=pointers.current.get(e.pointerId);if(!old)return;const next={x:e.clientX,y:e.clientY},other=[...pointers.current.entries()].find(([id])=>id!==e.pointerId)?.[1]
  if(other){const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(next.x-other.x,next.y-other.y);if(a>5&&b>5)zoomBy(a/b)}
  else{const r=mapSvg.current?.getBoundingClientRect();if(r?.width&&r.height)setViewport(v=>{const q=v??bounds,s=Math.max((q[2]-q[0])/r.width,(q[3]-q[1])/r.height),dx=(next.x-old.x)*s,dz=(next.y-old.y)*s;return [q[0]-dx,q[1]-dz,q[2]-dx,q[3]-dz]})}pointers.current.set(e.pointerId,next)}
 const pointerUp=e=>pointers.current.delete(e.pointerId)
 const toolbarButton='grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500'
 return <div role="dialog" aria-modal="true" aria-label="Explore Odisha city map" className="pointer-events-auto absolute inset-0 z-[55] grid place-items-center bg-slate-950/55 p-2 backdrop-blur-sm" onClick={onClose}>
  <section data-testid="odisha-light-map-panel" className="flex max-h-[94dvh] w-[min(96vw,900px)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onClick={e=>e.stopPropagation()}>
   <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-1.5">
    <h2 className="flex min-w-0 items-center gap-1.5 truncate text-sm font-bold tracking-tight text-slate-800 sm:text-base"><MapPin size={18} className="shrink-0 text-blue-600"/> Explore Odisha</h2>
    <div className="flex items-center gap-1.5">
     <button type="button" aria-label={following?"Show full city overview":"Follow current location"} title={following?"Overview":"Follow player"} onClick={()=>{setViewport(null);setFollowing(v=>!v)}} className={toolbarButton+(following?' !border-blue-300 !bg-blue-100 !text-blue-700':'')}><LocateFixed size={17}/></button>
     <button type="button" aria-label="Fit connected world map" title="Full world map" onClick={()=>{setViewport(CONNECTED_CITY_BOUNDS);setFollowing(false)}} className={toolbarButton}><Maximize2 size={17}/></button>
     <button type="button" aria-label="Show destination list" aria-expanded={placesOpen} title="Places" onClick={()=>{setSearchOpen(false);setPlacesOpen(v=>!v)}} className={toolbarButton+(placesOpen?' !border-blue-300 !bg-blue-100 !text-blue-700':'')}><List size={18}/></button>
     <button type="button" aria-label="Search driving destination" aria-expanded={searchOpen} title="Search" onClick={()=>{setPlacesOpen(false);setSearchOpen(v=>!v)}} className={toolbarButton+(searchOpen?' !border-blue-300 !bg-blue-100 !text-blue-700':'')}><Search size={18}/></button>
     <button type="button" aria-label="Close city map" title="Close map" className={toolbarButton} onClick={onClose}><X size={18}/></button>
    </div>
   </header>
   {destination&&<div className="flex shrink-0 items-center gap-2 border-b border-blue-100 bg-blue-50 px-3 py-1.5 text-xs text-slate-800"><Route size={17} className="shrink-0 text-blue-600"/><div className="min-w-0 flex-1"><p className="truncate font-semibold">{destination.name}</p>{turnCue&&<p className="flex items-center gap-1 text-[10px] text-blue-700">{turnCue.kind==='left'?<CornerUpLeft size={13}/>:turnCue.kind==='right'?<CornerUpRight size={13}/>:<ArrowUp size={13}/>}<span>{turnCue.text}{Number.isFinite(turnCue.distance)?' · '+Math.round(turnCue.distance)+' m':''}</span></p>}</div><small className="shrink-0 font-semibold text-blue-700" title={route?destination.subtitle:undefined}>{route||regionalGuide?(((route?.length??0)+(regionalGuide?.length??0))/1000).toFixed(2)+' km':'No route'}</small><button type="button" className="rounded p-1 text-slate-600 hover:bg-blue-100" aria-label="Clear driving route" onClick={()=>{onDestination?.(null);setViewport(null)}}><X size={15}/></button></div>}
   <div className="relative h-[min(66dvh,540px)] min-h-[175px] shrink overflow-hidden bg-[#f0f2ef]">
    <svg ref={mapSvg} style={{touchAction:"none",cursor:"grab"}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onWheel={e=>zoomBy(e.deltaY>0?1.18:.85)} onDoubleClick={()=>zoomBy(.55)} data-testid="odisha-connected-map" className="block h-full w-full bg-[#f0f2ef]" viewBox={viewBox} aria-label="Connected Puri and Bhubaneswar city map">
     <rect x={bounds[0]} y={bounds[1]} width={bounds[2]-bounds[0]} height={bounds[3]-bounds[1]} fill="#f0f2ef"/><rect x={bounds[0]} y="75" width={bounds[2]-bounds[0]} height={Math.max(0,bounds[3]-75)} fill="#c3dfea"/><rect x={bounds[0]} y="55" width={bounds[2]-bounds[0]} height="20" fill="#e9ddbd"/>
     <rect data-testid="central-temple-precinct" x={TEMPLE_SITE.x-TEMPLE_SITE.halfWidth} y={TEMPLE_SITE.z-TEMPLE_SITE.halfDepth} width={2*TEMPLE_SITE.halfWidth} height={2*TEMPLE_SITE.halfDepth} fill="#d8c7a6" stroke="#bca078" strokeWidth="5" rx="5"><title>Jagannath Temple precinct</title></rect>
     <ConnectedCityRoads showMarkers={false} theme="light" worldUnitsPerPixel={1/pxPerWorld}/><path d={roads} fill="none" stroke="#a7b3b9" strokeWidth={2*ROAD_HALF+12}/><path d={roads} fill="none" stroke="#ffffff" strokeWidth={2*ROAD_HALF+6}/>
     {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#a6b3bc" opacity=".85" strokeWidth={2*(s.half??STREET_HALF)+5}/>)}
     <polyline points={BYPASS_SLIP_POINTS.map(p=>p.x+','+p.z).join(' ')} fill="none" stroke="#98a6af" strokeWidth="21" strokeLinejoin="round" data-testid="puri-bypass-slip-map"/><polygon points={BYPASS_ISLAND_OUTLINE.map(p=>p.x+','+p.z).join(' ')} fill="#b4c2aa" stroke="#e5e7e1" strokeWidth="3"><title>Puri bypass statue island</title></polygon>
     <path d={rail} fill="none" stroke="#aeb5bc" strokeWidth="31" strokeLinejoin="round"/><path d={rail} fill="none" stroke="#daa35e" strokeWidth="13" strokeLinejoin="round"/>
     {route&&<><path d={routeSvgPath(route)} fill="none" stroke="#103756" strokeWidth={routeStroke(23,3.5)} strokeLinejoin="round" strokeLinecap="round"/><path data-testid="odisha-city-route" d={routeSvgPath(route)} fill="none" stroke="#55c7ff" strokeWidth={routeStroke(13,2)} strokeLinejoin="round" strokeLinecap="round"/><circle cx={destination.x} cy={destination.z} r={Math.max(25,5/pxPerWorld)} fill="#55c7ff" stroke="white" strokeWidth={routeStroke(5,1.3)}/></>}
     {regionalGuide&&<path data-testid="odisha-regional-route" d={connectedRoutePath(regionalGuide)} fill="none" stroke="#55c7ff" strokeWidth={routeStroke(18,2.5)} strokeLinecap="round" strokeLinejoin="round"/>}
     {target&&destination?.regionalId&&<circle cx={target.x} cy={target.z} r={Math.max(30,5/pxPerWorld)} fill="#55c7ff" stroke="white" strokeWidth={routeStroke(5,1.3)}/>}
     <g data-testid="expanded-landmark-miniatures">{miniatures.map(m=><g key={m.id} data-map-landmark={m.id} data-testid={m.id==='nh316'?'odisha-puri-gateway':undefined} role={m.destination?'button':undefined} tabIndex={m.destination?0:undefined} aria-label={m.destination?'Route to '+m.destination.name:m.name} aria-pressed={m.destination?m.active:undefined} style={{cursor:m.destination?'pointer':'default'}} onPointerDown={m.destination?e=>e.stopPropagation():undefined} onClick={m.destination?e=>{e.stopPropagation();selectDestination(m.destination)}:undefined} onKeyDown={m.destination?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();selectDestination(m.destination)}}:undefined}>
      <title>{m.name+(m.destination?' · choose driving route':'')}</title>
      {m.leader&&<><path d={`M${m.x} ${m.z}L${m.displayX} ${m.displayZ}`} stroke={m.active?'#247be4':'#899ba6'} strokeWidth={1.15*m.unitsPerPixel} strokeDasharray={`${2.5*m.unitsPerPixel} ${2*m.unitsPerPixel}`} opacity=".85" fill="none"/><circle cx={m.x} cy={m.z} r={2.3*m.unitsPerPixel} fill="#fff" stroke="#7c8f99" strokeWidth={m.unitsPerPixel}/></>}
      <g transform={`translate(${m.displayX} ${m.displayZ})`}><rect x={-m.size*.49} y={-m.size*.55} width={m.size*.98} height={m.size*1.06} rx={m.size*.22} fill={m.active?'#e2efff':'#ffffff'} fillOpacity={m.active?1:.91} stroke={m.active?'#368cfa':'#c4cfd3'} strokeOpacity={m.active?1:.77} strokeWidth={m.unitsPerPixel}/><LandmarkGlyph kind={m.kind} transform={`scale(${m.size/50})`}/>{m.showLabel&&<text y={m.labelY} textAnchor="middle" fontSize={m.labelSize} fontWeight="700" fill={m.active?'#0e5ebd':'#344550'} stroke="#ffffff" strokeWidth={2.5*m.unitsPerPixel} paintOrder="stroke">{m.text}</text>}</g>
     </g>)}</g>
     <g data-testid="odisha-helipad" transform="translate(32 16)"><title>Saffix Tower helipad</title><circle r="21" fill="#fff" stroke="#997abd" strokeWidth="4"/><text y="9" textAnchor="middle" fontSize="25" fill="#7e5bb4">H</text></g>
     <g data-testid="odisha-player-marker" transform={`translate(${x} ${z}) rotate(${180-(location.heading??0)*180/Math.PI}) scale(${markerScale})`}><circle r="34" fill="#169dcc" stroke="#efffff" strokeWidth="6"/><path d="M0 -28L17 24L0 12L-17 24Z" fill="white"/></g>
    </svg>
    <div className="absolute bottom-2 right-2 z-10 flex flex-col gap-1.5" aria-label="Map zoom controls"><button type="button" aria-label="Zoom in city map" title="Zoom in" className={toolbarButton} onClick={()=>zoomBy(.72)}><Plus size={19}/></button><button type="button" aria-label="Zoom out city map" title="Zoom out" className={toolbarButton} onClick={()=>zoomBy(1.38)}><Minus size={19}/></button></div>
    <aside ref={mapScroll} className={(placesOpen?'block':'hidden')+' absolute inset-y-2 right-13 z-20 w-[min(78vw,290px)] overflow-auto rounded-xl border border-slate-200 bg-white/98 p-3 text-[12px] text-slate-700 shadow-xl'} aria-label="Destination list">
     <div className="mb-2 flex items-center justify-between"><strong className="text-sm text-slate-900">Places</strong><button type="button" className="rounded p-1 hover:bg-slate-100" aria-label="Close destination list" onClick={()=>setPlacesOpen(false)}><X size={16}/></button></div>
     <button type="button" aria-pressed={destination?.id===REGIONAL_CITY_CHOICES[0].id} onClick={()=>selectDestination(REGIONAL_CITY_CHOICES[0])} className="mb-2 flex w-full items-center gap-1.5 rounded-lg bg-blue-50 px-2 py-2 text-left font-semibold text-blue-700"><Navigation size={15}/> Bhubaneswar via NH316</button>
     <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-900"><MapPin size={15}/> Landmarks</div>
     <div className="grid grid-cols-1">{CITY_MAP_LANDMARKS.map(d=><DestinationButton key={d.id} item={d} selected={destination} onSelect={selectDestination}/>)}</div>
     <div className="mb-1 mt-2 flex items-center gap-1.5 font-semibold text-slate-900"><TrainFront size={15}/> Metro stations</div>
     <div className="grid grid-cols-1">{CITY_MAP_METRO_DESTINATIONS.map(d=><DestinationButton key={d.id} item={d} kind="metro" selected={destination} onSelect={selectDestination}/>)}</div>
     {['Puri corridor','Bhubaneswar'].map(group=><div key={group}><div className="mb-1 mt-2 flex items-center gap-1.5 font-semibold text-slate-900"><MapPin size={15}/> {group}</div><div className="grid grid-cols-1">{REGIONAL_CITY_CHOICES.filter(d=>d.searchGroup===group).map(d=><DestinationButton key={d.id} item={d} kind="regional" selected={destination} onSelect={selectDestination}/>)}</div></div>)}
    </aside>
    {searchOpen&&<div className="absolute left-2 top-2 z-30 w-[min(92%,365px)] rounded-xl border border-slate-200 bg-white/98 p-2 shadow-xl"><div className="flex items-center gap-2 rounded-lg bg-slate-100 px-2"><Search size={17} className="shrink-0 text-slate-500"/><input autoFocus type="search" aria-label="Search driving destination" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-800 outline-none" placeholder="Search a landmark…"/><button type="button" aria-label="Close search" className="text-slate-500" onClick={()=>setSearchOpen(false)}><X size={17}/></button></div><div className="mt-1 max-h-[42dvh] overflow-auto">{matches.map(d=><button key={d.id} type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-blue-50" onClick={()=>selectDestination(d)}><LandmarkThumbnail kind={landmarkForDestination(d.id)?.kind??'landmark'} size={25}/><span className="min-w-0 flex-1">{d.name}{d.regionalId&&d.id!=='nh316'&&<small className="block text-slate-500">Via NH316</small>}</span><Route size={15} className="shrink-0 text-blue-600"/></button>)}{!matches.length&&<p className="p-2 text-xs text-slate-500">No matching places.</p>}</div></div>}
   </div>
   <footer className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 px-3 py-1.5 text-[10px] text-slate-500"><span className="flex min-w-0 items-center gap-1"><Navigation size={13} className="shrink-0 text-blue-600"/><span className="max-w-[115px] truncate sm:max-w-[240px]">{currentPlace?`You are here · ${currentPlace}`:'You are here'}</span></span><span className="hidden items-center gap-1 sm:flex"><span className="h-1 w-4 rounded bg-[#daa35e]"/> Metro</span><span className="hidden items-center gap-1 sm:flex"><span className="h-1 w-4 rounded bg-[#788b97]"/> Railway</span><span className="hidden sm:inline">Tap a landmark to route</span><a className="ml-auto" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></footer>
  </section>
 </div>
}
