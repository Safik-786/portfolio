import {useState,useMemo} from 'react'
import {planDrivingRoute,routeSvgPath} from './cityDirections.js'
import CityMap from './CityMap.jsx'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {Navigation,Building2,LocateFixed} from 'lucide-react'
const pts=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const outline=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const blocks=Array.from({length:5},(_,row)=>Array.from({length:12},(_,col)=>({x:-590+col*104,z:-610+row*121}))).flat()
export default function CoastalMap({location,returnToTower,lookAtTower,disabled,mobile=false,compact=false,currentPlace=null,stationId=null}){
 const [expanded,setExpanded]=useState(false),[destination,setDestination]=useState(null)
 const x=location.x??0,z=location.z??30,heading=location.heading??0
 const routeX=Math.round(x/8)*8,routeZ=Math.round(z/8)*8
 const route=useMemo(()=>destination?planDrivingRoute({x:routeX,z:routeZ},destination):null,[destination,routeX,routeZ])
 const at=[x,z]
 const bounds=[Math.min(-1120,x-100),Math.min(-1120,z-100),Math.max(1130,x+100),Math.max(185,z+100)]
 const viewBox=[bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]].join(" ")
 return <><div className={`pointer-events-auto absolute left-[max(.65rem,env(safe-area-inset-left))] z-20 overflow-hidden rounded-xl border border-white/25 bg-[#122a24]/90 shadow-xl backdrop-blur-sm ${compact?"top-[max(.65rem,env(safe-area-inset-top))] w-[clamp(66px,17vw,98px)] sm:w-[116px]":mobile?"top-[max(.55rem,env(safe-area-inset-top))] w-[clamp(100px,17vw,148px)]":"top-[max(.65rem,env(safe-area-inset-top))] w-[clamp(126px,19vw,195px)]"}`} data-testid="persistent-city-minimap" aria-label="Saffix Tower city minimap">
  {!compact&&<div className="flex items-center justify-center gap-1 border-b border-white/15 px-1 py-1 text-[10px] font-semibold leading-none text-[#f8e7c9]"><Navigation size={10}/> Saffix Tower</div>}
  <button type="button" className="block w-full" aria-label="Expand city map" aria-expanded={expanded} onClick={()=>setExpanded(true)}><svg viewBox={viewBox} className={mobile?"block w-full max-h-[21dvh]":"block w-full"} aria-label="Map of the road network, Puri Golden Beach, tower and player">
   <rect x={bounds[0]} y={bounds[1]} width={bounds[2]-bounds[0]} height={bounds[3]-bounds[1]} fill="#39534b"/>
   <rect x={bounds[0]} y="75" width={bounds[2]-bounds[0]} height={bounds[3]-75} fill="#2b737e"/>
   <rect x={bounds[0]} y="52" width={bounds[2]-bounds[0]} height="25" fill="#aa9875"/>
   {blocks.map(({x,z})=><rect key={x+','+z} x={x} y={z} width="60" height="46" fill="#85988b" opacity=".43" rx="7"/>)}
   <path d={outline} fill="none" stroke="#142b28" strokeWidth={ROAD_HALF*2+16}/>
   <path d={outline} fill="none" stroke="#e2d6b9" strokeWidth={ROAD_HALF*2+8}/>
   {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#e2d6b9" strokeWidth={STREET_HALF*2+7} strokeLinecap="round"/>)}
   <polyline points={METRO_ROUTE_SAMPLES.filter((_,i)=>i%12===0).map(p=>p.x+','+p.z).join(' ')} fill="none" stroke="#e8a755" strokeWidth="14" strokeLinejoin="round"/>
   {METRO_STATIONS.map(st=><circle key={st.id} cx={st.x} cy={st.z} r="22" fill={st.id===stationId?'#fff0c8':'#f0a047'} stroke="#152e27" strokeWidth="6"><title>{st.name}</title></circle>)}
   <g transform="translate(47.5 -248)"><title>Coastal Energy fuel station</title><circle r="29" fill="#245e4d" stroke="#f7d69f" strokeWidth="5"/><path d="M-10 14V-14h18v28m-14-23h10v9h-10m14-7l7 6v10q0 4 4 4t4-4v-11l-5-5" fill="none" stroke="#f7d69f" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></g>
   <circle cx="0" cy="30" r="39" fill="#17443a" stroke="#f7d69f" strokeWidth="8"><title>Saffix Tower</title></circle>
   <rect x="-16" y="3" width="32" height="54" rx="5" fill="#f7d69f"/>
   <path d="M-13 17H13M-13 30H13M-13 43H13" stroke="#17443a" strokeWidth="5"/>
   {route&&<><path d={routeSvgPath(route)} fill="none" stroke="#133b52" strokeWidth="24" strokeLinejoin="round" strokeLinecap="round"/><path d={routeSvgPath(route)} fill="none" stroke="#55c7ff" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round"/><circle cx={destination.x} cy={destination.z} r="24" fill="#55c7ff" stroke="white" strokeWidth="5"/></>}
   <g data-testid="minimap-player-marker" transform={'translate('+at[0]+' '+at[1]+') rotate('+(180-heading*180/Math.PI)+')'}><circle r="52" stroke="#f8ffff" strokeWidth="8" fill="#069ec1" opacity=".78"/><path d="M0 -54L32 42L0 19L-32 42Z" fill="#fff" stroke="#073d4b" strokeWidth="6" strokeLinejoin="round"/></g>
  </svg></button>
  {compact&&currentPlace&&<div className="truncate border-t border-white/15 px-1 py-1 text-center text-[9px] text-[#f8e7c9]" title={currentPlace}>{currentPlace}</div>}
  {!compact&&<><div className="border-t border-white/15 bg-[#235f69] px-1 py-1 text-center text-[10px] font-semibold leading-none text-[#fff1d2]">{destination?(route?(route.length/1000).toFixed(2)+' km · '+destination.name:'Route unavailable'):(currentPlace||'Puri Golden Beach')}</div>
  <div className="grid grid-cols-2 divide-x divide-white/20 border-t border-white/20">
   <button type="button" aria-label="Return to tower" title="Return to tower" disabled={disabled} className="flex items-center justify-center py-1.5 text-[#f8e7c9] hover:bg-white/10 disabled:opacity-50" onClick={returnToTower}><Building2 size={16}/></button>
   <button type="button" aria-label="Look at tower" title="Look at tower" className="flex items-center justify-center py-1.5 text-[#f8e7c9] hover:bg-white/10" onClick={lookAtTower}><LocateFixed size={16}/></button>
  </div>
 </>}</div><CityMap stationId={stationId} currentPlace={currentPlace} open={expanded} onClose={()=>setExpanded(false)} location={location} destination={destination} route={route} onDestination={setDestination}/></>
}
