import {createElement,useEffect,useState} from 'react'
import {TrainFront,Camera,ArrowUp,ArrowDown,RotateCw,LogOut} from 'lucide-react'
import OdishaOverview from './OdishaOverview.jsx'

const panel='rounded-xl border border-white/15 bg-[#142c26]/95 text-white shadow-lg backdrop-blur-sm'
const button='flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-[#142c26]/95 px-3 py-2 text-xs font-semibold text-white shadow-md disabled:opacity-40'
function DriverPedal({commands,input,label,Icon,active}){
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);commands.current?.key(input,true)}
 const up=e=>{e.preventDefault();commands.current?.key(input,false)}
 return <button type="button" aria-label={label} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className={'flex h-[clamp(60px,15vh,92px)] min-w-[72px] touch-none flex-col items-center justify-center gap-1 rounded-2xl border border-white/30 px-2 text-xs font-bold text-white shadow-lg '+(active?'bg-[#ad8353]':'bg-[#142c26]/95')}>{createElement(Icon,{size:26})}{label}</button>
}
export default function PrivateRailDriverHud({transport:t,commands,mobile}){
 const [expanded,setExpanded]=useState(false)
 useEffect(()=>()=>{commands.current?.key('w',false);commands.current?.key('s',false)},[commands])
 const speed=t.intercitySpeed??0,total=Math.max(1,t.intercityTotal??1),distance=t.intercityDistance??0
 const terminal=t.intercityStation==='PURI'?'Puri · Platform 3':t.intercityStation==='BBS'?'Bhubaneswar · Platform 3':null
 const arrived=t.intercityPhase==='arrived'
 return <>
  <button type="button" aria-label={expanded?'Close railway map':'Expand railway map'} onClick={()=>setExpanded(v=>!v)} className={panel+' absolute left-3 top-3 z-30 overflow-hidden p-1 '+(expanded?'w-[min(86vw,370px)]':'w-[clamp(82px,18vw,125px)]')}>
   <OdishaOverview position={t.intercityMap??{x:0,z:0}} mode="rail" compact={!expanded} className={expanded?'max-h-[65vh] w-full':'h-[clamp(72px,18vh,118px)] w-full'}/>
   <div className="text-[10px] text-[#f8e7c9]">Private line · Track 3</div>
  </button>
  <div className={panel+' pointer-events-none absolute left-1/2 top-2 z-30 w-[min(62vw,340px)] -translate-x-1/2 p-2.5 text-xs'}>
   <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-[#f8e7c9]"><TrainFront size={16}/> Private Blue Sleeper</span><b className="text-base tabular-nums">{speed}<span className="ml-1 text-[10px] font-medium">km/h</span></b></div>
   <div className="mt-1 flex items-center justify-between gap-1"><span className="truncate">{arrived?terminal??'Terminal':(t.privateRailDirection===-1?'Bhubaneswar → Puri':'Puri → Bhubaneswar')}</span><span className="tabular-nums">{(distance/1000).toFixed(1)} / {(total/1000).toFixed(1)} km</span></div>
   <div className="mt-1 h-1.5 overflow-hidden rounded bg-white/15"><div className="h-full rounded bg-[#e9c78b]" style={{width:Math.min(100,distance/total*100)+'%'}}/></div>
   <div className="mt-1 text-[10px] text-white/65">{arrived?'Terminal reached · turn the consist around':'Manual power and braking · exclusive private track'}</div>
  </div>
  <div className="absolute bottom-3 right-3 z-30 flex max-w-[64vw] flex-wrap justify-end gap-2">
   <button className={button} onClick={()=>commands.current?.intercityCamera()}><Camera size={16}/>{t.intercityExterior?'Cockpit':'Exterior'}</button>
   {arrived&&<button className={button} onClick={()=>commands.current?.privateRailTurn()}><RotateCw size={16}/>Turn around</button>}
   {t.privateRailCanExit&&<button className={button} onClick={()=>commands.current?.intercityBackToCity()}><LogOut size={16}/>Exit at Puri</button>}
  </div>
  {mobile?<div className="absolute bottom-[clamp(57px,12vh,94px)] right-4 z-30 flex gap-3"><DriverPedal commands={commands} input="s" label="Brake" Icon={ArrowDown} active={t.privateRailBraking}/><DriverPedal commands={commands} input="w" label="Power" Icon={ArrowUp} active={t.privateRailThrottle>0}/></div>:<div className={panel+' pointer-events-none absolute bottom-3 left-3 z-30 px-3 py-2 text-xs'}>W / ↑ Power · S / ↓ / Space Brake · Drag to look</div>}
 </>
}
