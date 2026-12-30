import {createElement} from 'react'
import {Plane,Navigation,Camera,ChevronLeft,ChevronRight,ChevronUp,ChevronDown,ArrowUp,ArrowDown,LogOut,Ticket,CarFront} from 'lucide-react'
import BbsCityTransitHud from './BbsCityTransitHud.jsx'
const action='flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#142c26]/95 px-3 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-40'
const primary=action+' !bg-[#e9c78b] !text-[#142c26]'
const labels={PURI:'Puri',BBS:'Bhubaneswar'}
function Hold({icon,label,k,commands}){
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);commands.current?.key(k,true)}
 const up=e=>{e.preventDefault();commands.current?.key(k,false)}
 return <button type="button" aria-label={label} title={label} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className="flex size-[clamp(48px,8vh,72px)] touch-none items-center justify-center rounded-full border-2 border-white/55 bg-black/40 text-white shadow-lg active:bg-[#e9c78b]/70">{createElement(icon,{size:30})}</button>
}
export default function RegionalFlightHud({state:t,commands,mobile}){
 if(t.airFoot){
  const busy=t.airBoarding||t.cityTransit?.riding
  return <>
   {!t.cityTransit&&<div className="absolute left-1/2 top-3 z-30 max-w-[75vw] -translate-x-1/2 rounded-lg border border-white/15 bg-[#142c26]/95 px-3 py-2 text-xs text-white"><Plane size={15} className="inline"/> Bhubaneswar Airport · {t.airBoarding==='exit'?'Disembarking':t.airBoarding==='board'?'Boarding':t.airGuiding?'Walking…':'Terminal connection'}</div>}
   {!busy&&<div className={'absolute z-30 flex max-w-[75vw] flex-wrap justify-end gap-2 '+(t.cityTransit?'bottom-24 right-3':'bottom-3 right-3')}>
    {t.airFleetOffer&&<button className={primary} onClick={()=>commands.current?.boardFleet()}><CarFront size={16}/>Drive {t.airFleetOffer}</button>}
    {t.airRole==='passenger'&&t.airNearTicket&&!t.airTicket&&<button className={primary} onClick={()=>commands.current?.regionalFlightTicket()}><Ticket size={16}/>Puri return ticket</button>}
    {t.airRole==='passenger'&&t.airNearTicket&&t.airTicket&&!t.airScanned&&<button className={primary} onClick={()=>commands.current?.regionalFlightScan()}><Ticket size={16}/>Scan ticket</button>}
    {t.airCanSelectAircraft&&<button className={action} onClick={()=>commands.current?.regionalFlightSelectAircraft(t.aircraftStyle==='sport'?'executive':'sport')}><Plane size={16}/>{t.aircraftStyle==='sport'?'Select executive jet':'Select sport jet'}</button>}
    {t.airCanReturn?<button className={primary} onClick={()=>commands.current?.regionalFlightReturn()}><Plane size={16}/>{t.airRole==='private'?(t.aircraftStyle==='sport'?'Fly sport jet to Puri':'Fly back to Puri'):'Board return flight'}</button>:<button className={action} disabled={t.airGuiding||t.airRole==='passenger'&&!t.airScanned} onClick={()=>commands.current?.regionalFlightGuidePlane()}><Plane size={16}/>Go to aircraft</button>}
    {!t.airNearTicket&&<button className={action} disabled={t.airGuiding} onClick={()=>commands.current?.regionalFlightGuideTerminal()}><Navigation size={16}/>Go to terminal / metro</button>}
   </div>}
   {t.cityTransit&&<BbsCityTransitHud state={t.cityTransit} commands={commands}/>}
  </>
 }
 const fraction=Math.max(0,Math.min(1,t.airDistance/Math.max(1,t.airTotal)))
 return <>
  <div className="absolute left-1/2 top-2 z-30 w-[min(65vw,340px)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#142c26]/95 p-2 text-xs text-white shadow-lg">
   <div className="flex items-center justify-between gap-2"><span><Plane className="inline text-[#e9c78b]" size={15}/> {labels[t.airFrom]} → {labels[t.airTo]}</span><span className="capitalize">{String(t.airStage??'').replaceAll('-',' ')}</span></div>
   <div className="mt-1 flex justify-between tabular-nums text-[#f5e1b7]"><span>{t.airSpeed} km/h · {t.airAltitude} m</span><span>{(t.airRemaining/1000).toFixed(1)} km</span></div>
   <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/15"><div className="h-full rounded bg-[#e9c78b]" style={{width:fraction*100+'%'}}/></div>
  </div>
  {mobile&&t.airRole==='private'&&<><div className="absolute bottom-12 left-6 z-30 flex gap-3"><Hold icon={ChevronLeft} k="a" label="Bank left" commands={commands}/><Hold icon={ChevronRight} k="d" label="Bank right" commands={commands}/></div><div className="absolute bottom-12 right-6 z-30 flex gap-3"><Hold icon={ChevronDown} k="s" label="Reduce throttle" commands={commands}/><Hold icon={ChevronUp} k="w" label="Accelerate" commands={commands}/></div><div className="absolute bottom-32 right-6 z-30 flex gap-3"><Hold icon={ArrowDown} k="f" label="Descend" commands={commands}/><Hold icon={ArrowUp} k="r" label="Climb" commands={commands}/></div></>}
  <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
   {t.airRole==='private'&&<button className={t.airAutopilot?primary:action} aria-pressed={t.airAutopilot} disabled={t.airCanExit} onClick={()=>commands.current?.regionalFlightAutopilot()}><Navigation size={16}/>{t.airAutopilot?'Autopilot on':'Autopilot off'}</button>}
   <button className={action} aria-label="Toggle flight camera" onClick={()=>commands.current?.regionalFlightCamera()}><Camera size={16}/>{t.airExterior?'Cabin':'Exterior'}</button>
   <button className={primary} disabled={!t.airCanExit} onClick={()=>commands.current?.regionalFlightExit()}><LogOut size={16}/>Exit</button>
  </div>
 </>
}
