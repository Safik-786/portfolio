import '../bbsStationHud.css'
import {useState} from 'react'
import {BusFront,TrainFront,Armchair,Ticket,LogOut,ArrowRight,ArrowUpDown,Navigation,CarFront,Bike} from 'lucide-react'
import {BBS_METRO_STATIONS} from './bbsCityTransitLayout.js'
import {BBS_METRO_TIMETABLE} from './bbsMetroFleet.js'
import {linearMetroTicketPlan} from '../metroRouteChoice.js'
const secondary='h-11 flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#242b33]/95 border border-white/20 text-white text-xs font-semibold'
const primary='h-11 flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#e9c78b] text-[#122a24] text-xs font-semibold disabled:opacity-40'
const phaseLabel={approach:'Walk to lift','lift-call':'Lift arriving','lift-enter':'Enter lift','lift-open-street-entry':'Opening doors','lift-call-platform':'Lift arriving','lift-open-platform-exit':'Opening doors','platform-lift-enter':'Enter lift','lift-close':'Closing doors','lift-up':'Going to platform','lift-open':'Opening doors','platform-enter':'Platform entrance','to-ticket':'Ticket machine','to-gate':'Ticket scanner','gate-open':'Gate opening','gate-cross':'Enter platform','gate-close':'Gate closing','to-board':'Walk to train','platform-board':'Boarding','metro-board':'Boarding','metro-alight':'Leave train','platform-exit':'Walk to lift','lift-close-down':'Closing doors','lift-down':'Going to street','lift-open-street':'Opening doors','street-exit':'Exit lift','street-return':'Street exit'}
export default function BbsCityTransitHud({state,commands,stationTransfer=false,railStationNearby=false,railTicket=null,stationGuiding=false,mobile=false,fleetOffer=null,fleetMotorcycle=false}){
 const [mode,setMode]=useState(null),[target,setTarget]=useState('')
 if(!state)return null
 const picked=state.stationVisit?'metro':state.ticket?.mode??(mode&&state[mode]?mode:state.metro?'metro':'bus'),from=state[picked]
 const choose=m=>{setMode(m);setTarget('')}
 const selected=target&&target!==from?target:'',metroQuote=picked==='metro'?linearMetroTicketPlan(BBS_METRO_TIMETABLE,from,selected):null
 const purchase=(state.platformReady||!state.riding&&picked==='bus')&&!state.ticket&&from
 const visit=state.stationVisit
 return <>{(visit||state.riding)&&<div className={'regional-status-pill absolute left-1/2 top-3 z-30 -translate-x-1/2 px-3 py-1.5 text-xs whitespace-nowrap'+(stationTransfer?' bbs-city-status-cue':'')}>
 {visit?<>{state.liftCountdown!=null?'Lift arriving · '+state.liftCountdown+'s':state.ticket?.mode==='metro'?'Track '+state.metroTrack+' · '+(state.metroDirection??'')+' · '+(!state.ticket.scanned?'Scan ticket':!state.metroWaitingAtPlatform?'Follow arrow':state.metroCountdown?'Train '+state.metroCountdown+'s':'Train ready'):phaseLabel[state.phase]??'Platform'}</>:state.riding?<><span>{state.mode==='bus'?'Mo Bus':'Bhubaneswar Metro'}</span> · {state.mode==='metro'?(state.nextStop?'Next station: '+state.nextStop:state.destination):<>{state.station??'On route'} <ArrowRight size={12} className="inline"/> {state.destination}</>} · {state.speed||0} km/h{state.mode==='bus'&&<> · {state.deck===1?'Upper deck':state.deck==='stairs'?'Staircase':'Lower deck'}{state.arrivalSeconds!=null?' · Next '+state.arrivalSeconds+'s':state.departureSeconds!=null?' · Departs '+state.departureSeconds+'s':''}</>}</>:null}
 </div>}
 <div className={'absolute bottom-3 right-3 z-30 flex max-w-[74vw] flex-wrap justify-end gap-2'+(stationTransfer?' bbs-station-actions'+(mobile?' bbs-station-actions-touch':''):'')} aria-label="Bhubaneswar city transit controls">
 {stationTransfer&&railStationNearby&&!state.riding&&!state.ticket&&!stationGuiding&&<button className={secondary} onClick={()=>railTicket?commands.current?.guideRailGate?.():commands.current?.guideRailTickets?.()}><Navigation size={16}/>{railTicket?'Railway gate':'Rail tickets'}</button>}
 {!state.riding&&!state.ticket&&<>
 {state.metro&&<button className={picked==='metro'?primary:secondary} onClick={()=>choose('metro')}><TrainFront size={16}/>Metro</button>}
 {state.bus&&<button className={picked==='bus'?primary:secondary} onClick={()=>choose('bus')}><BusFront size={16}/>Mo Bus</button>}
 {picked==='metro'&&state.callLift&&<button className={primary} onClick={()=>commands.current?.cityTransitBoard()}><ArrowUpDown size={16}/>Call lift</button>}
 </>}
 {purchase&&<><select aria-label="City transit destination" value={selected} onChange={e=>setTarget(e.target.value)} className={secondary+' max-w-[190px]'}><option value="">Choose destination</option>{BBS_METRO_STATIONS.filter(s=>s.id!==from).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><button className={primary} disabled={!selected} onClick={()=>commands.current?.cityTransitBuy(picked,selected)}><Ticket size={16}/>Buy ticket</button>{metroQuote&&<span className={secondary}>Track {metroQuote.trackNumber} · {(metroQuote.distance/1000).toFixed(2)} km · {metroQuote.fare} game credits</span>}</>}
 {state.canScan&&<button className={primary} onClick={()=>commands.current?.cityTransitScan()}><Ticket size={16}/>Scan ticket</button>}
 {stationTransfer&&state.ticket?.mode==='bus'&&state.ticket.scanned&&!state.riding&&!state.canBoard&&!stationGuiding&&state.boardingDistance>2&&<button className={primary} onClick={()=>commands.current?.guideCityBay?.()}><Navigation size={16}/>Go to bus bay</button>}
 {state.ticket?.mode==='bus'&&state.ticket.scanned&&!state.canBoard&&<span className={secondary}>{state.departureSeconds>0?'Bus in '+state.departureSeconds+'s':'Bus ready'} · Curb bay {state.boardingDistance??0}m</span>}
 {state.canBoard&&<button className={primary} onClick={()=>commands.current?.cityTransitBoard()}>{state.ticket?.mode==='metro'?<TrainFront size={16}/>:<BusFront size={16}/>}Board {state.ticket?.mode==='metro'?'metro':'bus'}</button>}
 {state.seat&&<button className={secondary} onClick={()=>commands.current?.cityTransitSeat()}><Armchair size={16}/>{state.seated?'Stand up':'Sit down'}</button>}
 {state.canExit&&<button className={primary} onClick={()=>commands.current?.cityTransitExit()}><LogOut size={16}/>{visit?'Back to street':state.mode==='bus'?'Exit bus':'Exit metro'}</button>}
 {stationTransfer&&fleetOffer&&!state.riding&&<button className={primary} aria-label={(fleetMotorcycle?'Ride ':'Drive ')+fleetOffer} onClick={()=>commands.current?.boardFleet()}>{fleetMotorcycle?<Bike size={16}/>:<CarFront size={16}/>} {fleetOffer}</button>}
 {state.hold&&<span className={secondary}>{state.hold}</span>}
 {state.phase==='arrived'&&!state.canExit&&<span className={secondary}>{state.seated?'Stand up to exit':'Take stairs to lower deck'}</span>}
 </div></>
}
