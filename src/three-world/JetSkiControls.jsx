import { createElement, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, ChevronsLeft, ChevronsRight, ChevronsUp, ChevronsDown } from 'lucide-react'

export default function JetSkiControls({commands,vehicle='jetski'}){
 const motorcycle=vehicle==='motorcycle',car=vehicle==='car'||vehicle==='regionalCar'||motorcycle
 const held=useRef(new Map()),[active,setActive]=useState({})
 const stop=(id,key)=>{
  if(held.current.get(id)!==key)return
  held.current.delete(id);commands.current?.key(key,false);setActive(s=>({...s,[key]:false}))
 }
 useEffect(()=>{
  const pressed=held.current
  const clear=(reset=true)=>{for(const key of pressed.values())commands.current?.key(key,false);pressed.clear();if(reset)setActive({})}
  const hidden=()=>{if(document.hidden)clear()}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',hidden)
  return ()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',hidden);clear(false)}
 },[commands])
 const control=(key,label,Icon)=><button type="button" aria-label={label} aria-pressed={!!active[key]}
  className={`flex ${car?'size-[clamp(62px,19dvh,88px)] border-[2px] ring-2 ring-white/20 ring-offset-2 ring-offset-black/15':'size-[clamp(52px,15dvh,70px)] border'} touch-none select-none items-center justify-center rounded-full border-white/65 bg-[#232a2e]/50 text-white shadow-[0_4px_14px_#0003] backdrop-blur-[2px] focus-visible:outline-2 focus-visible:outline-white ${active[key]?'!bg-white/80 !text-[#1b2225]':''}`}
  onPointerDown={e=>{if([...held.current.values()].includes(key))return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.set(e.pointerId,key);commands.current?.key(key,true);setActive(s=>({...s,[key]:true}))}}
  onPointerUp={e=>stop(e.pointerId,key)} onPointerCancel={e=>stop(e.pointerId,key)} onLostPointerCapture={e=>stop(e.pointerId,key)}
  onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();commands.current?.key(key,true);setActive(s=>({...s,[key]:true}))}}}
  onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){commands.current?.key(key,false);setActive(s=>({...s,[key]:false}))}}}
  onBlur={()=>{commands.current?.key(key,false);setActive(s=>({...s,[key]:false}))}}>
  {createElement(Icon,{className:car?"size-[58%]":"size-[46%]",strokeWidth:car?3:2.5})}
 </button>
 return <div aria-label={motorcycle?'Motorcycle controls':car?'Supercar controls':'Jet ski controls'} className="pointer-events-none absolute inset-0 z-20">
  <div className="pointer-events-auto absolute bottom-[max(clamp(1.25rem,5.5dvh,2rem),env(safe-area-inset-bottom))] left-[max(1.2rem,env(safe-area-inset-left))] flex items-center gap-[clamp(12px,3vw,30px)]">
   {control('a','Steer left',car?ChevronsLeft:ChevronLeft)}{control('d','Steer right',car?ChevronsRight:ChevronRight)}
  </div>
  <div className="pointer-events-auto absolute bottom-[max(clamp(1.25rem,5.5dvh,2rem),env(safe-area-inset-bottom))] right-[max(1.2rem,env(safe-area-inset-right))] flex items-center gap-[clamp(12px,3vw,30px)]">
   {control('s',motorcycle?'Brake / walk backward':'Brake / reverse',car?ChevronsDown:ChevronDown)}{control('w',car?'Accelerate':'Throttle',car?ChevronsUp:ChevronUp)}
  </div>
 </div>
}
