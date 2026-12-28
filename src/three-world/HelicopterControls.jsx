import {createElement,useEffect,useRef,useState} from 'react'
import {ChevronsUp,ChevronsDown,ChevronsLeft,ChevronsRight,ArrowUp,ArrowDown} from 'lucide-react'
export default function HelicopterControls({commands,disabled=false}){
 const held=useRef(new Map()),[active,setActive]=useState({})
 const finish=(id,key)=>{if(held.current.get(id)!==key)return;held.current.delete(id);commands.current?.key(key,false);setActive(v=>({...v,[key]:false}))}
 useEffect(()=>{const pressed=held.current,clear=()=>{for(const key of pressed.values())commands.current?.key(key,false);pressed.clear();setActive({})};const hidden=()=>{if(document.hidden)clear()}
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',hidden)
  return()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',hidden);clear()}
 },[commands,disabled])
 const ctl=(key,label,Icon,position='')=><button type="button" disabled={disabled} aria-label={label} aria-pressed={!!active[key]} className={position+' pointer-events-auto flex size-[clamp(43px,13dvh,64px)] touch-none select-none items-center justify-center rounded-full border-2 border-white/65 bg-[#232a2e]/55 text-white shadow-lg backdrop-blur-sm disabled:opacity-30 '+(active[key]?'!bg-white/80 !text-[#172924]':'')}
  onPointerDown={e=>{if(disabled||[...held.current.values()].includes(key))return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);held.current.set(e.pointerId,key);commands.current?.key(key,true);setActive(v=>({...v,[key]:true}))}}
  onPointerUp={e=>finish(e.pointerId,key)} onPointerCancel={e=>finish(e.pointerId,key)} onLostPointerCapture={e=>finish(e.pointerId,key)}
 >{createElement(Icon,{className:'size-[54%]',strokeWidth:2.8})}</button>
 return <div className="pointer-events-none absolute inset-0 z-20" aria-label="Helicopter flight controls">
  <div className="absolute bottom-[max(1.2rem,env(safe-area-inset-bottom))] left-[max(1.2rem,env(safe-area-inset-left))] grid grid-cols-3 grid-rows-2 gap-1.5">
   {ctl('w','Fly forward',ChevronsUp,'col-start-2 row-start-1')}
   {ctl('a','Turn left',ChevronsLeft,'col-start-1 row-start-2')}
   {ctl('s','Fly backward',ChevronsDown,'col-start-2 row-start-2')}
   {ctl('d','Turn right',ChevronsRight,'col-start-3 row-start-2')}
  </div>
  <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1.2rem,env(safe-area-inset-right))] flex flex-col items-center gap-2">
   {ctl('r','Ascend helicopter',ArrowUp)}{ctl('f','Descend helicopter',ArrowDown)}
  </div>
 </div>
}
