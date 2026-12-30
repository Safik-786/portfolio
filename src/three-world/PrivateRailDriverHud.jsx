import {createElement,useEffect,useState} from 'react'
import {Camera,Octagon,RotateCw,LogOut,Megaphone} from 'lucide-react'
import OdishaOverview from './OdishaOverview.jsx'

const panel='rounded-xl border border-white/15 bg-[#142c26]/95 text-white shadow-lg backdrop-blur-sm'
const button='flex h-11 w-11 touch-manipulation items-center justify-center rounded-xl border border-white/20 bg-[#142c26]/95 text-white shadow-md disabled:opacity-40'
function DriverPedal({commands,input,label,Icon,active}){
 const down=e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);commands.current?.privateRailPower?.(0);commands.current?.key(input,true)}
 const up=e=>{e.preventDefault();commands.current?.key(input,false)}
 return <button type="button" aria-label={label} aria-pressed={!!active} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} className={'flex h-[clamp(52px,12vh,72px)] w-[clamp(52px,12vh,72px)] touch-none select-none items-center justify-center rounded-2xl border border-white/30 text-white shadow-lg '+(active?'bg-[#ad8353]':'bg-[#142c26]/95')}>{createElement(Icon,{size:26,'aria-hidden':true})}</button>
}
export default function PrivateRailDriverHud({transport:t,commands,mobile}){
 const [expanded,setExpanded]=useState(false)
 useEffect(()=>()=>{commands.current?.key('w',false);commands.current?.key('s',false);commands.current?.privateRailPower?.(0)},[commands])
 const remaining=Math.max(0,(t.intercityTotal??0)-(t.intercityDistance??0))
 const arrived=t.intercityPhase==='arrived'
 const cameraLabel=t.intercityExterior?'Cockpit view':'Exterior view'
 return <>
  <button type="button" aria-label={expanded?'Close railway map':'Expand railway map'} onClick={()=>setExpanded(v=>!v)} className={panel+' absolute left-3 top-3 z-30 overflow-hidden p-1 '+(expanded?'w-[min(86vw,370px)]':'w-[clamp(82px,18vw,125px)]')}>
   <OdishaOverview position={t.intercityMap??{x:0,z:0}} mode="rail" compact={!expanded} className={expanded?'max-h-[65vh] w-full':'h-[clamp(72px,18vh,118px)] w-full'}/>
  </button>
  <div className={panel+' pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 text-xs font-semibold tabular-nums'} aria-label="Distance remaining">
   {(remaining/1000).toFixed(1)} km left
  </div>
  <button type="button" className={button+' absolute bottom-3 left-3 z-30'} aria-label="Sound train horn" onClick={()=>commands.current?.privateRailHorn?.()}><Megaphone size={22} aria-hidden="true"/></button>
  <div className="absolute bottom-3 right-3 z-30 flex max-w-[64vw] flex-wrap justify-end gap-2">
   <button type="button" className={button} aria-label={cameraLabel} onClick={()=>commands.current?.intercityCamera()}><Camera size={20} aria-hidden="true"/></button>
   {arrived&&<button type="button" className={button} aria-label="Turn around" onClick={()=>commands.current?.privateRailTurn()}><RotateCw size={20} aria-hidden="true"/></button>}
   {t.privateRailCanExit&&<button type="button" className={button} aria-label="Exit at Puri" onClick={()=>commands.current?.intercityBackToCity()}><LogOut size={20} aria-hidden="true"/></button>}
  </div>
  {mobile&&<div className="absolute right-3 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2">
   <DriverPedal commands={commands} input="s" label="Brake" Icon={Octagon} active={t.privateRailBraking}/>
   <div className={panel+' relative flex h-[clamp(100px,30vh,190px)] w-[clamp(42px,10vh,56px)] items-center justify-center overflow-hidden'}>
    <div aria-hidden="true" className="absolute inset-y-3 left-2 flex w-1.5 flex-col justify-between">{Array.from({length:8},(_,i)=><span key={i} className={'h-1.5 rounded-sm '+(i<2?'bg-red-400':i<4?'bg-amber-300':'bg-emerald-400')}/>)}</div>
    <input type="range" min={0} max={1} step={0.125} value={t.privateRailThrottle??0} onChange={e=>commands.current?.privateRailPower?.(Number(e.currentTarget.value))} aria-label="Train power" className="relative ml-2 h-[85%] w-6 touch-none cursor-ns-resize accent-[#e9c78b]" style={{writingMode:'vertical-lr',direction:'rtl'}}/>
   </div>
  </div>}
 </>
}
