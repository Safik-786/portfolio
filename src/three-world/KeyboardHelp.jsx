import {Keyboard} from 'lucide-react'
import {KEYBOARD_GROUPS} from './keyboardControls.js'
export default function KeyboardHelp(){
 return <section aria-label="Desktop keyboard shortcuts" data-testid="keyboard-shortcut-guide" className="mt-4">
  <div className="mb-3 flex items-center gap-2"><Keyboard size={18} className="text-[#e9c78b]"/><h3 className="text-sm font-semibold text-[#f8e7c9]">Desktop keyboard shortcuts</h3></div>
  <p className="mb-3 text-xs text-white/60">Shortcuts change with your vehicle and location. Boost is capped inside trains. Ticket choices, the map and other buttons remain clickable.</p>
  <div className="grid gap-3 sm:grid-cols-2">
   {KEYBOARD_GROUPS.map(group=><section key={group.title} className="rounded-lg border border-white/10 bg-white/[.045] px-3 py-2.5" aria-label={group.title}>
    <h4 className="mb-1.5 text-xs font-semibold text-[#e9c78b]">{group.title}</h4>
    <dl className="divide-y divide-white/10">{group.rows.map(([keys,description])=><div key={description} className="flex min-h-9 items-center justify-between gap-2 py-1.5 text-[11px] leading-tight"><dt className="text-white/85">{description}</dt><dd className="flex shrink-0 flex-wrap justify-end gap-0.5">{keys.map(k=><kbd key={k} className="grid min-h-[23px] min-w-[22px] place-items-center rounded border border-white/25 border-b-2 bg-black/30 px-1.5 font-mono text-[10px] font-semibold text-white">{k}</kbd>)}</dd></div>)}</dl>
   </section>)}
  </div>
 </section>
}
