import {useEffect,useRef,useState} from 'react'
import {MapPin,Search,X,ArrowUpRight,Zap} from 'lucide-react'
import {TELEPORT_LOCATIONS} from './locationDirectory.js'
export default function LocationPicker({disabled,commands,menuRow}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('')
 const search=useRef(null),panel=useRef(null)
 useEffect(()=>{if(!open)return;search.current?.focus();const onKey=e=>{if(e.key==='Escape')setOpen(false)};const outside=e=>{if(panel.current&&!panel.current.contains(e.target))setOpen(false)};window.addEventListener('keydown',onKey);window.addEventListener('pointerdown',outside);return()=>{window.removeEventListener('keydown',onKey);window.removeEventListener('pointerdown',outside)}},[open])
 const matches=TELEPORT_LOCATIONS.filter(l=>(l.name+' '+l.group).toLowerCase().includes(query.trim().toLowerCase()))
 return <div className="relative pointer-events-auto" ref={panel}>
  <button type="button" aria-label="Teleport to a location" title={disabled?'Exit the vehicle or lift to teleport':'Teleport to a location'} disabled={disabled} aria-expanded={open&&!disabled} onClick={()=>{setQuery('');setOpen(v=>!v)}} className={menuRow||"rounded-lg border border-white/15 bg-[#122a24]/95 p-2 text-[#f8e7c9] shadow-md disabled:opacity-40"}><Zap size={18}/>{menuRow&&<span>Teleport</span>}</button>
  {open&&!disabled&&<section aria-label="Search teleport destinations" className={("absolute z-50 rounded-xl border border-white/20 bg-[#122a24] p-2 shadow-2xl ")+(menuRow?"right-full top-0 mr-2 w-[min(calc(100vw_-_154px),310px)]":"right-0 top-full mt-2 w-[min(86vw,310px)]")}>
   <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-2"><Search size={15} className="text-[#e9c78b]"/><input ref={search} aria-label="Search locations" placeholder="Search locations…" value={query} onChange={e=>setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-white/50"/><button type="button" aria-label="Close destinations" onClick={()=>setOpen(false)} className="p-1 text-white/70"><X size={15}/></button></div>
   <div className="mt-1 max-h-[min(62dvh,350px)] overflow-auto" role="list">
    {matches.length?matches.map(l=><button type="button" role="listitem" key={l.id} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-white hover:bg-white/10 focus:bg-white/10" onClick={()=>{if(commands.current?.teleportTo(l.id)){setOpen(false);setQuery('')}}}><MapPin size={15} className="shrink-0 text-[#e9c78b]"/><span className="min-w-0 flex-1"><span className="block truncate">{l.name}</span><small className="block text-[10px] text-white/50">{l.group}</small></span><ArrowUpRight size={15} className="shrink-0 text-[#e9c78b]"/></button>):<p className="p-3 text-xs text-white/60">No matching locations</p>}
   </div>
  </section>}
 </div>
}
