import {useState,createElement} from 'react'
import {TrainFront,Ticket,ArrowUpDown,ArrowUp,ArrowDown,LogOut,Plane,ChevronUp,ChevronDown,ChevronLeft,ChevronRight,SquareParking,Navigation,DoorOpen,Camera,Map as MapIcon} from 'lucide-react'

const button='flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#142c26]/95 px-3 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-40'
const primary='flex items-center justify-center gap-1.5 rounded-lg bg-[#e9c78b] px-3 py-2 text-xs font-semibold text-[#142c26] shadow-md disabled:opacity-40'
const panel='rounded-xl border border-white/15 bg-[#142c26]/95 text-white shadow-lg backdrop-blur-sm'
function Hold({Icon,label,k,commands}){
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);commands.current?.key(k,true)}
 const up=e=>{e.preventDefault();commands.current?.key(k,false)}
 return <button type="button" aria-label={label} title={label} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className="flex size-[clamp(48px,8vh,72px)] touch-none items-center justify-center rounded-full border-2 border-white/55 bg-black/40 text-white shadow-lg active:bg-[#e9c78b]/70">{createElement(Icon,{size:32})}</button>
}
export default function TransportHud({transport,commands,mobile,hidden}){
 const [selected,setSelected]=useState(''),[showMap,setShowMap]=useState(false)
 if(!transport?.zone||hidden)return null
 const t=transport,route=t.stations??[]
 const mapButton=<div className="absolute left-3 top-3 z-30 max-w-[min(65vw,280px)]"><button className={button} onClick={()=>setShowMap(v=>!v)} aria-expanded={showMap}><MapIcon size={17}/>{!mobile?'Metro network':null}</button>{showMap&&<div className={panel+' mt-1 max-h-[65vh] overflow-auto p-2 text-xs'}><p className="mb-2 font-semibold text-[#e9c78b]">Metro loop • 8 stations</p>{route.map((s,i)=><div key={s.id} className="flex items-center gap-2 py-1"><span className={s.id===t.stationId?'grid size-5 shrink-0 place-items-center rounded-full bg-[#e9c78b] text-[#142c26]':'grid size-5 shrink-0 place-items-center rounded-full border border-white/30 text-white'}>{i+1}</span><span className={s.id===t.stationId?'font-semibold text-[#e9c78b]':'text-white/90'}>{s.name}</span></div>)}</div>}</div>
 if(t.zone==='jet'){
  return <>
   <div className={panel+' absolute left-1/2 top-2 z-30 flex -translate-x-1/2 items-center gap-3 px-3 py-1.5 text-xs tabular-nums'}><Plane size={17} className="text-[#e9c78b]"/><span>{Math.round(t.speed??0)} <small>km/h</small></span><span>{Math.round(t.altitude??0)} <small>m</small></span><span className="border-l border-white/20 pl-2 uppercase">{t.stage??'Taxi'}</span></div>
   {mobile&&<><div className="absolute bottom-12 left-6 z-30 flex gap-3"><Hold Icon={ChevronLeft} k="a" label="Bank left" commands={commands}/><Hold Icon={ChevronRight} k="d" label="Bank right" commands={commands}/></div><div className="absolute bottom-12 right-6 z-30 flex gap-3"><Hold Icon={ChevronDown} k="s" label="Reduce throttle / brake" commands={commands}/><Hold Icon={ChevronUp} k="w" label="Accelerate" commands={commands}/></div><div className="absolute bottom-32 right-6 z-30 flex gap-3"><Hold Icon={ArrowDown} k="f" label="Descend" commands={commands}/><Hold Icon={ArrowUp} k="r" label="Climb" commands={commands}/></div></>}
   <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 gap-2"><button className={button} onClick={()=>commands.current?.parkJet()} title="Return to the runway"><SquareParking size={17}/>{t.parking?'Cancel return':'Return'}</button><button className={button} aria-label="Toggle cockpit view" onClick={()=>commands.current?.transportCamera()}><Camera size={17}/></button><button disabled={!t.canExit} className={primary} onClick={()=>commands.current?.exitJet()}><LogOut size={16}/>Exit</button></div>
   </>}
 if(t.zone==='train')return <>
  {mapButton}
  <div className={panel+' absolute left-1/2 top-2 z-30 flex max-w-[70vw] -translate-x-1/2 items-center gap-2 px-3 py-2 text-xs'}><TrainFront size={18} className="shrink-0 text-[#e9c78b]"/><span className="tabular-nums">{Math.round(t.speed??0)} km/h</span><span className="truncate border-l border-white/20 pl-2">{t.nextName??t.stationName??'Metro'}</span>{t.doorsOpen&&<DoorOpen size={16} className="shrink-0 text-[#e9c78b]"/>}</div>
  {mobile&&t.role==='driver'&&<div className="absolute bottom-14 right-8 z-30 flex gap-4"><Hold Icon={ChevronDown} k="s" label="Brake train" commands={commands}/><Hold Icon={ChevronUp} k="w" label="Accelerate train" commands={commands}/></div>}
  <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">{t.role==='driver'&&<button className={button} onClick={()=>commands.current?.metroDoors()} disabled={!t.canDoor}><DoorOpen size={16}/>{t.doorsOpen?'Close':'Open'}</button>}<button className={button} aria-label="Toggle train interior view" onClick={()=>commands.current?.transportCamera()}><Camera size={17}/></button><button className={primary} disabled={!t.canExit} onClick={()=>commands.current?.metroExit()}><LogOut size={16}/>Exit train</button></div>
  </>
 if(t.zone==='lift')return <div className={panel+' absolute bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 p-3 text-center'}>
  <div className="mb-2 flex items-center justify-center gap-2 text-sm"><ArrowUpDown className="text-[#e9c78b]" size={17}/>{t.stationName} · {t.liftFloor??'Lift'}</div>
  <div className="flex justify-center gap-2"><button className={button} disabled={t.liftMoving} onClick={()=>commands.current?.metroTravelLift('street')}><ArrowDown size={15}/>Street</button><button className={button} disabled={t.liftMoving} onClick={()=>commands.current?.metroTravelLift('platform')}><ArrowUp size={15}/>Platform</button><button className={primary} disabled={!t.canExitLift} onClick={()=>commands.current?.metroLeaveLift()}><DoorOpen size={16}/>Exit</button></div></div>
 if(t.zone==='airport'||t.zone==='street')return <div className="absolute bottom-4 right-3 z-30 flex flex-wrap justify-end gap-2">
  {t.nearJet&&<button className={primary} onClick={()=>commands.current?.mountJet()}><Plane size={16}/>Board jet</button>}
  {t.zone==='airport'&&!t.nearJet&&<button className={button} onClick={()=>commands.current?.goAirportJet()}><Plane size={16}/>Private jet</button>}
  <button className={button} onClick={()=>commands.current?.goStationLift()}><ArrowUpDown size={16}/>Station lift</button>
  {t.nearLift&&<button className={primary} onClick={()=>commands.current?.metroEnterLift()}><ArrowUp size={16}/>Enter lift</button>}
 </div>
 if(t.zone==='platform')return <>
  {mapButton}
  <div className={panel+' absolute left-1/2 top-2 z-30 flex max-w-[65vw] -translate-x-1/2 items-center gap-2 px-3 py-1.5 text-xs'}><TrainFront size={17} className="shrink-0 text-[#e9c78b]"/><span className="truncate">{t.stationName}</span><span className="border-l border-white/20 pl-2">{t.doorsOpen?'Boarding':'Platform'}</span></div>
  {t.nearGate&&!t.hasTicket&&<div className="absolute bottom-16 left-1/2 z-30 -translate-x-1/2"><button className={primary} onClick={()=>commands.current?.metroTicket()}><Ticket size={16}/>Get virtual ticket</button></div>}
  {t.nearGate&&t.hasTicket&&!t.gateOpen&&<div className="absolute bottom-16 left-1/2 z-30 -translate-x-1/2"><button className={primary} onClick={()=>commands.current?.metroGate()}><DoorOpen size={16}/>Scan ticket</button></div>}
  {(t.canBoard||t.canDrive)&&<div className={panel+' absolute bottom-14 left-1/2 z-30 w-[min(90vw,375px)] -translate-x-1/2 p-2'}>
   {t.canBoard&&<div className="flex gap-2"><select aria-label="Metro destination" value={selected} onChange={e=>setSelected(e.target.value)} className="min-w-0 flex-1 rounded bg-[#284840] px-2 py-1.5 text-xs"><option value="">Choose destination</option>{route.filter(s=>s.id!==t.stationId).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><button className={primary} onClick={()=>commands.current?.metroBoard(selected||null,false)} disabled={!selected||selected===t.stationId}><TrainFront size={16}/>Board</button></div>}
   {t.canDrive&&<button className={button+' mt-2 w-full'} onClick={()=>commands.current?.metroBoard(null,true)}><Navigation size={15}/>Drive metro</button>}
  </div>}
  <div className="absolute bottom-3 right-3 z-30 flex flex-wrap justify-end gap-2"><button className={button} onClick={()=>commands.current?.goStationBoarding()}><TrainFront size={16}/>Platform</button><button className={button} onClick={()=>commands.current?.goStationLift()}><ArrowUpDown size={15}/>Lift</button>{t.nearLift&&<button className={primary} onClick={()=>commands.current?.metroEnterLift()}><ArrowDown size={15}/>Enter</button>}{t.stationId==='tower'&&<button className={button} onClick={()=>commands.current?.metroBackToRoof()}>Roof</button>}</div>
 </>
 return null
}
