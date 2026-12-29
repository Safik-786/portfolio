import {useEffect} from 'react'
import {X,MapPin,TrainFront,Navigation} from 'lucide-react'
import {roadPoint,ROAD_LENGTH,CITY_STREETS,ROAD_HALF,STREET_HALF} from './roadLayout.js'
import {METRO_STATIONS,METRO_ROUTE_SAMPLES} from './metroLayout.js'
import {DISTRICT_PLACEMENTS,DISTRICT_DEFINITIONS} from './districtLayout.js'
import {AIRPORT_STATION} from './airportLayout.js'
const points=Array.from({length:Math.ceil(ROAD_LENGTH/18)},(_,i)=>roadPoint(i*ROAD_LENGTH/Math.ceil(ROAD_LENGTH/18)))
const path=pts=>pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.z.toFixed(1)).join(' ')+' Z'
const rail=path(METRO_ROUTE_SAMPLES.filter((_,i)=>i%8===0)),roads=path(points)
const landmarks=[{name:'Saffix Tower',x:0,z:30},{name:'Puri Golden Beach',x:0,z:110},{name:'Coastal Energy',x:47.5,z:-248},...DISTRICT_DEFINITIONS.filter(d=>d.id!=='coastal').map(d=>({name:d.title,x:DISTRICT_PLACEMENTS[d.id][0],z:DISTRICT_PLACEMENTS[d.id][1]})),{name:'Executive Airport',x:AIRPORT_STATION.spawn[0],z:AIRPORT_STATION.spawn[1]}]
export default function CityMap({open,onClose,location={},stationId}){
 useEffect(()=>{if(!open)return;const onKey=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[open,onClose])
 if(!open)return null
 const current=METRO_STATIONS.find(s=>s.id===stationId),x=location.x??current?.x??0,z=location.z??current?.z??30
 return <div role="dialog" aria-modal="true" aria-label="Explore Odisha city map" className="pointer-events-auto absolute inset-0 z-[55] grid place-items-center bg-[#071c17]/75 p-2 backdrop-blur-sm" onClick={onClose}>
  <section className="flex max-h-[94dvh] w-[min(96vw,830px)] flex-col overflow-hidden rounded-2xl border border-[#d8bd8d]/40 bg-[#122b25] shadow-2xl" onClick={e=>e.stopPropagation()}>
   <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#e9c78b]">Saffix City Line</p><h2 className="font-serif text-xl text-white">Explore Odisha</h2></div><button type="button" aria-label="Close city map" className="rounded-full border border-white/20 p-2 text-white" onClick={onClose}><X size={19}/></button></header>
   <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-auto sm:grid-cols-[minmax(0,1fr)_minmax(120px,28%)]">
    <svg className="mx-auto block h-auto max-h-[60dvh] w-full bg-[#314f46]" viewBox="-1120 -1120 2250 1305" aria-label="Full city map: roads, metro line, eight railway stations and landmarks">
     <rect x="-1120" y="-1120" width="2250" height="1305" fill="#314f46"/><rect x="-1120" y="75" width="2250" height="110" fill="#287b89"/><rect x="-1120" y="55" width="2250" height="20" fill="#a89672"/>
     <path d={roads} fill="none" stroke="#e0d4b4" strokeWidth={2*ROAD_HALF+8}/>
     {CITY_STREETS.map((s,i)=><line key={i} x1={s.x0} x2={s.x1} y1={s.z0} y2={s.z1} stroke="#a6aa91" opacity=".8" strokeWidth={2*STREET_HALF+5}/>)}
     <path d={rail} fill="none" stroke="#182b26" strokeWidth="31" strokeLinejoin="round"/><path d={rail} fill="none" stroke="#f9a64a" strokeWidth="13" strokeLinejoin="round"/>
     {landmarks.map((l,i)=><g key={l.name} transform={`translate(${l.x} ${l.z})`}><title>{l.name}</title><rect x="-20" y="-20" width="40" height="40" rx="8" stroke="#10382e" strokeWidth="4" fill="#f4dfb5"/><text x="0" y="9" textAnchor="middle" fontSize="27" fontWeight="bold" fill="#153c32">{i+1}</text></g>)}
     {METRO_STATIONS.map((s,i)=><g key={s.id} transform={`translate(${s.x} ${s.z})`}><title>{s.name}</title><circle r="20" fill={s.id===stationId?'#fff0c8':'#f5a54c'} stroke="#182b26" strokeWidth="6"/><text x="0" y="8" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#152c26">{i+1}</text></g>)}
     <g transform={`translate(${Math.max(-1090,Math.min(1100,x))} ${Math.max(-1090,Math.min(155,z))}) rotate(${180-(location.heading??0)*180/Math.PI})`}><circle r="34" fill="#169dcc" stroke="#efffff" strokeWidth="6"/><path d="M0 -28L17 24L0 12L-17 24Z" fill="white"/></g>
    </svg>
    <aside className="min-h-0 overflow-auto border-t border-white/10 px-3 py-2 text-[11px] text-[#f8e7c9] sm:border-l sm:border-t-0"><div className="mb-1 flex items-center gap-1.5 font-semibold text-white"><MapPin size={15}/> Landmarks</div><div className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">{landmarks.map((l,i)=><div key={l.name} className="flex items-center gap-1.5 py-1"><span className="grid size-5 shrink-0 place-items-center rounded bg-[#f4dfb5] font-bold text-[#153c32]">{i+1}</span>{l.name}</div>)}</div><div className="mb-1 mt-2 flex items-center gap-1.5 font-semibold text-white"><TrainFront size={15}/> Metro stations</div><div className="grid grid-cols-2 gap-x-2 sm:grid-cols-1">{METRO_STATIONS.map((s,i)=><div key={s.id} className="flex items-center gap-1.5 py-1"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#f5a54c] font-bold text-[#153c32]">{i+1}</span>{s.name}</div>)}</div></aside>
   </div>
   <footer className="flex flex-wrap items-center gap-3 border-t border-white/10 px-4 py-2 text-[11px] text-white/70"><span className="flex items-center gap-1"><Navigation size={13} className="text-[#33c3f2]"/> You are here</span><span className="flex items-center gap-1"><span className="h-1 w-5 rounded bg-[#f9a64a]"/> Metro line</span><span className="flex items-center gap-1"><span className="h-1 w-5 rounded bg-[#e0d4b4]"/> Roads</span></footer>
  </section>
 </div>
}
