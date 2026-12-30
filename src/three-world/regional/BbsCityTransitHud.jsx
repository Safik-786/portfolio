import {useState} from 'react'
import {BusFront,TrainFront,Armchair,Ticket,LogOut,ArrowRight} from 'lucide-react'
import {BBS_METRO_STATIONS} from './bbsCityTransitLayout.js'
const secondary='h-11 flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#122a24]/95 border border-white/20 text-white text-xs font-semibold'
const primary='h-11 flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[#e9c78b] text-[#122a24] text-xs font-semibold disabled:opacity-40'
export default function BbsCityTransitHud({state,commands}){
 const [mode,setMode]=useState(null),[target,setTarget]=useState('')
 if(!state)return null
 const picked=state.ticket?.mode??(mode&&state[mode]?mode:state.metro?'metro':'bus'),from=state[picked],name=picked==='metro'?state.metroName:state.busName
 const choose=m=>{setMode(m);setTarget('')}
 const selected=target&&target!==from?target:''
 return <><div className="absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-lg bg-[#122a24]/95 border border-white/15 px-3 py-1.5 text-xs text-[#f8e7c9] whitespace-nowrap">{state.riding?<><span>{state.mode==='bus'?'Mo Bus':'Bhubaneswar Metro'}</span> · {state.station??'On route'} <ArrowRight size={12} className="inline"/> {state.destination} · {state.speed||0} km/h{state.mode==='bus'&&<> · {state.deck===1?'Upper deck':state.deck==='stairs'?'Staircase':'Lower deck'}{state.arrivalSeconds!==null&&state.arrivalSeconds!==undefined?' · Next '+state.arrivalSeconds+'s':state.departureSeconds!==null&&state.departureSeconds!==undefined?' · Departs '+state.departureSeconds+'s':''}</>}</>:name??'Bhubaneswar City Transit'}</div>
 <div className="absolute bottom-3 right-3 z-30 flex max-w-[74vw] flex-wrap justify-end gap-2" aria-label="Bhubaneswar city transit controls">
 {state.riding?<>
 {state.seat&&<button className={secondary} onClick={()=>commands.current?.cityTransitSeat()}><Armchair size={16}/>{state.seated?'Stand up':'Sit down'}</button>}
 {state.canExit&&<button className={primary} onClick={()=>commands.current?.cityTransitExit()}><LogOut size={16}/>Exit {state.mode==='bus'?'bus':'metro'}</button>}
 {state.hold&&<span className={secondary}>{state.hold}</span>}
 {state.phase==='arrived'&&!state.canExit&&<span className={secondary}>{state.seated?'Stand up to exit':'Take stairs to lower deck'}</span>}
 </>:<>
 {!state.ticket&&<>
 {state.metro&&<button className={picked==='metro'?primary:secondary} onClick={()=>choose('metro')}><TrainFront size={16}/>Metro</button>}
 {state.bus&&<button className={picked==='bus'?primary:secondary} onClick={()=>choose('bus')}><BusFront size={16}/>Mo Bus</button>}
 {from&&<><select aria-label="City transit destination" value={selected} onChange={e=>setTarget(e.target.value)} className={secondary+' max-w-[190px]'}><option value="">Choose destination</option>{BBS_METRO_STATIONS.filter(s=>s.id!==from).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><button className={primary} disabled={!selected} onClick={()=>commands.current?.cityTransitBuy(picked,selected)}><Ticket size={16}/>Buy ticket</button></>}
 </>}
 {state.canScan&&<button className={primary} onClick={()=>commands.current?.cityTransitScan()}><Ticket size={16}/>Scan ticket</button>}
 {state.ticket?.mode==='bus'&&state.ticket.scanned&&!state.canBoard&&<span className={secondary}>{state.departureSeconds>0?'Bus in '+state.departureSeconds+'s':'Bus ready'} · Curb bay {state.boardingDistance??0}m</span>}
 {state.canBoard&&<button className={primary} onClick={()=>commands.current?.cityTransitBoard()}>{state.ticket?.mode==='metro'?<TrainFront size={16}/>:<BusFront size={16}/>}Board {state.ticket?.mode==='metro'?'metro':'bus'}</button>}
 </>}
 </div></>
}
