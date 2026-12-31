import {Plane,Navigation,Ticket,CarFront,LogOut,Zap} from 'lucide-react'
import BbsCityTransitHud from './BbsCityTransitHud.jsx'
import {FlightControls,FlightDestinationCue,FlightInstrumentStrip,FlightToolbar} from '../FlightControls.jsx'
const action='flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#242b33]/95 px-3 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-40'
const primary=action+' !bg-[#e9c78b] !text-[#142c26]'
const labels={PURI:'Puri',BBS:'Bhubaneswar'}
export default function RegionalFlightHud({state:t,commands,mobile}){
 if(t.airFoot){
  const busy=t.airBoarding||t.cityTransit?.riding
  return <>
   {!t.cityTransit?.riding&&(t.airBoarding||t.airGuiding)&&<div className="regional-status-pill absolute left-1/2 top-3 z-30 max-w-[75vw] -translate-x-1/2 px-3 py-2 text-xs"><Plane size={15} className="inline"/> {t.airBoarding==='exit'?'Disembarking':t.airBoarding==='board'?'Boarding':t.airGuideLabel??'Walking…'}</div>}
   {!busy&&<div className={'absolute z-30 flex max-w-[75vw] flex-wrap justify-end gap-2 '+(t.cityTransit?'bottom-24 right-3':'bottom-3 right-3')}>
    {t.airFleetOffer&&<button className={primary} onClick={()=>commands.current?.boardFleet()}><CarFront size={16}/>Drive {t.airFleetOffer}</button>}
    {!t.airVisitor&&t.airRole==='passenger'&&t.airNearTicket&&!t.airTicket&&<button className={primary} onClick={()=>commands.current?.regionalFlightTicket()}><Ticket size={16}/>Puri return ticket</button>}
    {!t.airVisitor&&t.airRole==='passenger'&&t.airNearTicket&&t.airTicket&&!t.airScanned&&<button className={primary} onClick={()=>commands.current?.regionalFlightScan()}><Ticket size={16}/>Scan ticket</button>}
    {t.airPilotId&&<span className={action}>Pilot ID issued</span>}{t.airCanSelectAircraft&&<button className={action} onClick={()=>commands.current?.regionalFlightSelectAircraft(t.aircraftStyle==='sport'?'executive':'sport')}><Plane size={16}/>{t.aircraftStyle==='sport'?'Select executive jet':'Select sport jet'}</button>}
    {t.airVisitor?<>{t.airCounter?<><button className={primary} onClick={()=>commands.current?.departBbiCounter('passenger')}><Ticket size={16}/>Puri flight ticket</button><button className={primary} onClick={()=>commands.current?.departBbiCounter('private')}><Ticket size={16}/>Pilot ID card</button></>:t.airCanGuideCounter!==false?<button className={action} disabled={t.airGuiding} onClick={()=>commands.current?.regionalFlightGuideCounter()}><Navigation size={16}/>Ticket / pilot counter</button>:null}</>:t.airCanReturn?<button className={primary} onClick={()=>commands.current?.regionalFlightReturn()}><Plane size={16}/>{t.airRole==='private'?(t.aircraftStyle==='sport'?'Fly sport jet to Puri':'Fly back to Puri'):'Board return flight'}</button>:<button className={action} disabled={t.airGuiding||t.airRole==='passenger'&&!t.airScanned} onClick={()=>commands.current?.regionalFlightGuidePlane()}><Plane size={16}/>Go to aircraft</button>}
    {!t.airVisitor&&t.airRole==='passenger'&&!t.airNearTicket&&!t.airScanned&&t.airCanGuideTerminal!==false&&<button className={action} disabled={t.airGuiding} onClick={()=>commands.current?.regionalFlightGuideTerminal()}><Navigation size={16}/>{t.airTicket?'Go to ticket scanner':'Go to return ticket counter'}</button>}
    {t.airCanFastTravel&&!t.airAtExit&&t.airExitAvailable!==false&&<button className={action} onClick={()=>commands.current?.regionalFlightGuideExit()}><LogOut size={16}/>Airport exit</button>}
    {t.airCanFastTravel&&(t.airAtExit||t.airExitAvailable===false)&&<button className={action} onClick={()=>commands.current?.teleportTo('airport')} title="Fast travel to the Puri airport, without boarding a flight"><Zap size={16}/>Fast travel to Puri</button>}
   </div>}
   {t.cityTransit&&<BbsCityTransitHud state={t.cityTransit} commands={commands}/>}
  </>
 }
 return <>
  <FlightInstrumentStrip speed={t.airSpeed} altitude={t.airAltitude} stage={t.airStage} route={t.airTarget?labels[t.airFrom]:labels[t.airFrom]+' → '+labels[t.airTo]} remaining={t.airTarget?null:t.airRemaining}/>
  <FlightDestinationCue target={t.airTarget} arrivalRunwayId={t.airRole==='private'?t.airArrivalRunwayId:null} canSelectArrival={t.airCanSelectArrival} onSelectArrival={id=>commands.current?.regionalFlightSelectArrival?.(id)}/>
  {mobile&&t.airRole==='private'&&<FlightControls commands={commands} throttle={t.airThrottle} landed={t.airLanded??true} autopilot={t.airAutopilot}/>}
  <FlightToolbar regional passenger={t.airRole!=='private'} mobile={mobile} autopilot={t.airAutopilot} canExit={t.airCanExit} commands={commands}/>
 </>
}
