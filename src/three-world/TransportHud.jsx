import {planDrivingRoute} from './cityDirections.js'
import {searchMetroDestinations} from './metroFareGate.js'
import CityMap from './CityMap.jsx'
import {useState,useMemo,createElement} from 'react'
import {TrainFront,Ticket,ArrowUpDown,ArrowUp,ArrowDown,LogOut,Plane,ChevronUp,ChevronDown,ChevronLeft,ChevronRight,SquareParking,Navigation,DoorOpen,Camera,MapPin,Map as MapIcon} from 'lucide-react'

const button='flex items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#142c26]/95 px-3 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-40'
const primary='flex items-center justify-center gap-1.5 rounded-lg bg-[#e9c78b] px-3 py-2 text-xs font-semibold text-[#142c26] shadow-md disabled:opacity-40'
const panel='rounded-xl border border-white/15 bg-[#142c26]/95 text-white shadow-lg backdrop-blur-sm'
function Hold({Icon,label,k,commands}){
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);commands.current?.key(k,true)}
 const up=e=>{e.preventDefault();commands.current?.key(k,false)}
 return <button type="button" aria-label={label} title={label} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className="flex size-[clamp(48px,8vh,72px)] touch-none items-center justify-center rounded-full border-2 border-white/55 bg-black/40 text-white shadow-lg active:bg-[#e9c78b]/70">{createElement(Icon,{size:32})}</button>
}
export default function TransportHud({transport,commands,mobile,hidden}){
 const [selected,setSelected]=useState(''),[ticketQuery,setTicketQuery]=useState(''),[showMap,setShowMap]=useState(false),[destination,setDestination]=useState(null)
 const x=Math.round((transport?.location?.x??0)/8)*8,z=Math.round((transport?.location?.z??30)/8)*8
 const drivingRoute=useMemo(()=>destination?planDrivingRoute({x,z},destination):null,[destination,x,z])
 if(!transport?.zone||hidden)return null
 const t=transport,route=t.stations??[],ticketMatches=searchMetroDestinations(route,t.stationId,ticketQuery)
 const mapButton=<><div className="absolute left-3 top-3 z-30"><button className={button} aria-label="Expand city map" onClick={()=>setShowMap(true)} aria-expanded={showMap}><MapIcon size={17}/>{!mobile?'City map':null}</button></div><CityMap open={showMap} onClose={()=>setShowMap(false)} stationId={t.stationId} location={t.location} destination={destination} route={drivingRoute} onDestination={setDestination}/></>
 const liftAction=t.nearLift?t.liftCanEnter?<button className={primary} onClick={()=>commands.current?.metroEnterLift()}><DoorOpen size={16}/>Enter lift</button>:t.liftCalling?<div role="status" className={button+' tabular-nums text-[#e9c78b]'}><ArrowUpDown size={15}/>Lift arriving · {t.liftEta}s</div>:<button className={primary} onClick={()=>commands.current?.metroCallLift()}><ArrowUpDown size={16}/>Call lift</button>:null
 if(t.zone==='jet'){
  return <>{mapButton}
   <div className={panel+' absolute left-1/2 top-2 z-30 flex -translate-x-1/2 items-center gap-3 px-3 py-1.5 text-xs tabular-nums'}><Plane size={17} className="text-[#e9c78b]"/><span>{Math.round(t.speed??0)} <small>km/h</small></span><span>{Math.round(t.altitude??0)} <small>m</small></span><span className="border-l border-white/20 pl-2 uppercase">{t.stage??'Taxi'}</span></div>
   {mobile&&<><div className="absolute bottom-12 left-6 z-30 flex gap-3"><Hold Icon={ChevronLeft} k="a" label="Bank left" commands={commands}/><Hold Icon={ChevronRight} k="d" label="Bank right" commands={commands}/></div><div className="absolute bottom-12 right-6 z-30 flex gap-3"><Hold Icon={ChevronDown} k="s" label="Reduce throttle / brake" commands={commands}/><Hold Icon={ChevronUp} k="w" label="Accelerate" commands={commands}/></div><div className="absolute bottom-32 right-6 z-30 flex gap-3"><Hold Icon={ArrowDown} k="f" label="Descend" commands={commands}/><Hold Icon={ArrowUp} k="r" label="Climb" commands={commands}/></div></>}
   <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 gap-2"><button className={button} onClick={()=>commands.current?.parkJet()} title="Return to the runway"><SquareParking size={17}/>{t.parking?'Cancel return':'Return'}</button><button className={button} aria-label="Toggle cockpit view" onClick={()=>commands.current?.transportCamera()}><Camera size={17}/></button><button disabled={!t.canExit} className={primary} onClick={()=>commands.current?.exitJet()}><LogOut size={16}/>Exit</button></div>
   </>}
 if(t.zone==='train')return <>
  {mapButton}
  <div className={panel+' absolute left-1/2 top-2 z-30 flex max-w-[70vw] -translate-x-1/2 items-center gap-2 px-3 py-2 text-xs'}><TrainFront size={18} className="shrink-0 text-[#e9c78b]"/><span className="tabular-nums">{Math.round(t.speed??0)} km/h</span><span className="truncate border-l border-white/20 pl-2">{['stationStop','opening','dwelling','closing'].includes(t.stage)?(t.stopName??t.stationName??'Metro'):(t.nextName??t.stationName??'Metro')}</span>{t.doorsOpen&&<DoorOpen size={16} className="shrink-0 text-[#e9c78b]"/>}</div>
  {t.role==='driver'&&Boolean(t.doorHint)&&<div key={t.doorHint} role="status" className="pointer-events-none absolute left-1/2 top-14 z-40 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#e9c78b]/40 bg-[#142c26]/95 px-3 py-1.5 text-xs font-medium text-[#f8e7c9] shadow-lg odisha-metro-door-hint"><style>{`@keyframes odisha-metro-door-hint{0%{opacity:0}12%,83%{opacity:1}100%{opacity:0}}.odisha-metro-door-hint{animation:odisha-metro-door-hint 1.8s ease both}@media(prefers-reduced-motion:reduce){.odisha-metro-door-hint{animation:none}}`}</style>{t.doorHintText??'Please close the doors'}</div>}
  {t.role==='driver'&&['moving','aligning'].includes(t.stage)&&t.stopDistance<=200&&<div className="pointer-events-none absolute left-1/2 top-12 z-30 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-[#142c26]/90 px-2.5 py-1 text-xs text-[#e9c78b]"><MapPin size={14}/> {t.stage==='aligning'?'Aligning doors…':`Stop · ${Math.max(0,t.stopDistance)} m`}</div>}
  {mobile&&t.role==='driver'&&<div className="absolute bottom-14 right-8 z-30 flex gap-4"><Hold Icon={ChevronDown} k="s" label="Brake train" commands={commands}/><Hold Icon={ChevronUp} k="w" label="Accelerate train" commands={commands}/></div>}
  <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">{t.role==='driver'&&<button className={t.canDoor&&!t.doorsOpen?primary:button} onClick={()=>commands.current?.metroDoors()} disabled={!t.canDoor}><DoorOpen size={16}/>{t.stage==='closing'?'Starting…':t.stage==='opening'?'Opening…':t.stage==='aligning'?'Aligning…':t.doorsOpen?(t.doorWaitSeconds>0?`Boarding · ${t.doorWaitSeconds}s`:'Close doors & start'):'Open doors'}</button>}<button className={button} aria-label={t.role==='driver'?(t.interiorView?'Switch to exterior train view':'Switch to cockpit view'):'Toggle train interior view'} title={t.role==='driver'?(t.interiorView?'Exterior view':'Cockpit view'):'Interior view'} onClick={()=>commands.current?.transportCamera()}><Camera size={17}/>{t.role==='driver'?(t.interiorView?'Exterior':'Cockpit'):null}</button><button className={primary} disabled={!t.canExit} onClick={()=>commands.current?.metroExit()}><LogOut size={16}/>Exit train</button></div>
  </>
 if(t.zone==='lift')return <div className={panel+' absolute bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 p-3 text-center'}>
  <div role="status" className="mb-2 flex items-center justify-center gap-2 text-sm tabular-nums"><ArrowUpDown className="text-[#e9c78b]" size={17}/>{t.liftTransfer?'Please wait…':t.liftMoving?(t.liftTarget==='platform'?'Platform':'Street')+' · '+(t.liftEta??0)+'s':t.liftFloor==='platform'?'Platform':'Street'}</div>
  <div className="flex justify-center gap-2">{t.liftFloor==='platform'?<button className={button} disabled={t.liftMoving} onClick={()=>commands.current?.metroTravelLift('street')}><ArrowDown size={15}/>Street</button>:<button className={button} disabled={t.liftMoving} onClick={()=>commands.current?.metroTravelLift('platform')}><ArrowUp size={15}/>Platform</button>}<button className={primary} disabled={!t.canExitLift} onClick={()=>commands.current?.metroLeaveLift()}><DoorOpen size={16}/>Exit</button></div></div>
 if(t.zone==='airport'||t.zone==='street')return <>{mapButton}<div className="absolute bottom-4 right-3 z-30 flex flex-wrap justify-end gap-2">
  {t.stationId==='heritage'&&<button className={primary} onClick={()=>commands.current?.goTemple()}><Navigation size={16}/>Jagannath Temple</button>}
  {t.nearJet&&<button className={primary} onClick={()=>commands.current?.mountJet()}><Plane size={16}/>Board jet</button>}
  {t.zone==='airport'&&!t.nearJet&&<button className={button} onClick={()=>commands.current?.goAirportJet()}><Plane size={16}/>Private jet</button>}
  {!t.nearLift&&<button className={button} onClick={()=>commands.current?.goStationLift()}><ArrowUpDown size={16}/>Go to lift</button>}
  {liftAction}
 </div></>
 if(t.zone==='platform')return <>
  {mapButton}
  <div className={panel+' absolute left-1/2 top-2 z-30 flex max-w-[65vw] -translate-x-1/2 items-center gap-2 px-3 py-1.5 text-xs'}><TrainFront size={17} className="shrink-0 text-[#e9c78b]"/><span className="truncate">{t.stationName}</span><span className="border-l border-white/20 pl-2">{t.doorsOpen?'Boarding':'Platform'}</span></div>
  {t.gateOpen&&t.arrivalEta!==null&&t.arrivalEta!==undefined&&<div role="status" className={panel+' pointer-events-none absolute left-1/2 top-12 z-30 flex -translate-x-1/2 items-center gap-2 px-3 py-2 text-xs'}><TrainFront size={16} className="text-[#e9c78b]"/><span>Track {t.arrivalTrack} · {t.arrivalDirection}</span><strong className="tabular-nums text-[#f8e7c9]">{t.arrivalEta===0?'Boarding':t.arrivalEta+'s'}</strong></div>}
  {(t.nearTicket&&!t.hasTicket&&!t.driveRequested||t.nearGate&&t.hasTicket&&!t.gateOpen||t.nearGate&&t.fareGateMoving||t.canBoard||t.driveAvailable)&&<div className={panel+' absolute bottom-14 left-1/2 z-30 w-[min(90vw,375px)] -translate-x-1/2 p-2'}>
   {t.nearTicket&&!t.hasTicket&&!t.driveRequested&&<div className="space-y-1.5">
    <input type="search" aria-label="Search metro destinations" value={ticketQuery} onChange={e=>{setTicketQuery(e.target.value);setSelected('')}} placeholder="Search destination" className="w-full rounded bg-[#284840] px-2 py-1.5 text-xs outline-none focus:ring-1 focus:ring-[#e9c78b]"/>
    <div className="flex gap-2"><select aria-label="Metro ticket destination" value={selected} onChange={e=>setSelected(e.target.value)} className="min-w-0 flex-1 rounded bg-[#284840] px-2 py-1.5 text-xs"><option value="">{ticketMatches.length?'Choose destination':'No stations found'}</option>{ticketMatches.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><button className={primary} onClick={()=>commands.current?.metroTicket(selected)} disabled={!ticketMatches.some(s=>s.id===selected)}><Ticket size={16}/>Buy ticket</button></div>
   </div>}
   {t.nearGate&&t.hasTicket&&!t.gateOpen&&<button className={primary+' w-full'} onClick={()=>commands.current?.metroGate()}><DoorOpen size={16}/>Scan ticket</button>}
   {t.nearGate&&t.fareGateMoving&&<div role="status" className="text-center text-[11px] text-[#e9c78b]">{t.gateOpen?'Ticket accepted · gate opening':'Gate moving'}</div>}
   {t.canBoard&&<button className={primary+' w-full'} onClick={()=>commands.current?.metroBoard(t.ticketDestination,false)} disabled={!t.ticketDestination}><TrainFront size={16}/>Board · {route.find(s=>s.id===t.ticketDestination)?.name??'Train'}</button>}
   {t.driveAvailable&&<button className={primary+' w-full '+(t.canBoard||t.nearTicket&&!t.hasTicket?'mt-2':'')} onClick={()=>commands.current?.requestMetroDrive()}><Navigation size={15}/>{t.driveRequested?'Waiting for train · Cancel':'Drive metro'}</button>}
  </div>}
  <div className="absolute bottom-3 right-3 z-30 flex flex-wrap justify-end gap-2">{!t.hasTicket&&!t.nearTicket&&<button className={button} onClick={()=>commands.current?.goTicketMachine()}><Ticket size={15}/>Tickets</button>}<button className={button} onClick={()=>commands.current?.goStationBoarding()}><TrainFront size={16}/>Platform</button>{!t.nearLift&&<button className={button} onClick={()=>commands.current?.goStationLift()}><ArrowUpDown size={15}/>Lift</button>}{liftAction}{t.stationId==='tower'&&<button className={button} onClick={()=>commands.current?.metroBackToRoof()}>Roof</button>}</div>
 </>
 return null
}
