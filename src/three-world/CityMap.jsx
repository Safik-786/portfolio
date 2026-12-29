import {planOpenRoadGuide,openRoadTarget} from './regional/openRoadNavigation.js'
import {BYPASS_SLIP_POINTS,BYPASS_ISLAND_OUTLINE} from './highwayJunctionLayout.js'
import {useEffect,useState,useRef,useMemo} from 'react'
import {X,MapPin,TrainFront,Navigation,Search,Route} from 'lucide-react'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {DISTRICT_PLACEMENTS,DISTRICT_DEFINITIONS} from './districtLayout.js'
import {REGIONAL_CITY_CHOICES,searchMapDestinations} from './regional/mapDestinations.js'
import {PURI_HIGHWAY_GATE} from './regional/regionalGateway.js'
import {ROAD_DESTINATIONS,routeSvgPath} from './cityDirections.js'
import {CITY_MAP_LANDMARKS,CITY_MAP_METRO_DESTINATIONS} from './cityMapDestinations.js'
import {TEMPLE_SITE} from './templeSiteLayout.js'
import {AIRPORT_STATION} from './airportLayout.js'
import ConnectedCityRoads,{CONNECTED_CITY_BOUNDS,regionalMapPoint,connectedRoutePath} from './ConnectedCityRoads.jsx'
import {highwayMapSegment,HIGHWAY_LENGTH} from './regional/regionalRoute.js'
import {odishaToPuri} from './odishaMapCoordinates.js'

const points=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const path=pts=>pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const highway=highwayMapSegment(0,HIGHWAY_LENGTH).map(odishaToPuri).map(p=>p.x+','+p.z).join(' ')
const rail=path(METRO_ROUTE_SAMPLES.filter((_,i)=>i%8===0)),roads=path(points)
const landmarks=[{name:'Saffix Tower',x:0,z:30},{name:'Puri Golden Beach',x:0,z:110},{name:'Coastal Energy',x:47.5,z:-248},{name:'NH316 Bhubaneswar Gateway',x:PURI_HIGHWAY_GATE.x,z:PURI_HIGHWAY_GATE.z},...DISTRICT_DEFINITIONS.filter(d=>d.id!=='coastal').map(d=>({name:d.title,x:DISTRICT_PLACEMENTS[d.id][0],z:DISTRICT_PLACEMENTS[d.id][1]})),{name:'Executive Airport',x:AIRPORT_STATION.spawn[0],z:AIRPORT_STATION.spawn[1]}]
function DestinationButton({item,index,kind,selected,onSelect}){
 const active=selected?.id===item.id
 return <button type="button" data-map-destination={item.id} aria-pressed={active} aria-label={'Route to '+item.name+(kind==='metro'?' metro station':'')} onClick={()=>onSelect(item)} className={'flex min-h-10 w-full items-center gap-1.5 rounded-md px-1 py-1 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#55c7ff] '+(active?'bg-[#235f69] text-[#e1f6ff]':'text-[#f8e7c9] hover:bg-white/10 active:bg-white/15')}>
  {kind==='regional'?<MapPin size={15} className="shrink-0 text-[#e9c78b]"/>:<span className={'grid size-5 shrink-0 place-items-center font-bold text-[#153c32] '+(kind==='metro'?'rounded-full bg-[#f5a54c]':'rounded bg-[#f4dfb5]')}>{index+1}</span>}
  <span className="min-w-0 flex-1">{item.id==='fuel'?'Coastal Energy':item.name}</span>{active&&<Route size={13} className="shrink-0 text-[#55c7ff]"/>}
 </button>
}
export default function CityMap({open,onClose,location={},stationId,destination,route,regionalGuide:providedGuide,onDestination,currentPlace,travelMode="road",regionalPosition=null}){
 const [query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false),[following,setFollowing]=useState(false),[viewport,setViewport]=useState(null)
 const mapScroll=useRef(null)
 const regionalGuide=useMemo(()=>providedGuide!==undefined?providedGuide:destination?.regionalId?planOpenRoadGuide(regionalPosition??openRoadTarget('puri-gateway'),destination.regionalId):null,[providedGuide,destination,regionalPosition])
 const matches=searchMapDestinations([...ROAD_DESTINATIONS,...CITY_MAP_METRO_DESTINATIONS,...REGIONAL_CITY_CHOICES],query)
 const selectDestination=d=>{onDestination?.(d);setSearchOpen(false);setQuery('');setFollowing(false);setViewport(null);if(mapScroll.current)mapScroll.current.scrollTop=0}
 const mapSvg=useRef(null),pointers=useRef(new Map())
 useEffect(()=>{if(!open)return;const onKey=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[open,onClose])
 if(!open)return null
 const current=METRO_STATIONS.find(s=>s.id===stationId),x=location.x??current?.x??0,z=location.z??current?.z??30
 const target=destination?.regionalId?regionalMapPoint(destination.regionalId):destination
 const localBounds=regionalPosition?[x-760,z-640,x+760,z+640]:[Math.min(-1120,x-100),Math.min(PURI_HIGHWAY_GATE.z-220,z-100),Math.max(1130,x+100),Math.max(185,z+100)]
 const selectedBounds=target?[Math.min(localBounds[0],target.x-300),Math.min(localBounds[1],target.z-300),Math.max(localBounds[2],target.x+300),Math.max(localBounds[3],target.z+300)]:localBounds
 const bounds=following?[x-430,z-320,x+430,z+320]:viewport??selectedBounds,viewBox=[bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]].join(" ")
 const zoomBy=f=>{setFollowing(false);setViewport(v=>{const a=v??bounds,cx=(a[0]+a[2])/2,cz=(a[1]+a[3])/2,w=Math.max(180,Math.min(65000,(a[2]-a[0])*f)),h=w*(a[3]-a[1])/(a[2]-a[0]);return [cx-w/2,cz-h/2,cx+w/2,cz+h/2]})}
 const pointerDown=e=>{e.currentTarget.setPointerCapture?.(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});setFollowing(false)}
 const pointerMove=e=>{const old=pointers.current.get(e.pointerId);if(!old)return;const next={x:e.clientX,y:e.clientY},other=[...pointers.current.entries()].find(([id])=>id!==e.pointerId)?.[1]
  if(other){const a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(next.x-other.x,next.y-other.y);if(a>5&&b>5)zoomBy(a/b)}
  else{const r=mapSvg.current?.getBoundingClientRect();if(r?.width&&r.height)setViewport(v=>{const q=v??bounds,s=Math.max((q[2]-q[0])/r.width,(q[3]-q[1])/r.height),dx=(next.x-old.x)*s,dz=(next.y-old.y)*s;return [q[0]-dx,q[1]-dz,q[2]-dx,q[3]-dz]})}pointers.current.set(e.pointerId,next)}
 const pointerUp=e=>pointers.current.delete(e.pointerId)
 return <div role="dialog" aria-modal="true" aria-label="Explore Odisha city map" className="pointer-events-auto absolute inset-0 z-[55] grid place-items-center bg-[#071c17]/75 p-2 backdrop-blur-sm" onClick={onClose}>
  <section className="flex max-h-[94dvh] w-[min(96vw,830px)] flex-col overflow-hidden rounded-2xl border border-[#d8bd8d]/40 bg-[#122b25] shadow-2xl" onClick={e=>e.stopPropagation()}>
   <header className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-1.5"><h2 className="flex items-center gap-2 font-serif text-base text-white"><MapPin size={17} className="text-[#e9c78b]"/> Explore Odisha</h2><div className="flex items-center gap-2"><button type="button" aria-label={following?"Show full city overview":"Follow current location"} onClick={()=>{setViewport(null);setFollowing(v=>!v)}} className="flex items-center gap-1 rounded-full border border-white/20 px-2 py-1.5 text-[10px] text-[#f8e7c9]"><Navigation size={14}/>{following?"Overview":"Follow"}</button><button type="button" aria-label="Fit connected world map" onClick={()=>{setViewport(CONNECTED_CITY_BOUNDS);setFollowing(false)}} className="rounded-full border border-white/20 px-2 py-1.5 text-[10px] text-[#f8e7c9]">Full map</button><button type="button" aria-label="Search driving destination" onClick={()=>setSearchOpen(v=>!v)} className="rounded-full border border-white/20 p-1.5 text-[#f8e7c9]"><Search size={18}/></button><button type="button" aria-label="Close city map" className="rounded-full border border-white/20 p-1.5 text-white" onClick={onClose}><X size={18}/></button></div></header>
   {searchOpen&&<div className="relative border-b border-white/10 px-3 py-2"><div className="flex items-center gap-2 rounded-lg bg-white/10 px-2"><Search size={15} className="text-[#f8e7c9]"/><input autoFocus type="search" aria-label="Search driving destination" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none" placeholder="Search Bhubaneswar, NH316, temple…"/></div><div className="mt-1 max-h-[28dvh] overflow-auto">{matches.map(d=><button key={d.id} type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-[#f8e7c9] hover:bg-white/10" onClick={()=>selectDestination(d)}><Route size={16}/><span className="flex-1">{d.name}{d.regionalId&&d.id!=='nh316'&&<small className="block text-white/55">Via NH316 gateway</small>}{d.id.startsWith('metro:')&&<small className="block text-white/55">Metro station entrance</small>}</span>Route</button>)}{!matches.length&&<p className="p-2 text-xs text-white/70">No road destination found. Try the metro or teleport.</p>}</div></div>}
   {destination&&<div className="flex items-center gap-2 border-b border-white/10 bg-[#143e42] px-3 py-1.5 text-xs text-white"><Route size={17} className="text-[#55c7ff]"/><div className="min-w-0 flex-1"><p className="truncate font-semibold">{destination.name}</p></div><small className="shrink-0 text-[#b8e6ff]" title={route?destination.subtitle:undefined}>{route||regionalGuide?(((route?.length??0)+(regionalGuide?.length??0))/1000).toFixed(2)+' km':'No route'}</small><button className="rounded p-1" aria-label="Clear driving route" onClick={()=>{onDestination?.(null);setViewport(null)}}><X size={15}/></button></div>}
   <div ref={mapScroll} className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-auto sm:grid-cols-[minmax(0,1fr)_minmax(120px,28%)]">
    <svg ref={mapSvg} style={{touchAction:"none",cursor:"grab"}} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onWheel={e=>zoomBy(e.deltaY>0?1.18:.85)} onDoubleClick={()=>zoomBy(.55)} data-testid="odisha-connected-map" className="mx-auto block h-auto max-h-[70dvh] w-full bg-[#314f46]" viewBox={viewBox} aria-label="Connected Puri and Bhubaneswar city map">
     <rect x={bounds[0]} y={bounds[1]} width={bounds[2]-bounds[0]} height={bounds[3]-bounds[1]} fill="#314f46"/><rect x={bounds[0]} y="75" width={bounds[2]-bounds[0]} height={Math.max(0,bounds[3]-75)} fill="#287b89"/><rect x={bounds[0]} y="55" width={bounds[2]-bounds[0]} height="20" fill="#a89672"/>
     <rect data-testid="central-temple-precinct" x={TEMPLE_SITE.x-TEMPLE_SITE.halfWidth} y={TEMPLE_SITE.z-TEMPLE_SITE.halfDepth} width={2*TEMPLE_SITE.halfWidth} height={2*TEMPLE_SITE.halfDepth} fill="#9c835d" stroke="#f4dfb5" strokeWidth="5" rx="5"><title>Jagannath Temple precinct</title></rect>
     <ConnectedCityRoads/><path d={roads} fill="none" stroke="#e0d4b4" strokeWidth={2*ROAD_HALF+8}/>
     {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#a6aa91" opacity=".8" strokeWidth={2*(s.half??STREET_HALF)+5}/>)}
     <polyline points={BYPASS_SLIP_POINTS.map(p=>p.x+','+p.z).join(' ')} fill="none" stroke="#e0d4b4" strokeWidth="21" strokeLinejoin="round" data-testid="puri-bypass-slip-map"/><polygon points={BYPASS_ISLAND_OUTLINE.map(p=>p.x+','+p.z).join(' ')} fill="#709154" stroke="#e9e6d8" strokeWidth="3"><title>Puri bypass statue island</title></polygon>
     <path d={rail} fill="none" stroke="#182b26" strokeWidth="31" strokeLinejoin="round"/><path d={rail} fill="none" stroke="#f9a64a" strokeWidth="13" strokeLinejoin="round"/>
     {route&&<><path d={routeSvgPath(route)} fill="none" stroke="#103756" strokeWidth="23" strokeLinejoin="round" strokeLinecap="round"/><path data-testid="odisha-city-route" d={routeSvgPath(route)} fill="none" stroke="#55c7ff" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round"/><circle cx={destination.x} cy={destination.z} r="25" fill="#55c7ff" stroke="white" strokeWidth="5"/></>}
     {regionalGuide&&<path data-testid="odisha-regional-route" d={connectedRoutePath(regionalGuide)} fill="none" stroke="#55c7ff" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round"/>}
     {target&&destination?.regionalId&&<circle cx={target.x} cy={target.z} r="30" fill="#55c7ff" stroke="white" strokeWidth="5"/>}
     {landmarks.map((l,i)=><g key={l.name} transform={`translate(${l.x} ${l.z})`}><title>{l.name}</title><rect x="-20" y="-20" width="40" height="40" rx="8" stroke="#10382e" strokeWidth="4" fill="#f4dfb5"/><text x="0" y="9" textAnchor="middle" fontSize="27" fontWeight="bold" fill="#153c32">{i+1}</text></g>)}
     <g transform={`translate(${PURI_HIGHWAY_GATE.x} ${PURI_HIGHWAY_GATE.z})`} data-testid="odisha-puri-gateway"><title>NH316 Bhubaneswar Gateway</title><circle r="28" fill="#55c7ff" stroke="#163a45" strokeWidth="5"/><path d="M0 14V-15M-11-4L0-15L11-4" stroke="#102d35" strokeWidth="5" strokeLinecap="round" fill="none"/><text y="-34" fontSize="30" fontWeight="bold" textAnchor="middle" fill="#e8f8ff" stroke="#17352f" strokeWidth="3" paintOrder="stroke">NH316</text></g>
     {METRO_STATIONS.map((s,i)=><g key={s.id} transform={`translate(${s.x} ${s.z})`}><title>{s.name}</title><circle r="20" fill={s.id===stationId?'#fff0c8':'#f5a54c'} stroke="#182b26" strokeWidth="6"/><text x="0" y="8" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#152c26">{i+1}</text></g>)}
     <g data-testid="odisha-helipad" transform="translate(32 16)"><title>Saffix Tower helipad</title><circle r="21" fill="#314f46" stroke="#dfb5ff" strokeWidth="4"/><text y="9" textAnchor="middle" fontSize="25" fill="#dfb5ff">H</text></g>
     <g data-testid="odisha-player-marker" transform={`translate(${x} ${z}) rotate(${180-(location.heading??0)*180/Math.PI})`}><circle r="34" fill="#169dcc" stroke="#efffff" strokeWidth="6"/><path d="M0 -28L17 24L0 12L-17 24Z" fill="white"/></g>
    </svg>
    <aside className="min-h-0 border-t border-white/10 px-3 py-2 text-[11px] text-[#f8e7c9] sm:overflow-auto sm:border-l sm:border-t-0">
     <button type="button" aria-pressed={destination?.id===REGIONAL_CITY_CHOICES[0].id} onClick={()=>selectDestination(REGIONAL_CITY_CHOICES[0])} className="mb-2 flex w-full items-center gap-1.5 rounded-lg bg-[#235f69] px-2 py-2 text-left font-semibold text-[#e1f6ff]"><Navigation size={15}/> Bhubaneswar via NH316</button>
     <div className="mb-1 flex items-center gap-1.5 font-semibold text-white"><MapPin size={15}/> Landmarks</div>
     <div className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">{CITY_MAP_LANDMARKS.map((d,i)=><DestinationButton key={d.id} item={d} index={i} selected={destination} onSelect={selectDestination}/>)}</div>
     <div className="mb-1 mt-2 flex items-center gap-1.5 font-semibold text-white"><TrainFront size={15}/> Metro stations</div>
     <div className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">{CITY_MAP_METRO_DESTINATIONS.map((d,i)=><DestinationButton key={d.id} item={d} index={i} kind="metro" selected={destination} onSelect={selectDestination}/>)}</div>
     {['Puri corridor','Bhubaneswar'].map(group=><div key={group}><div className="mb-1 mt-2 flex items-center gap-1.5 font-semibold text-white"><MapPin size={15}/> {group}</div><div className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">{REGIONAL_CITY_CHOICES.filter(d=>d.searchGroup===group).map(d=><DestinationButton key={d.id} item={d} kind="regional" selected={destination} onSelect={selectDestination}/>)}</div></div>)}
    </aside>
   </div>
   <footer className="flex flex-wrap items-center gap-3 border-t border-white/10 px-3 py-1.5 text-[10px] text-white/70"><span className="flex items-center gap-1"><Navigation size={13} className="text-[#33c3f2]"/> You are here{currentPlace?' · '+currentPlace:''}</span><span className="flex items-center gap-1"><span className="h-1 w-5 rounded bg-[#f9a64a]"/> Metro line</span><span className="flex items-center gap-1"><span className="h-1 w-5 rounded bg-[#e0d4b4]"/> Roads</span>{<span className="flex items-center gap-1"><span className="h-1 w-5 rounded bg-[#9ecba7]"/> Railway</span>}{<span className="text-[#dfb5ff]">H · Helipad</span>}{<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>}</footer>
  </section>
 </div>
}
